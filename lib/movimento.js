// COME SI MUOVONO LE PERSONE — 1/1/2027. JJ: «le animazioni della skin sono troppo macchinose, serve che siano più fluide come
// un vero personaggio dei giochi». Prima: una clip per volta, scelta a soglie (camminata → corsa → scatto), e la velocità che
// passava da 0 a 6 m/s in un fotogramma. Ora si parte e ci si ferma con l'inerzia, e fermo/cammina/corre/scatta si
// mescolano in proporzione alla velocità, con lo stesso passo (il piede sinistro avanti in tutte nello stesso momento).
// Puro: niente three qui dentro; le prove in collaudo/movimento.mjs.

// la velocità vera insegue quella voluta: più svelta a fermarsi che a partire. Non dipende dai fotogrammi al secondo
export function inerzia(v, vx, vz, dt, {parte=7, ferma=11}={}){
  const meno=Math.hypot(vx,vz)<Math.hypot(v.x,v.z)*0.6, k=1-Math.exp(-dt*(meno?ferma:parte));
  v.x+=(vx-v.x)*k; v.z+=(vz-v.z)*k; if(!vx&&!vz&&Math.hypot(v.x,v.z)<0.06) v.x=v.z=0; return Math.hypot(v.x,v.z); }
export const insegue=(a,b,forza,dt)=>a+(b-a)*(1-Math.exp(-dt*forza));
export const giroCorto=d=>Math.atan2(Math.sin(d),Math.cos(d));

// le andature e la velocità a cui sono state registrate (m/s, corpo senza scala)
export const PASSI=[["Idle_Loop",0],["Walk_Loop",2],["Jog_Fwd_Loop",4],["Sprint_Loop",6]];
// quanto pesa ognuna a questa velocità: sempre due vicine, somma 1
export function miscela(v, scala=1){ const r={}, s=PASSI.map(p=>p[1]*scala); v=Math.max(0,v);
  // sotto il passo lento non si «cammina a metà»: a 0,9 m/s è già camminata piena, rallentata
  const passo0=Math.min(0.9,s[1]);
  if(v<passo0){ r.Walk_Loop=v/passo0; r.Idle_Loop=1-r.Walk_Loop; return r; }
  if(v<=s[1]) return {Walk_Loop:1};
  for(let i=2;i<s.length;i++) if(v<=s[i]){ const f=(v-s[i-1])/(s[i]-s[i-1]), g=f*f*(3-2*f); r[PASSI[i-1][0]]=1-g; r[PASSI[i][0]]=g; return r; }
  return {Sprint_Loop:1}; }
// di quanto avanza il passo comune in dt: la media dei passi, ognuno alla sua velocità vera (i piedi non pattinano)
export function avanza(v, pesi, durate, scala, dt){ let f=0, tot=0;
  for(const [n,vel] of PASSI){ const w=pesi[n]||0; if(!w||!vel) continue; f+=w*Math.max(0.35,Math.min(1.5,v/(vel*scala)))/durate[n]; tot+=w; }
  return tot?f/tot*dt:0; }
// la fase di una clip: dove, nel ciclo, la gamba sinistra va avanti. Dalla prima armonica di un segnale campionato
export function fase(campioni){ const n=campioni.length; let c=0,s=0; campioni.forEach((x,i)=>{ const a=i/n*Math.PI*2; c+=x*Math.cos(a); s+=x*Math.sin(a); }); const f=Math.atan2(s,c)/(Math.PI*2); return f<0?f+1:f; }
// i pesi di tutte le clip inseguono quelli voluti, e sommano sempre 1
export function versoPesi(pesi, voluti, forza, dt){ let tot=0; const k=1-Math.exp(-dt*forza);
  for(const n of new Set([...Object.keys(pesi),...Object.keys(voluti)])){ const b=voluti[n]||0; let a=(pesi[n]||0); a+=(b-a)*k; if(Math.abs(a-b)<0.004) a=b; if(a<=0) delete pesi[n]; else { pesi[n]=a; tot+=a; } }
  if(tot>0) for(const n in pesi) pesi[n]/=tot; return pesi; }
