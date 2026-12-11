  // -----------------------------------------------------------------------------
  // 08 / RUNTIME STATE — separate ownership
  // -----------------------------------------------------------------------------
  const flight = {
    pos: home.slice(),
    yaw: 0,
    pitch: 0,
    bank: 0,
    speed: 0,
    perched: true,
    landTarget: null,
    collisionCool: 0,
    contactTime: 0,
    autoLand: false,
    takeoffGrace: 0,
    walkPhase: 0,
    walkBlend: 0,
    walkSurface: 'Nest',
    manualTakeoff: false,
    waitForDownRelease: false,
  };
  const camera = {
    cam: null,
    target: null,
    viewMode: 0,
    orbit: 0,
    elevation: 0,
    drag: false,
    idle: 0,
    distance: null,
  };
  const input = { keys: {}, touch: { x: 0, y: 0, flap: false } };
  const runtime = { active: false, simTime: 0, frame: 0, last: performance.now(), visited: new Set() };
  const graphics = { quality: 0, scale: 1, lowTime: 0 };
  const metrics = { draws: 0, tris: 0, fps: CONFIG.timing.initialFPS, debug: false };
  const ui = { callUntil: 0, toastUntil: 0, nearPerch: null };
  const anim = { flap: 0, fold: 1, phase: 0, brake: 0, attackUntil: 0 };
  const forward = () => [
    Math.sin(flight.yaw) * Math.cos(flight.pitch),
    Math.sin(flight.pitch),
    -Math.cos(flight.yaw) * Math.cos(flight.pitch),
  ];
  const key = (...k) => k.some(x => input.keys[x]);
  const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function toast(t) {
    $('toast').textContent = t;
    $('toast').style.opacity = 1;
    ui.toastUntil = runtime.simTime + 2.6;
  }
  function reset() {
    camera.viewMode = 0;
    camera.orbit = camera.elevation = 0;
    camera.target = null;
    camera.distance = null;
    flight.pos = home.slice();
    flight.yaw = 0;
    flight.pitch = flight.bank = 0;
    flight.speed = 0;
    flight.perched = true;
    flight.landTarget = null;
    flight.contactTime = 0;
    flight.autoLand = false;
    flight.takeoffGrace = 0;
    flight.walkBlend = 0;
    flight.walkSurface = 'Nest';
    flight.manualTakeoff = false;
    flight.waitForDownRelease = false;
    flight.walkVelocity = 0;
    flight.stuckTime = 0;
    anim.attackUntil = 0;
    camera.cam = null;
    toast('Zurück am alten Baum');
  }
