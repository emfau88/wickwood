// Builds inst.html from orig.html: identical game code plus timing marks and a read/write test hook.
// The hook only exposes existing closure objects; no game logic is changed.
const fs = require('fs');
// Reads the untouched reference build and writes orig.html (copy) + inst.html (instrumented) next to this script.
const REF = process.argv[2] || __dirname + '/../../Wickwood_V0.3.2/wickwood_v0.3.2.html';
let src = fs.readFileSync(REF, 'utf8');
fs.writeFileSync(__dirname + '/orig.html', src);
function rep(a, b) {
  const n = src.split(a).length - 1;
  if (n !== 1) throw new Error('anchor count ' + n + ' for: ' + a.slice(0, 60));
  src = src.replace(a, b);
}
rep("(() => {\n    'use strict';", "(() => {\n    'use strict';performance.mark('ww:start');");
rep("const worldData = createWorld();", "performance.mark('ww:world0');const worldData = createWorld();performance.mark('ww:world1');");
rep("const { body, head, tail, wingParts,lids,feet } = createOwl();", "const { body, head, tail, wingParts,lids,feet } = createOwl();performance.mark('ww:owl1');");
rep("const collisionGrid=new Map(),cell=16;", "performance.mark('ww:chunks1');const collisionGrid=new Map(),cell=16;");
rep("function terrainHeight(x,z){", "performance.mark('ww:tgrid1');function terrainHeight(x,z){");
rep("    bindInput();\n", "    performance.mark('ww:living1');window.__ww={flight,camera,input,anim,runtime,graphics,metrics,Living,move,walk,autoLanding,landing,slide,solid,block,walkSupport,walkBlocked,terrainHeight,physicalSurface,ground,h,surface,coll,collisionGrid,perches,houses,home,tx,tz,ty,nestFloor,nestX,nestZ,walkBranches,worldChunks,decoChunks,waterChunks,skyMesh,CONFIG,updateCamera,renderWorld,renderOwl,resize,river,lake,locations,feet};window.__ww.inside=typeof inside==='function'?inside:null;window.__ww.topAt=typeof topAt==='function'?topAt:null;window.__ww.nestAssist=typeof nestAssist==='function'?nestAssist:null;window.__ww.pathClear=typeof pathClear==='function'?pathClear:null;\n    bindInput();\n");
fs.writeFileSync(__dirname + '/inst.html', src);
console.log('inst.html written', src.length);
