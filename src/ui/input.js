import { CONFIG } from '../core/config.js';
import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { Living } from '../living/index.js';
import { metrics } from '../render/draw.js';
import { canvas } from '../render/gl.js';
import { landing, reset } from '../sim/flight.js';
import { toast } from '../sim/notify.js';
import { angleDiff, camera, graphics, input, runtime } from '../sim/state.js';
import { enableAudio, hoot } from './audio.js';
import { resize } from '../view/resize.js';

// -----------------------------------------------------------------------------
// 12 / INPUT & UI BINDINGS — keyboard, touch and action buttons
// -----------------------------------------------------------------------------
export function bindInput() {
  $('start').onclick = () => {
    runtime.active = true;
    $('intro').classList.add('hide');
    toast('Willkommen in Wickwood');
  };
  $('reset').onclick = reset;
  $('sound').onclick = enableAudio;
  $('view').onclick = () => {
    camera.viewMode = (camera.viewMode + 1) % 3;
    camera.orbit = 0;
    camera.elevation = 0;
    camera.distance = null;
    toast(['Flugkamera', 'Seitenansicht', 'Eulenporträt'][camera.viewMode]);
  };
  $('quality').onclick = () => {
    graphics.quality = (graphics.quality + 1) % 3;
    graphics.scale = graphics.quality === 1 ? CONFIG.render.lowScale : 1;
    $('quality').textContent = 'Qualität: ' + ['Auto', 'Niedrig', 'Hoch'][graphics.quality];
    resize();
  };
  $('land').onclick = landing;
  $('call').onclick = hoot;
  $('grab').onclick = Living.interact;
  addEventListener('keydown', e => {
    let k = e.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
    input.keys[k] = true;
    if (!e.repeat) {
      if (k === 'e') landing();
      if (k === 'q') hoot();
      if (k === 'f') Living.interact();
      if (k === 'r') reset();
      if (k === 'c') $('view').click();
      if (k === 'f2') {
        metrics.debug = !metrics.debug;
        $('debug').classList.toggle('hide', !metrics.debug);
      }
    }
  });
  addEventListener('keyup', e => (input.keys[e.key.toLowerCase()] = false));
  addEventListener('blur', () => {
    input.keys = {};
    input.touch.x = input.touch.y = 0;
    input.touch.flap = false;
    camera.drag = false;
  });
  let pointer = null;
  function stick(e) {
    let r = $('pad').getBoundingClientRect(),
      x = (e.clientX - r.left - r.width / 2) / (r.width * 0.34),
      y = (e.clientY - r.top - r.height / 2) / (r.height * 0.34),
      l = Math.max(1, Math.hypot(x, y));
    input.touch.x = x / l;
    input.touch.y = -y / l;
    $('knob').style.transform =
      `translate(calc(-50% + ${input.touch.x * r.width * 0.29}px),calc(-50% + ${-input.touch.y * r.height * 0.29}px))`;
  }
  $('pad').onpointerdown = e => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    $('pad').setPointerCapture(pointer);
    stick(e);
  };
  $('pad').onpointermove = e => {
    if (e.pointerId === pointer) stick(e);
  };
  function release(e) {
    if (e.pointerId !== pointer) return;
    pointer = null;
    input.touch.x = input.touch.y = 0;
    $('knob').style.transform = 'translate(-50%,-50%)';
  }
  $('pad').onpointerup = release;
  $('pad').onpointercancel = release;
  $('pad').onlostpointercapture = release;
  for (let k of ['flap']) {
    let b = $(k);
    b.onpointerdown = e => {
      b.setPointerCapture(e.pointerId);
      input.touch[k] = true;
      b.classList.add('on');
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        () => {
          input.touch[k] = false;
          b.classList.remove('on');
        };
  }
  let lookId = null,
    lx = 0,
    ly = 0,
    downX = 0,
    downY = 0,
    lastTap = -1000;
  canvas.onpointerdown = e => {
    if (!runtime.active || lookId !== null) return;
    lookId = e.pointerId;
    lx = downX = e.clientX;
    ly = downY = e.clientY;
    camera.drag = true;
    camera.idle = 0;
    camera.viewMode = 0;
    canvas.setPointerCapture(lookId);
  };
  canvas.onpointermove = e => {
    if (e.pointerId !== lookId) return;
    camera.orbit = angleDiff(camera.orbit - (e.clientX - lx) * 0.007, 0);
    camera.elevation = clamp(camera.elevation + (e.clientY - ly) * 0.006, -0.46, 0.75);
    lx = e.clientX;
    ly = e.clientY;
  };
  function releaseLook(e) {
    if (e.pointerId !== lookId) return;
    lookId = null;
    camera.drag = false;
    camera.idle = 0;
    if (e.type === 'pointerup' && Math.hypot(e.clientX - downX, e.clientY - downY) < 12) {
      let now = performance.now();
      if (now - lastTap < 320) {
        camera.orbit = 0;
        camera.elevation = 0;
        lastTap = -1000;
      } else lastTap = now;
    }
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = releaseLook;
  addEventListener('blur', () => {
    pointer = null;
    lookId = null;
    camera.drag = false;
    $('knob').style.transform = 'translate(-50%,-50%)';
    $('flap').classList.remove('on');
  });
}
