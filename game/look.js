// The comic book look: ink lines, two-tone light with print dots at the edge, flat painted sky and water, and the small
// models that get placed around the world. Colors (L) come from the level. No game rules here.
globalThis.makeLook = (rnd, L) => {
  const T = THREE, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // clock drives everything that moves by itself. dot is the size of a print dot in real pixels.
  const clock = { value: 0 }, dot = { value: 5 }, SUN = new T.Vector3(-0.5, 0.2, -1).normalize();
  const vec = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`, rgb = h => vec([h >> 16 & 255, h >> 8 & 255, h & 255].map(x => x / 255)), AT = vec(SUN.toArray());

  // One soft noise picture, reused at different sizes. It tiles.
  const noise = (() => {
    const N = 256, data = new Uint8Array(N * N * 4), layer = freqs => {
      const out = new Float32Array(N * N); let total = 0;
      for (const [f, amp] of freqs) {
        const grid = Float32Array.from({ length: f * f }, rnd), at = (x, y) => grid[(y % f) * f + x % f]; total += amp;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
          out[y * N + x] += amp * ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t);
        }
      }
      return out.map(v => v / total);
    };
    [layer([[4, 1], [8, 0.5]]), layer([[8, 1], [16, 0.5]]), layer([[16, 1], [32, 0.5]])].forEach((l, c) => l.forEach((v, i) => { data[i * 4 + c] = clamp((v - 0.5) * 1.5 + 0.5, 0, 1) * 255; }));
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    const t = new T.DataTexture(data, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  // Distance melts into the same color the sky has at the horizon, warmer toward the sun
  const HAZE = `vec3 hazeTone(float s){return mix(${rgb(L.haze[0])},${rgb(L.haze[1])},pow(max(s,0.),5.)*.85);}float hazeAt(float d){return (1.-exp(-pow(d/${L.mist.toFixed(1)},1.45)))*.95;}`;
  // 0 at the middle of a print dot, 1 between dots
  const DOTS = 'uniform float dotSize;float inkDot(){vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/dotSize;return min(1.,length(fract(g)-.5)*1.5);}';
  Object.assign(T.ShaderChunk, {
    fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vHaze;\n#endif', fog_vertex: '#ifdef USE_FOG\nvHaze=mvPosition.xyz;\n#endif',
    fog_pars_fragment: `#ifdef USE_FOG\nvarying vec3 vHaze;uniform vec3 fogColor;\n${HAZE}\n#endif`,
    fog_fragment: `#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,hazeTone(dot(normalize(vHaze),normalize((viewMatrix*vec4(${AT},0.)).xyz))),hazeAt(length(vHaze)));\n#endif`
  });

  // Sky in three flat bands that trade places through dots, with scalloped clouds
  const SKY = `vec3 skyColor(vec3 n,float dots){float h=max(n.y,0.)+(dots-.5)*.07;vec3 c=mix(hazeTone(dot(n,${AT})),${rgb(L.sky[0])},smoothstep(.0,.13,n.y));
    c=mix(c,${rgb(L.sky[1])},smoothstep(.17,.23,h)*.5+smoothstep(.27,.33,h)*.5);return mix(c,${rgb(L.sky[2])},smoothstep(.45,.51,h)*.5+smoothstep(.62,.68,h)*.5);}`;
  const sky = new T.Mesh(new T.SphereGeometry(3000, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { noise: { value: noise }, clock, dotSize: dot },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform sampler2D noise;uniform float clock;${HAZE}${DOTS}${SKY}
      float puff(float x){float k=2.*fract(x)-1.;return sqrt(1.-k*k*.96);}
      void cloud(inout vec3 c,vec3 n,float a,float low,float tall,float turns,float row,float need){
        float u=a/6.28318*turns+clock*.0006,here=smoothstep(need,need+.22,textureLod(noise,vec2(u,row),0.).r);
        float bumps=max(puff(a*4.+row*7.),max(puff(a*7.+row*3.)*.86,puff(a*11.+.3)*.7)),top=low+here*tall*(.3+bumps*.7)-.004,y=n.y;
        if(here<=.01||y>top+.004||y<low)return;float edge=fwidth(y)*1.3;
        vec3 w=mix(${rgb(L.cloud[1])},${rgb(L.cloud[0])},smoothstep(-.01,.01,y-low-(top-low)*(.62-.2*bumps)+(inkDot()-.5)*.02));
        w=mix(w,hazeTone(dot(n,${AT})),(1.-smoothstep(low,low+tall*.7,y))*.75);
        c=mix(c,mix(w,${rgb(L.ink)},smoothstep(top-edge*2.2,top-edge,y)*.55),(1.-smoothstep(top-edge*.3,top+edge*.3,y))*smoothstep(low,low+tall*.1,y));}
      void main(){vec3 n=normalize(d);vec3 c=skyColor(n,inkDot());float s=dot(n,${AT}),a=atan(n.x,-n.z);
      if(s>.7){vec3 e=normalize(cross(${AT},vec3(0.,1.,0.)));float ray=atan(dot(n,cross(e,${AT})),dot(n,e));c=mix(c,${rgb(L.sun)},smoothstep(-.12,.12,sin(ray*11.+clock*.05)+(inkDot()-.5)*.25)*(1.-smoothstep(.03,.24,1.-s))*.22);}
      c=mix(c,${rgb(L.sun)},smoothstep(.985,.9853,s)*.35);c=mix(c,${rgb(L.sun)},smoothstep(.9945,.9948,s));
      cloud(c,n,a,.3,.13,3.,.13,.56);cloud(c,n,a,.03,.2,4.,.62,.42);
      gl_FragColor=vec4(c,1.);}` }));
  sky.renderOrder = -2;

  // Flat ridges on the horizon, each with an ink line along the top. They travel with the camera.
  const ridges = new T.Group();
  [[2700, 300, L.ridges[0], 3], [2400, 215, L.ridges[1], 8], [2100, 135, L.ridges[2], 5]].forEach(([r, tall, color, shift], k) => {
    const p = [], col = [], index = [], n = 220, own = new T.Color(color), low = new T.Color(L.haze[0]).lerp(own, 0.35), ink = new T.Color(L.ink).lerp(own, 0.62 - k * 0.12);
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, h = Math.max(12, tall * (0.5 + 0.28 * Math.sin(a * 5 + shift) + 0.2 * Math.sin(a * 11 + shift * 2) + 0.08 * Math.sin(a * 23 + shift))), x = Math.sin(a) * r, z = Math.cos(a) * r;
      p.push(x, -120, z, x, h, z, x, h, z, x, h + 7, z); for (const c of [low, own, ink, ink]) col.push(c.r, c.g, c.b);
      if (i) { const j = i * 4; index.push(j - 4, j - 3, j, j - 3, j + 1, j, j - 2, j - 1, j + 2, j - 1, j + 3, j + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(index);
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide, depthWrite: false })); o.frustumCulled = false; o.renderOrder = -1; ridges.add(o);
  });

  const SPIN = 'float turn=clock*2.2+instanceMatrix[3].z*.12;transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;';
  const wind = amount => `float gust=sin(clock*1.7+instanceMatrix[3].x*.13+instanceMatrix[3].z*.09)+.5*sin(clock*3.9+instanceMatrix[3].x);transformed.xz+=vec2(1.,.6)*gust*${amount.toFixed(3)}*max(transformed.y,0.);`;
  // Diamonds between the camera and the pilot let the pilot show through: a fine mesh of holes, which costs no blending or
  // sorting. Everywhere else they stay solid. world.js keeps pilotAt up to date.
  const pilotAt = { value: new T.Vector3(0, -1e4, 0) }, OVER = 'vec3 self=(viewMatrix*vec4(pilotAt,1.)).xyz,gem=(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float nearer=self.z/min(gem.z,-.1);vec2 off=abs(gem.xy*nearer-self.xy)/(vec2(.9,1.5)+.8*nearer);over=step(self.z-.5,gem.z)*(1.-smoothstep(.8,1.05,max(off.x,off.y)));';
  const HOLES = 'if(over*.62>fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;';
  const move = o => o.spin ? SPIN : o.wind ? wind(o.wind) : '';
  // Cloud shadows sliding over the land (drift: true): the same soft noise, big, with a dotted edge
  const DRIFT = `float under=smoothstep(.555,.6,texture2D(noise,(spot.xz+vec2(clock*5.,clock*2.2))*.0011+vec2(.31,.17)).r+(inkDot()-.5)*.03);diffuseColor.rgb*=mix(vec3(1.),${vec(L.shade.map(x => 1 - (1 - x) * 0.34))},under);`;
  // Comic light: a color is either in the sun or in tinted shade, and dots carry it across the edge.
  // shade: how dark the shade is for this material, 0 (none) to 1. extra: shader code run on the color first.
  const toon = ({ shade = 1, wind: w, spin, extra, dots = 1, clear, drift, ...o } = {}) => {
    const material = new T.MeshLambertMaterial(o), dark = vec(L.shade.map(x => 1 - (1 - x) * shade));
    material.onBeforeCompile = f => {
      Object.assign(f.uniforms, { clock, dotSize: dot, noise: { value: noise }, pilotAt });
      f.vertexShader = (clear ? 'uniform vec3 pilotAt;varying float over;' : '') + 'uniform float clock;varying vec3 spot;\n' + f.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nspot=position;${w || spin ? `\n#ifdef USE_INSTANCING\n${move({ wind: w, spin })}${clear ? OVER : ''}\n#endif` : ''}`);
      f.fragmentShader = `${clear ? 'varying float over;' : ''}varying vec3 spot;uniform sampler2D noise;uniform float clock;${DOTS}\n` + f.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (clear ? HOLES : '') + (extra || '') + (drift ? DRIFT : ''))
        .replace('#include <opaque_fragment>', `float lit=dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.01);
          lit+=(inkDot()-.5)*${(0.3 * dots).toFixed(2)}*(1.-smoothstep(50.,230.,length(vViewPosition)));
          outgoingLight=diffuseColor.rgb*mix(${dark},vec3(1.),smoothstep(.27,.33,lit))+totalEmissiveRadiance;\n#include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => [shade, w, spin, extra, dots, clear, drift].join(); return material;
  };

  // Ink lines: an inside-out copy pushed outward by a pen's width, so lines stay about as thick on screen near or far
  const outline = (pen, { wind: w, spin, most = 0.35, normals, clear } = {}) => new T.ShaderMaterial({
    side: T.BackSide, uniforms: { clock, pilotAt },
    vertexShader: `${normals ? '' : 'attribute vec3 out3;'}${clear ? 'uniform vec3 pilotAt;varying float over;' : ''}uniform float clock;varying vec3 vHaze;void main(){vec3 transformed=position,push=${normals ? 'normal' : 'out3'};
      #ifdef USE_INSTANCING
      ${move({ wind: w, spin })}${spin ? 'push.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*push.xz;' : ''}${clear ? OVER : ''}
      vec4 p=modelViewMatrix*instanceMatrix*vec4(transformed,1.);push=mat3(instanceMatrix)*push;float there=step(.001,length(instanceMatrix[0].xyz));
      #else
      vec4 p=modelViewMatrix*vec4(transformed,1.);float there=1.;
      #endif
      p.xyz+=normalize(normalMatrix*push+vec3(0.,0.,1e-5))*min(-p.z*${pen.toFixed(5)},${most.toFixed(3)})*there;vHaze=p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `${clear ? 'varying float over;' : ''}varying vec3 vHaze;${HAZE}void main(){${clear ? HOLES : ''}gl_FragColor=vec4(mix(${rgb(L.ink)},hazeTone(dot(normalize(vHaze),normalize((viewMatrix*vec4(${AT},0.)).xyz))),min(1.,hazeAt(length(vHaze))*1.5)),1.);}` });

  // Grass in two flat greens with crisp edges, like cut paper
  const ground = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `float big=texture2D(noise,spot.xz*.0045).r*.7+texture2D(noise,spot.xz*.016).g*.3;diffuseColor.rgb*=mix(${vec(L.patch)},vec3(1.),smoothstep(.495,.505,big));` });

  // River: a pale shelf, a deep middle, a few drifting light lines, and a foam edge
  const water = new T.ShaderMaterial({
    uniforms: { noise: { value: noise }, clock, dotSize: dot },
    vertexShader: 'attribute float deep;varying vec3 w;varying float d;void main(){d=deep;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 w;varying float d;uniform sampler2D noise;uniform float clock;${HAZE}${DOTS}${SKY}
      void main(){vec3 to=cameraPosition-w;float far=length(to);vec3 v=to/far;
      float slow=texture2D(noise,w.xz*vec2(.012,.02)+vec2(clock*.002,clock*.01)).r,wob=texture2D(noise,w.xz*vec2(.03,.05)+vec2(0.,clock*.02)).g;
      float deepness=d+(wob-.5)*.9+(inkDot()-.5)*.35*(1.-smoothstep(40.,160.,far));
      vec3 c=mix(${rgb(L.water[0])},${rgb(L.water[1])},smoothstep(.75,.85,deepness)*.55+smoothstep(1.55,1.65,deepness)*.45);
      c*=mix(.93,1.,smoothstep(.49,.51,slow));
      vec3 r=reflect(-v,vec3(0.,1.,0.));c=mix(c,skyColor(r,.5),.62*pow(1.-max(v.y,0.),4.));
      float t=texture2D(noise,w.xz*vec2(.02,.075)+vec2((wob-.5)*.05,clock*.012)).r,wide=max(fwidth(t)*.9,.004),show=smoothstep(.56,.6,texture2D(noise,w.xz*vec2(.017,.03)-vec2(0.,clock*.006)).g);
      c=mix(c,${rgb(L.water[2])},(1.-smoothstep(wide,wide*2.,abs(t-.5)))*show*.85*(1.-smoothstep(90.,420.,far)));
      float glint=dot(normalize(r.xz),vec2(-.4472,-.8944));if(glint>.95)c=mix(c,${rgb(L.sun)},smoothstep(0.,.02,t*.55+wob*.45-mix(.72,.5,smoothstep(.95,1.,glint))-.24*(1.-smoothstep(20.,85.,far)))*.85);
      float edge=d+(wob-.5)*.35+sin(clock*1.4+w.z*.2)*.06,line=max(fwidth(d)*.8,.02);
      c=mix(c,${rgb(L.water[2])},1.-smoothstep(.2,.2+line,edge));c=mix(c,${rgb(L.water[2])},(smoothstep(.4,.4+line,edge)-smoothstep(.46,.46+line,edge))*.7);
      gl_FragColor=vec4(mix(c,hazeTone(dot(-v,${AT})),hazeAt(far)),1.);}` });

  // Joins simple shapes into one model with painted-on colors. parts: [shape, color or color(x, y, z), x, y, z, rx, ry, rz]
  // out3 is the way out of each corner, shared by every face that meets there, so ink lines have no gaps.
  const C = new T.Color(), outward = g => {
    const p = g.attributes.position, n = g.attributes.normal, sum = {}, key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 500)).join(), out = [];
    for (let i = 0; i < p.count; i++) { const s = sum[key(i)] ||= new T.Vector3(), v = new T.Vector3().fromBufferAttribute(n, i); if (!s.list) s.list = []; if (!s.list.some(o => o.dot(v) > 0.99)) { s.list.push(v); s.add(v); } }
    for (let i = 0; i < p.count; i++) { const s = sum[key(i)], k = s.length() || 1; out.push(s.x / k, s.y / k, s.z / k); } return out;
  };
  const join = parts => {
    const p = [], n = [], col = [], out = [];
    for (const [shape, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
      const g = shape.index ? shape.toNonIndexed() : shape.clone(), a = g.attributes.position, raw = a.array.slice(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
      for (const v of a.array) p.push(v); for (const v of g.attributes.normal.array) n.push(v); for (const v of outward(g)) out.push(v);
      for (let i = 0; i < a.count; i++) { const c = typeof color === 'function' ? color(raw[i * 3], raw[i * 3 + 1], raw[i * 3 + 2], C) : C.set(color); col.push(c.r, c.g, c.b); }
    }
    const g = new T.BufferGeometry(); for (const [name, list] of [['position', p], ['normal', n], ['color', col], ['out3', out]]) g.setAttribute(name, new T.Float32BufferAttribute(list, 3)); return g;
  };
  // A rock: a ball with its corners pushed in and out
  const lump = (r, detail, rough, sy = 1) => { const g = new T.IcosahedronGeometry(r, detail), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + rough * Math.sin(x * 2.1 / r + y * 3.7 / r + 1) * Math.cos(z * 2.9 / r - y * 1.3 / r); a.setXYZ(i, x * k, y * k * sy, z * k); } g.computeVertexNormals(); return g; };
  // Leaves: round clumps lit as one big shape, so a tree has a single clean sunny side. balls: [radius, x, y, z, stretch]
  const leaves = (balls, detail) => {
    const mid = balls.reduce((s, b) => s + b[2], 0) / balls.length, low = Math.min(...balls.map(b => b[2] - b[0])), high = Math.max(...balls.map(b => b[2] + b[0] * (b[4] || 1)));
    return balls.map(([r, x, y, z, tall = 1], k) => {
      const g = new T.IcosahedronGeometry(r, k ? Math.min(detail, 1) : detail), a = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), big = new T.Vector3();
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); a.setY(i, a.getY(i) * tall); big.set(a.getX(i) + x, (a.getY(i) + y - mid) / tall, a.getZ(i) + z).normalize(); v.lerp(big, 0.55).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
      return [g, (_, yy, __, c) => c.setScalar(0.9 + 0.14 * clamp((yy + y - low) / (high - low), 0, 1)), x, y, z];
    });
  };
  const trunk = (r, h, sides) => [new T.CylinderGeometry(r * 0.6, r, h, sides, 1, true), L.bark, 0, h / 2 - 0.1, 0], cone = (r, h, y, sides, light) => [new T.ConeGeometry(r, h, sides, 1), (_, yy, __, c) => c.setScalar(light - 0.08 + 0.1 * (yy / h + 0.5)), 0, y, 0];
  // Each tree twice: full up close, and simple from further off. White leaves take the color of each copy.
  const trees = [
    [join([trunk(0.42, 4, 7), ...leaves([[2.5, 0, 5.3, 0], [1.75, 1.75, 4.5, 0.6], [1.65, -1.7, 4.7, -0.3], [1.6, 0.4, 7, 0.2], [1.4, 0.2, 4.4, -1.7]], 2)]), join([trunk(0.42, 3.4, 3), ...leaves([[2.9, 0, 5.4, 0, 1.08]], 1)])],
    [join([trunk(0.34, 2, 6), cone(2.3, 3.4, 3, 10, 0.94), cone(1.85, 3, 4.9, 10, 1), cone(1.3, 2.8, 6.7, 10, 1.06)]), join([trunk(0.34, 2, 3), cone(2.3, 4, 3.3, 6, 0.96), cone(1.6, 4, 6, 6, 1.03)])],
    [join([trunk(0.26, 3, 6), ...leaves([[1.35, 0, 5.6, 0, 2.3], [0.95, 0.5, 4, 0.2, 1.5]], 2)]), join([trunk(0.26, 3, 3), ...leaves([[1.45, 0, 5.4, 0, 2.3]], 1)])],
    [join(leaves([[1.15, 0, 0.6, 0, 0.8], [0.8, 1, 0.45, 0.3, 0.85], [0.75, -0.95, 0.4, -0.2, 0.8]], 1)), join(leaves([[1.35, 0, 0.5, 0, 0.75]], 0))]
  ];
  const leafy = toon({ vertexColors: true, wind: 0.01 }), leafInk = outline(0.0042, { wind: 0.01, most: 0.4 });

  const blade = (x, z, h, bend, w, turn) => { const c = Math.cos(turn) * w, s = Math.sin(turn) * w, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([x - c, 0, z - s, x + c, 0, z + s, x + bend, h, z + bend * 0.5], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; };
  const tufts = [
    join([0, 1, 2, 3].map(i => [blade(Math.cos(i * 2.5) * 0.2, Math.sin(i * 2.5) * 0.2, 0.6 + (i % 3) * 0.16, Math.cos(i * 1.9) * 0.3, 0.12, i * 1.3), 0xffffff])),
    join([0, 1, 2, 3, 4].map(i => [blade(Math.cos(i * 2.1) * 0.35, Math.sin(i * 2.1) * 0.35, 1.6 + (i % 3) * 0.45, Math.cos(i * 2.3) * 0.4, 0.11, i * 1.1), 0xffffff])),
    join([[new T.OctahedronGeometry(0.12), 0xffffff, 0, 0.5, 0], [new T.OctahedronGeometry(0.1), 0xffffff, 0.35, 0.38, 0.2], [new T.OctahedronGeometry(0.09), 0xffffff, -0.2, 0.34, 0.35]])
  ];
  const TUFT_COLORS = [L.grass, L.reeds, L.flowers];
  // Unlit, so grass is cheap and never goes dark
  const grassy = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  grassy.onBeforeCompile = f => { f.uniforms.clock = clock; f.vertexShader = 'uniform float clock;\n' + f.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n${wind(0.09)}\n#endif`); };

  // Puts many copies in the world, split into blocks so the ones out of view cost nothing.
  // list: [{ x, y, z, size, turn, color }]
  const scatter = (group, shape, material, list, block, shadows) => {
    const blocks = {}, m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    for (const o of list) (blocks[Math.floor(o.x / block) + ',' + Math.floor(o.z / block)] ||= []).push(o);
    return Object.values(blocks).map(all => {
      const o = new T.InstancedMesh(shape, material, all.length);
      all.forEach((t, i) => { o.setMatrixAt(i, m.compose(new T.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, t.turn), new T.Vector3(t.size, t.size * (t.tall || 1), t.size))); o.setColorAt(i, C.set(t.color)); });
      o.computeBoundingSphere(); o.castShadow = shadows; group.add(o); return o;
    });
  };
  // The same copies again in another shape or material, sharing their places and colors
  const twin = (o, shape, material) => { const t = new T.InstancedMesh(shape, material, o.count); t.instanceMatrix = o.instanceMatrix; t.instanceColor = o.instanceColor; t.boundingSphere = o.boundingSphere; o.parent.add(t); return t; };

  // Diamonds turn on the spot. Their shady side stays bright so they read from far away.
  const jewel = color => toon({ color, spin: true, flatShading: true, shade: 0.42, dots: 0, clear: true });
  return { toon, outline, pilotAt, clock, dot, sky, ridges, ground, water, join, lump, trees, leafy, leafInk, tufts, TUFT_COLORS, grassy, scatter, twin, jewel };
};
