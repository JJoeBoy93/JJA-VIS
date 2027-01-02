// IL PALCO 3D DELLA SALA — 1/1/2027. Ogni gioco ha le regole da una parte e il disegno dall'altra: qui c'è quello che serve a
// tutti per disegnare in 3D (luce, riflessi, ombre, scintille, aloni), e in scene3d.js la scena di ognuno.
// La telecamera guarda dritta il piano z=0, dove 1 unità = 1 pixel del campo: quello che è a z=0 sta ESATTAMENTE dov'era nel
// disegno piatto, quindi dita, comandi e collisioni non cambiano. Davanti resta la tela di prima, per scritte e tasti.
// Se il telefono arranca: prima meno punti, poi niente ombre, infine il disegno piatto (fluidita()).
import * as THREE from "three";
export { THREE };

export function palco(campo, davanti, {fov = 30} = {}){
  const tela = document.createElement("canvas"); tela.className = "palco-3d"; tela.style.cssText = "position:absolute;left:0;top:0;display:block;pointer-events:none";
  const R = new THREE.WebGLRenderer({canvas:tela, antialias:true, powerPreference:"high-performance"});
  if (getComputedStyle(campo).position === "static") campo.style.position = "relative";
  // la tela piatta sta sopra per ordine, senza z-index: con lo z-index copriva le frecce del serpentone (JJ, 2/1/2027)
  if (getComputedStyle(davanti).position === "static") davanti.style.position = "relative"; campo.prepend(tela);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 1, 6000), radice = new THREE.Group(), via = []; S.add(radice);
  const tieni = x => { via.push(x); return x; };
  // i riflessi: una stanza buia con pannelli chiari
  { const s = new THREE.Scene(), b = (c, k) => tieni(new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k), side:THREE.DoubleSide})), g = tieni(new THREE.PlaneGeometry(5, 1.6));
    s.add(new THREE.Mesh(tieni(new THREE.BoxGeometry(12, 12, 12)), tieni(new THREE.MeshBasicMaterial({color:0x10182a, side:THREE.BackSide}))));
    for (const [c, k, x, y, z, rx, ry] of [[0xffffff, 7, 0, 5.5, 1, Math.PI / 2, 0], [0x7fd4ff, 4, -5.5, 1, 1, 0, Math.PI / 2], [0xffb27a, 4, 5.5, 0, 1, 0, Math.PI / 2], [0xffffff, 2, 0, 1, 5.6, 0, 0]]){ const p = new THREE.Mesh(g, b(c, k)); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); s.add(p); }
    const pm = new THREE.PMREMGenerator(R); S.environment = tieni(pm.fromScene(s, 0.02)).texture; S.environmentIntensity = 0.55; pm.dispose(); }
  S.add(new THREE.HemisphereLight(0xcfe0ff, 0x202838, 0.5));
  const sole = new THREE.DirectionalLight(0xfff1dc, 2.1); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); sole.shadow.bias = -0.0015; sole.shadow.radius = 4; S.add(sole, sole.target);

  const std = (c, o = {}) => tieni(new THREE.MeshStandardMaterial({color:c, roughness:0.35, metalness:0.1, ...o}));
  const luce = (c, k = 1.5) => tieni(new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k), toneMapped:false}));
  const geo = g => tieni(g);
  const disegno = (w, h, fa) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fa(c.getContext("2d"), w, h); const t = tieni(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const alone = disegno(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.22, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  // un blocco con gli spigoli smussati, centrato, lato x alto x profondo
  const smussato = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r * 0.5, 0, Math.PI / 2); s.absarc(-a, b, r * 0.5, Math.PI / 2, Math.PI); s.absarc(-a, -b, r * 0.5, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r * 0.5, Math.PI * 1.5, Math.PI * 2);
    const g = new THREE.ExtrudeGeometry(s, {depth:d - r, bevelEnabled:true, bevelThickness:r / 2, bevelSize:r / 2, bevelSegments:2, curveSegments:4}); g.translate(0, 0, -(d - r) / 2); return tieni(g); };
  const pezzo = (g, m, x = 0, y = 0, z = 0, padre = radice, ombra = true) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = ombra; q.receiveShadow = true; padre.add(q); return q; };

  // tante cose uguali in un disegno solo: a ogni fotogramma si svuota, si rimette, si chiude
  const vasche = [], o3 = new THREE.Object3D(), cc = new THREE.Color();
  function tanti(g, m, max, {ombra = true, padre = radice, colori = false} = {}){ const im = new THREE.InstancedMesh(g, m, max); im.castShadow = ombra; im.receiveShadow = ombra; im.frustumCulled = false; im.count = 0; if (colori) im.setColorAt(0, cc.set(0xffffff)); padre.add(im);
    const v = {im, n:0, metti(x, y, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, c){ if (v.n >= max) return; o3.position.set(x, y, z); o3.rotation.set(rx, ry, rz); o3.scale.set(sx, sy, sz); o3.updateMatrix(); im.setMatrixAt(v.n, o3.matrix); if (c !== undefined) im.setColorAt(v.n, cc.set(c)); v.n++; }}; vasche.push(v); return v; }
  const gPiano = tieni(new THREE.PlaneGeometry(1, 1)), mAloni = tieni(new THREE.MeshBasicMaterial({map:alone, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false}));
  const aloni = tanti(gPiano, mAloni, 160, {ombra:false, colori:true}); aloni.im.renderOrder = 5;
  const bagliore = (x, y, z, misura, c, forza = 1) => { cc.set(c).multiplyScalar(forza); const k = cc.clone(); aloni.metti(x, y, z, misura, misura, 1, 0, 0, 0, k); };

  // scintille: con gravità, rimbalzano poco, si spengono. In unità della scena
  const N = 420, gS = tieni(new THREE.BufferGeometry()), pS = new Float32Array(N * 3).fill(1e6), cS = new Float32Array(N * 3), vS = [], baseS = []; for (let i = 0; i < N; i++){ vS.push([0, 0, 0, 0, 1]); baseS.push([0, 0, 0]); } let qS = 0;
  gS.setAttribute("position", new THREE.BufferAttribute(pS, 3)); gS.setAttribute("color", new THREE.BufferAttribute(cS, 3));
  const mS = tieni(new THREE.PointsMaterial({map:alone, size:13, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false})), punti = new THREE.Points(gS, mS); punti.frustumCulled = false; punti.renderOrder = 6; radice.add(punti);
  let gravita = 260, scossa = 0;
  function scintille(x, y, z, colore, n = 14, forza = 170, vita = 0.7){ for (let i = 0; i < n; i++){ const k = qS = (qS + 1) % N, a = Math.random() * 6.283, b = Math.random() * 2 - 1, q = forza * (0.25 + Math.random() * 0.75), r = Math.sqrt(1 - b * b); pS.set([x, y, z], k * 3); vS[k] = [Math.cos(a) * r * q, Math.sin(a) * r * q + forza * 0.15, b * q * 0.8, vita * (0.6 + Math.random() * 0.6), vita]; cc.set(Array.isArray(colore) ? colore[i % colore.length] : colore); baseS[k] = [cc.r * 1.6, cc.g * 1.6, cc.b * 1.6]; } }

  let w = 390, h = 700, scala = 1, ox0 = 0, oy0 = 0, passo = 0;
  const api = {THREE, S, R, cam, radice, sole, std, luce, geo, disegno, smussato, pezzo, tanti, bagliore, scintille, alone, tieni,
    gravita(g){ gravita = g; }, scuoti(k){ scossa = Math.min(14, Math.max(scossa, k)); }, get w(){ return w; }, get h(){ return h; },
    // (larghezza, altezza) in pixel; il mondo del gioco parte da (ox, oy) ed è grande «sc»
    misura(l, a, ox = 0, oy = 0, sc = 1){ w = l; h = a; scala = sc; ox0 = ox; oy0 = oy; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, FINEZZA[passo])); R.setSize(w, h); cam.aspect = w / h; cam.near = h * 0.3; cam.far = h * 9; cam.updateProjectionMatrix(); radice.position.set(-w / 2 + ox, h / 2 - oy, 0); radice.scale.setScalar(sc); mS.size = 13 * sc;
      sole.position.set(-w * 0.35, h * 0.45, h * 0.9); const c = sole.shadow.camera, q = Math.max(w, h) * 0.62; Object.assign(c, {left:-q, right:q, top:q, bottom:-q, near:1, far:h * 3}); c.updateProjectionMatrix(); },
    // un gradino più leggero SENZA ricostruire niente: si cambia la finezza, e all'ultimo le ombre spariscono con una mappa vuota
    // (spegnerle davvero farebbe ricompilare tutti i materiali a metà partita: JJ, 1/1/2027, «diventa nero lo schermo e si ferma»)
    gradino(g){ passo = g; api.misura(w, h, ox0, oy0, scala); if (g >= 2) ombreVia(R, S); },
    // prima di mostrarsi: tutto compilato e mandato alla scheda, anche quello che adesso è nascosto
    prepara(){ prepara(R, S, cam); },
    inizio(){ for (const v of vasche) v.n = 0; },
    fine(dt, t = 0, dondola = 1){ for (const v of vasche){ v.im.count = v.n; v.im.instanceMatrix.needsUpdate = true; if (v.im.instanceColor) v.im.instanceColor.needsUpdate = true; }
      for (let i = 0; i < N; i++){ const v = vS[i]; if (v[3] <= 0) continue; v[3] -= dt; if (v[3] <= 0){ pS[i * 3] = 1e6; continue; } v[1] -= gravita * dt; pS[i * 3] += v[0] * dt; pS[i * 3 + 1] += v[1] * dt; pS[i * 3 + 2] += v[2] * dt; const f = Math.min(1, v[3] / v[4] * 1.4); cS[i * 3] = baseS[i][0] * f; cS[i * 3 + 1] = baseS[i][1] * f; cS[i * 3 + 2] = baseS[i][2] * f; }
      gS.attributes.position.needsUpdate = gS.attributes.color.needsUpdate = true;
      scossa *= Math.exp(-dt * 7); const D = h / 2 / Math.tan(cam.fov * Math.PI / 360); cam.position.set(Math.sin(t * 0.35) * w * 0.018 * dondola + (Math.random() - 0.5) * scossa, Math.cos(t * 0.27) * h * 0.010 * dondola + (Math.random() - 0.5) * scossa, D); cam.lookAt(0, 0, 0); R.render(S, cam); },
    ferma(){ S.traverse(o => o.isInstancedMesh && o.dispose()); via.forEach(x => x.dispose && x.dispose()); R.dispose(); R.forceContextLoss(); tela.remove(); }};
  return api;
}

