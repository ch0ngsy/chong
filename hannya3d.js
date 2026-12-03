// Hannya 3D: nube de puntos con profundidad real + lluvia de glifos en capas (estilo Matrix).
// Sustituye al <video>: la web (HUD, 총, enlaces) sigue igual por encima.
import * as THREE from './vendor/three.module.js';

const cv = document.getElementById('h3d');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'high-performance' });
R.setClearColor(0x000000, 0);
const scene = new THREE.Scene();

const cam = new THREE.PerspectiveCamera(32, 1, .1, 80); cam.position.set(0, 0, 7.4);
const rig = new THREE.Group(); scene.add(rig);          // flota, escala de entrada
const head = new THREE.Group(); rig.add(head);          // sigue el puntero

const Q = new URLSearchParams(location.search);
const FREEZE = Q.has('t') ? parseFloat(Q.get('t')) : null;
const state = { px: 0, py: 0, sx: 0, sy: 0, ent: 0, t: 0, golpe: 0, ojos: 1, parp: 0, chip: 0, impl: 0 };

// ---------- atlas de glifos (katakana + hangul + digitos) ----------
const GL = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹﾒｴｶｷﾑﾕﾗｾﾈｽﾀﾇﾍ총칩骨鬼';
const ATL = 8, CELL = 64;
const atlas = (() => {
  const c = document.createElement('canvas'); c.width = c.height = ATL * CELL; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.font = `bold ${CELL * .78}px "Malgun Gothic","Noto Sans KR","MS Gothic","Yu Gothic",monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const arr = [...GL]; for (let i = 0; i < ATL * ATL; i++) g.fillText(arr[i % arr.length], (i % ATL + .5) * CELL, (Math.floor(i / ATL) + .5) * CELL);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
})();

// ---------- sombreador de glifos (sirve para la cabeza y para la lluvia) ----------
const VS = `
attribute float aSeed; attribute vec3 aCol; attribute vec3 aNrm;
uniform float uT, uSize, uScale, uPulse, uImpl, uBuild; uniform vec3 uLight;
varying vec3 vCol; varying float vSeed, vLit, vDepth, vRim, vFlash, vWy;
void main(){
  vec3 p = position; vWy = p.y;
  float bb = clamp(uBuild*1.7 - (p.y+1.7)/3.4*.7 - fract(aSeed*.37)*.25, 0., 1.); bb = bb*bb*(3.-2.*bb);
  vec3 sc = vec3(sin(aSeed*12.9), cos(aSeed*7.3)*.6+.4, sin(aSeed*3.1));
  p += sc * (1.-bb) * 3.2 + vec3(sin(uT*2.+aSeed), cos(uT*1.7+aSeed*1.3), 0.) * (.02 + (1.-bb)*.25);
  p.x += sin(p.y*3. + uT*1.2 + aSeed) * .008 * uImpl;
  vec4 mv = modelViewMatrix * vec4(p,1.);
  vec3 n = normalize(mat3(modelViewMatrix)*aNrm);
  vec3 v = normalize(-mv.xyz);
  vLit = clamp(dot(n, normalize(uLight)), 0., 1.);
  vRim = pow(1.-clamp(dot(n,v),0.,1.), 2.2);
  vDepth = clamp((-mv.z-7.)/6., 0., 1.);
  vCol = aCol; vSeed = aSeed;
  // barrido que reasigna glifos al pasar (estela de luz)
  vFlash = smoothstep(.0,.5, sin(p.y*1.6 - uT*1.8 + aSeed*.6)*.5+.5) * uPulse;
  float lumv = dot(aCol, vec3(.3,.55,.15));
  gl_PointSize = uSize * uScale / -mv.z * (.7 + lumv*.8 + vRim*.3 + vFlash*.5);
  if (dot(n, v) < -.05) gl_PointSize = 0.;   // oculta lo que mira hacia atras: de espaldas no se ve la cara
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
precision highp float; uniform sampler2D uAtlas; uniform float uT, uGlow; uniform vec3 uTint;
varying vec3 vCol; varying float vSeed, vLit, vDepth, vRim, vFlash, vWy;
void main(){
  // el glifo cambia con el tiempo y con la semilla: reasigna como lluvia de codigo
  float k = floor(mod(vSeed*977. + floor(uT*(2.+fract(vSeed*13.)*6.)) , 64.));
  vec2 uv = (vec2(mod(k,8.), floor(k/8.)) + gl_PointCoord) / 8.;
  float a = texture2D(uAtlas, uv).r;
  if(a < .34) discard;
  float lum = dot(vCol, vec3(.3,.55,.15));
  float shade = .55 + vLit*.6 + vRim*.35 + vFlash*.35;
  vec3 gold = vec3(1.,.72,.22);
  vec3 c = vCol * shade;
  c = mix(c, c*gold*1.5, smoothstep(.0,.35,vCol.r-vCol.b) * .8);   // el oro de la imagen brilla dorado
  c += gold * vFlash * .25 * (.3 + lum);
  c *= mix(1., .35, vDepth);
  c *= smoothstep(-1.75, -0.35, vWy);
  gl_FragColor = vec4(c*uGlow, 1.);
}`;

function glyphMat(extra = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: Object.assign({
      uT: { value: 0 }, uSize: { value: 15 }, uScale: { value: 1 }, uPulse: { value: 0 }, uImpl: { value: 0 }, uBuild: { value: 0 }, uGlow: { value: 1 },
      uAtlas: { value: atlas }, uLight: { value: new THREE.Vector3(-.4, .6, .8) }, uTint: { value: new THREE.Color(0xf5a623) }
    }, extra)
  });
}

// ---------- cabeza: nube de puntos desde la malla de TripoSR ----------
let headPts = null, mat = glyphMat({ uSize: { value: 4.4 } }); mat.blending = THREE.NormalBlending; mat.depthWrite = true; mat.transparent = false;
// cuerpo "hueco" visible: partículas finas detrás para volumen
fetch('hannya_col.bin').then(r => r.arrayBuffer()).then(buf => {
  const a = new Float32Array(buf), N = a.length / 9;
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos.set(a.subarray(i * 9, i * 9 + 3), i * 3); nrm.set(a.subarray(i * 9 + 3, i * 9 + 6), i * 3); col.set(a.subarray(i * 9 + 6, i * 9 + 9), i * 3); seed[i] = Math.random() * 100;
    // espalda: la nube viene de UNA foto, detras solo hay ruido. Se repinta como capucha/pelo oscuro con hebras y destellos dorados.
    const zz = pos[i*3+2], bk = Math.max(0, Math.min(1, (-0.02 - zz) / 0.30));
    if (bk > 0) {
      const x = pos[i*3], y = pos[i*3+1];
      const strand = .5 + .5 * Math.sin(x * 46 + Math.sin(y * 7) * 2.2 + (seed[i] % 1) * .8);
      const v = .10 + .30 * strand * strand + .10 * ((seed[i] * 7.31) % 1);
      const gold = ((seed[i] * 3.17) % 1) > .965 ? 1 : 0;
      const r = gold ? .95 : v * 1.05, g = gold ? .68 : v * .98, b = gold ? .22 : v * .86;
      col[i*3] += (r - col[i*3]) * bk; col[i*3+1] += (g - col[i*3+1]) * bk; col[i*3+2] += (b - col[i*3+2]) * bk;
    }
  }
  // espalda: rehacer la superficie trasera como cráneo liso (la nube original trae la cara reflejada). Profundidad = frente suavizado, negada.
  { const CS = .05, GW = 80, GH = 80, X0 = -2, Y0 = -2.2, gz = new Float32Array(GW*GH), gc = new Float32Array(GW*GH);
    for (let i = 0; i < N; i++) { const z = pos[i*3+2]; if (z < 0) continue; const gx = ((pos[i*3]-X0)/CS)|0, gy = ((pos[i*3+1]-Y0)/CS)|0; if (gx<0||gy<0||gx>=GW||gy>=GH) continue; const k = gy*GW+gx; gz[k] = Math.max(gz[k], z); gc[k] = 1; }
    let cur = gz, cm = gc; for (let p = 0; p < 9; p++) { const nz = new Float32Array(GW*GH), nc = new Float32Array(GW*GH);
      for (let y = 1; y < GH-1; y++) for (let x = 1; x < GW-1; x++) { let s = 0, c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = (y+dy)*GW+x+dx; s += cur[k]*cm[k]; c += cm[k]; } const k = y*GW+x; if (c > 0) { nz[k] = s/c; nc[k] = 1; } }
      cur = nz; cm = nc; }
    for (let i = 0; i < N; i++) { if (pos[i*3+2] >= -0.02) continue; const gx = ((pos[i*3]-X0)/CS)|0, gy = ((pos[i*3+1]-Y0)/CS)|0, k = gy*GW+gx; const f = (gx>=0&&gy>=0&&gx<GW&&gy<GH&&cm[k]) ? cur[k] : 0;
      const zb = -(f*.92 + .03) - ((i*2654435761>>>0)%1000/1000)*.015; pos[i*3+2] = zb;
      const nx = pos[i*3]*.7, ny = (pos[i*3+1]-.3)*.25, nl = Math.hypot(nx, ny, 1); nrm[i*3] = nx/nl; nrm[i*3+1] = ny/nl; nrm[i*3+2] = -1/nl; } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aNrm', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  headPts = new THREE.Points(g, mat); headPts.position.y = .5; head.add(headPts); window.__h3dListo = true;
});

// ---------- ojos: dos puntos de luz sobre la malla, la pupila sigue el puntero ----------
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
const pupMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const eyes = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(s < 0 ? -0.247 : 0.277, 0.80, 0.20); head.add(g);
  const iris = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), eyeMat); iris.scale.set(.085, .03, .03); g.add(iris);
  const pup = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), pupMat); pup.scale.set(.012, .03, .03); pup.position.z = .03; g.add(pup);
  eyes.push({ g, iris, pup });
}

// ---------- lluvia de glifos en capas (profundidad paralaje) ----------
const rains = [];
function makeRain(n, zNear, zFar, size, speed, glow) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const sp = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const z = zFar + Math.random() * (zNear - zFar);
    pos.set([(Math.random() - .5) * 18, (Math.random() - .5) * 16, z], i * 3); seed[i] = Math.random() * 100; nrm.set([0, 0, 1], i * 3); col.set([.6, .6, .6], i * 3); sp[i] = .5 + Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aNrm', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const m = glyphMat({ uSize: { value: size }, uGlow: { value: glow } });
  m.fragmentShader = m.fragmentShader.replace('gl_FragColor = vec4(c*uGlow, 1.);','gl_FragColor = vec4(c*uGlow*a, 1.);').replace('float l0 = pow(clamp(vLit,0.,1.), 2.2)*.85 + (lum-.30)*1.1; float L = clamp(.0 + l0 + vRim*1.0 + vFlash*.5, 0., 1.15);', 'float L = .25 + fract(vSeed*7.+uT*.5)*.7;');
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); rains.push({ pts, pos, sp, speed, n });
}
makeRain(900, -3, -9, 16, 1.6, .55);   // lejos: tenue y lenta
makeRain(500, -1.5, -4, 26, 2.4, .8);  // media
makeRain(120, 2.4, 5, 52, 4.2, .5);    // cerca de la camara: grande y desenfocada en perspectiva

// ---------- halo dorado (aro y marcas) ----------
const halo = new THREE.Group(); halo.position.set(0, .05, -1.4); halo.visible = false; rig.add(halo);
const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5a623, blending: THREE.AdditiveBlending, transparent: true, opacity: .9, depthWrite: false });
halo.add(new THREE.Mesh(new THREE.TorusGeometry(2.35, .012, 6, 240), lineMat));
const a2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, .006, 6, 240), lineMat); halo.add(a2);
for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, mk = new THREE.Mesh(new THREE.BoxGeometry(.018, i % 4 ? .09 : .22, .01), lineMat); mk.position.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, 0); mk.rotation.z = a + Math.PI / 2; halo.add(mk); }

// ---------- chip en la nuca (se inserta, secuencia del brief) ----------
const chip = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .04), new THREE.MeshBasicMaterial({ color: 0xffd27a, blending: THREE.AdditiveBlending, transparent: true }));
chip.position.set(0, .3, -1.0); chip.visible = false; head.add(chip);


// ---------- implantes de la ciberpsicosis (aparecen escalonados) ----------
const implMat = new THREE.MeshBasicMaterial({ color: 0xf5b13a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .95 });
const impl = [];
function addImpl(mesh, x, y, z, t0, rz = 0) { mesh.position.set(x, y, z); mesh.rotation.z = rz; mesh.scale.setScalar(.001); mesh.visible = false; head.add(mesh); impl.push({ mesh, t0 }); }

addImpl(new THREE.Mesh(new THREE.TorusGeometry(.2, .016, 8, 48), implMat), -.55, .1, .88, 5.8);
addImpl(new THREE.Mesh(new THREE.TorusGeometry(.12, .014, 8, 48), implMat), -.55, .1, .9, 5.9);
addImpl(new THREE.Mesh(new THREE.BoxGeometry(.5, .03, .04), implMat), .6, .25, .86, 6.2, -.5);
addImpl(new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .04), implMat), .75, -.2, .8, 6.4);
addImpl(new THREE.Mesh(new THREE.BoxGeometry(.9, .03, .04), implMat), 0, -.85, .85, 6.7);
addImpl(new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), implMat), 0, .5, .98, 6.9);
addImpl(new THREE.Mesh(new THREE.TorusGeometry(.16, .014, 8, 48), implMat), .55, -.35, .8, 7.1);
const scan = new THREE.Mesh(new THREE.BoxGeometry(2.4, .02, .02), implMat); scan.visible = false; head.add(scan);

// ---------- entrada del puntero ----------
function setPtr(e) { const p = (e.touches && e.touches[0]) || e; state.px = Math.max(-1, Math.min(1, (p.clientX / innerWidth - .5) * 2)); state.py = Math.max(-1, Math.min(1, (p.clientY / innerHeight - .5) * 2)); state.last = performance.now(); }
['pointermove', 'pointerdown', 'touchmove'].forEach(n => window.addEventListener(n, setPtr, { passive: true }));

function resize() {
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio, 2);
  R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h;
  cam.fov = w / h < .8 ? 46 : 32; cam.updateProjectionMatrix();
  const sc = h * dpr / 800; mat.uniforms.uScale.value = sc * 7; rains.forEach(r => r.pts.material.uniforms.uScale.value = sc * 11);
}
addEventListener('resize', resize); resize(); new ResizeObserver(resize).observe(cv);

// API que usa app.js para sincronizar con la secuencia
window.H3D = {
  state, golpe() { state.golpe = 1; }, setT(t) { state.t = t; },
  scene, head, rig
};

let last = performance.now(), tt = 0;
function frame(now) {
  const dt = FREEZE !== null ? .3 : Math.min(.05, (now - last) / 1000); last = now;
  tt = FREEZE !== null ? FREEZE : tt + dt;
  const t = tt;
  // mirada: sin puntero, paseo autonomo
  const idle = !state.last || performance.now() - state.last > 2600;
  const tx = idle ? Math.sin(t * .55) * .55 : state.px, ty = idle ? Math.sin(t * .8 + 1) * .25 : state.py;
  state.sx += (tx - state.sx) * (1 - Math.exp(-dt * 4)); state.sy += (ty - state.sy) * (1 - Math.exp(-dt * 4));
  head.rotation.y += (state.sx * .55 - head.rotation.y) * (1 - Math.exp(-dt * 5));
  head.rotation.x += (state.sy * .3 - head.rotation.x) * (1 - Math.exp(-dt * 5));
  head.rotation.y = Math.max(-.6, Math.min(.6, head.rotation.y)); head.rotation.x = Math.max(-.35, Math.min(.35, head.rotation.x)); head.rotation.z = -head.rotation.y * .07;
  rig.position.y = Math.sin(t * 1.3) * .05; rig.rotation.z = Math.sin(t * .5) * .012;
  const S = FREEZE !== null ? FREEZE : window.H3D.seq, seqOn = S !== undefined && S < 10;
  const E = (x, a, b) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  let ry = 0, camZ = 7.8, camY = 0, impK = 0; mat.uniforms.uBuild.value = 1;
  if (seqOn) {
    mat.uniforms.uBuild.value = E(S, 0, 2.6);
    ry = -Math.PI * .5 * (1 - E(S, 0, 3)) + Math.PI * 2 * E(S, 2.6, 7.2) + Math.sin(S * 1.5) * .04 * (1 - E(S, 7, 9));
    camZ = 8.1 - 1.2 * E(S, 2.2, 3.4) + 1.0 * E(S, 3.8, 5.4) - 1.4 * E(S, 6.0, 7.4) + .6 * E(S, 7.4, 8.4) + .1 * E(S, 8.4, 10) - 1.1 * E(S, 6.2, 7.0) * (1 - E(S, 7.6, 8.5));
    camY = .9 * E(S, 6.0, 7.4) * (1 - E(S, 8.0, 9.4)) + .25 * Math.sin(S * .9);
    impK = E(S, 5.3, 7.4);
    rig.scale.setScalar(1);
    chip.visible = false;
  } else { rig.scale.setScalar(1); chip.visible = false; scan.visible = false; impK = 1; }
  rig.rotation.y = ry; mat.uniforms.uImpl.value = impK; implMat.opacity = .8 + Math.sin(t * 3) * .15;
  // pupilas dentro de la ranura
  const gx = Math.max(-1, Math.min(1, state.sx - head.rotation.y * 1.1)), gy = Math.max(-1, Math.min(1, state.sy + head.rotation.x * .8));
  state.parp -= dt; if (state.parp < -2.4 - Math.random() * 3) state.parp = .14;
  const ap = state.parp > 0 ? Math.max(.05, 1 - Math.sin((.14 - state.parp) / .14 * Math.PI)) : 1;
  for (const e of eyes) { e.pup.position.x = gx * .03; e.pup.position.y = -gy * .008; e.iris.scale.set(.09, .032 * ap * (1 + state.golpe * .6), .03); }
  for (const e of eyes) e.g.visible = false;
  state.golpe = Math.max(0, state.golpe - dt * 2);
  halo.rotation.z = t * .12; a2.rotation.z = -t * .2; halo.scale.setScalar(1 + state.golpe * .06 + Math.sin(t * 2.3) * .01);
  // uniformes
  const pulso = Math.max(0, Math.sin(t * Math.PI * 2 * 2.333)) * .15 + state.golpe;
  mat.uniforms.uT.value = t; mat.uniforms.uPulse.value = .35 + pulso; mat.uniforms.uGlow.value = .95 + pulso * .5;
  for (const r of rains) {
    r.pts.material.uniforms.uT.value = t;
    for (let i = 0; i < r.n; i++) { const k = i * 3 + 1; r.pos[k] -= r.speed * r.sp[i] * dt; if (r.pos[k] < -8) r.pos[k] = 8; }
    r.pts.geometry.attributes.position.needsUpdate = true;
  }
  // paralaje de camara con el puntero
  cam.position.x += (state.sx * .5 - cam.position.x) * .05; cam.position.y += (-state.sy * .3 - cam.position.y) * .05; cam.position.z = camZ; cam.position.y += (camY - cam.position.y) * .1; cam.lookAt(0, camY * .9 + .2, 0);
  R.render(scene, cam);
  if (FREEZE === null) requestAnimationFrame(frame);
}
if (FREEZE !== null) { const w = setInterval(() => { if (window.__h3dListo) { clearInterval(w); for (let k = 0; k < 16; k++) frame(performance.now()); window.__h3dFrame = true; } }, 50); }
else requestAnimationFrame(frame);
window.H3D.frame = frame;
