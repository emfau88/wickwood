// Builds the HUD test file: Wickwood V0.3.4 with a new HUD markup and three visual themes
// (A Klar, B Maerchenbuch, C Mondlicht) that can be switched in game. Game code is untouched; only markup + CSS.
// Aufruf (im Repo-Wurzelordner): node experimente/hud-test_v1/make_hud_test.js
// Basis ist die unveraenderte V0.3.4; nur HUD-Markup und CSS kommen dazu, am Spielcode aendert sich nichts.
const fs = require('fs');
const path = require('path');
const SRC = process.argv[2] || path.join(__dirname, '..', '..', 'Wickwood_V0.3.4', 'wickwood_v0.3.4.html');
const OUT = process.argv[3] || path.join(__dirname, 'wickwood_hud-test.html');
let html = fs.readFileSync(SRC, 'utf8');
const rep = (a, b) => { const n = html.split(a).length - 1; if (n !== 1) throw new Error(n + 'x: ' + a.slice(0, 60)); html = html.replace(a, () => b); };

// ---------- icons (24x24, used as CSS masks) ----------
const svg = (body, fill = false) => 'url("data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${fill ? 'black' : 'none'}' stroke='${fill ? 'none' : 'black'}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`) + '")';
const I = {
  menu: svg("<path d='M4 7h16M4 12h16M4 17h16'/>"),
  wing: svg("<path d='M3 15.5C7.5 15 12 11 13.5 3.5'/><path d='M5.5 18.5c4.5-.6 9.5-3.8 12-10'/><path d='M8.5 21c4.5-.6 9-3 12-7.5'/>"),
  up: svg("<path d='M12 17V4.5M6.5 10 12 4.5 17.5 10M6 20.5h12'/>"),
  land: svg("<path d='M12 3.5V15M6.5 9.5 12 15l5.5-5.5M5 20h14'/>"),
  call: svg("<circle cx='5.5' cy='12' r='1.6'/><path d='M9.5 8.5a5 5 0 0 1 0 7M13 5.8a8.8 8.8 0 0 1 0 12.4M16.5 3.2a12.6 12.6 0 0 1 0 17.6'/>"),
  claw: svg("<path d='M12 2.5v7'/><path d='M12 9.5c-2.7.9-4.9 3.4-5.6 6.8-.3 1.7.6 3 2.1 2.9'/><path d='M12 9.5v8.2c0 1.4.9 2.4 2.1 2.3'/><path d='M12 9.5c2.7.9 4.9 3.4 5.6 6.8.3 1.7-.6 3-2.1 2.9'/>"),
  drop: svg("<path d='M7 3v4c0 2 2 3.5 5 3.5S17 9 17 7V3'/><path d='M12 13v8M8.5 17.5 12 21l3.5-3.5'/>"),
  nest: svg("<path d='M3 12.5h18c-.6 4.5-4.4 7.5-9 7.5s-8.4-3-9-7.5z'/><path d='M8.5 12.5c0-2.6 1.2-4.6 3-4.6s3 2 3 4.6'/><path d='M13.8 12.3c.3-1.9 1.3-3.2 2.6-3.2 1.2 0 2.1 1.4 2.1 3.4'/>"),
  pin: svg("<path d='M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z'/><circle cx='12' cy='10' r='2.2'/>"),
  star: svg("<path d='M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z'/>", true),
  moon: svg("<path d='M15.5 3.2A9 9 0 1 0 20.8 16 7.3 7.3 0 0 1 15.5 3.2z'/>", true),
};

