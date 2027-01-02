// I QUARTIERI E IL VERDE — 1/1/2027. Prima: cento scatole lisce e alberi fatti di lastre grandi messe a griglia. Ora ogni palazzo
// ha zoccolo, marcapiani, cornicione, balconi, persiane, tetto; e ogni albero ha rami e fronde piccole che prendono luce da fuori.
// Tutto resta disegnato in blocco: una forma per altezza di palazzo e una per tipo d'albero, ripetute (InstancedMesh).
import * as THREE from "three";
const caso=s=>()=>((s=(s*16807)%2147483647)/2147483647);
export const VENTO={value:0};   // i secondi della scena: lo scrive la città a ogni passo

// una cucitrice: aggiunge pezzi con un colore solo e torna una geometria sola
function cucitrice(){ const P=[], N=[], C=[], U=[], I=[], c=new THREE.Color(), v=new THREE.Vector3(), n=new THREE.Vector3(), nm=new THREE.Matrix3();
  return { metti(g,colore,m){ const b=P.length/3, p=g.attributes.position, q=g.attributes.normal, u=g.attributes.uv; c.set(colore); if(m) nm.getNormalMatrix(m);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); n.fromBufferAttribute(q,i); if(m){ v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); } P.push(v.x,v.y,v.z); N.push(n.x,n.y,n.z); C.push(c.r,c.g,c.b); U.push(u?u.getX(i):0,u?u.getY(i):0); }
      const ix=g.index; if(ix) for(let i=0;i<ix.count;i++) I.push(b+ix.getX(i)); else for(let i=0;i<p.count;i++) I.push(b+i); g.dispose(); },
    chiudi(){ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3)); g.setAttribute("color",new THREE.Float32BufferAttribute(C,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); return g; } }; }

