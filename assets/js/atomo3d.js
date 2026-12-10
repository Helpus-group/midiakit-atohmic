/* Átomo 3D do Atohmic · adaptado de "Núcleo Ventures · Átomo líquido" (Biblioteca-Componentes/templates/nucleo-ventures-atomo/atom.js)
   Mudanças: reflexos em tons claros (branco, creme e pérola) no lugar do amarelo/vermelho; massa líquida perolada;
   o núcleo é um objeto separado, para poder viajar sozinho pela página (mandala → footer).
   Quem decide posição, tamanho e giro é o app.js, que chama window.Atomo3D.definir({...}) a cada quadro. */
import * as THREE from 'three';

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ambiente claro: é o que aparece refletido no metal e no líquido.
function ambienteClaro(renderer) {
  const env = new THREE.Scene(); env.background = new THREE.Color('#2a2522');
  const painel = (w, h, cor, forca, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(forca), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  painel(9, 5, '#ffffff', 3.2, -6, 6, 5);   // branco alto à esquerda
  painel(4, 9, '#fff1e2', 2.6, 8, 0, 3);    // creme à direita
  painel(10, 2.5, '#ffe3cc', 1.4, 0, -7, 4); // faixa pêssego embaixo
  painel(3, 3, '#ffffff', 5, 2, 4, 9);      // brilho de frente
  painel(12, 6, '#d9d2cc', .9, 0, 0, -10);  // cinza quente atrás
  painel(5, 5, '#ffd9b8', 1.2, -9, -3, -2); // calor leve à esquerda
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, .035).texture; pmrem.dispose();
  return tex;
}

