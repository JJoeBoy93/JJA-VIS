// LA RESA — 1/1/2027. JJ, da un video: «instancing procedurale, texture pbr, riflessi planari, bloom emissivo, luce volumetrica e il
// color grading». Qui c'è quello che succede DOPO il disegno della scena: la scena si disegna in una tela con la luce vera (valori
// oltre il bianco), poi
//   bloom       quello che supera il bianco si spande (insegne, finestre, foglie, sole), a metà misura per volta: costa poco
//   raggi       dal sole basso, dietro i palazzi e i rami: la luce volumetrica
//   colore      la curva da cinema, ombre verso il blu e luci verso l'ambra, angoli più scuri, un filo di grana
// e il riflesso planare: la città specchiata nell'acqua del laghetto (specchio()).
import * as THREE from "three";
const V="varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
export const NEBBIA_CITTA=260;   // dove finisce la nebbia della città: le scene dei giochi ne hanno un'altra, e non cambiano

// la foschia: più fitta per terra, e accesa dalla parte del sole. Vale per tutti i materiali della scena che ha QUELLA nebbia
export function foschia(SOLE){ const C=THREE.ShaderChunk; if(C.fog_pars_vertex.includes("vFogDir")) return; const g=a=>`vec3(${a.map(v=>v.toFixed(4)).join(",")})`;
  C.fog_pars_vertex="#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif"; C.fog_vertex="#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogDir=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif";
  C.fog_pars_fragment=C.fog_pars_fragment.replace("varying float vFogDepth;","varying float vFogDepth; varying vec3 vFogDir;");
  C.fog_fragment=`#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); vec3 cF=fogColor;
  #else
    float fogFactor=smoothstep(fogNear,fogFar,vFogDepth); vec3 cF=fogColor;
    if(abs(fogFar-${NEBBIA_CITTA.toFixed(1)})<.5){ float d=length(vFogDir), s=max(dot(vFogDir/d,${g(SOLE.toArray())}),0.), y=max(cameraPosition.y+vFogDir.y,0.);
      fogFactor=clamp(fogFactor+(1.-exp(-max(d-10.,0.)*.0075*exp(-y*.085)))*.6,0.,1.); cF=min(fogColor+vec3(.95,.40,.13)*pow(s,5.),vec3(1.)); }
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,cF,fogFactor);
#endif`; }

