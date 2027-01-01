// DENTRO I PALAZZI — 1/1/2027. Prima ogni stanza era la stessa scatola blu con la griglia per terra. Qui ogni stanza ha il suo
// pavimento, le sue pareti e le sue lampade, con luce vera, ombre e riflessi. I mobili e i loro posti restano quelli di
// citta.html (ARREDI): qui si veste soltanto, e quello che si aggiunge sta contro i muri o in alto, dove non si cammina.
import * as THREE from "three";

// pavimento, pareti (e colore), zoccolatura in legno, luce, e dove pendono le lampade
export const STILI={
  cafe:{terra:"parquet",muro:"mattoni",tinta:"#b87250",luce:0xffd2a0,forza:1.0,pende:[[-2.5,1.6],[2.2,1.4],[3.6,-3.6],[-4.2,-3.4],[-2.4,-3.4]],piante:true,quadri:true},
  ristorante:{terra:"cotto",muro:"intonaco",tinta:"#a8583a",zoccolo:"#4a2a1a",luce:0xffc890,forza:0.95,pende:[[-4.6,0.2],[-4.6,3.0],[4.6,0.2],[4.6,3.0],[4.3,-4.2]],piante:true,quadri:true},
  sartoria:{terra:"spina",muro:"intonaco",tinta:"#c9b7a0",zoccolo:"#5a4636",luce:0xfff0dc,forza:1.15,tappeto:"#5b2338",faretti:true,piante:true},
  bottega:{terra:"parquet",muro:"intonaco",tinta:"#b9a482",zoccolo:"#4a3323",luce:0xffe2b8,forza:1.1,pende:[[-0.9,-1.2],[0.9,-1.2]],faretti:true,piante:true},
  radio:{terra:"scuro",muro:"doghe",tinta:"#5b3d28",luce:0xffd9ae,forza:0.85,tappeto:"#123a4c",faretti:true,piante:true},
  forgia:{terra:"cemento",muro:"mattoni",tinta:"#80594c",luce:0xffdcb4,forza:0.85,travi:true,pende:[[3.4,-3.0]]},
  giochi:{terra:null,muro:"intonaco",tinta:"#2a1a4c",luce:0xb9a8ff,forza:0.55,lucido:0.18},
  cinema:{terra:"moquette",muro:"velluto",tinta:"#5a1420",luce:0xffb890,forza:0.5,applique:true},
  palestra:{terra:"gomma",muro:"intonaco",tinta:"#8b959c",luce:0xf2f6ff,forza:1.15,travi:true,strisce:"#2ECC71"},
  borsa:{terra:"marmo",muro:"intonaco",tinta:"#6f8796",zoccolo:"#24313c",luce:0xeaf2ff,forza:1.05,faretti:true,piante:true},
  athena:{terra:"cemento",muro:"intonaco",tinta:"#a9b0b4",luce:0xfff3dc,forza:1.1,travi:true,strisce:"#FFC60A"},
  torre:{terra:"marmo",muro:"intonaco",tinta:"#54718a",zoccolo:"#1d2c3a",luce:0xeaf2ff,forza:1.1,faretti:true,piante:true}};
export const stileDi=id=>STILI[id]||(String(id).startsWith("torre")?{...STILI.torre,piante:false}:STILI.borsa);

