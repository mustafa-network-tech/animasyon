const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, logarithmicDepthBuffer:true, powerPreference:'default'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.setClearColor(0x000005);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth/window.innerHeight, 0.00001, 100000);

window.addEventListener('resize', ()=>{
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const loader = new THREE.TextureLoader();
loader.crossOrigin = 'anonymous';

function randGauss(sigma=1){
  const u=1-Math.random(), v=Math.random();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)*sigma;
}

function buildStarfield(){
  const N = 15000;
  const pos = new Float32Array(N*3);
  const col = new Float32Array(N*3);
  const sz  = new Float32Array(N);
  for(let i=0; i<N; i++){
    const i3=i*3;
    const theta = Math.random()*Math.PI*2;
    const phi   = Math.acos(2*Math.random()-1);
    const r     = 8000 + Math.random()*4000;
    pos[i3]   = r*Math.sin(phi)*Math.cos(theta);
    pos[i3+1] = r*Math.sin(phi)*Math.sin(theta);
    pos[i3+2] = r*Math.cos(phi);
    const t = Math.random();
    const c = new THREE.Color();
    if     (t<0.01) c.setHSL(0.60, 0.9, 0.95);
    else if(t<0.05) c.setHSL(0.58, 0.7, 0.90);
    else if(t<0.15) c.setHSL(0.55, 0.3, 0.95);
    else if(t<0.30) c.setHSL(0.13, 0.5, 0.90);
    else if(t<0.55) c.setHSL(0.11, 0.8, 0.80);
    else if(t<0.80) c.setHSL(0.07, 0.9, 0.70);
    else            c.setHSL(0.02, 1.0, 0.60);
    col[i3]=c.r; col[i3+1]=c.g; col[i3+2]=c.b;
    sz[i] = Math.random()<0.005 ? 4.0 : Math.random()<0.05 ? 2.0 : 0.7;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setAttribute('color',    new THREE.BufferAttribute(col,3));
  geo.setAttribute('size',     new THREE.BufferAttribute(sz,1));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size:1.0, sizeAttenuation:true, vertexColors:true,
    transparent:true, opacity:0.95, depthWrite:false,
    blending:THREE.AdditiveBlending
  }));
}
const starfield = buildStarfield();
scene.add(starfield);

function buildGalaxy(){
  const N    = 150000;
  const R    = 2200;
  const arms = 4;
  const pos  = new Float32Array(N*3);
  const col  = new Float32Array(N*3);

  for(let i=0; i<N; i++){
    const i3 = i*3;
    const type = Math.random();
    let x, y, z;
    const c = new THREE.Color();

    if(type < 0.15){
      x = randGauss(R*0.08);
      y = randGauss(R*0.04);
      z = randGauss(R*0.08);
      c.setHSL(0.10 + Math.random()*0.05, 0.6, 0.75 + Math.random()*0.2);
    } else if(type < 0.80){
      const arm = Math.floor(Math.random()*arms);
      const r   = Math.pow(Math.random(), 0.45) * R;
      const armAngle = (arm/arms)*Math.PI*2;
      const windAngle = r * 0.018;
      const scatter = r * 0.12 + 15;
      x = Math.cos(armAngle+windAngle)*r + randGauss(scatter);
      y = randGauss(r*0.018 + 4);
      z = Math.sin(armAngle+windAngle)*r + randGauss(scatter);
      const d = r/R;
      if(d<0.1)      c.setHSL(0.10, 0.4, 0.95);
      else if(d<0.3) c.setHSL(0.58+Math.random()*0.06, 0.8, 0.85-d*0.2);
      else if(d<0.6) c.setHSL(0.60+Math.random()*0.12, 0.85, 0.70-d*0.3);
      else           c.setHSL(0.62+Math.random()*0.15, 0.9,  0.50-d*0.1);
    } else {
      const r = (0.3 + Math.random()*0.7) * R;
      const theta = Math.random()*Math.PI*2;
      x = r * Math.cos(theta) + randGauss(R*0.2);
      y = randGauss(R*0.05);
      z = r * Math.sin(theta) + randGauss(R*0.2);
      c.setHSL(0.05+Math.random()*0.08, 0.7, 0.50+Math.random()*0.25);
    }

    pos[i3]=x; pos[i3+1]=y; pos[i3+2]=z;
    col[i3]=c.r; col[i3+1]=c.g; col[i3+2]=c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
  geo.setAttribute('color',    new THREE.BufferAttribute(col,3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    size:1.4, sizeAttenuation:true, vertexColors:true,
    transparent:true, opacity:0.88, depthWrite:false,
    blending:THREE.AdditiveBlending
  }));
}
const galaxy = buildGalaxy();
galaxy.position.set(0, 0, 0);
scene.add(galaxy);

