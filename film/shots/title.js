// The last two shots: the title on the ridge, and the credit under the same star.
const q = new URL(import.meta.url).search;
const { framed, set, fit, maker, clamp, step, rough, noise, LAMPS } = await import("../title/build.js" + q);

export default (k) => {
  const { T, ease, mix } = k, M = maker(T);
  // The ridge stands in the air over the lake, so the real mountains lie behind it at the height we like.
  const O = [-900, 330, -2119], MM = 32, FAR = 419, LOW = -62;

  // ---- Letters -------------------------------------------------------------------------------
  const WORD = fit("w800", "NORTHSTAR", 327, 0.27, { TA: -0.1, AR: -0.02, RT: -0.03, ST: -0.02, TH: -0.02 }), N = WORD.length, HIGH = WORD.high, BASE = 2.6;
  const LINE = set("w700", "AN OPEN-WORLD EXPERIENCE", 7.4, 0.36, {}, 0.72), LINE_AT = [-31.5, 64];
  /** The lamps catch from the middle outwards: the letter under the star first. Seconds. */
  const START = WORD.map((_, i) => 0.03 + Math.abs(i - 4) * 0.1), START_LINE = 0.56;
  /** A big lamp: it flashes up in two frames, overshoots, and settles. */
  const strike = (t, a) => { const s = t - a; return s <= 0 ? 0 : step(0, 0.075, s) * (1 + 0.42 * Math.exp(-s * 9)); };
  const lights = { lampX: { value: WORD.map((l) => l.mid) }, lampW: { value: WORD.map((l) => (l.b - l.a) / 2) }, lampOn: { value: WORD.map(() => 0) }, lineOn: { value: 0 }, lampHue: { value: new T.Color("#ffc27a") } };
  const setLights = (t) => { START.forEach((a, i) => (lights.lampOn.value[i] = strike(t, a))); lights.lineOn.value = step(START_LINE, START_LINE + 0.2, t); };

  const letters = (kind) => {
    const u = { ...lights, high: { value: kind === "word" ? HIGH : LINE.high }, foot: { value: kind === "word" ? BASE : LINE_AT[0] }, front: { value: kind === "word" ? 0 : LINE_AT[1] } };
    for (const n of ["inkInk", "inkShade", "inkSun", "inkToSun", "inkNoise", "inkHaze"]) u[n] = { value: null };
    const m = new T.ShaderMaterial({
      uniforms: u, defines: kind === "word" ? { WORD: "" } : {},
      vertexShader: "attribute float who;varying vec3 here,N;varying float me;void main(){here=position;N=normal;me=who;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: LAMPS(N) + /* glsl */ `
        varying vec3 N;varying float me;uniform float high,foot,front;uniform vec3 inkInk,inkShade,inkSun,inkToSun;uniform sampler2D inkNoise;
        // One flood lamp on the ground, aimed at two thirds of the height.
        float flood(vec3 at,vec3 n){vec3 d=at-here;float r=length(d);d/=r;vec3 aim=normalize(vec3(0.,.62*high+foot,front)-vec3(0.,at.y,at.z));return pow(max(dot(-d,aim),0.),1.5)*max(dot(n,d),0.)*pow(11./r,1.15);}
        void main(){
          vec3 n=normalize(N);float face=step(.95,n.z),rim=step(.3,n.z)*(1.-face);
          vec3 paint=mix(vec3(.50,.028,.012),vec3(.93,.80,.55),face);
          float fray=texture2D(inkNoise,here.xy*.021+here.z*.03).a-.5;
          vec3 col=paint*(inkShade*.42+inkSun*.10*max(dot(n,inkToSun),0.));
          #ifdef WORD
          float e=0.;
          for(int i=0;i<${N};i++){ if(lampOn[i]<.001||abs(here.x-lampX[i])>70.)continue;
            float w=lampW[i]*.52;e+=lampOn[i]*(flood(vec3(lampX[i]-w,foot-3.,front+10.5),n)+flood(vec3(lampX[i]+w,foot-3.,front+10.5),n)); }
          float v=1.-exp(-e*2.35);
          v+=fray*.05*step(.02,v);
          float w_=clamp(fwidth(v)*.8,.006,.05);
          // Flat tones with a trace of the real falloff in between.
          float tone=mix(v,.34*smoothstep(.10-w_,.10+w_,v)+.24*smoothstep(.40-w_,.40+w_,v)+.22*smoothstep(.62-w_,.62+w_,v)+.20*smoothstep(.82-w_,.82+w_,v),.62);
          col+=paint*mix(vec3(1.,.66,.34),vec3(1.06,.93,.74),smoothstep(.15,.9,tone))*tone*(1.12+.16*smoothstep(.9,1.6,e));
          #else
          float v=lineOn*mix(1.,.62,clamp((here.y-foot)/high,0.,1.))*mix(.30,1.,face);
          col+=paint*vec3(1.,.80,.52)*v*.92;
          #endif
          col=mix(col,inkInk*.6,rim);
          gl_FragColor=vec4(col,2.*3.+.5);
        }`,
    });
    return m;
  };

  // ---- Land ----------------------------------------------------------------------------------
  const shelf = 30, drop = 56;
  /** The road comes over the shoulder on the right and ends beside the last letter. */
  const ROAD = [[236, -40], [230, -16], [220, 6], [204, 20], [178, 24], [140, 24]], way = k.drive(ROAD, (t) => t);
  const roadAt = (x, z) => { let best = 1e9; for (let s = 0; s <= way.long; s += 3) { const p = way.at(s); best = Math.min(best, Math.hypot(p[0] - x, p[1] - z)); } return best; };
  const raw = (x, z) => {
    // A summit: level under the letters, then it falls away to both sides in steps of rock.
    const wide = x > 0 ? 200 : 178, far = Math.max(0, Math.abs(x) - wide), jag = (rough(x * 0.045 + 60, 1.5) - 0.5) * 22 * step(0, 30, far), side = -far * 0.46 - 9 * step(4, 16, far) - 8 * step(52, 62, far) + jag;
    const big = rough(x * 0.022 + 11, z * 0.03 + 5) - 0.5, small = rough(x * 0.09 + 3, z * 0.09) - 0.5, gully = (rough(x * 0.055 + 31, 4) - 0.5) * 26;
    const edge = shelf + 3 + gully * 0.55, foot = drop + 4 + gully * 0.5;
    let y = side;
    if (z < -16) y += (z + 16) * 1.1;
    else if (z < edge) y += -0.05 * (z + 16) + small * 1.1;
    else if (z < foot) {
      // Two steps of rock, one behind the other.
      const f = (z - edge) / (foot - edge);
      y += -2.6 - 34 * (0.45 * step(0, 0.34, f) + 0.12 * f + 0.43 * step(0.52, 0.94, f)) + small * 4;
    } else y += -36.8 - 0.26 * (z - foot) + big * 9 * step(foot, foot + 60, z) + small * 2;
    return y;
  };
  const memo = new Map();
  const land = (x, z) => { const id = x.toFixed(2) + "," + z.toFixed(2); let y = memo.get(id); if (y === undefined) { y = raw(x, z); if (x > 130 && x < 290 && z < 50) { const d = roadAt(x, z); y = mix(-3.4 - 0.2 * Math.max(0, x - 206), y, step(6, 12, d)); } memo.set(id, y); } return y; };
  /** The game draws the land. The lamps only add their light to it. */
  const lit = (m, power = 1) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, lights);
      s.vertexShader = "varying vec3 here;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nhere=position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + LAMPS(N)).replace("#include <opaque_fragment>", `
        { float e=0.;vec3 nn=normalize(cross(dFdx(here),dFdy(here)));
          for(int i=0;i<${N};i++){vec3 d=vec3(lampX[i],${(BASE + 0.4).toFixed(2)},9.)-here;vec2 f=vec2(d.x/(lampW[i]*1.05+6.),d.z/(d.z<0.?24.:14.));float r2=dot(f,f)+pow(d.y/19.,2.);e+=lampOn[i]*exp(-r2*.9);}
          vec2 g=vec2(max(0.,abs(here.x)-${(LINE.wide / 2).toFixed(1)})/12.,(here.z-${LINE_AT[1].toFixed(1)}+6.)/20.);
          e+=.40*lineOn*exp(-dot(g,g)-pow((here.y-(${(LINE_AT[0] + 1).toFixed(1)}))/13.,2.));
          e+=(texture2D(inkNoise,here.xz*.05).a-.5)*.22*min(1.,e*4.);
          outgoingLight+=diffuseColor.rgb*vec3(1.35,.78,.36)*cutTone(e)*${power.toFixed(2)}; }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => "title-lit-" + power + q;
    return m;
  };
  const inked = (m, nature) => { m.userData.ink = nature; const d = (m.defines ??= {}); if (nature.true) d.INK_TRUE = ""; if (nature.line !== undefined) d.INK_LINE = nature.line.toFixed(1); if (nature.stroke !== undefined) d.INK_STROKE = nature.stroke.toFixed(3); return m; };
  function ridge() {
    const xs = [], zs = [];
    for (let x = -460; x <= 460; x += Math.abs(x) < 300 ? 3.5 : 8) xs.push(x);
    for (let z = -60; z <= 408; z += z < -20 ? 8 : z < 90 ? 2.6 : 8) zs.push(z);
    const P = [], H = [], S = [], W = xs.length, hue = (h) => new T.Color(h), rock = [hue("#4b4753"), hue("#3d3f4b"), hue("#57505a")], grass = [hue("#26342f"), hue("#2e3b33"), hue("#323a3c")];
    const Y = zs.map((z) => xs.map((x) => land(x, z)));
    const put = (i, j) => P.push(xs[i], Y[j][i], zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) {
      const flip = (i + j) % 2, tris = flip ? [[i, j, i, j + 1, i + 1, j], [i + 1, j, i, j + 1, i + 1, j + 1]] : [[i, j, i, j + 1, i + 1, j + 1], [i, j, i + 1, j + 1, i + 1, j]];
      for (const q of tris) {
        put(q[0], q[1]); put(q[2], q[3]); put(q[4], q[5]); const first = P.length - 9;
        const y = (Y[q[1]][q[0]] + Y[q[3]][q[2]] + Y[q[5]][q[4]]) / 3, x = xs[i], z = zs[j], steep = Math.abs(Y[j + 1][i] - Y[j][i]) / (zs[j + 1] - zs[j]) + Math.abs(Y[j][i + 1] - Y[j][i]) / (xs[i + 1] - xs[i]);
        const band = Math.floor((y + 3 * noise(x * 0.04, 9)) / 4.6), c = steep > (z > 95 ? 1.3 : 0.7) ? rock[((band % 3) + 3) % 3] : grass[Math.min(2, Math.floor(rough(x * 0.028, z * 0.028 + 40) * 3.6))];
        const u = new T.Vector3(P[first + 3] - P[first], P[first + 4] - P[first + 1], P[first + 5] - P[first + 2]), v = new T.Vector3(P[first + 6] - P[first], P[first + 7] - P[first + 1], P[first + 8] - P[first + 2]); u.cross(v).normalize();
        for (let n = 0; n < 3; n++) {
          H.push(c.r, c.g, c.b);
          // Rock is cut in facets, grass is soft.
          if (steep > (z > 95 ? 1.3 : 0.7)) S.push(u.x, u.y, u.z);
          else { const a = q[n * 2], b = q[n * 2 + 1], a0 = Math.max(0, a - 1), a1 = Math.min(W - 1, a + 1), b0 = Math.max(0, b - 1), b1 = Math.min(zs.length - 1, b + 1); v.set(-(Y[b][a1] - Y[b][a0]) / (xs[a1] - xs[a0]), 1, -(Y[b1][a] - Y[b0][a]) / (zs[b1] - zs[b0])).normalize(); S.push(v.x, v.y, v.z); }
        }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(H, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(S, 3));
    const o = new T.Group(); o.add(new T.Mesh(g, lit(inked(new T.MeshLambertMaterial({ vertexColors: true }), { true: true, line: 2, stroke: 0.8 }))));
    // The road: one strip of tar with pale edges.
    const R = [], I = [], C = [], half = 6.2, n = Math.round(way.long / 3);
    for (const [from, to, tone, up] of [[-half - 1.2, half + 1.2, "#7d776c", 0.35], [-half, half, "#3a3d49", 0.5]]) {
      const base = R.length / 3, c = new T.Color(tone);
      for (let i = 0; i <= n; i++) { const s = (way.long * i) / n, p = way.at(s), a = way.at(Math.max(0, s - 1)), b = way.at(Math.min(way.long, s + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, y = land(p[0], p[1]) + up; for (const w of [from, to]) { R.push(p[0] + nx * w, y, p[1] + nz * w); C.push(c.r, c.g, c.b); } if (i < n) { const v = base + i * 2; I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); } }
    }
    const r = new T.BufferGeometry(); r.setAttribute("position", new T.Float32BufferAttribute(R, 3)); r.setAttribute("color", new T.Float32BufferAttribute(C, 3)); r.setIndex(I); r.computeVertexNormals();
    o.add(new T.Mesh(r, lit(inked(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { true: true, line: 2, stroke: 0 }))));
    return o;
  }
  function pines() {
    const P = M.pack(), at = (x, z, h) => { const y = land(x, z) - 0.6, hue = noise(x, z) > 0.5 ? "#17292a" : "#1b3029", n = 6; P.add(new T.CylinderGeometry(h * 0.02, h * 0.03, h * 0.3, 5), new T.Matrix4().makeTranslation(x, y + h * 0.1, z), "#2a211e"); for (let i = 0; i < n; i++) { const f = i / n, r = h * 0.24 * (1 - f * 0.82), g = new T.ConeGeometry(r, h * 0.27, 9, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const s = 1 + 0.34 * (rnd2(x + j * 3.1 + i, z) - 0.5) * 2; p.setX(j, p.getX(j) * s); p.setZ(j, p.getZ(j) * s); p.setY(j, p.getY(j) - h * 0.02 * s); } g.computeVertexNormals(); P.add(g, new T.Matrix4().makeRotationY(i * 1.3 + x).setPosition(x, y + h * (0.24 + f * 0.7), z), hue); } };
    const rnd2 = (a, b) => { const s = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return s - Math.floor(s); };
    for (const [x, z, h] of [[-196, 2, 27], [-208, -8, 36], [-224, 6, 30], [-243, -4, 41], [-262, 8, 33], [-286, 2, 46], [-306, 12, 38], [252, 14, 30], [268, 2, 40], [286, 12, 33], [304, 4, 46], [-158, 74, 19], [-176, 84, 27], [-198, 74, 33], [-222, 88, 30], [-246, 80, 38], [156, 76, 20], [172, 86, 29], [290, 84, 40], [310, 96, 46], [-226, 188, 40], [-250, 205, 52], [-204, 214, 34], [-272, 190, 44]]) at(x, z, h);
    return new T.Mesh(P.done(), lit(inked(new T.MeshLambertMaterial({ vertexColors: true }), { true: true, line: 2, stroke: 0.4 }), 0.8));
  }
  function steel() {
    const P = M.pack(), hue = "#3a3f47", L = WORD[0].a - 3, R = WORD[N - 1].b + 3, back = -15.2, top = BASE + HIGH * 0.9;
    // Two rails the letters stand on, and a gantry behind them.
    for (const z of [-1.6, -11.8]) M.bar(P, [L, BASE - 0.7, z], [R, BASE - 0.7, z], 1.3, "#2a2e35");
    for (const y of [0.14, 0.5, 0.86]) M.bar(P, [L, BASE + HIGH * y, back], [R, BASE + HIGH * y, back], 0.62, hue);
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const x = L + ((R - L) * i) / n, g = land(x, -4) - 1, tall = 0;
      M.bar(P, [x, land(x, back) - 2, back], [x, top + tall, back], 0.62, hue);
      M.bar(P, [x, g, -1.4], [x, BASE - 0.7, -1.4], 0.8, "#2a2e35");
      M.bar(P, [x, land(x, -24) - 3, -26], [x, BASE + HIGH * 0.6, back], 0.5, "#2a2e35");
      if (i < n) { const x2 = L + ((R - L) * (i + 1)) / n, f = i % 2; M.bar(P, [x, BASE + HIGH * (f ? 0.14 : 0.5), back], [x2, BASE + HIGH * (f ? 0.5 : 0.14), back], 0.4, hue); M.bar(P, [x, BASE + HIGH * (f ? 0.86 : 0.5), back], [x2, BASE + HIGH * (f ? 0.5 : 0.86), back], 0.4, hue); }
    }
    // The lower line stands on one beam with short legs.
    const w = LINE.wide / 2 + 4, y = LINE_AT[0], z = LINE_AT[1];
    M.bar(P, [-w, y - 0.8, z - 0.8], [w, y - 0.8, z - 0.8], 1.1, "#2a2e35");
    for (let i = 0; i <= 12; i++) { const x = -w + 1 + ((2 * w - 2) * i) / 12; M.bar(P, [x, land(x, z) - 1.5, z - 0.8], [x, y - 0.8, z - 0.8], 0.6, "#2a2e35"); }
    return new T.Mesh(P.done(), lit(inked(new T.MeshLambertMaterial({ vertexColors: true }), { true: true, line: 1, stroke: 0 }), 0.9));
  }
  /** The big lamps at the feet, seen from behind, with light round their rims. */
  function lamps() {
    const P = M.pack(), G = M.pack();
    WORD.forEach((l, i) => { for (const s of [-1, 1]) { const x = l.mid + s * (l.b - l.a) * 0.26, z = 11.5, y = land(x, z) + 2.1, tip = new T.Matrix4().makeRotationX(0.95).setPosition(x, y, z); P.add(new T.BoxGeometry(3.4, 2.4, 1.7), tip, "#20242b", i); M.bar(P, [x - 2, y - 2.6, z], [x - 2, y + 0.4, z], 0.35, "#20242b", i); M.bar(P, [x + 2, y - 2.6, z], [x + 2, y + 0.4, z], 0.35, "#20242b", i); G.add(new T.BoxGeometry(3.7, 2.7, 0.5), new T.Matrix4().makeRotationX(0.95).setPosition(x, y + 0.72, z - 1.02), "#ffffff", i); } });
    const u = { ...lights }, glow = new T.ShaderMaterial({ uniforms: u, vertexShader: "attribute float who;varying float me;varying vec3 here;void main(){me=who;here=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: LAMPS(N) + "varying float me;void main(){float o=lampOn[int(me+.5)];gl_FragColor=vec4(mix(vec3(.03,.035,.05),vec3(1.,.90,.66),min(1.,o)),.5);}" });
    const o = new T.Group(); o.add(new T.Mesh(P.done(), lit(inked(new T.MeshLambertMaterial({ vertexColors: true }), { true: true, line: 2, stroke: 0 }), 0.6)), new T.Mesh(G.done(), glow)); return o;
  }
  /** Warm air behind the word: the light of the lamps on the night mist. */
  function air() {
    const u = { ...lights }, m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: "varying vec3 here;void main(){here=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: LAMPS(N) + `void main(){float e=0.;for(int i=0;i<${N};i++){float d=(here.x-lampX[i])/34.;e+=lampOn[i]*exp(-d*d);}float y=here.y/${HIGH.toFixed(1)};float v=e*.055*smoothstep(-.5,.1,y)*exp(-max(y,0.)*max(y,0.)*.9);gl_FragColor=vec4(vec3(1.,.55,.24)*v,1.);}` });
    const o = new T.Mesh(new T.PlaneGeometry(560, 130), m); o.position.set(0, 0, 0); o.geometry.translate(0, 40, -34); o.renderOrder = 1100; o.frustumCulled = false; return o;
  }
  const sign = () => {
    const o = new T.Group(); o.position.set(...O);
    const word = new T.Mesh(M.solid(WORD, { deep: 13, rim: 0.46, y: BASE }), letters("word")), line = new T.Mesh(M.solid(LINE, { deep: 1.5, rim: 0.2, y: LINE_AT[0], z: LINE_AT[1] }), letters("line"));
    o.add(ridge(), pines(), steel(), lamps(), word, line, air());
    o.traverse((m) => { m.frustumCulled = false; });
    return o;
  };
  /** The car climbs the last yards and rolls to a stop at the foot of the last letter. */
  const run = (t) => way.long - 57 + 26 * k.easeOut(t, -1.6, 2.3), ride = k.drive(ROAD, run), car = { y: 0 };
  const yellow = { kind: "car", id: "cm1", lights: 1,
    ride(t) {
      // The game would set the car on the ground of the plan. Undo that and set it on the ridge.
      const r = ride(t), x = r.x, z = r.z, s = Math.sin(r.yaw), c = Math.cos(r.yaw), X = x + O[0], Z = z + O[2], G = k.ground, f = (a) => land(x - a * s, z - a * c), y = (f(3) + f(-3)) / 2 + 0.55;
      car.y = O[1] + y - G(X, Z);
      return { ...r, x: X, z: Z, pitch: r.pitch + Math.atan2(f(3) - f(-3), 6) - Math.atan2(G(X - 3 * s, Z - 3 * c) - G(X + 3 * s, Z + 3 * c), 6), roll: r.roll - Math.atan2(G(X + 1.6 * c, Z - 1.6 * s) - G(X - 1.6 * c, Z + 1.6 * s), 3.2) };
    },
    get lift() { return car.y; } };
  /** The beam of its headlamps in the night air. */
  const headlights = { kind: "object", make: () => {
    const g = new T.ConeGeometry(4.6, 30, 24, 1, true); g.translate(0, -15, 0); g.rotateX(Math.PI / 2); // from the lamp towards -z
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying float far;varying vec3 n,w;void main(){far=-position.z/30.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;w=p.xyz;gl_Position=projectionMatrix*p;}", fragmentShader: "varying float far;varying vec3 n,w;void main(){float edge=abs(dot(normalize(n),normalize(w)));gl_FragColor=vec4(vec3(1.,.78,.44)*.34*edge*edge*pow(1.-far,1.6)*smoothstep(0.,.03,far),1.);}" }));
    m.renderOrder = 1101; m.frustumCulled = false; return m;
  }, every: (o, t) => { const r = ride(t), s = Math.sin(r.yaw), c = Math.cos(r.yaw); o.position.set(O[0] + r.x - s * 4.6, O[1] + land(r.x, r.z) + 2, O[2] + r.z - c * 4.6); o.rotation.set(-0.02, r.yaw, 0, "YXZ"); } };
  const eye = (t) => { const e = t / 2.5; return [O[0], O[1] + LOW + 3.2 * e, O[2] + FAR + 9 - 18 * e]; };
  const night = { hour: 20.2, bend: 0, heart: [-900, -1500], clock: 400, without: ["crowds", "street", "kites", "match", "motes", "loose", "post", "dressing", "bus", "ports"] };

  const LAND = 0.38, SKY = 0.9;
  // ---- The credit ----------------------------------------------------------------------------
  /** Letters that only the star shines on. Its light runs outwards from the star, crosses the name from the middle to both ends, and stays. */
  const star = { reach: { value: 0 }, flash: { value: 0 }, dim: { value: 1 } };
  const starlit = (strength) => { const u = { ...star, strength: { value: strength } }; for (const n of ["inkNoise", "inkTop"]) u[n] = { value: null };
    return new T.ShaderMaterial({ uniforms: u,
      vertexShader: "varying vec3 N,here;varying vec2 seen;void main(){here=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);seen=gl_Position.xy/gl_Position.w;}",
      fragmentShader: `varying vec3 N,here;varying vec2 seen;uniform float reach,flash,dim,strength;uniform sampler2D inkNoise;uniform vec3 inkTop;
        void main(){
          vec2 to=(vec2(0.,.6)-seen)*vec2(2.39,1.);float d=length(to);vec3 n=normalize(N);
          float face=step(.95,n.z),rim=step(.3,n.z)*(1.-face),w=fwidth(d)*.8+.004,fray=(texture2D(inkNoise,here.xy*.03).a-.5)*.05;
          float near=mix(.84,1.,1.-smoothstep(.62,1.75,d+fray)),flat_=.85+.05*(1.-smoothstep(1.34-w,1.34+w,d+fray))+.05*(1.-smoothstep(1.06-w,1.06+w,d+fray))+.05*(1.-smoothstep(.80-w,.80+w,d+fray));
          float on=1.-smoothstep(reach-.34,reach,d),front=on*smoothstep(reach-.75,reach-.2,d)*flash;
          // The slanted rim catches the light where it looks up at the star.
          float up=max(dot(normalize(vec3(to,.35)),n),0.);
          float v=mix(near,flat_,.5)*(face*.94+rim*(.10+1.15*pow(up,1.6))+(1.-face-rim)*.10*up);
          vec3 hue=mix(vec3(.62,.74,1.),vec3(1.,.955,.83),smoothstep(.70,.96,mix(near,flat_,.5)));
          vec3 col=inkTop*.55*(1.-on)+hue*v*strength*on*(1.+.5*front);
          gl_FragColor=vec4(col*dim,.5);
        }` });
  };
  const NAME_WIDE = 0.59, DEEP = 300, unit = (2 * 18 * DEEP) / MM; // width of the picture at that distance
  const NAME = fit("w600", "MUTASIM UR REHMAN", unit * NAME_WIDE, 0.2, { UT: -0.03, TA: -0.09, UR: 0 }, 0.62), BY = set("w600", "A GAME BY", NAME.high * 0.56, 0.5, {}, 0.95);
  const credit = () => {
    const o = new T.Group(), a = new T.Mesh(M.solid(NAME, { deep: 1.2, rim: 0.2 }), starlit(1)), b = new T.Mesh(M.solid(BY, { deep: 0.5, rim: 0.08, y: NAME.high * 1.98 }), starlit(0.9));
    o.add(a, b); o.traverse((m) => { m.frustumCulled = false; }); return o;
  };
  const pitch = Math.atan(framed([0, 0, 0], MM).at[1] / 100);
  /** Stands square to the lens, `down` picture heights below the upper edge. */
  const hang = (o, e, down) => { const up = (0.5 - down) * (unit / 2.39), c = Math.cos(pitch), s = Math.sin(pitch); o.position.set(e[0], e[1] + DEEP * s + up * c, e[2] - DEEP * c + up * s); o.rotation.x = pitch; };
  const creditEye = (t) => eye(2.5 + t);
  /** The star flares once with the name. Every shot shares the star, so it is only made bigger while this picture is drawn, and put back at once. */
  const flare = { guide: null, now: 1, before: 1 };
  const flash = () => {
    const o = new T.Group(), g = new T.PlaneGeometry(0.01, 0.01), m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    for (const [order, when, act] of [[-10, "onBeforeRender", () => { if (flare.guide) { flare.before = flare.guide.w; flare.guide.w = flare.now; } }], [1200, "onAfterRender", () => { if (flare.guide) flare.guide.w = flare.before; }]]) { const q = new T.Mesh(g, m); q.renderOrder = order; q.frustumCulled = false; q[when] = act; o.add(q); }
    return o;
  };
  /** Night closes round the name: the land sinks to a silhouette, the sky to almost black, and the star flares once. */
  const dark = (t, { scene, uniforms: u }) => {
    const k_ = 1 - Math.pow(1 - clamp((t + 0.05) / 1.5), 2.6), land_ = mix(LAND, 0.085, k_), sky = mix(SKY, 0.36, k_);
    for (const n of ["inkSun", "inkShade", "inkGlow", "inkBounce"]) u[n].value.multiplyScalar(land_);
    for (const n of ["inkTop", "inkMid", "inkLow", "inkHaze"]) u[n].value.multiplyScalar(sky);
    flare.guide = u.inkGuide.value; flare.now = 1 + 0.45 * Math.exp(-Math.pow((t - 0.42) / 0.3, 2));
    clouds(scene, u, 0.9, sky);
  };
  const setStar = (t) => { star.reach.value = 0.35 + 2.3 * k.ease(t, -0.12, 0.56); star.flash.value = 1 - step(0.3, 1.1, t); };
  /** Three faint stars stand so close to the letters that they read as full stops. A patch of bare sky, far behind the mountains, covers each. */
  const patches = (spots) => {
    const u = {}; for (const n of ["inkLow", "inkMid", "inkTop"]) u[n] = { value: null };
    const m = new T.ShaderMaterial({ uniforms: u, vertexShader: "varying vec3 ray;void main(){vec4 w=modelMatrix*vec4(position,1.);ray=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: "varying vec3 ray;uniform vec3 inkLow,inkMid,inkTop;void main(){float h=normalize(ray).y;gl_FragColor=vec4(mix(mix(inkLow,inkMid,smoothstep(-.02,.17,h)),inkTop,smoothstep(.10,.74,h)),1.);}" });
    const o = new T.Group(), g = new T.CircleGeometry(1, 20), px = (5000 * 36) / MM / 1920;
    for (const [x, y, size] of spots) { const q = new T.Mesh(g, m); q.position.set((x - 960) * px, (402 - y) * px, -5000); q.scale.setScalar(size * px); q.frustumCulled = false; o.add(q); }
    o.rotation.x = pitch; const all = new T.Group(); all.add(o); return all;
  };
  /** The sky keeps the colour of its clouds to itself, so ask the dome for it. */
  let dome = null;
  const clouds = (scene, u, much, by) => { if (!dome?.parent) scene.traverse((o) => { if (o.renderOrder === 1000 && o.material?.uniforms?.cloudShade) dome = o; }); if (dome) for (const n of ["cloud", "cloudShade"]) dome.material.uniforms[n].value.multiplyScalar(by).lerp(u.inkMid.value, much); };
  const creditShot = (id) => ({ id, length: 2.5, ...night, hour: (t) => 20.2 + 1.2 * step(-0.1, 1.5, t), near: 4,
    camera: (t) => framed(creditEye(t), MM, { focus: DEEP, iris: 0.1 }),
    cast: [{ kind: "object", make: credit, every: (o, t) => { setStar(t); const g = 1 + 0.012 * t; hang(o, creditEye(t), 0.6); o.scale.set(g, g, 1); } },
      { kind: "object", make: () => patches([[1021, 348, 7], [865, 438, 7], [966, 473, 6], [970, 490, 6]]), every: (o, t) => o.position.set(...creditEye(t)) }, { kind: "object", make: flash }],
    every: dark, grade: (t) => ({ halo: 0.13, corners: 0.3, fade: 1 - step(2.18, 2.46, t) }), });
  return [
    creditShot("credit"),
    { id: "title", length: 2.5, ...night, near: 4,
      camera: (t) => framed(eye(t), MM, { focus: FAR, iris: 0.16 }),
      cast: [{ kind: "object", make: sign, every: (o, t) => setLights(t) }, yellow, headlights, { kind: "object", make: () => patches([[792, 458, 8]]), every: (o, t) => o.position.set(...eye(t)) }],
      every: (t, { scene, uniforms: u }) => {
        // The lamps set the exposure, so the land and the sky stand a little darker. The credit starts from the same values.
        for (const n of ["inkSun", "inkShade", "inkGlow", "inkBounce"]) u[n].value.multiplyScalar(LAND);
        for (const n of ["inkTop", "inkMid", "inkLow", "inkHaze"]) u[n].value.multiplyScalar(SKY);
        clouds(scene, u, 0.6, SKY);
        // The lamp by the last letter lights the car too.
        u.inkBeamAt.value[1].set(O[0] + 182, O[1] + 12, O[2] + 38, 46); u.inkBeamTo.value[1].set(0, -1, 0, -2); const p = 3.4 * lights.lampOn.value[8]; u.inkBeamHue.value[1].set(p, p * 0.72, p * 0.42); },
      grade: { halo: 0.27, corners: 0.24 } },
  ];
};
