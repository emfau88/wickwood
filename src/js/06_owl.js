    // -----------------------------------------------------------------------------
    // 06 / OWL FACTORY — model & joint meshes
    // -----------------------------------------------------------------------------
    function createOwl() {
        const body = new Mesh(), head = new Mesh(), tail = new Mesh(), wingParts = [], feet=[];body.smoothEll=head.smoothEll=true;
        const plum = C('8c6a4f'), light = C('dcc096'), dark = C('4f392f'), cream = C('f0e0bd'), gold = C('f2a93b');
        ell(body, [0, 0, .08], [.48, .46, .78], plum, 0, 18, 10, .035);
        ell(body, [0, -.17, -.18], [.39, .38, .55], light, 0, 16, 8, .03);
        for (let i = 0; i < 14; i++) {
            let a = R(-1, 1), z = R(-.12, .66);
            ell(body, [a * .38, .24 + (.1 * (1 - Math.abs(a))), z], [.15, .065, .25], shade(plum, R(.7, 1.05)), 0, 7, 4);
        }
        for (let i of [-1,1]) {let m=new Mesh();tube(m,[[0,0,0],[i*.01,-.10,.22]],[.08,.055],gold,6);for(let j=-1;j<=1;j++)tube(m,[[i*.01,-.10,.22],[i*.01+j*.055,-.16,.06],[i*.01+j*.07,-.14,.01]],[.038,.029,.008],gold,5);let bins=new Map();for(let k=0;k<m.a.length;k+=10){let v=m.a.slice(k,k+3);if(v[1]>-.09)continue;let key=Math.round(v[0]/.07)+","+Math.round(v[2]/.08);if(!bins.has(key)||bins.get(key)[1]>v[1])bins.set(key,v);}let samples=[...bins.values()];feet.push({side:i,mesh:m.build(),samples});}
        ell(head, [0, .04, 0], [.54, .48, .44], plum, 0, 18, 10, .025);
        for (let s of [-1, 1]) {
            ell(head, [s * .22, .035, -.31], [.29, .34, .15], light, 0, 16, 8);
            ell(head, [s * .22, .065, -.411], [.23, .245, .07], cream, 0, 14, 7);
            ell(head, [s * .22, .11, -.472], [.122, .132, .052], dark, 0, 14, 7);
            ell(head, [s * .22, .11, -.515], [.09, .10, .032], gold, .45, 14, 7);
            ell(head, [s * .22, .11, -.54], [.043, .065, .018], C('171923'), .3, 12, 6);
            ell(head, [s * .24, .145, -.554], [.022, .025, .008], C('fff7d9'), 1, 8, 4);
            head.tri([s * .22, .36, .06], [s * .48, .30, -.04], [s * .40, .65, .04], dark);
            head.tri([s * .22, .36, .06], [s * .40, .65, .04], [s * .25, .32, .2], plum);
            for (let i = 0; i < 4; i++) {
                let a = -.8 + i * .48;
                ell(head, [s * (.22 + .25 * Math.cos(a)), .03 + .29 * Math.sin(a), -.325], [.05, .08, .04], shade(plum, .82), 0, 6, 3);
            }
        }
        head.tri([-.095, -.05, -.46], [.095, -.05, -.46], [0, -.22, -.57], gold, .1);
        head.tri([-.095, -.05, -.46], [0, -.02, -.59], [0, -.22, -.57], shade(gold, .75));
        head.tri([.095, -.05, -.46], [0, -.22, -.57], [0, -.02, -.59], gold);
        function feather(m, a, b, w, col) { let d = norm(sub(b, a)), side = norm(cross([0, 1, 0], d)), p = add(a, mul(d, len(sub(b, a)) * .48)), q = add(a, mul(d, len(sub(b, a)) * .75)); let L = add(p, mul(side, w)), Rr = add(p, mul(side, -w)), L2 = add(q, mul(side, w * .64)), R2 = add(q, mul(side, -w * .64)), ridge = add(p, [0, .045, 0]); m.tri(a, L, ridge, col); m.tri(a, ridge, Rr, shade(col, .83)); m.tri(L, L2, ridge, col); m.tri(L2, b, ridge, shade(col, 1.06)); m.tri(ridge, b, R2, shade(col, .82)); m.tri(ridge, R2, Rr, shade(col, .87)); m.tri(L, b, L2, col); m.tri(Rr, R2, b, col); }
        // Contour feathers along the mantle. Subtle dark edges, preserved low-poly identity.
        for(let row=0;row<3;row++)for(let j=-2;j<=2;j++){let x=j*.145,z=-.19+row*.21,y=.435-.055*Math.abs(j)-row*.018;feather(body,[x,y,z],[x+j*.025,y-.07,z+.34],.095,shade(plum,.92+.045*((j+row+4)%3)));}
        for (let i = -3; i <= 3; i++)
            feather(tail, [i * .07, 0, .0], [i * .12, -.07, 1.0 - Math.abs(i) * .055], .085, shade(plum, .82 + Math.abs(i) * .07));
        for (let s of [-1, 1]) {
            let w = new Mesh(), tip = new Mesh();w.smoothEll=tip.smoothEll=true;
            ell(w, [s * .48, .0, -.04], [.7, .16, .41], plum, 0, 14, 6);
            for (let j = 0; j < 7; j++) {
                let x = s * (.12 + j * .15);
                feather(w, [x, .04, -.29 + (.04 * j)], [x + s * .2, -.045, .76 - j * .035], .125, shade(plum, .78 + j * .037));
                feather(w, [x, .095, -.25], [x + s * .12, .02, .28], .105, shade(light, .72 + j * .025));
            }
            ell(tip, [s * .4, .0, .01], [.55, .105, .27], plum, 0, 12, 5);
            for (let j = 0; j < 9; j++) {
                let a = j / 8;
                feather(tip, [s * (.08 + .5 * a), .02, -.18 + .15 * a], [s * (.23 + 1.12 * a), -.06, .80 - .51 * a], .115, shade(j % 3 === 0 ? dark : plum, .92 + a * .18));
                feather(tip, [s * (.07 + .45 * a), .06, -.18], [s * (.28 + .47 * a), .02, .24], .075, shade(light, .77));
            }
            wingParts.push({ s, inner: w.build(), outer: tip.build() });
        }
        const lids=new Mesh();lids.smoothEll=true;for(let s of [-1,1])ell(lids,[s*.22,.11,-.541],[.123,.133,.037],plum,0,14,7);return { body, head, tail, wingParts,lids,feet };
    }
    const { body, head, tail, wingParts,lids,feet } = createOwl();/*@MARK ww:owl1 seed*/