function addNebula(n, R, hue, spread, opacity){
  const pos=new Float32Array(n*3), col=new Float32Array(n*3);
  for(let i=0; i<n; i++){
    const i3=i*3, t=Math.random()*Math.PI*2;
    const r=R*(0.2+Math.random()*0.8);
    pos[i3]   = Math.cos(t)*r + randGauss(spread);
    pos[i3+1] = randGauss(spread*0.15);
    pos[i3+2] = Math.sin(t)*r + randGauss(spread);
    const c=new THREE.Color().setHSL(hue+Math.random()*0.1, 1.0, 0.55+Math.random()*0.3);
    col[i3]=c.r; col[i3+1]=c.g; col[i3+2]=c.b;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setAttribute('color',   new THREE.BufferAttribute(col,3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size:3.5, sizeAttenuation:true, vertexColors:true,
    transparent:true, opacity, depthWrite:false,
    blending:THREE.AdditiveBlending
  })));
}
addNebula(12000, 1800, 0.63, 300, 0.10);
addNebula(8000,  1200, 0.73, 200, 0.09);
addNebula(6000,   700, 0.52, 150, 0.08);
addNebula(4000,   400, 0.18, 100, 0.07);

const EARTH_CENTER = new THREE.Vector3(0, 0, 0);
const sunLight = new THREE.PointLight(0xfff5dd, 2.4, 14000);
sunLight.position.set(920, 380, 620);
scene.add(sunLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.42);
dirLight.position.set(820, 260, 540);
scene.add(dirLight);

const EARTH_R = 40;
const TEX_BASE = 'https://threejs.org/examples/textures/planets/';

function buildNightTex(){
  const W=2048, H=1024;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#000005'; ctx.fillRect(0,0,W,H);
  const cities=[
    [W*0.13,H*0.25,40,0.8],[W*0.18,H*0.30,25,0.6],[W*0.14,H*0.38,20,0.5],
    [W*0.47,H*0.22,35,0.9],[W*0.49,H*0.24,28,0.8],[W*0.51,H*0.20,22,0.7],
    [W*0.52,H*0.22,18,0.7],[W*0.50,H*0.18,15,0.6],
    [W*0.587,H*0.260,12,0.95],
    [W*0.580,H*0.262,20,0.7],[W*0.571,H*0.268,18,0.8],
    [W*0.65,H*0.25,22,0.7],[W*0.70,H*0.28,20,0.6],
    [W*0.82,H*0.30,30,0.8],[W*0.84,H*0.32,25,0.7],
    [W*0.78,H*0.60,18,0.6],
  ];
  cities.forEach(([cx,cy,r,intensity])=>{
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,`rgba(255,220,120,${intensity})`);
    g.addColorStop(0.5,`rgba(255,160,50,${intensity*0.5})`);
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const nightTex = buildNightTex();

const earthGeo = new THREE.SphereGeometry(EARTH_R, 160, 80);
const earthMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.62,
  metalness: 0.08,
  emissive: new THREE.Color(0x050812),
  emissiveMap: nightTex,
  emissiveIntensity: 0.85,
  transparent: true,
  opacity: 1,
});
const earthBig = new THREE.Mesh(earthGeo, earthMat);