const tela=(w,h)=>{ const c=document.createElement("canvas"); c.width=w; c.height=h; return c; };
const caso=s=>()=>((s=(s*16807)%2147483647)/2147483647);
// un quadrato di 2 metri, ripetibile, di ogni materiale: [colore, quanto è liscio, forza del rilievo]
const FATTI=new Map();
function materia(nome, tinta="#808080"){ const k=nome+tinta; if(FATTI.has(k)) return FATTI.get(k); const N=512, c=tela(N,N), x=c.getContext("2d"), r=caso(nome.length*977+13), m=N/2; let ruvido=0.7, forza=2;
  const macchie=(n,chiaro,scuro,g0=3,g1=14)=>{ for(let i=0;i<n;i++){ const a=r()*N,b=r()*N,q=g0+r()*g1; x.fillStyle=r()<.5?scuro:chiaro; for(const dx of [-N,0,N]) for(const dy of [-N,0,N]){ if(a+dx<-q||a+dx>N+q||b+dy<-q||b+dy>N+q) continue; x.beginPath(); x.arc(a+dx,b+dy,q,0,7); x.fill(); } } };
  const asse=(a,b,w,h,tono)=>{ const g=x.createLinearGradient(a,b,a,b+h); g.addColorStop(0,tono[0]); g.addColorStop(1,tono[1]); x.fillStyle=g; x.fillRect(a,b,w,h); for(let i=0;i<7;i++){ x.strokeStyle=`rgba(40,20,8,${.08+r()*.16})`; x.lineWidth=.6+r()*1.6; const u=a+r()*w; x.beginPath(); x.moveTo(u,b); x.bezierCurveTo(u+(r()-.5)*6,b+h*.3,u+(r()-.5)*6,b+h*.7,u,b+h); x.stroke(); } x.strokeStyle="rgba(15,8,4,.75)"; x.lineWidth=2; x.strokeRect(a,b,w,h); };
  const legni=nome==="scuro"?[["#3b2a20","#332319"],["#423025","#37271c"],["#30221a","#2b1d14"]]:[["#a8764a","#97663c"],["#b6845a","#a2724a"],["#936238","#85562f"],["#a06d42","#b07c50"]];
  if(nome==="parquet"||nome==="scuro"){ const w=N/8; for(let i=0;i<8;i++){ const o=(i*197)%N; asse(i*w,o-N,w,N,legni[i%legni.length]); asse(i*w,o,w,N,legni[(i*2+1)%legni.length]); } ruvido=0.38; forza=1.4; }
  else if(nome==="spina"){ x.fillStyle="#b08a60"; x.fillRect(0,0,N,N); const L=N/4, w=N/16; for(let c0=-1;c0<5;c0++) for(let i=-5;i<21;i++){ x.save(); x.translate(c0*L,i*w*1.4142); x.transform(1,c0%2?-1:1,0,1,0,c0%2?L:0); asse(0,0,L,w*1.32,[["#c29c70","#b58e62"],["#b48d61","#a98054"],["#cba77c","#bd966a"]][(i+c0+9)%3]); x.restore(); } ruvido=0.4; forza=1.2; }
  else if(nome==="cotto"){ const w=N/4; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const t=r(); x.fillStyle=`hsl(${14+t*8},${44+t*10}%,${31+r()*9}%)`; x.fillRect(i*w,j*w,w,w); } macchie(500,"rgba(255,200,160,.05)","rgba(40,10,0,.07)"); x.strokeStyle="#2c1a14"; x.lineWidth=5; for(let i=0;i<=4;i++){ x.beginPath(); x.moveTo(i*w,0); x.lineTo(i*w,N); x.moveTo(0,i*w); x.lineTo(N,i*w); x.stroke(); } ruvido=0.45; forza=2.4; }
  else if(nome==="marmo"){ const w=N/2; for(let i=0;i<2;i++) for(let j=0;j<2;j++){ x.save(); x.beginPath(); x.rect(i*w,j*w,w,w); x.clip(); x.fillStyle=(i+j)%2?"#c9ccd0":"#39454f"; x.fillRect(i*w,j*w,w,w); for(let k=0;k<9;k++){ x.strokeStyle=(i+j)%2?`rgba(90,98,110,${.1+r()*.25})`:`rgba(220,230,240,${.08+r()*.22})`; x.lineWidth=.6+r()*2.4; let a=i*w+r()*w,b=j*w+r()*w; x.beginPath(); x.moveTo(a,b); for(let q=0;q<7;q++){ a+=(r()-.3)*60; b+=(r()-.4)*60; x.lineTo(a,b); } x.stroke(); } x.restore(); } x.strokeStyle="rgba(10,14,18,.7)"; x.lineWidth=2; x.strokeRect(0,0,w,w); x.strokeRect(w,w,w,w); ruvido=0.13; forza=0.35; }
  else if(nome==="cemento"){ x.fillStyle="#7d7b78"; x.fillRect(0,0,N,N); macchie(700,"rgba(255,255,255,.016)","rgba(0,0,0,.02)",8,44); macchie(900,"rgba(255,255,255,.10)","rgba(0,0,0,.14)",.5,1.4); x.strokeStyle="rgba(20,20,20,.55)"; x.lineWidth=3; x.strokeRect(0,0,N,N); ruvido=0.5; forza=1.3; }
  else if(nome==="moquette"||nome==="velluto"){ x.fillStyle=nome==="velluto"?tinta:"#4a1019"; x.fillRect(0,0,N,N); for(let i=0;i<16000;i++){ x.fillStyle=r()<.5?"rgba(0,0,0,.16)":"rgba(255,170,150,.07)"; x.fillRect(r()*N,r()*N,1.5,3); } if(nome==="velluto"){ for(let i=0;i<8;i++){ const g=x.createLinearGradient(i*64,0,i*64+64,0); g.addColorStop(0,"rgba(0,0,0,.55)"); g.addColorStop(.45,"rgba(255,140,120,.14)"); g.addColorStop(1,"rgba(0,0,0,.55)"); x.fillStyle=g; x.fillRect(i*64,0,64,N); } } else { x.strokeStyle="rgba(214,160,70,.32)"; x.lineWidth=5; for(const [a,b] of [[0,0],[m,m],[N,0],[0,N],[N,N]]){ x.beginPath(); x.arc(a,b,70,0,7); x.stroke(); x.beginPath(); x.arc(a,b,26,0,7); x.stroke(); } } ruvido=1; forza=1.6; }
  else if(nome==="gomma"){ x.fillStyle="#23262a"; x.fillRect(0,0,N,N); for(let i=0;i<2600;i++){ x.fillStyle=["#4a5057","#2f6f4a","#15171a","#5f666e"][i%4]; x.fillRect(r()*N,r()*N,1+r()*3,1+r()*3); } x.strokeStyle="#111315"; x.lineWidth=3; x.strokeRect(0,0,m,m); x.strokeRect(m,m,m,m); ruvido=0.85; forza=1.2; }
  else if(nome==="mattoni"){ x.fillStyle="#3a2b25"; x.fillRect(0,0,N,N); const h=N/16, w=N/5; const q=new THREE.Color(tinta), o={h:0,s:0,l:0}; q.getHSL(o); for(let j=0;j<16;j++) for(let i=-1;i<6;i++){ const g=(i+5)%5*31+j*7, t=Math.abs(Math.sin(g*12.9)*43758.5)%1, u=i*w+(j%2)*w/2; x.fillStyle=`hsl(${o.h*360+t*8-4},${o.s*100}%,${o.l*100*(.72+t*.5)}%)`; x.fillRect(u+2.5,j*h+2.5,w-5,h-5); } macchie(700,"rgba(255,220,190,.05)","rgba(0,0,0,.08)",1,7); ruvido=0.9; forza=3.4; }
  else if(nome==="doghe"){ const w=N/16; const q=new THREE.Color(tinta).getStyle(); x.fillStyle="#120c08"; x.fillRect(0,0,N,N); for(let i=0;i<16;i++){ x.fillStyle=q; x.fillRect(i*w+3,0,w-9,N); const g=x.createLinearGradient(i*w+3,0,i*w+w-6,0); g.addColorStop(0,"rgba(255,220,180,.22)"); g.addColorStop(1,"rgba(0,0,0,.4)"); x.fillStyle=g; x.fillRect(i*w+3,0,w-9,N); } ruvido=0.6; forza=3; }
  else { x.fillStyle=tinta; x.fillRect(0,0,N,N); macchie(700,"rgba(255,255,255,.022)","rgba(0,0,0,.022)",6,30); macchie(1600,"rgba(255,255,255,.05)","rgba(0,0,0,.05)",.6,1.8); ruvido=0.92; forza=0.9; }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; const f={t,ruvido,forza,img:c}; FATTI.set(k,f); return f; }

