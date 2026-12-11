// Bereitet eine eingefrorene Einzeldatei (ohne eingebauten Test-Zugang) als Referenz fuer die Tests vor:
//   node tests/ref-instrument.js <version.html> <ausgabeordner>
// schreibt <ausgabeordner>/orig.html (unveraenderte Kopie) und <ausgabeordner>/inst.html. inst.html bekommt an
// sechs Textstellen dieselben Zeitmarken und denselben Test-Zugang window.__ww wie in audit/tests/instrument.js;
// am Spielcode aendert sich nichts. Neuere Builds brauchen das nicht, sie haben den Zugang eingebaut (src/js/19b_testhook.js).
'use strict';
const fs = require('fs'), path = require('path');
const [REF, OUT] = process.argv.slice(2);
if (!REF || !OUT) { console.error('Aufruf: node tests/ref-instrument.js <version.html> <ausgabeordner>'); process.exit(2); }
let src = fs.readFileSync(REF, 'utf8');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'orig.html'), src);
function rep(a, b) {
  const n = src.split(a).length - 1;
  if (n !== 1) throw new Error('Textstelle ' + n + '-mal gefunden: ' + a.slice(0, 60));
  src = src.replace(a, () => b);
}
rep("(() => {\n    'use strict';", "(() => {\n    'use strict';performance.mark('ww:start');");
rep('const worldData = createWorld();', "performance.mark('ww:world0');const worldData = createWorld();performance.mark('ww:world1');");
rep('const { body, head, tail, wingParts,lids,feet } = createOwl();', "const { body, head, tail, wingParts,lids,feet } = createOwl();performance.mark('ww:owl1');");
rep('const collisionGrid=new Map(),cell=16;', "performance.mark('ww:chunks1');const collisionGrid=new Map(),cell=16;");
rep('function terrainHeight(x,z){', "performance.mark('ww:tgrid1');function terrainHeight(x,z){");
rep('    bindInput();\n', "    performance.mark('ww:living1');window.__ww={flight,camera,input,anim,runtime,graphics,metrics,Living,move,walk,autoLanding,landing,slide,solid,block,walkSupport,walkBlocked,terrainHeight,physicalSurface,ground,h,surface,coll,collisionGrid,perches,houses,home,tx,tz,ty,nestFloor,nestX,nestZ,walkBranches,worldChunks,decoChunks,waterChunks,skyMesh,CONFIG,updateCamera,renderWorld,renderOwl,resize,river,lake,locations,feet};window.__ww.inside=typeof inside==='function'?inside:null;window.__ww.topAt=typeof topAt==='function'?topAt:null;window.__ww.nestAssist=typeof nestAssist==='function'?nestAssist:null;window.__ww.pathClear=typeof pathClear==='function'?pathClear:null;\n    bindInput();\n");
fs.writeFileSync(path.join(OUT, 'inst.html'), src);
console.log('Referenz vorbereitet: ' + path.join(OUT, 'inst.html'));