loader.load(
  TEX_BASE + 'earth_atmos_2048.jpg',
  (dayMap) => {
    dayMap.encoding = THREE.sRGBEncoding;
    dayMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    earthMat.map = dayMap;
    earthMat.needsUpdate = true;
  },
  undefined,
  () => {}
);
loader.load(
  TEX_BASE + 'earth_normal_2048.jpg',
  (nm) => {
    nm.encoding = THREE.LinearEncoding;
    earthMat.normalMap = nm;
    earthMat.normalScale = new THREE.Vector2(0.55, 0.55);
    earthMat.needsUpdate = true;
  },
  undefined,
  () => {}
);

const cloudMesh = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_R*1.008, 96, 48),
  new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
);
loader.load(
  TEX_BASE + 'earth_clouds_1024.png',
  (ct) => {
    ct.encoding = THREE.sRGBEncoding;
    cloudMesh.material.map = ct;
    cloudMesh.material.alphaMap = ct;
    cloudMesh.material.needsUpdate = true;
  },
  undefined,
  () => {}
);
earthBig.add(cloudMesh);

const atmMesh = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_R*1.04, 48, 48),
  new THREE.MeshBasicMaterial({
    color:0x4488ff, transparent:true, opacity:0.12,
    side:THREE.BackSide, depthWrite:false, blending:THREE.AdditiveBlending
  })
);
earthBig.add(atmMesh);
const atmMesh2 = new THREE.Mesh(
  new THREE.SphereGeometry(EARTH_R*1.14, 40, 40),
  new THREE.MeshBasicMaterial({
    color:0x2244aa, transparent:true, opacity:0.06,
    side:THREE.BackSide, depthWrite:false, blending:THREE.AdditiveBlending
  })
);
earthBig.add(atmMesh2);

earthBig.rotation.y = 2.1;
earthBig.position.copy(EARTH_CENTER);
earthBig.visible = true;
scene.add(earthBig);

scene.add(new THREE.AmbientLight(0x223355, 0.55));
const hemi = new THREE.HemisphereLight(0x6688cc, 0x080810, 0.35);
scene.add(hemi);

const meteors = [];
function spawnMeteor(){
  const geo = new THREE.BufferGeometry();
  const pa = new Float32Array(6);
  geo.setAttribute('position', new THREE.BufferAttribute(pa,3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
    color:0xffffff, transparent:true, opacity:0.9, blending:THREE.AdditiveBlending
  }));
  line.position.set(
    (Math.random()-0.5)*3000,
    200+Math.random()*300,
    camera.position.z - 200 - Math.random()*800
  );
  meteors.push({
    line,
    dx:(Math.random()-0.5)*4-1.5,
    dy:-(4+Math.random()*5),
    dz:(Math.random()-0.5)*3,
    life:0, maxLife:45+Math.random()*35, len:40+Math.random()*80
  });
  scene.add(line);
}

/** Galaksiden merkeze doğru (başlangıç merkeze göre biraz yakın = Dünya daha çabuk büyür). */
const PATH_START = new THREE.Vector3(-668, -78, 1835);
const intoEarth = new THREE.Vector3().subVectors(EARTH_CENTER, PATH_START).normalize();
/** Merkezi geçtikten sonra bu kadar ileride biter (küre içi: < EARTH_R). */
const PAST_CENTER = 38;
const PATH_END = EARTH_CENTER.clone().add(intoEarth.clone().multiplyScalar(PAST_CENTER));
const FLY = new THREE.Vector3().subVectors(PATH_END, PATH_START).normalize();