export function resa({renderer, SOLE}){
  const gl=renderer.getContext(), puo=!!gl.getExtension("EXT_color_buffer_float")||!!gl.getExtension("EXT_color_buffer_half_float");
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quad.frustumCulled=false; const Q=new THREE.Scene(), cq=new THREE.Camera(); Q.add(quad);
  const mat=(f,uni)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:"varying vec2 u;\n"+f,uniforms:uni,depthTest:false,depthWrite:false,toneMapped:false});
  const rt=(s=0)=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:s,depthBuffer:s>0,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  let quantiLisci=4; const N=4; let scena=null, giu=[], su=[], raggi=null, W=0, H=0;
  const crea=()=>{ scena=rt(quantiLisci); for(let i=0;i<N;i++) giu.push(rt()); for(let i=0;i<N-1;i++) su.push(rt()); raggi=rt(); };
  const dai=(m,t)=>{ quad.material=m; renderer.setRenderTarget(t); renderer.render(Q,cq); };
  const mLuci=mat("uniform sampler2D t;uniform vec2 p;void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 a=min(texture2D(t,u+o*p).rgb,vec3(7.)); c+=a/(1.+max(a.r,max(a.g,a.b))*.25); } c*=.25; float l=max(c.r,max(c.g,c.b)), k=max(l-.78,0.); gl_FragColor=vec4(c*(k/max(l,1e-4)),1.); }",{t:{value:null},p:{value:new THREE.Vector2()}});
  const mGiu=mat("uniform sampler2D t;uniform vec2 p;void main(){ vec3 c=texture2D(t,u).rgb*.5; c+=.125*(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb); gl_FragColor=vec4(c,1.); }",{t:{value:null},p:{value:new THREE.Vector2()}});
  const mSu=mat("uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){ vec3 c=vec3(0.); c+=texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb; c+=.5*(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb); gl_FragColor=vec4(texture2D(b,u).rgb+c/6.*k,1.); }",{t:{value:null},b:{value:null},p:{value:new THREE.Vector2()},k:{value:.85}});
  // i raggi: si cammina verso il sole raccogliendo il chiaro del cielo; quello che sta davanti lo copre, e fa la lama d'ombra
  const mRaggi=mat("uniform sampler2D t;uniform vec2 s;uniform float a;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ vec2 d=(s-u)/20.*.8, q=u+d*h(gl_FragCoord.xy); vec3 c=vec3(0.); float w=1.; for(int i=0;i<20;i++){ vec3 v=min(texture2D(t,q).rgb,vec3(1.6)); c+=v*w; w*=.93; q+=d; } gl_FragColor=vec4(c*a/11.*vec3(1.,.78,.52),1.); }",{t:{value:null},s:{value:new THREE.Vector2()},a:{value:0}});
  const mFine=mat(`uniform sampler2D t,b,r;uniform float esp,quanto,conRaggi,ora,asp;
    vec3 RRT(vec3 v){ vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*RRT(I*(c/.6)),0.,1.); }
    uniform vec2 p;
    void main(){ vec3 m=texture2D(t,u).rgb, n1=texture2D(t,u+vec2(p.x,0.)).rgb, n2=texture2D(t,u-vec2(p.x,0.)).rgb, n3=texture2D(t,u+vec2(0.,p.y)).rgb, n4=texture2D(t,u-vec2(0.,p.y)).rgb;
      m=clamp(m+(m-(n1+n2+n3+n4)*.25)*.55,min(m,min(min(n1,n2),min(n3,n4))),max(m,max(max(n1,n2),max(n3,n4))));   // più netto, senza aloni: le scritte
      vec3 c=m+texture2D(b,u).rgb*quanto; if(conRaggi>.5) c+=texture2D(r,u).rgb; c=aces(c*esp);
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10);                                   // un filo di colore in più
      c+=vec3(-.020,.002,.030)*(1.-smoothstep(0.,.45,l))+vec3(.030,.008,-.030)*smoothstep(.45,1.,l);   // ombre al blu, luci all'ambra
      c=mix(c,c*c*(3.-2.*c),.22);                                                                      // contrasto
      vec2 v=(u-.5)*vec2(min(asp,1.)*.95,min(1./asp,1.)*.95); c*=1.-smoothstep(.10,.62,dot(v,v)*1.7)*.55;   // angoli
      c+=(fract(sin(dot(gl_FragCoord.xy+ora,vec2(12.9898,78.233)))*43758.5453)-.5)*.016; gl_FragColor=vec4(c,1.); }`,{t:{value:null},b:{value:null},r:{value:null},esp:{value:1},quanto:{value:.5},conRaggi:{value:0},ora:{value:0},asp:{value:1},p:{value:new THREE.Vector2()}});
  function misura(){ const d=renderer.getDrawingBufferSize(new THREE.Vector2()); if(d.x===W&&d.y===H) return; W=d.x; H=d.y; scena.setSize(W,H); let w=W,h=H; w=Math.max(2,w>>1); h=Math.max(2,h>>1); for(let i=0;i<N;i++){ w=Math.max(2,w>>1); h=Math.max(2,h>>1); giu[i].setSize(w,h); if(i<N-1) su[i].setSize(w,h); if(i===0) raggi.setSize(w,h); } }
  const s3=new THREE.Vector3(), av=new THREE.Vector3();
  const api={puo,
    // quanti punti per bordo: cambiarli rifà solo la tela, non i materiali
    lisci(n){ if(n===quantiLisci) return; quantiLisci=n; if(scena){ scena.samples=n; scena.dispose(); } },
    // la tela dove si disegna la scena: serve anche a compilare i materiali giusti
    tela(){ if(!scena) crea(); misura(); return scena; },
    disegna(S,cam,{esposizione=1, conRaggi=false, bagliore=.5, t=0}={}){ const T=api.tela(), x=renderer.toneMapping; renderer.toneMapping=THREE.NoToneMapping; renderer.setRenderTarget(T); renderer.render(S,cam); const su0=renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate=false;
      mLuci.uniforms.t.value=T.texture; mLuci.uniforms.p.value.set(1/W,1/H); dai(mLuci,giu[0]);
      for(let i=1;i<N;i++){ mGiu.uniforms.t.value=giu[i-1].texture; mGiu.uniforms.p.value.set(1/giu[i-1].width,1/giu[i-1].height); dai(mGiu,giu[i]); }
      let sotto=giu[N-1]; for(let i=N-2;i>=0;i--){ mSu.uniforms.t.value=sotto.texture; mSu.uniforms.b.value=giu[i].texture; mSu.uniforms.p.value.set(1/sotto.width,1/sotto.height); dai(mSu,su[i]); sotto=su[i]; }
      let forza=0; if(conRaggi){ cam.getWorldDirection(av); const c=av.dot(SOLE); if(c>.15){ s3.copy(SOLE).multiplyScalar(200).add(cam.getWorldPosition(new THREE.Vector3())).project(cam); forza=Math.min(1,(c-.15)/.45)*.55; mRaggi.uniforms.t.value=giu[0].texture; mRaggi.uniforms.s.value.set(s3.x*.5+.5,s3.y*.5+.5); mRaggi.uniforms.a.value=forza; dai(mRaggi,raggi); } }
      const U=mFine.uniforms; U.t.value=T.texture; U.b.value=sotto.texture; U.r.value=raggi.texture; U.conRaggi.value=forza>0?1:0; U.esp.value=esposizione; U.quanto.value=bagliore; U.ora.value=(t*60)%97; U.asp.value=W/H; U.p.value.set(1/W,1/H); dai(mFine,null);
      renderer.shadowMap.needsUpdate=su0; renderer.toneMapping=x; } };
  return api; }

