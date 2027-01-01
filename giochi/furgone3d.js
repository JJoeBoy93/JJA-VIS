// Il furgone in fuga, in 3D (1/1/2027). Solo il disegno: le regole restano in furgone.js. La strada va verso −z; «y» della logica
// = metri davanti al furgone. Se il telefono non ce la fa, furgone.js resta al disegno di prima (crea() lancia un errore).
import * as THREE from "three";
import { fluidita, ombreVia, prepara, FINEZZA } from "./palco3d.js";
const CORSIA = 3.1, LONTANO = 175;
const TINTE = [0xc8202c, 0x2f8fd0, 0x5fa35a, 0xe8e8ea];

export function crea(casa){
  const tela = document.createElement("canvas"); tela.className = "furgone-3d"; tela.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  const R = new THREE.WebGLRenderer({canvas:tela, antialias:true, powerPreference:"high-performance"});
  casa.prepend(tela); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, 0.1, 420), via = [];
  const std = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({color:c, roughness:0.6, ...o}); via.push(m); return m; };
  const luce = (c, k = 1) => { const m = new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k), toneMapped:false}); via.push(m); return m; };
  const geo = g => { via.push(g); return g; };
  const disegno = (w, h, fa) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fa(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; via.push(t); return t; };
  const pezzo = (g, m, x = 0, y = 0, z = 0, padre, ombra = true) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = ombra; q.receiveShadow = true; if (padre) padre.add(q); return q; };
  // una scatola con gli spigoli smussati (la carrozzeria prende luce sugli angoli)
  const tonda = (w, h, d, r = 0.12) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const g = new THREE.ExtrudeGeometry(s, {depth:d - 2 * r, bevelEnabled:true, bevelThickness:r, bevelSize:r * 0.6, bevelSegments:3, curveSegments:5}); g.translate(0, 0, -(d / 2 - r)); return geo(g); };

  // ── il cielo del tramonto
  const cielo = disegno(512, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); [[0, "#0a1738"], [0.28, "#2a3a72"], [0.42, "#8a5a86"], [0.485, "#f08a52"], [0.505, "#ffc37a"], [0.52, "#5a4050"], [1, "#151822"]].forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++){ const y = h * (0.26 + (i * 0.377 % 1) * 0.2), a = (i * 0.618 % 1) * w, l = 30 + (i * 37) % 90; const q = x.createRadialGradient(a, y * 4, 0, a, y * 4, l); q.addColorStop(0, i % 3 ? "rgba(255,160,120,.20)" : "rgba(60,50,90,.28)"); q.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.scale(1, 0.25); x.fillStyle = q; x.fillRect(a - l, y * 4 - l, 2 * l, 2 * l); x.restore(); } });
  cielo.mapping = THREE.EquirectangularReflectionMapping; S.background = cielo; const pm = new THREE.PMREMGenerator(R), amb = pm.fromEquirectangular(cielo); S.environment = amb.texture; S.environmentIntensity = 0.75; via.push(amb); pm.dispose();
  S.fog = new THREE.Fog(0x6a4a58, 45, LONTANO);
  S.add(new THREE.HemisphereLight(0x90a4e0, 0x3a2c28, 0.6));
  const sole = new THREE.DirectionalLight(0xffa868, 3.2); sole.position.set(-16, 15, -22); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, {left:-14, right:14, top:34, bottom:-12, near:1, far:80}); sole.shadow.bias = -0.0008; sole.shadow.normalBias = 0.04; sole.target.position.set(0, 0, -8); S.add(sole, sole.target);
  const dietroLuce = new THREE.DirectionalLight(0xbfcfff, 1.5); dietroLuce.position.set(5, 9, 14); S.add(dietroLuce);   // da dietro: se no del furgone si vede solo l'ombra
  const alone = disegno(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.2, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const bagliore = (c, mis, k = 1) => { const m = new THREE.SpriteMaterial({map:alone, color:new THREE.Color(c).multiplyScalar(k), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:true}); via.push(m); const s = new THREE.Sprite(m); s.scale.setScalar(mis); return s; };

  // ── la strada: un pezzo solo, la texture scorre coi metri
  const asfalto = disegno(512, 1024, (x, w, h) => { x.fillStyle = "#33343a"; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++){ const v = 30 + (i * 73) % 50; x.fillStyle = `rgba(${v + 10},${v + 8},${v + 12},.5)`; x.fillRect((i * 97.13) % w, (i * 53.77) % h, 1.6, 1.6); }
    for (const c of [0.245, 0.42, 0.58, 0.755]){ const g = x.createLinearGradient(w * (c - 0.05), 0, w * (c + 0.05), 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(w * (c - 0.05), 0, w * 0.1, h); }
    x.fillStyle = "#e9e4d6"; const L = 11, m = w / L; for (const u of [-1, 1]){ x.fillRect(w / 2 + u * CORSIA * 1.5 * m - 3, 0, 6, h); for (let k = 0; k < 2; k++) x.fillRect(w / 2 + u * CORSIA / 2 * m - 3, k * h / 2, 6, h / 4); } });
  asfalto.wrapS = asfalto.wrapT = THREE.RepeatWrapping; asfalto.repeat.set(1, 220 / 16);
  const strada = pezzo(geo(new THREE.PlaneGeometry(11, 220)), std(0xffffff, {map:asfalto, roughness:0.55, envMapIntensity:0.9}), 0, 0, -90, S, false); strada.rotation.x = -Math.PI / 2;
  const terra = pezzo(geo(new THREE.PlaneGeometry(400, 400)), std(0x3c4a2a, {roughness:1}), 0, -0.06, -120, S, false); terra.rotation.x = -Math.PI / 2;
  // ── quello che passa ai lati: in blocchi, riciclati
  const giostre = [], m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), e0 = new THREE.Euler();
  function giostra(g, m, n, passo, dove, ombra = false){ const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = ombra; S.add(im); giostre.push({im, n, passo, dove, giro:n * passo}); return im; }
  function giraGiostre(metri){ for (const G of giostre){ for (let i = 0; i < G.n; i++){ let z = -(i * G.passo) + metri % G.giro; if (z > 14) z -= G.giro; G.dove(i, v1, e0, v2); v1.z += z; m4.compose(v1, q0.setFromEuler(e0), v2); G.im.setMatrixAt(i, m4); } G.im.instanceMatrix.needsUpdate = true; } }
  const lati = i => (i % 2 ? 1 : -1), fatto = (k, i) => (Math.sin(i * k + 1.3) * 43758.5) % 1, caso = (k, i) => Math.abs(fatto(k, i));
  giostra(geo(new THREE.BoxGeometry(0.07, 0.26, 4)), std(0xc4cbd4, {metalness:0.7, roughness:0.35}), 90, 2, (i, p, e, s) => { p.set(lati(i) * 5.9, 0.62, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  giostra(geo(new THREE.BoxGeometry(0.1, 0.7, 0.1)), std(0x8b929b), 90, 2, (i, p, e, s) => { p.set(lati(i) * 5.97, 0.34, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  const passoPali = 11; giostra(geo(new THREE.CylinderGeometry(0.07, 0.11, 7, 7)), std(0x2b3440, {metalness:0.5}), 16, passoPali, (i, p, e, s) => { p.set(lati(i) * 6.7, 3.5, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  giostra(geo(new THREE.BoxGeometry(1.9, 0.09, 0.22)), std(0x2b3440), 16, passoPali, (i, p, e, s) => { p.set(lati(i) * 5.9, 6.95, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  giostra(geo(new THREE.BoxGeometry(0.7, 0.06, 0.24)), luce(0xffd9a0, 1.5), 16, passoPali, (i, p, e, s) => { p.set(lati(i) * 5.25, 6.88, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  const mChiazza = new THREE.MeshBasicMaterial({map:alone, color:0x8a5526, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}); via.push(mChiazza);
  giostra(geo(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2)), mChiazza, 16, passoPali, (i, p, e, s) => { p.set(lati(i) * 4.2, 0.03, 0); e.set(0, 0, 0); s.set(1, 1, 1); });
  const mAloneV = new THREE.MeshBasicMaterial({map:alone, color:0xffb060, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}); via.push(mAloneV);
  giostra(geo(new THREE.PlaneGeometry(3, 3)), mAloneV, 16, passoPali, (i, p, e, s) => { p.set(lati(i) * 5.25, 6.8, 0.1); e.set(0, 0, 0); s.set(1, 1, 1); });
  // i palazzi, con le finestre accese (due texture, tinte diverse)
  for (const k of [0, 1]){ const fa = accese => (x, w, h) => { x.fillStyle = accese ? "#000" : "#8f8478"; x.fillRect(0, 0, w, h); for (let r = 0; r < 10; r++) for (let c = 0; c < 5; c++){ const on = caso(3.7 + k, r * 5 + c) > 0.45, X = 10 + c * 50, Y = 10 + r * 50; if (accese){ if (on){ x.fillStyle = ["#ffd08a", "#ffe3b4", "#ffb868"][(r + c) % 3]; x.fillRect(X, Y, 30, 34); x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(X, Y, 8, 34); } } else { x.fillStyle = "#cfc5b6"; x.fillRect(X - 3, Y - 3, 36, 42); x.fillStyle = on ? "#54402a" : "#1a2a3c"; x.fillRect(X, Y, 30, 34); } } };
    const mt = std(0xffffff, {map:disegno(256, 512, fa(false)), emissiveMap:disegno(256, 512, fa(true)), emissive:0xffffff, emissiveIntensity:0.75, roughness:0.9}), n = 22;
    const im = giostra(geo(new THREE.BoxGeometry(1, 1, 1)), mt, n, 8.5, (i, p, e, s) => { const h = 9 + caso(7.1 + k, i) * 17; p.set((lati(i + k)) * (15 + k * 9 + caso(2.3, i) * 4), h / 2, 0); e.set(0, 0, 0); s.set(8, h, 7.5); });
    const t = new THREE.Color(); for (let i = 0; i < n; i++) im.setColorAt(i, t.setHex([0xd9b18c, 0xb9a79a, 0xa86a54, 0x8c97a8, 0xcfc2a4][(i * 3 + k) % 5])); }
  // gli alberi: tronco e tre chiome
  giostra(geo(new THREE.CylinderGeometry(0.13, 0.2, 1.8, 6)), std(0x4a3626), 26, 6.5, (i, p, e, s) => { p.set(lati(i) * (8.6 + caso(5.5, i) * 1.4), 0.9, 0); e.set(0, 0, 0); s.set(1, 1, 1); }, true);
  for (const k of [0, 1, 2]) giostra(geo(new THREE.IcosahedronGeometry(1.15 - k * 0.2, 1)), std([0x3f5d2a, 0x4b6c30, 0x58793a][k], {roughness:1, flatShading:true}), 26, 6.5, (i, p, e, s) => { p.set(lati(i) * (8.6 + caso(5.5, i) * 1.4) + (k - 1) * 0.45, 2.3 + k * 0.5, (k % 2) * 0.5); e.set(i, i * 2, k); const q = 0.9 + caso(1.9, i) * 0.5; s.set(q, q, q); }, true);

  // ── i mezzi
  const gomma = std(0x14161a, {roughness:0.9}), cerchio = std(0xb9c0c8, {metalness:0.8, roughness:0.3}), vetro = std(0x0d1722, {roughness:0.08, metalness:0.4}), nero = std(0x1b1d22, {roughness:0.7}), rosso = luce(0xff2438, 1.6), bianco = luce(0xfff2d8, 1.4), arancio = luce(0xff9a1a, 1.7);
  const gRuota = geo(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18).rotateZ(Math.PI / 2)), gCer = geo(new THREE.CylinderGeometry(0.2, 0.2, 0.275, 8).rotateZ(Math.PI / 2)), gFan = geo(new THREE.BoxGeometry(0.2, 0.34, 0.06));
  const ruote = (g, larga, z) => { const l = []; for (const sx of [-1, 1]) for (const sz of z){ const r = new THREE.Group(); pezzo(gRuota, gomma, 0, 0, 0, r); pezzo(gCer, cerchio, 0, 0, 0, r, false); r.position.set(sx * larga, 0.36, sz); g.add(r); l.push(r); } return l; };
  // il furgone di Athena Trasporti
  const F = new THREE.Group(); S.add(F); const giallo = std(0xffc60a, {roughness:0.28, metalness:0.1, envMapIntensity:1.2});
  const scocca = new THREE.Group(); F.add(scocca);
  pezzo(tonda(2.02, 2.0, 4.0, 0.16), giallo, 0, 1.42, 0.45, scocca); pezzo(tonda(1.96, 1.05, 1.5, 0.16), giallo, 0, 0.95, -2.0, scocca); { const pb = pezzo(tonda(1.8, 0.85, 0.5, 0.1), vetro, 0, 1.72, -1.62, scocca); pb.rotation.x = -0.45; }
  pezzo(geo(new THREE.BoxGeometry(2.08, 0.22, 5.3)), nero, 0, 0.42, -0.2, scocca);
  const dietro = disegno(512, 512, (x, w, h) => { x.fillStyle = "#ffc60a"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(90,66,0,.65)"; x.lineWidth = 5; x.strokeRect(14, 14, w - 28, h - 28); x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w / 2, h - 14); x.stroke();
    for (const u of [0, 1]){ const g = x.createLinearGradient(0, 50, 0, 190); g.addColorStop(0, "#3a5270"); g.addColorStop(1, "#0c1624"); x.fillStyle = g; x.beginPath(); x.roundRect(48 + u * 232, 46, 184, 142, 18); x.fill(); }
    x.fillStyle = "#07131f"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "800 92px Archivo,sans-serif"; x.fillText("ATHENA", w / 2, 262); x.font = "700 50px Archivo,sans-serif"; x.fillText("TRASPORTI", w / 2, 334); x.fillStyle = "#2a2a2a"; x.fillRect(w / 2 - 44, 380, 26, 12); x.fillRect(w / 2 + 18, 380, 26, 12); x.fillStyle = "#f2f2f2"; x.fillRect(w / 2 - 70, 420, 140, 38); x.fillStyle = "#1b1d22"; x.font = "700 30px monospace"; x.fillText("JJA 19", w / 2, 441); });
  pezzo(geo(new THREE.PlaneGeometry(1.84, 1.82)), std(0xffffff, {map:dietro, roughness:0.3}), 0, 1.42, 2.475, scocca, false);
  const fianco = disegno(1024, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#07131f"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "800 130px Archivo,sans-serif"; x.fillText("ATHENA", w / 2, 92); x.font = "700 64px Archivo,sans-serif"; x.fillText("TRASPORTI", w / 2, 190); });
  for (const u of [-1, 1]){ const m = pezzo(geo(new THREE.PlaneGeometry(3.3, 0.85)), std(0xffffff, {map:fianco, transparent:true, polygonOffset:true, polygonOffsetFactor:-2}), u * 1.115, 1.6, 0.5, scocca, false); m.rotation.y = u * Math.PI / 2;
    pezzo(gFan, rosso, u * 0.9, 0.98, 2.5, scocca, false); const b = bagliore(0xff2438, 1.1, 0.8); b.position.set(u * 0.9, 0.98, 2.62); scocca.add(b); pezzo(geo(new THREE.BoxGeometry(0.34, 0.2, 0.06)), bianco, u * 0.68, 0.92, -2.8, scocca, false); }
  pezzo(geo(new THREE.BoxGeometry(2.02, 0.2, 0.2)), nero, 0, 0.5, 2.52, scocca);
  const ruoteF = ruote(F, 0.9, [1.55, -1.75]);
  const fari = new THREE.SpotLight(0xfff0d0, 90, 46, 0.5, 0.7, 1.6); fari.position.set(0, 1, -2.9); fari.target.position.set(0, 0, -16); F.add(fari, fari.target);

  const gAuto = {corpo:tonda(1.86, 0.66, 4.1, 0.16), cab:tonda(1.56, 0.62, 2.1, 0.2), par:geo(new THREE.BoxGeometry(1.84, 0.2, 0.14)), fan:geo(new THREE.BoxGeometry(0.42, 0.13, 0.05)), tar:geo(new THREE.BoxGeometry(0.5, 0.12, 0.03))};
  const mAuto = TINTE.map(c => std(c, {roughness:0.25, metalness:0.35, envMapIntensity:1.3})), mTar = std(0xf0f0f0);
  const strisce = disegno(256, 64, (x, w, h) => { x.fillStyle = "#f6f4ee"; x.fillRect(0, 0, w, h); x.fillStyle = "#d8202e"; for (let i = -1; i < 6; i++){ x.beginPath(); x.moveTo(i * 52, h); x.lineTo(i * 52 + 26, h); x.lineTo(i * 52 + 62, 0); x.lineTo(i * 52 + 36, 0); x.fill(); } });
  const nere = disegno(256, 128, (x, w, h) => { x.fillStyle = "#ff8a12"; x.fillRect(0, 0, w, h); x.fillStyle = "#1a1a1a"; for (let i = -2; i < 6; i++){ x.beginPath(); x.moveTo(i * 64, h); x.lineTo(i * 64 + 32, h); x.lineTo(i * 64 + 110, 0); x.lineTo(i * 64 + 78, 0); x.fill(); } });
  const scatolaPacco = disegno(128, 128, x => { x.fillStyle = "#c68b4e"; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 300; i++){ x.fillStyle = "rgba(90,55,20,.12)"; x.fillRect((i * 37) % 128, (i * 71) % 128, 12, 1); } x.fillStyle = "#e9cf9c"; x.fillRect(52, 0, 24, 128); x.fillStyle = "#7a4d1f"; x.font = "800 26px sans-serif"; x.textAlign = "center"; x.fillText("JJA", 28, 112); });
  const mPacco = std(0xffffff, {map:scatolaPacco}), mStr = std(0xffffff, {map:strisce, roughness:0.5}), mNere = std(0xffffff, {map:nere, roughness:0.6}), mCono = std(0xff6a12), grigio = std(0xaab2bb, {metalness:0.4}), gCono = geo(new THREE.ConeGeometry(0.2, 0.62, 12)), gAsse = geo(new THREE.BoxGeometry(2.5, 0.3, 0.06)), gPiede = geo(new THREE.BoxGeometry(0.08, 0.86, 0.5)), gBlocco = geo(new THREE.BoxGeometry(2.5, 1.15, 0.9)), gPacco = geo(new THREE.BoxGeometry(0.85, 0.7, 0.85)), gLampo = geo(new THREE.SphereGeometry(0.11, 10, 8));
  const fabbrica = {
    auto(c){ const g = new THREE.Group(), m = mAuto[c.tinta || 0]; pezzo(gAuto.corpo, m, 0, 0.66, 0, g); pezzo(gAuto.cab, vetro, 0, 1.2, 0.1, g); pezzo(geo1("tettuccio", () => tonda(1.4, 0.1, 1.5, 0.04)), m, 0, 1.53, 0.1, g); pezzo(gAuto.par, nero, 0, 0.42, 2.05, g);
      for (const u of [-1, 1]){ pezzo(gAuto.fan, rosso, u * 0.66, 0.78, 2.06, g, false); const b = bagliore(0xff2438, 0.9, 0.7); b.position.set(u * 0.66, 0.78, 2.2); g.add(b); } pezzo(gAuto.tar, mTar, 0, 0.62, 2.07, g, false); g.userData.ruote = ruote(g, 0.84, [1.3, -1.3]); return g; },
    transenna(){ const g = new THREE.Group(); pezzo(gAsse, mStr, 0, 0.74, 0, g); pezzo(gAsse, mStr, 0, 0.36, 0, g); for (const u of [-1, 1]){ pezzo(gPiede, grigio, u * 1.05, 0.43, 0, g); const l = pezzo(gLampo, arancio, u * 1.05, 1.0, 0, g, false), b = bagliore(0xff9a1a, 1.3); b.position.copy(l.position); g.add(b); (g.userData.lampi = g.userData.lampi || []).push([l, b, u]); } return g; },
    cantiere(){ const g = new THREE.Group(); pezzo(gBlocco, mNere, 0, 0.6, 0, g); for (const u of [-1, 0, 1]){ const c = pezzo(gCono, mCono, u * 0.95, 0.31, 1.0, g); void c; } for (const u of [-1, 1]){ const l = pezzo(gLampo, arancio, u * 1.05, 1.3, 0, g, false), b = bagliore(0xff9a1a, 1.7); b.position.copy(l.position); g.add(b); (g.userData.lampi = g.userData.lampi || []).push([l, b, u]); } return g; },
    pacco(){ const g = new THREE.Group(), s = pezzo(gPacco, mPacco, 0, 0.85, 0, g), b = bagliore(0xffd60a, 2.6, 0.55); b.position.y = 0.85; g.add(b); g.userData.pacco = s; return g; } };
  const tenute = {}; function geo1(k, fa){ return tenute[k] || (tenute[k] = fa()); }
  const vive = new Map(), scorta = {};   // id della cosa → il suo modello; quelli finiti si riusano
  const scintille = []; function esplodi(x, y, z, colore, n, forza){ const pos = new Float32Array(n * 3), vel = []; for (let i = 0; i < n; i++){ pos.set([x, y, z], i * 3); vel.push([(Math.random() - 0.5) * forza, Math.random() * forza * 0.8, (Math.random() - 0.3) * forza]); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({map:alone, size:0.5, color:colore, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}), p = new THREE.Points(g, m); p.frustumCulled = false; S.add(p); scintille.push({p, vel, t:0}); }

  const st = {x:0, yaw:0, roll:0, schianto:0, pacchi:0, cx:0};
  const segue = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
  const F2 = fluidita(); let largo = 0, alto0 = 0, perso = false; tela.addEventListener("webglcontextlost", () => { perso = true; });
  // tutto pronto prima di partire: una cosa per tipo e una scintilla, disegnate una volta e messe via (se no si compilano in corsa)
  { const prove = []; for (const c of [...TINTE.map((_, tinta) => ({tipo:"auto", tinta})), {tipo:"transenna"}, {tipo:"cantiere"}, {tipo:"pacco"}]) for (let n = 0; n < 2; n++){ const tipo = c.tipo === "auto" ? "auto" + c.tinta : c.tipo, g = fabbrica[c.tipo](c); g.userData.tipo = tipo; g.position.set(0, 0, -20); S.add(g); prove.push(g); (scorta[tipo] = scorta[tipo] || []).push(g); }
    esplodi(0, -50, -20, 0xffffff, 2, 1); if (F2.gradino >= 2) ombreVia(R, S); prepara(R, S, cam); for (const g of prove) S.remove(g); }
  function misura(w, h){ largo = w; alto0 = h; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, FINEZZA[F2.gradino])); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  // torna false quando il telefono non ce la fa: furgone.js passa al disegno piatto. Il gradino cambia senza ricostruire la scena
  function disegna(s, dt, SALTO, partito){
    if (perso) return false; const cambio = F2.conta(); if (cambio === "basta") return false; if (cambio === "scendi"){ misura(largo, alto0); if (F2.gradino >= 2) ombreVia(R, S); }
    const t = s.tempo, metri = s.metri; asfalto.offset.y = (metri / 16) % 1; giraGiostre(metri);
    const meta = (s.corsia - 1) * CORSIA, prima = st.x; st.x = segue(st.x, meta, 9, dt); const lato = dt > 0 ? (st.x - prima) / dt : 0;
    st.yaw = segue(st.yaw, -lato * 0.022, 10, dt); st.roll = segue(st.roll, lato * 0.012, 8, dt);
    const f = s.salto > 0 ? 1 - s.salto / SALTO : 0, alto = s.salto > 0 ? Math.sin(Math.PI * f) * 1.5 : 0;
    F.position.set(st.x, alto, 0); F.rotation.set(s.salto > 0 ? Math.cos(Math.PI * f) * 0.16 : 0, st.yaw, 0); scocca.rotation.z = st.roll; scocca.position.y = partito && !s.finito ? Math.sin(t * 31) * 0.012 + Math.sin(t * 17) * 0.01 : 0;
    ruoteF.forEach((r, i) => { r.rotation.x = -metri / 0.36; r.rotation.y = i % 2 ? st.yaw * 2.2 : 0; });
    if (s.finito){ if (!st.schianto) { esplodi(st.x, 1, -2.6, 0xffa030, 70, 15); esplodi(st.x, 1, -2.6, 0xfff0c0, 30, 9); } st.schianto += dt; const k = Math.min(1, st.schianto * 2.2); F.rotation.y = st.yaw + k * 0.5; F.rotation.z = Math.sin(k * Math.PI) * 0.22; F.position.y = Math.sin(k * Math.PI) * 0.7; }
    if (s.pacchi > st.pacchi){ st.pacchi = s.pacchi; esplodi(st.x, 1.2, -2.4, 0xffd60a, 34, 7); }
    // le cose in strada
    const qui = new Set();
    for (const c of s.cose){ const k = c.id + c.tipo; qui.add(k); let g = vive.get(k); if (!g){ const tipo = c.tipo === "auto" ? "auto" + (c.tinta || 0) : c.tipo; g = (scorta[tipo] = scorta[tipo] || []).pop() || fabbrica[c.tipo](c); g.userData.tipo = tipo; S.add(g); vive.set(k, g); }
      g.position.set((c.corsia - 1) * CORSIA, 0, -c.y); if (g.userData.ruote) g.userData.ruote.forEach(r => { r.rotation.x = -t * 20; });
      if (g.userData.lampi) for (const [l, b, u] of g.userData.lampi){ const on = Math.sin(t * 9 + u * 1.6) > 0; l.scale.setScalar(on ? 1 : 0.6); b.visible = on; } if (g.userData.pacco){ g.userData.pacco.rotation.y = t * 2.4; g.userData.pacco.position.y = 0.9 + Math.sin(t * 5 + c.id) * 0.12; } }
    for (const [k, g] of vive) if (!qui.has(k)){ S.remove(g); vive.delete(k); scorta[g.userData.tipo].push(g); }
    for (let i = scintille.length - 1; i >= 0; i--){ const z = scintille[i], P = z.p.geometry.attributes.position; z.t += dt; z.vel.forEach((v, k) => { v[1] -= 14 * dt; P.setXYZ(k, P.getX(k) + v[0] * dt, Math.max(0.05, P.getY(k) + v[1] * dt), P.getZ(k) + v[2] * dt); }); P.needsUpdate = true; z.p.material.opacity = Math.max(0, 1 - z.t / 0.9); if (z.t > 0.9){ S.remove(z.p); z.p.geometry.dispose(); z.p.material.dispose(); scintille.splice(i, 1); } }
    // la telecamera: dietro, un po' in ritardo; più si corre più si apre
    const veloce = Math.min(1, Math.max(0, (s.velocita - 14) / 28)), alta = cam.aspect < 0.8; st.cx = segue(st.cx, st.x * 0.72, 5, dt); const sc = s.finito ? Math.max(0, 1 - st.schianto * 1.4) * 0.5 : veloce * 0.02;
    cam.position.set(st.cx + (Math.random() - 0.5) * sc, (alta ? 5.0 : 3.7) + alto * 0.3 + (Math.random() - 0.5) * sc, alta ? 9.6 : 7.6); cam.lookAt(st.cx * 0.9 + st.x * 0.1, alta ? 0.5 : 1.3, -8); cam.rotation.z += -lato * 0.0022;
    const fov = (alta ? 64 : 56) + veloce * 13; if (Math.abs(fov - cam.fov) > 0.05){ cam.fov = fov; cam.updateProjectionMatrix(); }
    R.render(S, cam); return true; }
  return {tela, misura, disegna, cose:() => vive.size, ferma(){ via.forEach(x => x.dispose && x.dispose()); S.traverse(o => o.isInstancedMesh && o.dispose()); R.dispose(); R.forceContextLoss(); tela.remove(); }};
}