// quello che sporge da un palazzo L×L alto «alto», con le finestre dove le disegna facciata(): una ogni L/3, alte 1,5 da 1 m dal piano
export function dettagli(alto,{L=8,tetto="piano",persiana="#3f5d4a",bottega=null}={}){
  const K=cucitrice(), M=new THREE.Matrix4(), R=new THREE.Matrix4(), piani=Math.floor(alto/3), passo=L/3, h=L/2;
  // una scatola sulla faccia f (0 sud, 1 est, 2 nord, 3 ovest): u lungo il muro, y da terra, fuori = quanto sporge
  const su=(f,u,y,w,a,fuori,colore,da=0,gira=0)=>{ R.makeRotationY(f*Math.PI/2); M.makeTranslation(u,y+a/2,h+da+fuori/2); if(gira) M.multiply(new THREE.Matrix4().makeRotationX(gira)); K.metti(new THREE.BoxGeometry(w,a,fuori),colore,R.clone().multiply(M)); };
  const giro=(y,a,fuori,colore)=>{ M.makeTranslation(0,y+a/2,0); K.metti(new THREE.BoxGeometry(L+2*fuori,a,L+2*fuori),colore,M); };
  giro(0,.55,.10,"#7f7a75"); for(let p=1;p<piani;p++) giro(p*3-.02,.16,.09,"#e6dccb");
  giro(alto-.42,.16,.14,"#e0d5c2"); giro(alto-.26,.28,.36,"#efe6d6");
  for(let p=0;p<piani;p++) for(let f=0;f<4;f++) for(let c=0;c<3;c++){ const u=-h+(c+.5)*passo, y=p*3+1;
    if(p===0&&(f%2===0)) continue;
    const balcone=p>0&&f%2===0&&(c===1||(alto>9&&p%2===0));
    if(balcone){ su(f,u,y-.16,2.0,.14,.95,"#d9cfbe"); su(f,u,y+.86,2.0,.07,.07,"#1d2229",.86); for(let q=0;q<9;q++) su(f,u-.94+q*.235,y-.02,.04,.9,.04,"#1d2229",.88); for(const s of [-1,1]){ su(f,u+s*.97,y+.86,.06,.07,.9,"#1d2229"); su(f,u+s*.97,y+.3,.05,.05,.9,"#1d2229"); }
      if((p+c)%2) { su(f,u-.55,y-.02,.55,.26,.24,"#9a5636",.60); su(f,u-.55,y+.22,.62,.26,.3,"#4f8a3d",.58); } }   // i vasi coi fiori
    else if(f%2) for(const s of [-1,1]) su(f,u+s*.86,y,.48,1.5,.06,persiana,.02);
    else if(p>0) su(f,u,y-.2,1.5,.12,.22,"#e0d5c2"); }
  // il piano terra sulle due vie: la bottega con la tenda, o il portone
  for(const f of [0,2]){ if(bottega){ for(let q=0;q<10;q++) su(f,-3.15+q*.7,2.62,.7,.07,1.25,q%2?"#f4ecdc":bottega,.02,.36); su(f,0,3.02,7,.1,.18,"#2a2f38"); }
    else { su(f,0,0,1.9,2.75,.1,"#d8cdb9"); su(f,0,.02,1.35,2.45,.14,"#4a2f1c"); su(f,0,2.78,2.3,.14,.5,"#d8cdb9"); su(f,0,0,2.1,.18,.6,"#8b867f"); } }
  if(tetto==="falde"){ const g=new THREE.ConeGeometry((h+.55)*Math.SQRT2,2.3,4,1); g.rotateY(Math.PI/4); M.makeTranslation(0,alto+1.15,0); K.metti(g.toNonIndexed(),"#a2492f",M); const k=new THREE.BoxGeometry(.7,1.7,.7); M.makeTranslation(1.9,alto+1.5,-1.4); K.metti(k,"#8f5a45",M); M.makeTranslation(1.9,alto+2.4,-1.4); K.metti(new THREE.BoxGeometry(.95,.14,.95),"#d9cfbe",M); }
  else { for(let f=0;f<4;f++) su(f,0,alto,L,.75,.22,"#d9cfbe",-.22); const s=(w,a,d,x,y,z,c)=>{ M.makeTranslation(x,alto+y+a/2,z); K.metti(new THREE.BoxGeometry(w,a,d),c,M); };
    s(2.3,2.2,2.3,-1.9,0,-1.7,"#c6b9a4"); s(2.6,.16,2.6,-1.9,2.2,-1.7,"#efe6d6"); s(1,.8,.7,1.8,0,1.9,"#9aa3ab"); s(1,.8,.7,.5,0,2.2,"#9aa3ab"); s(.05,2.6,.05,2.8,0,-2.6,"#2a2f38"); s(1.1,.04,.04,2.8,2.1,-2.6,"#2a2f38"); s(.8,.04,.04,2.8,1.8,-2.6,"#2a2f38");
    M.makeTranslation(1.5,alto+1.7,-1.5); K.metti(new THREE.CylinderGeometry(.8,.8,1.4,12),"#7a5236",M); M.makeTranslation(1.5,alto+2.65,-1.5); K.metti(new THREE.ConeGeometry(.95,.5,12),"#4b3a30",M); for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]) s(.09,1.05,.09,1.5+a*.5,0,-1.5+b*.5,"#3b3f46"); }
  return K.chiudi(); }