// ---------- new HUD markup (same element ids, so the game code keeps working) ----------
const a = html.indexOf('<div class="top">'), b = html.indexOf('<div id="portrait">');
if (a < 0 || b < 0) throw new Error('top block not found');
html = html.slice(0, a) + `<div class="top">
<div class="tl">
<details class="menu" id="menu"><summary aria-label="Menü"><i class="ico i-menu"></i></summary>
<div class="menu-panel"><div class="menu-title">WICKWOOD<span>Prototyp 0.3.5 · HUD-Test</span></div>
<button class="mini" id="reset">Heimkehr</button><button class="mini" id="sound">Ton an</button><button class="mini" id="view">Ansicht</button><button class="mini" id="quality">Qualität: Auto</button></div></details>
<div class="placebox"><b class="placename"><i class="ico i-place"></i><span id="place">Der alte Baum</span></b><span class="state"><span id="state">Gleiten</span><span class="spd"> · <span id="speed">0</span> km/h</span></span></div>
</div>
<div class="status"><div class="chip c-claw"><i class="ico i-claw"></i><span class="cargo" id="cargo">Krallen frei</span></div><div class="chip c-nest"><i class="ico i-nest"></i><span id="nestcount">0 im Nest</span></div></div>
</div>
` + html.slice(b);
rep('<button class="act" id="flap">', '<button class="act" id="flap" data-mode="FLÜGEL">');
rep('<button class="act" id="land">', '<button class="act" id="land" data-label="Landen">');
rep('<button class="act" id="call">', '<button class="act" id="call" data-label="Rufen">');
rep('<button class="act" id="grab">', '<button class="act" id="grab" data-mode="GREIFEN">');