// una stanzetta di pannelli luminosi: quello che si riflette nel marmo e nei metalli
let riflessi=null;
function ambiente(renderer){ if(riflessi) return riflessi; const s=new THREE.Scene(), b=(c,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide});
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10,5,10),new THREE.MeshBasicMaterial({color:0x2c2a2c,side:THREE.BackSide})));
  for(const [x,z] of [[-2.5,-2.5],[2.5,-2.5],[-2.5,2.5],[2.5,2.5]]){ const p=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.8),b(0xfff0d8,7)); p.rotation.x=Math.PI/2; p.position.set(x,2.4,z); s.add(p); }
  const f=new THREE.Mesh(new THREE.PlaneGeometry(6,2.4),b(0xaecbff,1.6)); f.position.set(0,0.2,4.9); s.add(f); const t=new THREE.Mesh(new THREE.PlaneGeometry(10,10),b(0x4a3a30,1)); t.rotation.x=Math.PI/2; t.position.y=-2.45; s.add(t);
  const pm=new THREE.PMREMGenerator(renderer); riflessi=pm.fromScene(s,0.03).texture; pm.dispose(); return riflessi; }

export function vestiStanza({renderer, luce, S, id, L, P, H}){
  const st=stileDi(id), c=new THREE.Color(); S.environment=ambiente(renderer); S.environmentIntensity=0.42*st.forza; S.background=new THREE.Color(0x05070a);
  const std=(o)=>new THREE.MeshStandardMaterial(o), metti=(g,m,x,y,z,ombra=true)=>{ const q=new THREE.Mesh(g,m); q.position.set(x,y,z); q.castShadow=ombra; q.receiveShadow=true; q.userData.inLuce=true; S.add(q); return q; };
  // il guscio: pareti larghe L e larghe P hanno ripetizioni diverse, così un mattone è grande uguale dappertutto
  const pelle=(f,a,b,o={})=>{ const t=f.t.clone(); t.repeat.set(a/2,b/2); t.needsUpdate=true; const m=std({map:t,roughness:f.ruvido,side:THREE.BackSide,...o}); luce.rilievoDi(m,f.img,f.forza,0.9); return m; };
  const box=S.children.find(o=>o.isMesh&&Array.isArray(o.material)&&o.material.length===6);
  if(box){ const w=materia(st.muro,st.tinta), pl=pelle(w,P,H), pz=pelle(w,L,H), so=pelle(materia("intonaco","#77716a"),L,P,{color:0xd8d2c8,emissive:0x2a2622}), pv=pelle(materia(st.terra||"scuro"),L,P,{envMapIntensity:st.terra==="marmo"?2.2:1.4}); box.material=[pl,pl,so,pv,pz,pz]; box.userData.inLuce=true; box.receiveShadow=true; box.castShadow=false; }
  // le luci: la vecchia semisfera abbassata, una luce dall'alto che fa le ombre
  S.children.filter(o=>o.isHemisphereLight).forEach(l=>{ l.intensity=0.62*st.forza; l.color.set(st.luce); l.groundColor.set(0x3a302a); });
  const lampada=S.children.find(o=>o.isPointLight); if(lampada){ lampada.color.set(st.luce); lampada.intensity=34*st.forza; lampada.distance=26; lampada.position.y=H-0.9; }
  const alto=new THREE.DirectionalLight(st.luce,1.9*st.forza); alto.position.set(-L*0.16,12,P*0.22); alto.target.position.set(0,0,0); alto.shadow.mapSize.set(1024,1024); Object.assign(alto.shadow.camera,{left:-L*.62,right:L*.62,top:P*.7,bottom:-P*.7,near:1,far:22}); alto.shadow.bias=-0.0007; alto.shadow.normalBias=0.035; alto.shadow.radius=4; S.add(alto,alto.target); S.userData.sole=alto;
  // la barra bianca sul soffitto e il filo azzurro per terra erano l'unica luce: restano dove c'entrano (sala giochi, torre)
  if(st.pende||st.faretti&&id!=="torre"||st.applique) S.children.forEach(o=>{ if(o.isMesh&&o.material.isMeshBasicMaterial&&o.geometry.parameters&&(Math.abs(o.geometry.parameters.width-(L-1))<.01&&o.position.y>H-.1||Math.abs(o.geometry.parameters.width-L)<.01&&o.position.y<.1)) o.visible=false; });
  // battiscopa, cornice, zoccolatura
  const legno=std({color:c.set(st.zoccolo||"#1f1c1a").clone(),roughness:0.5}), lati=[[L,0.05,0,-P/2+0.03,0],[L,0.05,0,P/2-0.03,0],[P,0.05,-L/2+0.03,0,1],[P,0.05,L/2-0.03,0,1]];
  for(const [w,d,x,z,g] of lati){ const a=metti(new THREE.BoxGeometry(w,0.16,d),legno,x,0.08,z,false); if(g) a.rotation.y=Math.PI/2; const b=metti(new THREE.BoxGeometry(w,0.14,d*2),legno,x,H-0.07,z,false); if(g) b.rotation.y=Math.PI/2;
    if(st.strisce){ const s=metti(new THREE.BoxGeometry(w,0.28,0.02),std({color:st.strisce,roughness:0.6}),x+(g?-Math.sign(x)*0.0:0),1.35,z,false); if(g) s.rotation.y=Math.PI/2; } }
  if(st.zoccolo) for(const [w,d,x,z,g] of [lati[0],lati[2],lati[3]]){ const a=metti(new THREE.BoxGeometry(w,0.95,0.03),legno,x,0.475,z,false), b=metti(new THREE.BoxGeometry(w,0.06,0.07),legno,x,0.97,z,false); if(g) a.rotation.y=b.rotation.y=Math.PI/2; }
  if(st.travi) for(let z=-P/2+1.2;z<P/2;z+=2.4){ metti(new THREE.BoxGeometry(L,0.3,0.22),std({color:0x3a3d42,metalness:0.6,roughness:0.5}),0,H-0.17,z,false); }
  // le lampade: a sospensione sopra i tavoli, o faretti nel soffitto. L'alone è uno sprite: niente luci in più da calcolare
  const aloneM=new THREE.SpriteMaterial({map:luce.alone,color:c.set(st.luce).clone().multiplyScalar(0.9),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}), acceso=new THREE.MeshBasicMaterial({color:c.set(st.luce).clone().multiplyScalar(1.6),toneMapped:false});
  const alone=(x,y,z,k)=>{ const s=new THREE.Sprite(aloneM); s.position.set(x,y,z); s.scale.setScalar(k); s.userData.inLuce=s.userData.alone=true; S.add(s); };
  const pozza=(x,y,z,k,f=.5)=>{ const q=new THREE.Mesh(new THREE.PlaneGeometry(k,k).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:luce.alone,color:c.set(st.luce).clone().multiplyScalar(f*.32),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4})); q.position.set(x,y,z); q.userData.inLuce=true; S.add(q); };
  const campana=new THREE.LatheGeometry([[0.03,0.30],[0.07,0.28],[0.13,0.18],[0.24,0.02],[0.25,0]].map(p=>new THREE.Vector2(...p)),24), ottone=std({color:0x1c1d20,metalness:0.7,roughness:0.35,side:THREE.DoubleSide});
  for(const [x,z] of st.pende||[]){ const y=2.95; metti(new THREE.CylinderGeometry(0.012,0.012,H-y-0.28,6),ottone,x,(H+y+0.28)/2,z,false); metti(campana,ottone,x,y,z,false); metti(new THREE.SphereGeometry(0.075,12,10),acceso,x,y+0.03,z,false); alone(x,y-0.02,z,1.3); pozza(x,1.012,z,1.5,.7); pozza(x,0.015,z,3.6,.6); }
  if(st.faretti) for(const x of [-L*.34,0,L*.34]) for(const z of [-P*.33,0,P*.3]){ const d=metti(new THREE.CylinderGeometry(0.13,0.13,0.03,18),acceso,x,H-0.012,z,false); void d; alone(x,H-0.1,z,0.9); pozza(x,0.015,z,3.4,.45); }
  if(st.applique) for(const s of [-1,1]) for(const z of [-P*.3,0,P*.3]){ metti(new THREE.CylinderGeometry(0.1,0.06,0.3,14),acceso,s*(L/2-0.12),2.5,z,false); alone(s*(L/2-0.25),2.55,z,1.7); }
  if(st.tappeto){ const t=tela(512,320), x=t.getContext("2d"); x.fillStyle=st.tappeto; x.fillRect(0,0,512,320); x.strokeStyle="#d9b36a"; x.lineWidth=7; x.strokeRect(18,18,476,284); x.lineWidth=2.5; x.strokeRect(34,34,444,252); for(let i=0;i<7;i++) for(let j=0;j<3;j++){ const a=76+i*60,b=80+j*80; x.beginPath(); x.moveTo(a,b-22); x.lineTo(a+16,b); x.lineTo(a,b+22); x.lineTo(a-16,b); x.closePath(); x.stroke(); } const k=new THREE.CanvasTexture(t); k.colorSpace=THREE.SRGBColorSpace; k.anisotropy=8; const q=metti(new THREE.PlaneGeometry(6,3.6).rotateX(-Math.PI/2),std({map:k,roughness:1}),0,0.012,0.6,false); void q; }
  // una pianta nei due angoli accanto alla porta: foglie a ventaglio
  const foglia=new THREE.SphereGeometry(1,8,6).scale(0.09,0.34,0.02).translate(0,0.34,0), verde=std({color:0x3f7a3a,roughness:0.6}), vaso=std({color:0x8a4f34,roughness:0.8}), solidi=[];
  if(st.piante) for(const s of [-1,1]){ const x=s*(L/2-0.55), z=P/2-0.55; metti(new THREE.CylinderGeometry(0.26,0.19,0.46,16),vaso,x,0.23,z); const im=new THREE.InstancedMesh(foglia,verde,26), o=new THREE.Object3D(); for(let i=0;i<26;i++){ const f=i/26; o.position.set(x,0.45+f*0.35,z); o.rotation.set(0,i*2.4,0); o.rotateX(1.15-f*1.0); const q=1.35+Math.sin(i*5)*.25; o.scale.set(q,q,q); o.updateMatrix(); im.setMatrixAt(i,o.matrix); } im.castShadow=im.receiveShadow=true; im.userData.inLuce=true; S.add(im); solidi.push([x,z,0.34]); }
  // quadri: paesaggi fatti di colline, sulle pareti della porta
  if(st.quadri) [[-4.6,0],[4.6,1]].forEach(([x,k])=>{ const t=tela(256,192), y=t.getContext("2d"), g=y.createLinearGradient(0,0,0,192); g.addColorStop(0,k?"#f2b36b":"#7fb4d8"); g.addColorStop(1,k?"#f8e2b0":"#e9f1ee"); y.fillStyle=g; y.fillRect(0,0,256,192); ["#8aa07a","#5d7f58","#3c5b40"].forEach((col,i)=>{ y.fillStyle=col; y.beginPath(); y.moveTo(0,192); for(let u=0;u<=256;u+=8) y.lineTo(u,100+i*26+Math.sin(u/34+i*2+k)*13); y.lineTo(256,192); y.fill(); }); const q=new THREE.CanvasTexture(t); q.colorSpace=THREE.SRGBColorSpace; metti(new THREE.BoxGeometry(1.7,1.3,0.06),std({color:0x5a3a22,roughness:0.5}),x,2.2,P/2-0.05,false); const p=metti(new THREE.PlaneGeometry(1.5,1.1),std({map:q,roughness:0.8}),x,2.2,P/2-0.085,false); p.rotation.y=Math.PI; });
  S.traverse(luce.vestiUno);
  if(st.lucido) S.traverse(o=>{ if(o.isMesh&&o.geometry.type==="PlaneGeometry"&&Math.abs(o.rotation.x+Math.PI/2)<1e-6&&o.material.isMeshStandardMaterial){ o.material.roughness=st.lucido; o.material.envMapIntensity=1.5; } });
  return solidi;
}