// un albero: il legno e le fronde, due geometrie. Le fronde sono tante (piccole, girate a caso), con la normale che va in fuori
// dalla chioma: così la luce ci gira intorno come su un volume, e non si vede la lastra. Il colore porta l'ombra di dentro
export function albero({seme=5,fronde=165,alto=5.4,largo=2.1}={}){
  const r=caso(seme), K=cucitrice(), M=new THREE.Matrix4(), q=new THREE.Quaternion(), su=new THREE.Vector3(0,1,0), uno=new THREE.Vector3(1,1,1);
  const ramo=(a,b,r0,r1)=>{ const d=b.clone().sub(a), l=d.length(); q.setFromUnitVectors(su,d.normalize()); M.compose(a.clone().add(b).multiplyScalar(.5),q,uno); K.metti(new THREE.CylinderGeometry(r1,r0,l,7,1,true),"#4b3626",M); };
  const V=(x,y,z)=>new THREE.Vector3(x,y,z), base=V(0,-.1,0), g1=V((r()-.5)*.25,alto*.2,(r()-.5)*.25), g2=V((r()-.5)*.5,alto*.42,(r()-.5)*.5); ramo(base,g1,.36,.24); ramo(g1.clone().lerp(base,.08),g2,.245,.17);
  const cuore=V(0,alto*.62,0), ciuffi=[[cuore.clone().add(V(0,alto*.24,0)),.55*largo],[cuore.clone(),.62*largo]];
  for(let i=0;i<7;i++){ const a=i/7*6.283+r()*.5, d=largo*(.52+r()*.16); ciuffi.push([V(Math.sin(a)*d,alto*(.50+(i%3)*.09),Math.cos(a)*d),largo*(.42+r()*.1)]); }
  for(const [c] of ciuffi) ramo(g2.clone().lerp(g1,r()*.5),c,.10,.03);
  const P=[],N=[],C=[],U=[],I=[], n=V(0,0,0), t=V(0,0,0), b=V(0,0,0), m=V(0,0,0); const tot=ciuffi.reduce((s,c)=>s+c[1]**2,0);
  for(const [c,R] of ciuffi) for(let i=0,k=Math.round(fronde*R*R/tot);i<k;i++){ const z=r()*2-1, a=r()*6.283, w=Math.sqrt(1-z*z); n.set(Math.cos(a)*w,z,Math.sin(a)*w); const p=c.clone().addScaledVector(n,R*(.62+.38*Math.sqrt(r()))); if(p.y<alto*.27) continue;
    // la lastra guarda un po' a caso; la luce invece la prende dalla chioma
    m.copy(n).add(t.set(r()-.5,r()-.5,r()-.5).multiplyScalar(1.7)).normalize(); t.set(r()-.5,r()-.5,r()-.5).cross(m).normalize(); b.crossVectors(m,t); const l=largo*(.29+r()*.14), e=P.length/3, fuori=p.clone().sub(cuore), lum=Math.min(1.15,.34+.5*Math.min(1,fuori.length()/(largo*1.1))+.34*Math.max(0,(p.y-alto*.4)/(alto*.6))); const nn=fuori.normalize().multiplyScalar(.75).addScaledVector(n,.45).normalize();
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ P.push(p.x+(t.x*x+b.x*y)*l,p.y+(t.y*x+b.y*y)*l,p.z+(t.z*x+b.z*y)*l); N.push(nn.x,nn.y,nn.z); C.push(lum,lum,lum); U.push((x+1)/2,(y+1)/2); } I.push(e,e+1,e+2,e,e+2,e+3); }
  const f=new THREE.BufferGeometry(); f.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); f.setAttribute("normal",new THREE.Float32BufferAttribute(N,3)); f.setAttribute("color",new THREE.Float32BufferAttribute(C,3)); f.setAttribute("uv",new THREE.Float32BufferAttribute(U,2)); f.setIndex(I);
  return {legno:K.chiudi(),fronde:f}; }

// un pino: quattro palchi di rami frastagliati
export function pino({alto=6,largo=1.9}={}){ const K=cucitrice(), M=new THREE.Matrix4(); for(let i=0;i<5;i++){ const f=i/5, g=new THREE.ConeGeometry(largo*(1-f*.78),alto*.36,11,1,true), p=g.attributes.position; for(let k=0;k<p.count;k++) if(p.getY(k)<0){ const s=k%2?1.12:.8; p.setXYZ(k,p.getX(k)*s,p.getY(k)-(k%2?.18:0),p.getZ(k)*s); } g.computeVertexNormals(); M.makeRotationY(i*.7).setPosition(0,alto*(.16+f*.70)+.5,0); K.metti(g,new THREE.Color().setScalar(.62+f*.5),M); } return K.chiudi(); }

