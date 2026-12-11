// Look-dev experiment: builds look_v1.html (colour grading only) and look_v2.html (saturated storybook night)
// from inst.html. Only shader constants / CSS change; geometry, RNG and gameplay stay identical.
// Inputs: run `node audit/tests/instrument.js` first (writes inst.html + orig.html into audit/tests/).
// Run directly to build the look_v*.html variants; require() it to get the approved V3 edit list only.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '../../audit/tests');
const RUN = require.main === module;
function build(name, edits) {
  if (!RUN) return;
  let s = fs.readFileSync(path.join(SRC, 'inst.html'), 'utf8');
  for (const [a, b] of edits) { const n = s.split(a).length - 1; if (n !== 1) throw new Error(name + ': anchor x' + n + ' ' + a.slice(0, 50)); s = s.replace(a, b); }
  fs.writeFileSync(__dirname + '/' + name, s); console.log(name, 'ok');
}
const GRADE = (sat, exp) => `vec3 grade(vec3 c){c*=${exp};float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,${sat});c+=(1.-smoothstep(0.,.32,L))*vec3(-.012,.0,.03)+smoothstep(.42,1.,L)*vec3(.035,.012,-.025);c=clamp(c,0.,1.);return c*c*(3.-2.*c)*.38+c*.62;}\nvoid main(){vec3 n=normalize(N);`;
const SKY_OLD = 'radial-gradient(ellipse at 68% 24%,#354e68 0%,#1d334a 26%,#101d31 68%,#0b1425 100%)';
const END_OLD = 'outColor=vec4(clamp(mix(rgb,fog,f),0.,1.),1.);';
const END_NEW = 'outColor=vec4(grade(clamp(mix(rgb,fog,f),0.,1.)),1.);';
const MAIN_OLD = 'void main(){vec3 n=normalize(N);';

// V1: grading only (+ matching sky). Everything else untouched.
build('look_v1.html', [
  [MAIN_OLD, GRADE('1.32', '1.08')],
  [END_OLD, END_NEW],
  [SKY_OLD, 'radial-gradient(ellipse at 68% 24%,#365d86 0%,#1b3a5e 26%,#0e2140 68%,#091530 100%)'],
]);

// V2: saturated storybook night: richer base colours, coloured hemisphere light instead of grey additive haze,
// thinner and bluer fog, stronger warm light pools, grading, vignette.
build('look_v2.html', [
  ['col=c;', 'col=mix(vec3(dot(c,vec3(.299,.587,.114))),c,e>1.5?1.:1.5);'],
  [MAIN_OLD, GRADE('1.18', '1.12')],
  ['vec3 lit=col*(.52+.67*l)+vec3(.07,.12,.19)*(.35+rim*.43);',
   'vec3 hemi=mix(vec3(.13,.13,.10),vec3(.20,.27,.42),n.y*.5+.5);vec3 lit=col*((.44+.70*l)*vec3(.93,.99,1.06)+hemi)+vec3(.04,.09,.19)*rim*.42;'],
  ['lit+=vec3(.28,.155,.055)*w*exp', 'lit+=vec3(.40,.20,.055)*w*exp'],
  ['lit+=vec3(.34,.20,.075)*glow*glow', 'lit+=vec3(.46,.24,.07)*glow*glow'],
  ['float f=1.-exp(-d*.0082);f=clamp(f+.17*exp', 'float f=1.-exp(-d*.0058);f=clamp(f+.11*exp'],
  ['vec3 fog=mix(vec3(.12,.23,.27),vec3(.19,.28,.39),clamp(pos.y/55.,0.,1.));', 'vec3 fog=mix(vec3(.06,.20,.27),vec3(.12,.23,.42),clamp(pos.y/55.,0.,1.));'],
  [END_OLD, END_NEW],
  [SKY_OLD, 'radial-gradient(ellipse at 68% 24%,#3b6a9a 0%,#1c4170 26%,#0d2449 68%,#081634 100%)'],
  ['<canvas id="game"></canvas>', '<canvas id="game"></canvas><div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,transparent 55%,rgba(4,8,24,.42) 100%)"></div>'],
]);

