// LA LUCE DELLA CITTÀ — 1/1/2027. JJ: «va fatto il salto di qualità anche lì». Prima: materiali opachi, nessuna ombra,
// nessun riflesso, un cielo a tinta quasi unita. Qui, senza toccare come la città è costruita:
//  - il cielo del tramonto, dipinto UNA volta all'avvio (nuvole comprese): poi è solo un'immagine, non costa;
//  - lo stesso cielo illumina e si riflette nei materiali (PBR);
//  - il sole basso con le ombre vere, che seguono chi gioca;
//  - i lampioni e le foglie con l'alone, e la chiazza di luce per terra;
//  - erba mossa dal vento, acqua che riflette, sanpietrini in rilievo.
// Tre livelli: «alta», «media» (ombre più piccole, niente erba), «leggera» (niente ombre). Si parte da alta e si scende da
// soli se il telefono non ce la fa; il livello trovato resta per la volta dopo.
import * as THREE from "three";
import {resa, specchio, foschia, NEBBIA_CITTA, STRATO_SPECCHIO} from "./resa.js";
import {GRADINI, giudice} from "./fluido.js";
export const LIVELLI=["leggera","media","alta"];

const RUMORE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} 
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}`;

// il rilievo di una texture dalla sua luminosità: chiaro = alto
function rilievo(img, forza){ const w=img.width, h=img.height, c=document.createElement("canvas"); c.width=w; c.height=h; const x=c.getContext("2d",{willReadFrequently:true});
  x.drawImage(img,0,0); const d=x.getImageData(0,0,w,h), a=new Float32Array(w*h); for(let i=0;i<w*h;i++) a[i]=(d.data[i*4]*.3+d.data[i*4+1]*.6+d.data[i*4+2]*.1)/255;
  const L=(i,j)=>a[((j+h)%h)*w+((i+w)%w)];
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const dx=(L(i-1,j)-L(i+1,j))*forza, dy=(L(i,j+1)-L(i,j-1))*forza, l=1/Math.hypot(dx,dy,1), k=(j*w+i)*4;
    d.data[k]=(dx*l*.5+.5)*255; d.data[k+1]=(-dy*l*.5+.5)*255; d.data[k+2]=(l*.5+.5)*255; d.data[k+3]=255; }
  x.putImageData(d,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; }

function tondo(){ const c=document.createElement("canvas"); c.width=c.height=64; const x=c.getContext("2d"), g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.18,"rgba(255,255,255,.55)"); g.addColorStop(.5,"rgba(255,255,255,.13)"); g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); }

export function accendi({renderer, S, cielo, luci, livello="alta", piazza, prato, collina, erba, acqua, senzaScheda=false, auto=false, gradino=1}){
  const SOLE=new THREE.Vector3(-0.62,0.46,-0.50).normalize(), tempo={value:0};
  // ── il cielo, dipinto una volta ──
  const rt=new THREE.WebGLRenderTarget(2048,1024,{type:THREE.HalfFloatType,generateMipmaps:false});
  { const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{sole:{value:SOLE}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:`varying vec2 u;uniform vec3 sole;${RUMORE}
      void main(){ float a=(u.x-.5)*6.28318530718, e=(u.y-.5)*3.14159265; vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
        float y=max(d.y,0.), s=max(dot(d,sole),0.), lato=dot(normalize(d.xz+1e-5),normalize(sole.xz))*.5+.5;
        vec3 alto=vec3(.020,.050,.155), mezzo=vec3(.10,.17,.38), basso=mix(vec3(.30,.24,.38),vec3(1.5,.56,.20),pow(lato,2.2));
        vec3 c=mix(mezzo,alto,smoothstep(.12,.75,y)); c=mix(basso,c,smoothstep(0.,.34,y+.03*fbm(d.xz*3.)));
        c+=vec3(1.5,.62,.22)*pow(s,7.)*.55+vec3(2.2,1.2,.55)*pow(s,60.)*.9+vec3(14.,9.,5.)*smoothstep(.9990,.9996,s);
        if(d.y>.015){ vec2 p=d.xz/(d.y+.16); float q=fbm(p*1.15+vec2(3.,1.)), f=smoothstep(.50,.78,q)*smoothstep(.015,.16,d.y), ombra=fbm(p*1.15+sole.xz*.35+vec2(3.,1.));
          vec3 nu=mix(vec3(.13,.13,.24),mix(vec3(.50,.30,.38),vec3(1.9,.82,.40),pow(lato,1.6)),clamp((q-ombra)*3.2+.55,0.,1.)); c=mix(c,nu,f*.82); 
          float st=step(.9975,h(floor(vec2(a*190.,e*190.))))*h(floor(vec2(a*190.,e*190.))+7.); c+=st*vec3(.8,.9,1.)*smoothstep(.35,.8,y)*(1.-f)*.9; }
        if(d.y<0.) c=mix(basso*.45,vec3(.05,.055,.075),smoothstep(0.,-.25,d.y));
        gl_FragColor=vec4(c,1.); }`});
    const sc=new THREE.Scene(), q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m); q.frustumCulled=false; sc.add(q); renderer.setRenderTarget(rt); renderer.render(sc,new THREE.Camera()); renderer.setRenderTarget(null); m.dispose(); }
  rt.texture.mapping=THREE.EquirectangularReflectionMapping; rt.texture.minFilter=THREE.LinearFilter;
  const pm=new THREE.PMREMGenerator(renderer), ambiente=pm.fromEquirectangular(rt.texture).texture; pm.dispose();
  S.environment=ambiente; S.environmentIntensity=0.85; S.background=rt.texture; S.backgroundIntensity=0.85;
  cielo.forEach(o=>{ o.visible=false; });
  S.fog=new THREE.Fog(0x5d4a63, 60, NEBBIA_CITTA); foschia(SOLE);
  const R=resa({renderer,SOLE}), SP=specchio({renderer});
  // ── le luci ──
  luci.emisfero.color.set(0x9fb4e8); luci.emisfero.groundColor.set(0x4a3a34); luci.emisfero.intensity=0.8;
  const sole=luci.sole; sole.color.set(0xffb277); sole.intensity=4.2; S.add(sole.target);
  const ombre={lato:36, mappa:2048, ogni:1};
  sole.shadow.bias=-0.0006; sole.shadow.normalBias=0.05; sole.shadow.radius=2.5;
  // ── i materiali: da opachi a veri ──
  const fatti=new Map(), normali=new Map();
  const conRilievo=(m,forza,volte=1)=>{ const t=m.map, metti=()=>{ let r=normali.get(t.image); if(!r){ r=rilievo(t.image,forza); normali.set(t.image,r); } const q=r.clone(); q.repeat.copy(t.repeat); q.offset.copy(t.offset); q.anisotropy=t.anisotropy; q.needsUpdate=true; m.normalMap=q; m.normalScale.set(volte,volte); m.needsUpdate=true; };
    if(t.image&&t.image.complete!==false&&t.image.width) metti(); else { let giri=0; const k=setInterval(()=>{ if(t.image&&t.image.width){ clearInterval(k); metti(); } else if(++giri>100) clearInterval(k); },200); } };
  function vero(m){ if(!m||!m.isMeshLambertMaterial) return m; if(fatti.has(m)) return fatti.get(m);
    const n=new THREE.MeshStandardMaterial({color:m.color,map:m.map,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveMap?1.55:m.emissiveIntensity,side:m.side,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,
      roughness:m.map?.userData.rm?1:m.userData.ruvido??0.82,metalness:m.map?.userData.rm?1:m.userData.metallo??0,roughnessMap:m.map?.userData.rm||null,metalnessMap:m.map?.userData.rm||null,vertexColors:m.vertexColors,depthWrite:m.depthWrite,visible:m.visible}); n.name=m.name; n.userData=m.userData; fatti.set(m,n); if(m.map?.userData.rm) conRilievo(n,1.6,.7); return n; }
  // le insegne e i neon non si spengono col tono del tramonto
  const accesi=new Set();
  const vesti=o=>{ if(o.userData.inLuce||!(o.isMesh||o.isPoints||o.isLine||o.isSprite)) return; o.userData.inLuce=true; if(!o.isMesh){ return; }
    o.material=Array.isArray(o.material)?o.material.map(vero):vero(o.material); const m=Array.isArray(o.material)?o.material[0]:o.material;
    if(m.isMeshBasicMaterial){ if(m.map) m.toneMapped=false; if(R.puo&&!accesi.has(m)&&m.blending===THREE.NormalBlending&&m.colorWrite){ accesi.add(m); m.color.multiplyScalar(m.map?1.12:1.9); }   // le luci vanno oltre il bianco: è quello che fa il bagliore (resa.js)
      o.castShadow=o.receiveShadow=false; return; }
    if(m.isShaderMaterial) return;
    o.receiveShadow=true; o.castShadow=!m.transparent&&!o.userData.piatto; 
    if(o.isSkinnedMesh){ m.envMapIntensity=0.9; if("metalness" in m) m.metalness=Math.min(m.metalness,0.6); } };
  const rilievoDi=(m,img,forza,volte=1)=>{ let r=normali.get(img); if(!r){ r=rilievo(img,forza); normali.set(img,r); } const q=r.clone(); q.repeat.copy(m.map.repeat); q.anisotropy=8; q.needsUpdate=true; m.normalMap=q; m.normalScale.set(volte,volte); };   // per gli interni
  // cosa si specchia nel laghetto: le cose grandi, le luci e le persone. Le luci vanno nello strato, se no lo specchio è al buio
  const sfera=new THREE.Sphere(), nelloSpecchio=o=>{ if(o.userData.visto) return; o.userData.visto=true; if(o.isLight){ o.layers.enable(STRATO_SPECCHIO); return; } if(!o.isMesh||o===prato||o===collina||o===piazza||o===acqua||o.userData.piatto) return;
    if(o.isInstancedMesh){ if(Array.isArray(o.material)||o.material.isMeshBasicMaterial&&o.material.colorWrite) o.layers.enable(STRATO_SPECCHIO); return; }
    if(!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sfera.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if(o.isSkinnedMesh||sfera.radius>1.1) o.layers.enable(STRATO_SPECCHIO); };
  const passa=()=>{ S.traverse(vesti); S.traverse(nelloSpecchio); };
  // i piani per terra non fanno ombra
  S.traverse(o=>{ if(o.isMesh&&Math.abs(o.rotation.x+Math.PI/2)<1e-6) o.userData.piatto=true; });
  passa();
  SP.acqua(acqua.material,tempo);
  { const m=piazza.material; m.roughness=0.86; m.color.set(0xb9aea4); conRilievo(m,3.2,1.25); m.envMapIntensity=0.55; }
  { const m=prato.material; m.color.set(0x6f9650); m.roughness=0.95; conRilievo(m,2.2,0.9); }
  if(collina) { collina.material.roughness=0.95; }
  // ── gli aloni: un disegno solo per tutti ──
  const alone=tondo(); const aloni=[];
  function metteAloni(punti,{misura,colore,forza=1,y=0}){ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(punti.flatMap(p=>[p[0],p[1]+y,p[2]]),3));
    const m=new THREE.PointsMaterial({map:alone,size:misura,color:new THREE.Color(colore).multiplyScalar(forza),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,fog:false}); const p=new THREE.Points(g,m); p.frustumCulled=false; p.renderOrder=5; S.add(p); aloni.push(p); return p; }
  function metteChiazze(punti,raggio,colore){ const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(2*raggio,2*raggio).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({map:alone,color:colore,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}), punti.length), m4=new THREE.Matrix4();
    punti.forEach((p,i)=>{ m4.makeTranslation(p[0],0.05,p[2]); im.setMatrixAt(i,m4); }); im.frustumCulled=false; im.renderOrder=3; im.userData.inLuce=true; S.add(im); return im; }
  // ── l'erba: fili in un disegno solo, mossi dal vento ──
  let prateria=null;
  if(erba){ const filo=new THREE.BufferGeometry(); filo.setAttribute("position",new THREE.Float32BufferAttribute([-.03,0,0, .03,0,0, -.02,.5,.02, .02,.5,.02, 0,1,.09],3)); filo.setAttribute("normal",new THREE.Float32BufferAttribute(Array(5).fill([0,1,.25]).flat(),3)); filo.setIndex([0,1,2,2,1,3,2,3,4]);
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide});
    m.onBeforeCompile=s=>{ s.uniforms.tempo=tempo; s.vertexShader="uniform float tempo;varying float vAlto;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n vAlto=position.y; vec4 o4=instanceMatrix*vec4(0.,0.,0.,1.); float v=sin(tempo*1.7+o4.x*.55+o4.z*.35)*.5+sin(tempo*3.1+o4.x*1.3)*.22; transformed.x+=v*.28*position.y*position.y;");
      s.fragmentShader="varying float vAlto;\n"+s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n diffuseColor.rgb*=mix(.45,1.05,vAlto);"); };
    prateria=new THREE.InstancedMesh(filo,m,erba.length); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color();
    const sparsa=[]; { const N=erba.length, passo=[...Array(60).keys()].map(k=>Math.floor(N*.618)+k).find(p=>{ let a=N,b=p; while(b) [a,b]=[b,a%b]; return a===1; })||1; for(let i=0,k=0;i<N;i++,k=(k+passo)%N) sparsa.push(erba[k]); }   // mescolata: disegnandone una parte, resta dappertutto
    sparsa.forEach(([x,y,z,s],i)=>{ const r=(i*0.61803)%1, r2=(i*0.7548)%1; e.set((r-.5)*.5,i*2.4,(r2-.5)*.5); q.setFromEuler(e); m4.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(s*(1+r),s*(.7+r2*.7),s)); prateria.setMatrixAt(i,m4); c.setHSL(.24+r*.06,.42+.2*r2,.30+.12*r); prateria.setColorAt(i,c); });
    prateria.userData.inLuce=true; prateria.receiveShadow=true; prateria.frustumCulled=false; S.add(prateria); }
  // ── il livello ──
  let ora=livello;
  // la finezza del disegno resta alta: JJ, 2/1/2027, «le parole e la definizione è calata di molto». Un solo gradino piccolo (15%), poi
  // si tolgono prima i raggi e il riflesso (i gradini sono in fluido.js)
  let grad=auto?Math.max(0,Math.min(GRADINI.length-1,gradino)):0; const giudizio=giudice({gradino:grad}); let raggi=true;
  const finezza=()=>{ renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, senzaScheda?0.6:ora==="alta"?GRADINI[grad].punti:ora==="media"?1.8:1.5)); renderer.setSize(innerWidth,innerHeight,false); };
  const conResa=()=>R.puo&&ora!=="leggera";   // «leggera» disegna come prima, senza niente in mezzo
  function metti(l){ ora=l; SP.accendi(l==="alta"&&R.puo); const conOmbre=l!=="leggera"; renderer.shadowMap.enabled=conOmbre; renderer.shadowMap.type=l==="alta"?THREE.PCFSoftShadowMap:THREE.PCFShadowMap; sole.castShadow=conOmbre;
    ombre.mappa=l==="alta"?2048:1024; ombre.lato=l==="alta"?34:24; ombre.ogni=2; const c=sole.shadow.camera; c.left=c.bottom=-ombre.lato; c.right=c.top=ombre.lato; c.near=1; c.far=170; c.updateProjectionMatrix();
    sole.shadow.mapSize.set(ombre.mappa,ombre.mappa); if(sole.shadow.map){ sole.shadow.map.dispose(); sole.shadow.map=null; }
    renderer.shadowMap.autoUpdate=false; if(prateria) prateria.visible=l==="alta";
    finezza(); if(l==="alta") mettiGradino(grad);
    S.traverse(o=>{ if(o.isMesh) (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m.isMeshStandardMaterial) m.needsUpdate=true; }); }); }
  function mettiGradino(g){ grad=g; const G=GRADINI[g]; raggi=G.raggi; SP.accendi(G.raggi&&ora==="alta"&&R.puo); R.lisci(G.lisci); ombre.ogni=G.ombre; if(prateria) prateria.count=Math.round(erba.length*G.erba); finezza(); }
  metti(livello);
  // ── a ogni fotogramma ──
  let giro=0;
  const api={ ambiente, tempo, alone, rilievoDi, vestiUno:vesti, vero, metteAloni, metteChiazze, get livello(){ return ora; }, get resa(){ return {bagliore:conResa(), specchio:SP.acceso, gradino:grad, tipico:giudizio.tipico, erba:prateria&&prateria.visible?prateria.count:0, ombre:renderer.shadowMap.enabled&&sole.castShadow}; }, mettiGradino, metti, passa,
    prima(x,z,t,dt,quandoCambia){ tempo.value=t; if(giro++%45===0) passa();
      if(sole.castShadow&&giro%ombre.ogni===0){ // la finestra delle ombre segue chi gioca a scatti di un punto: se no i bordi tremano
        const passoO=2*ombre.lato/ombre.mappa*8, cx=Math.round(x/passoO)*passoO, cz=Math.round(z/passoO)*passoO; sole.target.position.set(cx,0,cz); sole.position.set(cx,0,cz).addScaledVector(SOLE,80); sole.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate=true; }
      // il telefono ce la fa? (lib/fluido.js) Un gradino cambia la finezza, i raggi, ogni quanto si rifanno le ombre: mai i materiali
      if(auto){ const g=giudizio.conta(dt,t); if(g!==null){ mettiGradino(g); quandoCambia&&quandoCambia(g); } } },
    // una stanza: la stessa resa, con la sua luce dall'alto (lib/interni.js)
    stanza(S2,cam,t){ if(giro++%30===0) S2.traverse(vesti); const l=S2.userData.sole; if(l){ l.castShadow=ora!=="leggera"; if(giro%2===0) renderer.shadowMap.needsUpdate=true; } const e=renderer.shadowMap.enabled; renderer.shadowMap.enabled=ora!=="leggera"; if(conResa()) R.disegna(S2,cam,{esposizione:1.05,bagliore:.2,t}); else { renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05; renderer.render(S2,cam); renderer.toneMapping=THREE.NoToneMapping; } renderer.shadowMap.enabled=e; void t; },
    // tutto quello che si vedrà girandosi, pronto prima: i materiali si compilano (gli stessi del disegno vero, quindi con la stessa
    // resa) e un fotogramma intero, senza scartare quello che sta fuori dallo sguardo, manda alla scheda forme e immagini
    async prepara(cam){ passa(); if(conResa()) renderer.setRenderTarget(R.tela()); else renderer.toneMapping=THREE.ACESFilmicToneMapping; let attesa=null; try{ attesa=renderer.compileAsync(S,cam); }finally{ renderer.toneMapping=THREE.NoToneMapping; renderer.setRenderTarget(null); } await attesa;
      const fuori=[]; S.traverse(o=>{ if(o.frustumCulled&&(o.isMesh||o.isPoints||o.isLine||o.isSprite)){ o.frustumCulled=false; fuori.push(o); } });
      try{ if(sole.castShadow) renderer.shadowMap.needsUpdate=true; api.disegna(cam); }finally{ for(const o of fuori) o.frustumCulled=true; } },
    parte(t){ giudizio.parte(t+5); },   // la misura della fluidità comincia quando si vede, non mentre si carica
    disegna(cam){ if(conResa()){ SP.disegna(S,cam); R.disegna(S,cam,{bagliore:.42,conRaggi:ora==="alta"&&raggi,t:tempo.value}); return; } renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0; renderer.render(S,cam); renderer.toneMapping=THREE.NoToneMapping; } };
  return api;
}