// Gota (igual à da biblioteca): tubo achatado em espiral, cabeça arredondada e ponta curvada para o centro.
function geometriaGota() {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, a = THREE.MathUtils.degToRad(100 + u * 130);
    const r = THREE.MathUtils.lerp(.64, .44, u) - .16 * Math.pow(Math.max(0, (u - .72) / .28), 2);
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(u * Math.PI * 1.4) * .07));
  }
  const curva = new THREE.CatmullRomCurve3(pts), segs = 160, radial = 40;
  const fr = curva.computeFrenetFrames(segs, false), pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, p = curva.getPointAt(u);
    const w = THREE.MathUtils.lerp(.175, .1, Math.pow(u, 1.2)) + .04 * Math.sin(u * Math.PI);
    const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 10)));
    const N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= radial; j++) {
      const t = j / radial * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const v = p.clone().addScaledVector(N, c * w * cap).addScaledVector(B, s * w * cap * .78);
      pos.push(v.x, v.y, v.z); uv.push(u, j / radial);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

function liquefazer(material, uniforms) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniforms.uTime; shader.uniforms.uWave = uniforms.uWave;
    shader.vertexShader = 'uniform float uTime;\nuniform float uWave;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float wv=sin(position.x*7.0+uTime*1.6)*sin(position.y*6.0-uTime*1.25)+.6*sin(position.z*11.0+position.x*4.0+uTime*2.1);
      transformed+=normal*wv*uWave;`);
  };
  material.customProgramCacheKey = () => 'liquido-atohmic';
}

function iniciar() {
  const canvas = document.getElementById('atomo3d');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { document.documentElement.classList.add('sem-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;

  const cena = new THREE.Scene(), envMap = ambienteClaro(renderer); cena.environment = envMap;
  const FOV = 30, DIST = 10, camera = new THREE.PerspectiveCamera(FOV, 1, .1, 100); camera.position.set(0, 0, DIST);
  cena.add(new THREE.AmbientLight('#ffffff', .35));

  const uniforms = { uTime: { value: 0 }, uWave: { value: .012 } };
  const atomo = new THREE.Group(); cena.add(atomo);

  // Órbitas: metal polido claro
  const matOrbita = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .1, clearcoat: 1, clearcoatRoughness: .06, envMap, envMapIntensity: 1.5 });
  const geoOrbita = new THREE.TorusGeometry(1, .026, 24, 240), orbitas = [];
  for (let k = 0; k < 3; k++) {
    const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 3;
    const anel = new THREE.Mesh(geoOrbita, matOrbita); anel.rotation.y = Math.acos(.27);
    piv.add(anel); atomo.add(piv); orbitas.push(piv);
  }
  // Massa líquida: pérola brilhante
  const matLiquido = new THREE.MeshPhysicalMaterial({ color: '#f6f1ec', metalness: .08, roughness: .1, clearcoat: 1, clearcoatRoughness: .03, ior: 1.5, sheen: .4, sheenColor: '#ffe6d2', envMap, envMapIntensity: 1.5 });
  liquefazer(matLiquido, uniforms);
  const liquido = new THREE.Group(), gota = geometriaGota();
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(gota, matLiquido); m.rotation.z = k * Math.PI * 2 / 3; liquido.add(m); }
  atomo.add(liquido);
  // Luzes suaves presas ao átomo
  const l1 = new THREE.PointLight('#ffffff', 5, 8, 1.6); l1.position.set(-1.2, 1.3, 1.6); atomo.add(l1);
  const l2 = new THREE.PointLight('#ffe2c8', 4, 8, 1.6); l2.position.set(1.4, -1, 1.4); atomo.add(l2);

  // Núcleo: objeto à parte (viaja sozinho)
  const matNucleo = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: .35, roughness: .06, clearcoat: 1, clearcoatRoughness: .03, envMap, envMapIntensity: 1.8, emissive: new THREE.Color('#ff7a2a'), emissiveIntensity: 0 });
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(.155, 64, 48), matNucleo); cena.add(nucleo);
  const ln = new THREE.PointLight('#ffb070', 0, 6, 1.6); ln.position.set(0, 0, 1.2); nucleo.add(ln);

  let w = 1, h = 1, upp = 1; // unidades de mundo por pixel no plano z=0
  function medir() {
    w = innerWidth; h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    upp = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / h;
  }
  medir(); addEventListener('resize', medir);

  // tom: 0 = claro (sobre a foto e as seções pretas) · 1 = escuro (sobre o papel claro)
  const CL = { orb: new THREE.Color('#ffffff'), liq: new THREE.Color('#f6f1ec'), sheen: new THREE.Color('#ffe6d2'), nuc: new THREE.Color('#ffffff') };
  const ES = { orb: new THREE.Color('#161616'), liq: new THREE.Color('#0b0b0b'), sheen: new THREE.Color('#3a3a3a'), nuc: new THREE.Color('#e2190b') };
  const alvo = { tom: 0, ax: w / 2, ay: h / 2, as: 300, vis: 0, rx: 0, ry: 0, rz: 0, nx: w / 2, ny: h / 2, ns: 0, brilho: 0 };
  const tela = (px, py) => [(px - w / 2) * upp, -(py - h / 2) * upp];
  const DIAM = 2.05, NUC = .31;

  window.Atomo3D = { NUC: NUC / DIAM, definir(o) { Object.assign(alvo, o); } };
  document.documentElement.classList.add('com-webgl');

  const relogio = new THREE.Clock();
  function quadro() {
    const t = relogio.getElapsedTime();
    uniforms.uTime.value = t; uniforms.uWave.value = reduzido ? 0 : .012;
    if (!reduzido) {
      liquido.rotation.z = -t * .22;
      orbitas.forEach((o, k) => { o.rotation.z = k * Math.PI / 3 + t * .05; o.children[0].rotation.z = t * (.35 + k * .12); });
      nucleo.rotation.y = t * .4;
    }
    const [x, y] = tela(alvo.ax, alvo.ay), s = Math.max(.0001, alvo.as * upp / DIAM * alvo.vis);
    atomo.position.set(x, y, 0); atomo.scale.setScalar(s); atomo.visible = alvo.vis > .01;
    atomo.rotation.set(alvo.rx, alvo.ry, alvo.rz);
    const [nx, ny] = tela(alvo.nx, alvo.ny); nucleo.position.set(nx, ny, .2); nucleo.scale.setScalar(Math.max(.0001, alvo.ns * upp / NUC)); nucleo.visible = alvo.ns > .5;
    const k = Math.min(1, Math.max(0, alvo.tom || 0));
    matOrbita.color.copy(CL.orb).lerp(ES.orb, k); matLiquido.color.copy(CL.liq).lerp(ES.liq, k);
    matLiquido.sheenColor.copy(CL.sheen).lerp(ES.sheen, k); matNucleo.color.copy(CL.nuc).lerp(ES.nuc, k);
    matNucleo.emissive.set(k > .5 ? '#e2190b' : '#ff7a2a'); matNucleo.emissiveIntensity = Math.max(alvo.brilho, k * .55) * .9; ln.intensity = alvo.brilho * 6;
    renderer.render(cena, camera);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}
iniciar();
