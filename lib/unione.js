// L'UNIONE — 1/1/2027. Panchine, lampioni, insegne, cornici: centinaia di oggetti fermi, ognuno un disegno (due con l'ombra). Qui
// quelli fermi e senza immagine diventano poche forme sole, divise in quattro zone. Gli originali restano al loro posto, solo che
// la telecamera non li guarda: se uno si muove, sparisce o cambia colore, sorveglia() lo tira fuori e lo rimette com'era.
import * as THREE from "three";
const FUORI=7;   // lo strato che nessuna telecamera guarda
export function unisci(S,{salta=new Set()}={}){
  S.updateMatrixWorld(true); const gruppi=new Map(), dentro=[];
  const visibile=o=>{ for(let q=o;q;q=q.parent){ if(!q.visible||salta.has(q)) return false; } return true; };
  S.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||o.renderOrder||o.children.some(c=>c.isMesh&&c.isSkinnedMesh)) return; const m=o.material, g=o.geometry;
    if(!(m.isMeshStandardMaterial||m.isMeshBasicMaterial)||m.map||m.normalMap||m.emissiveMap||m.alphaMap||m.vertexColors||m.transparent||m.side!==THREE.FrontSide||m.wireframe||Object.hasOwn(m,"onBeforeCompile")) return;
    if(!g.attributes.position||!g.attributes.normal||g.attributes.position.isInterleavedBufferAttribute||g.drawRange.count!==Infinity||o.matrixWorld.determinant()<=0||!visibile(o)) return;
    const e=o.matrixWorld.elements, zona=(e[12]>=0?1:0)+(e[14]>=0?2:0), k=[m.type,zona,o.castShadow|0,o.receiveShadow|0,m.fog|0,m.toneMapped|0,m.isMeshStandardMaterial?[m.roughness.toFixed(2),m.metalness.toFixed(2),m.emissive.getHex()*(m.emissiveIntensity>0),m.emissiveIntensity,m.envMapIntensity,m.flatShading|0]:""].join("|");
    (gruppi.get(k)||gruppi.set(k,[]).get(k)).push(o); });
  const v=new THREE.Vector3(), nm=new THREE.Matrix3(); let tolti=0;
  for(const [k,cose] of gruppi){ if(cose.length<2) continue; let nV=0,nI=0; for(const o of cose){ nV+=o.geometry.attributes.position.count; nI+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count; }
    const P=new Float32Array(nV*3), N=new Float32Array(nV*3), C=new Float32Array(nV*3), I=new Uint32Array(nI); let a=0,b=0; const unita=new THREE.BufferGeometry();
    for(const o of cose){ const p=o.geometry.attributes.position, n=o.geometry.attributes.normal, ix=o.geometry.index, c=o.material.color, a0=a; nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<p.count;i++,a++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(P,a*3); v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize().toArray(N,a*3); c.toArray(C,a*3); }
      if(ix) for(let i=0;i<ix.count;i++) I[b++]=a0+ix.getX(i); else for(let i=0;i<p.count;i++) I[b++]=a0+i;
      dentro.push({o,geo:unita,da:a0,n:p.count,m:o.matrixWorld.clone(),c:c.getHex(),mat:o.material}); }
    unita.setAttribute("position",new THREE.BufferAttribute(P,3)); unita.setAttribute("normal",new THREE.BufferAttribute(N,3)); unita.setAttribute("color",new THREE.BufferAttribute(C,3)); unita.setIndex(new THREE.BufferAttribute(I,1));
    const m=cose[0].material.clone(); m.color.set(0xffffff); m.vertexColors=true; const q=new THREE.Mesh(unita,m); q.userData.inLuce=q.userData.unione=true; q.matrixAutoUpdate=false; q.castShadow=cose[0].castShadow; q.receiveShadow=cose[0].receiveShadow; S.add(q); void k;
    for(const o of cose) o.layers.set(FUORI); tolti+=cose.length-1; }
  let giro=0;
  return {tolti, get dentro(){ return dentro.length; }, primo:()=>dentro[0].o,   // per il collaudo
    // un ottavo degli oggetti per volta: in otto passi si sono guardati tutti
    sorveglia(){ giro=(giro+1)%8; for(let i=dentro.length-1;i>=0;i--){ if(i%8!==giro) continue; const d=dentro[i], o=d.o; let vivo=true; for(let q=o;q&&vivo;q=q.parent){ if(!q.visible) vivo=false; if(!q.parent) vivo=vivo&&q===S; }
      if(vivo&&o.material===d.mat&&d.mat.color.getHex()===d.c&&o.matrixWorld.equals(d.m)) continue;
      const p=d.geo.attributes.position; for(let k=d.da;k<d.da+d.n;k++) p.setXYZ(k,0,-999,0); p.addUpdateRange(d.da*3,d.n*3); p.needsUpdate=true;   // solo il suo pezzo, non tutta la forma
      o.layers.set(0); dentro.splice(i,1); } } }; }