/** Toplam animasyon süresi (sn). Kamera START→END boyunca sürekli hareket eder. */
const TOTAL_DUR = 15;
/** Solma / Gölcük: yolun sonuna yakın (Dünya hâlâ uzaktayken kaybolmasın). */
const FADE_START_PATHA = 0.87;
const FADE_END_PATHA = 0.992;
const LAKE_REVEAL_PATHA = FADE_START_PATHA;

/** Zaman 0→1; yüksek üs = kameraya doğru daha hızlı ilerleme (ease-out). */
function pathProgressFromTime(tRaw) {
  const t = Math.min(1, Math.max(0, tRaw));
  const k = 2.78;
  return 1 - Math.pow(1 - t, k);
}

function getCameraState(elapsed) {
  const a = pathProgressFromTime(elapsed / TOTAL_DUR);
  const pos = PATH_START.clone().lerp(PATH_END, a);
  const look = pos.clone().addScaledVector(FLY, 200);
  return { pos, look, pathA: a };
}

const lakeImg = document.getElementById('lakeImg');
if (lakeImg) {
  lakeImg.addEventListener('error', () => {
    lakeImg.removeAttribute('crossorigin');
    lakeImg.src = '/golcuk.jpg';
  });
}

const clock = new THREE.Clock();
let revealed = false;

requestAnimationFrame(() => {
  const ld = document.getElementById('loading');
  if (ld) {
    ld.style.opacity = '0';
    setTimeout(() => { ld.style.display = 'none'; }, 900);
  }
});

function animate(){
  requestAnimationFrame(animate);
  const el = Math.min(clock.getElapsedTime(), TOTAL_DUR);

  galaxy.rotation.y = el * 0.019;

  earthBig.position.copy(EARTH_CENTER);
  earthBig.rotation.y += 0.0045;
  cloudMesh.rotation.y += 0.00055;

  const { pos, look, pathA } = getCameraState(el);
  camera.position.copy(pos);
  camera.lookAt(look);

  /** Tüm WebGL çıktısı (galaksi, yıldız, nebula, Dünya, meteor) tek opaklıkta birlikte soler — ayrı ayrı kesilmez. */
  const outAll = THREE.MathUtils.clamp(
    (pathA - FADE_START_PATHA) / (FADE_END_PATHA - FADE_START_PATHA),
    0,
    1
  );
  const sceneRemain = 1 - outAll;

  earthMat.opacity = 1;
  cloudMesh.material.opacity = 0.72;
  atmMesh.material.opacity = 0.12;
  atmMesh2.material.opacity = 0.06;

  if (el < TOTAL_DUR * 0.48 && Math.random() < 0.055) spawnMeteor();
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.life++;
    const p = m.life / m.maxLife;
    m.line.position.x += m.dx;
    m.line.position.y += m.dy;
    m.line.position.z += m.dz;
    const trailOp = p < 0.2 ? (p / 0.2) * 0.9 : (1 - (p - 0.2) / 0.8) * 0.9;
    m.line.material.opacity = trailOp;
    const pa = m.line.geometry.attributes.position.array;
    pa[0] = 0;
    pa[1] = 0;
    pa[2] = 0;
    pa[3] = -m.dx * m.len * (1 - p * 0.5);
    pa[4] = -m.dy * m.len * (1 - p * 0.5);
    pa[5] = -m.dz * m.len * (1 - p * 0.5);
    m.line.geometry.attributes.position.needsUpdate = true;
    if (m.life >= m.maxLife) {
      scene.remove(m.line);
      meteors.splice(i, 1);
    }
  }

  const cvEl = document.getElementById('c');
  if (cvEl) cvEl.style.opacity = String(sceneRemain);

  if (!revealed && pathA >= LAKE_REVEAL_PATHA) {
    revealed = true;
    const fin = document.getElementById('lakeFinale');
    if (fin) fin.classList.add('show');
    setTimeout(() => document.getElementById('lineLake')?.classList.add('show'), 120);
    setTimeout(() => document.getElementById('sloganLake')?.classList.add('show'), 320);
  }

  renderer.render(scene, camera);
}
animate();