// una fronda: un mazzetto di foglie, chiaro, che poi ogni albero tinge del suo verde
let immagine=null;
function fronda(){ if(immagine) return immagine; const c=document.createElement("canvas"); c.width=c.height=256; const x=c.getContext("2d"), r=caso(41); x.translate(128,128);
  for(let i=0;i<46;i++){ const a=r()*6.283, d=8+Math.sqrt(r())*86, g=Math.round(150+r()*95); x.save(); x.rotate(a); x.translate(d,0); x.rotate((r()-.5)*1.7); const l=24+r()*15, w=l*.42; const G=x.createLinearGradient(0,-w,0,w); G.addColorStop(0,`rgb(${g},${g},${g-26})`); G.addColorStop(1,`rgb(${g-62},${g-52},${g-82})`); x.fillStyle=G; x.beginPath(); x.moveTo(-l,0); x.quadraticCurveTo(-l*.1,-w*1.5,l,0); x.quadraticCurveTo(-l*.1,w*1.5,-l,0); x.fill(); x.strokeStyle="rgba(255,255,235,.35)"; x.lineWidth=1.4; x.beginPath(); x.moveTo(-l,0); x.lineTo(l*.8,0); x.stroke(); x.restore(); }
  immagine=new THREE.CanvasTexture(c); immagine.colorSpace=THREE.SRGBColorSpace; immagine.anisotropy=4; return immagine; }
export function materiaFronde(){ const m=new THREE.MeshLambertMaterial({map:fronda(),color:0xffffff,vertexColors:true,alphaTest:.42,side:THREE.DoubleSide});   // opaco semplice: coprono molto schermo, e il materiale completo costava un terzo della fluidità in piazza
  m.onBeforeCompile=s=>{ s.uniforms.vento=VENTO; s.vertexShader="uniform float vento;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n { vec4 o4=instanceMatrix*vec4(0.,0.,0.,1.); float a=position.y*.022; transformed.x+=sin(vento*1.1+o4.x*.4+o4.z*.3)*a+sin(vento*4.3+position.x*3.+position.z*2.)*.018; transformed.z+=cos(vento*.9+o4.z*.5)*a*.7; }");
    // vista da dietro, una fronda prende la stessa luce: la normale è della chioma, non della lastra
    s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\n normal=normalize(vNormal);").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.12,.16);"); }; return m; }   // il chiarore del cielo, anche sotto la chioma

// quello che pende dai rami dell'Albero della Vita: fermo in cima, dov'è attaccato, e mosso dal vento più scende (JJ, 2/1/2027: «la
// chioma di un albero non gira intorno ai rami, al massimo si muove con il vento»). «filo» = quanto sta sotto il ramo, e la sua fase
export const dondolo=(caduta,fase,t)=>{ const g=.65+.35*Math.sin(t*.23), r=caduta*g; return [(Math.sin(t*.8+fase)*.055+Math.sin(t*2.1+fase*1.7)*.018)*r, (Math.cos(t*.7+fase*1.3)*.04)*r]; };
export function penzola(m){ m.onBeforeCompile=s=>{ s.uniforms.vento=VENTO; s.vertexShader="uniform float vento;attribute vec2 filo;\n"+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
  { float r=filo.x*(.65+.35*sin(vento*.23)); vec3 d=vec3((sin(vento*.8+filo.y)*.055+sin(vento*2.1+filo.y*1.7)*.018)*r,0.,cos(vento*.7+filo.y*1.3)*.04*r);
  #ifdef USE_INSTANCING
    d=transpose(mat3(instanceMatrix))*d;
  #endif
  transformed+=d; }`); }; return m; }
