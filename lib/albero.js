// L'ALBERO DELLA VITA — 1/1/2027. Prima: un cilindro, sei radici e sette rami dritti. Ora un tronco che si torce, radici che
// entrano nella collina e rami che si dividono, in UNA geometria sola (un disegno). Puro: torna i numeri, three li veste.
const caso=s=>()=>((s=(s*16807)%2147483647)/2147483647);
export function tronco({alto=7.6, seme=77}={}){
  const r=caso(seme), pos=[], uv=[], ind=[], punte=[];
  // un tubo lungo una fila di punti [x,y,z,raggio], con la pelle a costole
  function tubo(fila, lati, costole=0){ const base=pos.length/3; let lungo=0;
    fila.forEach((p,i)=>{ const a=fila[Math.max(0,i-1)], b=fila[Math.min(fila.length-1,i+1)]; let d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]]; const l=Math.hypot(...d)||1; d=d.map(v=>v/l); if(i) lungo+=Math.hypot(p[0]-fila[i-1][0],p[1]-fila[i-1][1],p[2]-fila[i-1][2]);
      const su=Math.abs(d[1])>.9?[1,0,0]:[0,1,0]; let u=[d[1]*su[2]-d[2]*su[1],d[2]*su[0]-d[0]*su[2],d[0]*su[1]-d[1]*su[0]]; const lu=Math.hypot(...u); u=u.map(v=>v/lu); const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
      for(let k=0;k<=lati;k++){ const t=k/lati*Math.PI*2, g=p[3]*(1+costole*(Math.sin(t*5+i*.35)*.10+Math.sin(t*9-i*.5)*.05)); const c=Math.cos(t)*g, s=Math.sin(t)*g; pos.push(p[0]+u[0]*c+w[0]*s,p[1]+u[1]*c+w[1]*s,p[2]+u[2]*c+w[2]*s); uv.push(k/lati*3,lungo*.5); } });
    const n=lati+1; for(let i=0;i<fila.length-1;i++) for(let k=0;k<lati;k++){ const a=base+i*n+k; ind.push(a,a+1,a+n, a+1,a+n+1,a+n); } }
  const corpo=[]; for(let i=0;i<=16;i++){ const f=i/16; corpo.push([Math.sin(f*2.6)*.35,f*alto,Math.sin(f*3.4+1)*.28-.23,.62+1.15*Math.pow(1-f,3.2)+.12*Math.sin(f*9)]); } tubo(corpo,18,1);
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+r()*.4, l=2.4+r()*.8, f=[]; for(let k=0;k<=7;k++){ const t=k/7, d=.7+t*l, b=a+Math.sin(t*3+i)*.22; f.push([Math.sin(b)*d,.95*Math.pow(1-t,2.2)-.02-t*t*.42,Math.cos(b)*d,.42*(1-t)+.05]); } tubo(f,8,1); }
  function ramo(p,dir,raggio,lungo,liv){ const f=[[...p,raggio]], d=[...dir]; let q=[...p]; const n=liv===0?7:5; for(let i=1;i<=n;i++){ d[0]+=(r()-.5)*.35; d[2]+=(r()-.5)*.35; d[1]+=liv===0?-.055:-.02; const l=Math.hypot(...d); q=q.map((v,k)=>v+d[k]/l*lungo/n); f.push([...q,raggio*(1-.62*i/n)]); }
    tubo(f,liv===0?9:liv===1?6:4,liv===0?1:0); if(liv>=2){ punte.push(q); return; }
    const figli=liv===0?4:3; for(let i=0;i<figli;i++){ const s=f[Math.max(2,n-1-i%3)], t=r()*6.28; ramo(s.slice(0,3),[d[0]*.7+Math.cos(t)*.8,d[1]*.5+.25+r()*.35,d[2]*.7+Math.sin(t)*.8],s[3]*.72,lungo*(.55+r()*.18),liv+1); } }
  const cima=corpo[15]; for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+.3; ramo([cima[0],alto-.9+(i%3)*.35,cima[2]],[Math.sin(a),.95+(i%2)*.3,Math.cos(a)],.40,4.4,0); }
  return {pos,uv,ind,punte};
}