// ── il riflesso planare ── la città vista da sotto il suolo, a un terzo della misura, un fotogramma sì e uno no. Ci va solo lo strato 1:
// palazzi, insegne, albero, luci, persone; erba e cornici no, nell'acqua non si distinguono
export const STRATO_SPECCHIO=1;
export function specchio({renderer, y=0.06}){
  const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:0,generateMipmaps:false}), cs=new THREE.PerspectiveCamera(), d=new THREE.Vector2(); cs.layers.set(STRATO_SPECCHIO);
  const uni={tSpecchio:{value:t.texture},mSpecchio:{value:new THREE.Matrix4()},kSpecchio:{value:0}}; let giro=0;
  const tronco=new THREE.Frustum(), lago=new THREE.Sphere(new THREE.Vector3(0,y,0),6.3);
  const R=new THREE.Matrix4().set(1,0,0,0, 0,-1,0,2*y, 0,0,1,0, 0,0,0,1), piano=new THREE.Plane(new THREE.Vector3(0,1,0),-y), pv=new THREE.Plane(), cp=new THREE.Vector4(), q=new THREE.Vector4(), M=new THREE.Matrix4();
  // l'acqua: onde piccole che muovono il riflesso; di striscio specchia, da sopra si vedono il fondo e i pesci.
  // SOLO l'acqua: la piazza e le strade sono asciutte (JJ, 1/1/2027: «non piove e non c'è acqua sui sanpietrini»)
  function acqua(m,tempo){ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uni); s.uniforms.tempo=tempo;
      s.vertexShader="uniform mat4 mSpecchio;varying vec4 vSpe;varying vec3 vMondo;\n"+s.vertexShader.replace("#include <fog_vertex>","#include <fog_vertex>\n { vec4 w=modelMatrix*vec4(transformed,1.); vMondo=w.xyz; vSpe=mSpecchio*w; }");
      s.fragmentShader="uniform sampler2D tSpecchio;uniform float kSpecchio,tempo;varying vec4 vSpe;varying vec3 vMondo;\n"+s.fragmentShader
        .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n vec2 a=vMondo.xz; vec3 onda=normalize(vec3(sin(a.x*3.1+tempo*1.1)*.030+sin(a.y*7.3-tempo*1.7+a.x*2.)*.022,1.,cos(a.y*3.7+tempo*.9)*.030+sin(a.x*8.1+tempo*2.1-a.y*3.)*.022)); normal=normalize((viewMatrix*vec4(onda,0.)).xyz);")
        .replace("#include <opaque_fragment>","if(kSpecchio>.01){ float cN=clamp(dot(normalize(cameraPosition-vMondo),onda),0.,1.), fr=.06+.94*pow(1.-cN,3.2); vec3 ri=min(texture2D(tSpecchio,vSpe.xy/vSpe.w+onda.xz*vec2(.55,.9)).rgb,vec3(4.)); outgoingLight=mix(outgoingLight,ri,fr*kSpecchio); diffuseColor.a=mix(diffuseColor.a,1.,fr*kSpecchio); }\n#include <opaque_fragment>"); };
    m.customProgramCacheKey=()=>"acqua"; m.needsUpdate=true; }
  return {acqua, get acceso(){ return uni.kSpecchio.value>0; }, accendi(si){ uni.kSpecchio.value=si?1:0; },
    disegna(S,cam){ if(!uni.kSpecchio.value||giro++%2) return; cam.updateMatrixWorld(); // solo se il laghetto si vede, e da vicino: se no non si disegna niente in più
      const E=cam.matrixWorld.elements; if(E[13]>30||Math.hypot(E[12],E[14])>34) return; tronco.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); if(!tronco.intersectsSphere(lago)) return;
      renderer.getDrawingBufferSize(d); const w=Math.max(64,Math.round(d.x/2.6)), h=Math.max(64,Math.round(d.y/2.6)); if(t.width!==w||t.height!==h) t.setSize(w,h);
      cs.matrixAutoUpdate=false; cs.matrixWorldAutoUpdate=false; cs.matrixWorld.multiplyMatrices(R,cam.matrixWorld); // specchiata: si gira anche la x, così le facce restano dritte
      cs.matrixWorld.multiply(M.makeScale(-1,1,1)); cs.matrixWorldInverse.copy(cs.matrixWorld).invert(); cs.projectionMatrix.copy(cam.projectionMatrix); cs.projectionMatrix.elements[8]*=-1;
      // si taglia quello che sta sotto il suolo (il piano vicino diventa il suolo)
      pv.copy(piano).applyMatrix4(cs.matrixWorldInverse); cp.set(pv.normal.x,pv.normal.y,pv.normal.z,pv.constant); const e=cs.projectionMatrix.elements; q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]); cp.multiplyScalar(2/cp.dot(q)); e[2]=cp.x; e[6]=cp.y; e[10]=cp.z+1-.003; e[14]=cp.w; cs.projectionMatrixInverse.copy(cs.projectionMatrix).invert();
      uni.mSpecchio.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(cs.projectionMatrix).multiply(cs.matrixWorldInverse);
      const k=renderer.shadowMap.needsUpdate, x=renderer.toneMapping; renderer.shadowMap.needsUpdate=false; renderer.toneMapping=THREE.NoToneMapping; renderer.setRenderTarget(t); renderer.render(S,cs); renderer.setRenderTarget(null); renderer.toneMapping=x; renderer.shadowMap.needsUpdate=k; } }; }