// V3: hue contrast instead of raw saturation. Palette constants (no RNG impact), softened terrain facets,
// noise-based meadow colour that hides the per-triangle checker, darker coloured shadows, warm tawny owl.
const V3 = [
  ["const grass = C('344e48'), grass2 = C('435a4e'), pathcol = C('726c55'), stone = C('65746e'), bark = C('62584b'), pine = [C('244b45'), C('30584f'), C('345d50')];",
   "const grass = C('2d5a3f'), grass2 = C('3f6c45'), pathcol = C('8f7b55'), stone = C('6b7482'), bark = C('5f4939'), pine = [C('163d3b'), C('1d4a44'), C('25574b')];"],
  ["const plum = C('827264'), light = C('d4c2a0'), dark = C('564b49'), cream = C('e4d7b8'), gold = C('e3ab57');",
   "const plum = C('8c6a4f'), light = C('dcc096'), dark = C('4f392f'), cream = C('f0e0bd'), gold = C('f2a93b');"],
  [MAIN_OLD, GRADE('1.12', '1.0') + "if(em<-.9){n=normalize(mix(n,vec3(0.,1.,0.),.5));}"],
  ['vec3 lit=col*(.52+.67*l)+vec3(.07,.12,.19)*(.35+rim*.43);',
   'vec3 base=col;if(em<-.9){float a=sin(pos.x*.09+sin(pos.z*.061)*2.3)*.5+.5,b=sin(pos.z*.13-pos.x*.047+1.7)*.5+.5;vec3 mead=mix(mix(vec3(.14,.29,.22),vec3(.21,.36,.23),a),vec3(.12,.25,.30),b*.6);base=mix(col,mead*(.9+.2*(col.g-.3)),.75);}vec3 hemi=mix(vec3(.05,.04,.09),vec3(.11,.15,.26),n.y*.5+.5);vec3 lit=base*((.38+.80*l)*vec3(.95,1.,1.05)+hemi)+vec3(.03,.07,.17)*rim*.4;'],
  ['lit+=vec3(.28,.155,.055)*w*exp', 'lit+=vec3(.42,.21,.05)*w*exp'],
  ['lit+=vec3(.34,.20,.075)*glow*glow', 'lit+=vec3(.48,.25,.07)*glow*glow'],
  ['float f=1.-exp(-d*.0082);f=clamp(f+.17*exp', 'float f=1.-exp(-d*.0060);f=clamp(f+.12*exp'],
  ['vec3 fog=mix(vec3(.12,.23,.27),vec3(.19,.28,.39),clamp(pos.y/55.,0.,1.));', 'vec3 fog=mix(vec3(.06,.15,.21),vec3(.11,.18,.34),clamp(pos.y/55.,0.,1.));'],
  [END_OLD, END_NEW],
  [SKY_OLD, 'radial-gradient(ellipse at 68% 24%,#31578a 0%,#18355f 26%,#0b1e40 68%,#07122b 100%)'],
  ['<canvas id="game"></canvas>', '<canvas id="game"></canvas><div style="position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 46%,transparent 55%,rgba(4,6,20,.45) 100%)"></div>'],
];
build('look_v3.html', V3);


// Clean playable look test from the untouched reference (no test hook), with a visible label.
if (RUN) {
  let src = fs.readFileSync(path.join(SRC, 'orig.html'), 'utf8');
  for (const [a, b] of V3.concat([
    ['THE OWL · NATURAL MOVEMENT / 0.3.1', 'LOOK-TEST V3 · BASIS 0.3.2'],
    ['<title>Wickwood — Night Flight</title>', '<title>Wickwood — Look-Test V3</title>'],
  ])) { const n = src.split(a).length - 1; if (n !== 1) throw new Error('clean: anchor x' + n + ' ' + a.slice(0, 40)); src = src.replace(a, b); }
  fs.writeFileSync(__dirname + '/wickwood_look-test_v3.html', src); console.log('wickwood_look-test_v3.html ok', src.length);
}
module.exports = { V3 };