// ---------- CSS ----------
const css = `
/* ===== HUD-Test (V0.3.5-Vorschlag): gemeinsames Layout, Farben je Variante ueber Variablen ===== */
#hud{font-family:var(--hud-font)}
#hud .ico{display:inline-block;flex:none;width:16px;height:16px;background:currentColor;-webkit-mask:var(--i) center/contain no-repeat;mask:var(--i) center/contain no-repeat}
.i-menu{--i:${I.menu}} .i-claw{--i:${I.claw}} .i-nest{--i:${I.nest}}
#hud .top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
#hud .tl{display:flex;align-items:flex-start;gap:9px}
#hud .menu{pointer-events:auto;position:relative}
#hud .menu summary{list-style:none;display:grid;place-items:center;width:40px;height:40px;cursor:pointer;color:var(--ink);background:var(--bg);border:var(--border);border-radius:var(--r-btn);box-shadow:var(--shadow)}
#hud .menu summary::-webkit-details-marker{display:none}
#hud .menu summary .ico{width:19px;height:19px}
#hud .menu[open] summary{background:var(--bg-active);color:var(--accent)}
#hud .menu-panel{position:absolute;top:48px;left:0;z-index:3;display:grid;grid-template-columns:1fr 1fr;gap:6px;width:262px;padding:12px;background:var(--bg-strong);border:var(--border);border-radius:var(--r-panel);box-shadow:var(--shadow)}
#hud .menu-title{grid-column:1/-1;font:600 13px/1.2 var(--title-font);letter-spacing:3px;color:var(--accent);margin:0 2px 4px}
#hud .menu-title span{display:block;font:10px/1.7 var(--hud-font);letter-spacing:.5px;color:var(--muted)}
#hud .menu-panel .mini{margin:0;width:100%;text-align:left;padding:8px 11px;font:12px var(--hud-font);color:var(--ink);background:var(--item-bg);border:var(--border-soft);border-radius:var(--r-small)}
#hud .placebox{display:flex;flex-direction:column;gap:2px;padding:6px 13px 7px 10px;background:var(--bg);border:var(--border);border-radius:var(--r-panel);box-shadow:var(--shadow)}
#hud .placename{display:flex;align-items:center;gap:6px;font:var(--place-font);color:var(--accent)}
#hud .placename .ico{--i:var(--place-icon);width:15px;height:15px}
#hud .placebox .state{font-size:11px;color:var(--muted);padding-left:21px}
#hud .spd{display:none}
#hud .status{display:flex;flex-direction:column;align-items:flex-end;gap:6px;background:none;border:0;padding:0;line-height:1.2;text-align:right}
#hud .chip{display:flex;align-items:center;gap:7px;padding:6px 12px 6px 10px;background:var(--bg);border:var(--border);border-radius:var(--r-pill);box-shadow:var(--shadow);font-size:12px;color:var(--ink)}
#hud .chip .cargo,#hud .chip #nestcount{margin:0;font-size:12px;line-height:1.2;color:inherit}
#hud .chip.c-claw{color:var(--accent)}
#hud .actions{display:grid;grid-template-columns:repeat(2,60px);grid-template-rows:60px 66px;column-gap:14px;row-gap:22px;align-items:center;justify-items:center;margin:0 2px 16px 0}
#hud .act{position:relative;width:54px;height:54px;padding:0;font-size:0;color:var(--ink);background:var(--btn-bg);border:var(--btn-border);border-radius:50%;box-shadow:var(--btn-shadow);display:grid;place-items:center}
#hud .act span{display:none}
#hud .act::before{content:'';width:23px;height:23px;background:currentColor;-webkit-mask:var(--i) center/contain no-repeat;mask:var(--i) center/contain no-repeat}
#hud .act::after{content:attr(data-label);position:absolute;top:calc(100% + 5px);left:50%;transform:translateX(-50%);white-space:nowrap;font:var(--label-font);letter-spacing:var(--label-ls);color:var(--label);text-shadow:0 1px 4px #000d,0 0 2px #000a;text-transform:uppercase}
#hud .actions #flap::after,#hud .actions #grab::after{content:attr(data-mode)}
#hud .actions #call{grid-column:1;grid-row:1;--i:${I.call}}
#hud .actions #grab{grid-column:2;grid-row:1;align-self:center;--i:${I.claw}}
#hud .actions #grab[data-mode=ABLEGEN]{--i:${I.drop}}
#hud .actions #land{grid-column:1;grid-row:2;--i:${I.land}}
#hud .actions #flap{grid-column:2;grid-row:2;width:66px;height:66px;align-self:center;justify-self:center;--i:${I.wing};background:var(--btn-bg)}
#hud .actions #flap[data-mode=ABHEBEN]{--i:${I.up}}
#hud .actions #flap::before{width:30px;height:30px}
#hud .act:active,#hud .act.on,#hud .actions #flap.on{background:var(--btn-active);border-color:var(--accent);color:var(--accent-ink)}
#hud .actions #grab.ready{background:var(--ready-bg);color:var(--ready-ink);border-color:var(--ready-border);box-shadow:var(--ready-shadow)}
#hud .pad{width:112px;height:112px;margin:0 0 6px 2px;border:var(--pad-border);background:var(--pad-bg);box-shadow:var(--pad-shadow)}
#hud .pad:before,#hud .pad:after{background:var(--pad-cross)}
#hud #knob{width:46px;height:46px;border:var(--knob-border);background:var(--knob-bg);box-shadow:var(--knob-shadow)}
#hud .hint{bottom:14px;max-width:44%;padding:7px 16px 8px;background:var(--bg);border:var(--border);border-radius:var(--r-panel);box-shadow:var(--shadow);font-size:11px;color:var(--muted);text-shadow:none;line-height:1.45}
#hud .hint strong{font:var(--hint-title-font);color:var(--accent);margin-bottom:1px}
#hud #toast{top:20%;display:flex;align-items:center;gap:14px;white-space:nowrap;font:var(--toast-font);color:var(--toast-color);text-shadow:var(--toast-shadow);letter-spacing:var(--toast-ls)}
#hud #toast::before,#hud #toast::after{content:'';width:48px;height:1px;background:linear-gradient(90deg,transparent,var(--toast-line))}
#hud #toast::after{background:linear-gradient(90deg,var(--toast-line),transparent)}
#intro .panel{background:var(--bg-strong);border:var(--border);border-radius:var(--r-panel);box-shadow:var(--shadow)}
#intro .panel h1{font-family:var(--title-font);color:var(--accent)}
#intro .panel button{background:var(--cta-bg);color:var(--cta-ink);border-radius:var(--r-cta)}
#hudswitch{position:absolute;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:20;display:flex;gap:3px;padding:3px;background:#000a;border:1px solid #fff3;border-radius:999px;font:11px system-ui,sans-serif}
#hudswitch button{border:0;border-radius:999px;padding:6px 11px;background:transparent;color:#ddd;font:inherit;cursor:pointer}
#hudswitch button.on{background:#ffd98f;color:#222;font-weight:600}
body.shot #hudswitch{display:none}

/* ----- A: Klar (ruhig, modern, wenig Schmuck) ----- */
body.hud-a{--hud-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--title-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--place-icon:${I.pin};
--bg:rgba(10,17,28,.5);--bg-strong:rgba(10,17,28,.9);--bg-active:rgba(255,255,255,.16);--item-bg:rgba(255,255,255,.06);
--border:1px solid rgba(255,255,255,.15);--border-soft:1px solid rgba(255,255,255,.08);--shadow:0 4px 18px rgba(0,0,0,.28);
--ink:#f3f1ec;--muted:#b9c3cc;--accent:#ffd68a;--accent-ink:#241c0e;--r-btn:13px;--r-panel:13px;--r-small:9px;--r-pill:999px;--r-cta:12px;
--place-font:600 14px/1.2 var(--hud-font);
--btn-bg:rgba(10,17,28,.5);--btn-border:1.5px solid rgba(255,255,255,.3);--btn-shadow:0 4px 14px rgba(0,0,0,.3);--btn-active:#ffd68a;
--ready-bg:#ffd68a;--ready-ink:#241c0e;--ready-border:#fff1cc;--ready-shadow:0 0 0 4px rgba(255,214,138,.22),0 0 22px rgba(255,214,138,.5);
--label-font:600 9px/1 var(--hud-font);--label-ls:1.3px;--label:#eef2f5;
--pad-border:1.5px solid rgba(255,255,255,.24);--pad-bg:radial-gradient(circle,rgba(10,17,28,.12),rgba(10,17,28,.45));--pad-shadow:none;--pad-cross:rgba(255,255,255,.1);
--knob-border:1.5px solid rgba(255,255,255,.6);--knob-bg:rgba(255,255,255,.2);--knob-shadow:0 2px 10px rgba(0,0,0,.35);
--hint-title-font:600 13px/1.3 var(--hud-font);
--toast-font:500 16px/1 var(--hud-font);--toast-color:#fff6e4;--toast-shadow:0 2px 14px rgba(0,0,0,.75);--toast-ls:6px;--toast-line:rgba(255,246,228,.7);
--cta-bg:#ffd68a;--cta-ink:#241c0e}
body.hud-a #hud #toast{text-transform:uppercase}

/* ----- B: Maerchenbuch (Walnuss, Gold, Serifenschrift) ----- */
body.hud-b{--hud-font:Georgia,"Times New Roman",serif;--title-font:Georgia,"Times New Roman",serif;--place-icon:${I.star};
--bg:linear-gradient(180deg,rgba(45,31,20,.9),rgba(27,18,11,.9));--bg-strong:linear-gradient(180deg,#2e2117f7,#1b130cf7);--bg-active:linear-gradient(#5d4327,#3a2915);--item-bg:rgba(240,198,109,.07);
--border:1px solid #c9a35a;--border-soft:1px solid rgba(201,163,90,.35);--shadow:0 0 0 3px rgba(27,18,11,.7),0 0 0 4px rgba(201,163,90,.3),0 6px 18px rgba(0,0,0,.4);
--ink:#f4e6c6;--muted:#d2bf9a;--accent:#f0c66d;--accent-ink:#2a1d10;--r-btn:50%;--r-panel:5px;--r-small:3px;--r-pill:5px;--r-cta:4px;
--place-font:italic 15px/1.2 Georgia,serif;
--btn-bg:radial-gradient(circle at 50% 38%,#4d3621,#23170d 72%);--btn-border:2px solid #c9a35a;--btn-shadow:inset 0 0 0 3px #1c130c,inset 0 0 0 4px rgba(240,198,109,.35),0 4px 12px rgba(0,0,0,.5);--btn-active:radial-gradient(circle,#8a6430,#4a3218);
--ready-bg:radial-gradient(circle at 50% 38%,#9a7136,#4c3218 75%);--ready-ink:#ffe7ad;--ready-border:#ffd98a;--ready-shadow:inset 0 0 0 3px #2a1c0e,inset 0 0 0 4px #f0c66d,0 0 20px rgba(240,198,109,.6);
--label-font:bold 10px/1 Georgia,serif;--label-ls:1.6px;--label:#f6e8c8;
--pad-border:2px solid rgba(201,163,90,.8);--pad-bg:radial-gradient(circle,rgba(35,23,13,.2),rgba(35,23,13,.6));--pad-shadow:inset 0 0 0 5px rgba(27,18,11,.45),inset 0 0 0 6px rgba(201,163,90,.3);--pad-cross:rgba(240,198,109,.16);
--knob-border:2px solid #c9a35a;--knob-bg:radial-gradient(circle at 45% 40%,#6e4f2c,#2d1f12);--knob-shadow:0 3px 10px rgba(0,0,0,.5);
--hint-title-font:italic 15px/1.3 Georgia,serif;
--toast-font:italic 27px/1 Georgia,serif;--toast-color:#f8e2ae;--toast-shadow:0 2px 14px #000,0 0 22px rgba(240,198,109,.35);--toast-ls:.5px;--toast-line:#f0c66d;
--cta-bg:linear-gradient(#f2d08a,#c99a4b);--cta-ink:#2a1d10}
body.hud-b #hud .menu summary{border-width:2px}

/* ----- C: Mondlicht (Nachtblau, leuchtende Kanten) ----- */
body.hud-c{--hud-font:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--title-font:Georgia,"Times New Roman",serif;--place-icon:${I.moon};
--bg:linear-gradient(180deg,rgba(16,34,72,.62),rgba(8,18,44,.62));--bg-strong:linear-gradient(180deg,rgba(18,38,80,.96),rgba(8,18,44,.96));--bg-active:rgba(150,200,255,.24);--item-bg:rgba(150,200,255,.07);
--border:1px solid rgba(170,210,255,.4);--border-soft:1px solid rgba(170,210,255,.16);--shadow:0 0 14px rgba(120,170,255,.2),0 4px 16px rgba(0,0,0,.3);
--ink:#e8f0ff;--muted:#a9bddc;--accent:#d4e8ff;--accent-ink:#0b1a38;--r-btn:50%;--r-panel:16px;--r-small:10px;--r-pill:999px;--r-cta:999px;
--place-font:600 12px/1.2 var(--hud-font);
--btn-bg:radial-gradient(circle at 50% 32%,rgba(46,80,145,.72),rgba(8,18,44,.78));--btn-border:1.5px solid rgba(195,222,255,.7);--btn-shadow:0 0 12px rgba(140,190,255,.38),inset 0 0 10px rgba(140,190,255,.2);--btn-active:rgba(190,220,255,.4);
--ready-bg:radial-gradient(circle at 50% 35%,#fff3cf,#e9c46e 75%);--ready-ink:#3a2a08;--ready-border:#fff6dc;--ready-shadow:0 0 0 4px rgba(255,226,150,.2),0 0 26px rgba(255,220,140,.75);
--label-font:600 9px/1 var(--hud-font);--label-ls:1.7px;--label:#dce9ff;
--pad-border:1.5px solid rgba(195,222,255,.55);--pad-bg:radial-gradient(circle,rgba(46,80,145,.12),rgba(8,18,44,.5));--pad-shadow:0 0 16px rgba(140,190,255,.25),inset 0 0 18px rgba(140,190,255,.15);--pad-cross:rgba(195,222,255,.14);
--knob-border:1.5px solid rgba(225,238,255,.9);--knob-bg:radial-gradient(circle at 45% 40%,rgba(225,238,255,.6),rgba(120,160,230,.25));--knob-shadow:0 0 14px rgba(160,200,255,.6);
--hint-title-font:600 13px/1.3 var(--hud-font);
--toast-font:22px/1 Georgia,serif;--toast-color:#f4f8ff;--toast-shadow:0 0 18px rgba(150,200,255,.9),0 2px 10px rgba(0,0,0,.6);--toast-ls:1.5px;--toast-line:rgba(190,220,255,.85);
--cta-bg:linear-gradient(#eef5ff,#a9c8f0);--cta-ink:#0b1a38}
body.hud-c #hud .placename{text-transform:uppercase;letter-spacing:2px}
body.hud-c #hud .placename .ico{color:#fff1c4}
`;
rep('</style>', css + '</style>');

// ---------- variant switcher (A/B/C, remembered in the URL hash) ----------
rep('</body>', `<div id="hudswitch"><button data-v="a">A Klar</button><button data-v="b">B Märchenbuch</button><button data-v="c">C Mondlicht</button></div>
<script>(function(){var s=document.getElementById('hudswitch');function set(v){document.body.classList.remove('hud-a','hud-b','hud-c');document.body.classList.add('hud-'+v);for(var b of s.children)b.classList.toggle('on',b.dataset.v===v);history.replaceState(null,'','#'+v);}
s.onclick=function(e){if(e.target.dataset.v)set(e.target.dataset.v);};var h=location.hash.slice(1);set(/^[abc]$/.test(h)?h:'a');})();</script>
</body>`);
rep('<title>Wickwood — Night Flight</title>', '<title>Wickwood — HUD-Test</title>');
fs.writeFileSync(OUT, html);
console.log('written', OUT, html.length);