// ── la fluidità, uguale per tutti i giochi ── si conta con l'orologio vero (il dt dei giochi è tagliato). Tre gradini: fine, medio,
// leggero; se anche leggero va sotto i 15 fotogrammi al secondo si torna al disegno piatto. Il gradino trovato vale per tutta la
// visita: la partita dopo comincia già giusta, senza cambiare a metà
// senza scheda grafica (il collaudo, qualche computer vecchio) si disegnano meno punti
let software = false; try { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"); software = /swiftshader|llvmpipe|software/i.test(String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "")); g.getExtension("WEBGL_lose_context")?.loseContext(); } catch (_) {}
export const FINEZZA = software ? [1, 0.85, 0.7] : [2, 1.7, 1.4];
let ricordato = 0; try { ricordato = Math.min(2, sessionStorage.getItem("jjavis-giochi-gradino2") | 0); } catch (_) {}
export function fluidita(){ let g = ricordato, da = 0, prima = 0, n = 0, piano = 0;
  return {get gradino(){ return g; },
    // torna "scendi" quando il gradino è cambiato, "basta" quando non ce la fa, se no null
    conta(ora = performance.now()){ if (globalThis.__lento) return null; if (!prima || ora - prima > 400){ prima = da = ora; n = 0; return null; } prima = ora; n++; if (ora - da < 1500) return null;
      const fps = n * 1000 / (ora - da); da = ora; n = 0; if (g < 2){ // due finestre di fila sotto i 27: una sola è un intoppo, e col risparmio energetico molti telefoni vanno a 30 fissi
        if (fps >= 27){ piano = 0; return null; } if (++piano < 2) return null; piano = 0; g++; ricordato = g; try { sessionStorage.setItem("jjavis-giochi-gradino2", g); } catch (_) {} return "scendi"; }
      piano = fps < 15 ? piano + 1 : 0; return piano >= 2 ? "basta" : null; }}; }
export function ombreVia(R, S){ S.traverse(o => { if (!o.isLight) o.castShadow = false; }); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; }
export function prepara(R, S, cam){ const nascosti = [], scartati = []; S.traverse(o => { if (!o.visible){ nascosti.push(o); o.visible = true; } if (o.frustumCulled && !o.isLight){ scartati.push(o); o.frustumCulled = false; } });
  try { R.compile(S, cam); S.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ["map", "emissiveMap", "normalMap"]) if (m[k] && m[k].image) R.initTexture(m[k]); }); R.render(S, cam); }
  finally { for (const o of nascosti) o.visible = false; for (const o of scartati) o.frustumCulled = true; } }

// quello che chiama un gioco: monta la sua scena (scene3d.js), già pronta, e sorveglia la fluidità
export async function monta(nome, campo, davanti){
  const scene = await import("./scene3d.js"), P = palco(campo, davanti); let scena, perso = false; const F = fluidita();
  P.R.domElement.addEventListener("webglcontextlost", () => { perso = true; });
  try { scena = scene[nome](P); P.misura(campo.clientWidth || 390, campo.clientHeight || 700); if (F.gradino) P.gradino(F.gradino); P.prepara(); } catch (e){ P.ferma(); throw e; }
  return {misura:P.misura, ferma:P.ferma,
    // disegna; torna false quando il telefono non ce la fa più: il gioco allora torna al disegno piatto. Il gradino si cambia PRIMA
    // di disegnare: cambiare la misura svuota la tela, e farlo dopo lasciava un fotogramma nero
    disegna(dati, dt){ if (perso) return false; const c = F.conta(); if (c === "basta") return false; if (c === "scendi") P.gradino(F.gradino); P.inizio(); scena(dati, dt); return true; }};
}
