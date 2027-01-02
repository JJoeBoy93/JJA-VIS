import {inerzia,miscela,avanza,fase,versoPesi,PASSI} from "../lib/movimento.js"; import {nuovoPad,leva,TASTI,NEI_GIOCHI} from "../lib/pad.js"; import {readFileSync} from "fs";
let no=0; const ok=(c,m,d="")=>{ console.log((c?"  ok  ":"  NO  ")+m+(c?"":" — "+JSON.stringify(d))); if(!c) no++; };
const somma=o=>Object.values(o).reduce((a,b)=>a+b,0);
for(const v of [0,.3,.9,1.8,3,3.6,5,6,9]) ok(Math.abs(somma(miscela(v,1.17))-1)<1e-9&&Object.keys(miscela(v,1.17)).length<=2,`a ${v} m/s i pesi sommano 1, al più due andature`,miscela(v,1.17));
{ let p=miscela(0,1.17), max=0; for(let v=0;v<8;v+=.02){ const q=miscela(v,1.17); for(const n of PASSI.map(x=>x[0])) max=Math.max(max,Math.abs((q[n]||0)-(p[n]||0))); p=q; } ok(max<.04,"nessuno scatto fra un'andatura e l'altra",max); }
{ const a={x:0,z:0}, b={x:0,z:0}; for(let i=0;i<60;i++) inerzia(a,6,0,1/60); for(let i=0;i<20;i++) inerzia(b,6,0,1/20); ok(Math.abs(a.x-b.x)<1e-6,"l'inerzia è la stessa a 60 e a 20 fotogrammi",[a,b]);
  const c={x:0,z:0}; inerzia(c,6,0,1/60); ok(c.x>0&&c.x<1.2,"si parte piano, non a 6 m/s in un fotogramma",c); let t=0; for(;t<2&&inerzia(a,0,0,1/60)>0;t+=1/60); ok(t<.6,"ci si ferma in meno di 0,6 s",t); }
{ const d={Walk_Loop:.8,Jog_Fwd_Loop:.6,Sprint_Loop:.53}; ok(Math.abs(avanza(2*1.17,{Walk_Loop:1},d,1.17,.8)-1)<1e-9,"a 2 m/s (per la scala) un ciclo di camminata dura quanto la clip"); ok(avanza(0,{Idle_Loop:1},d,1,.1)===0,"da fermi il passo non avanza"); }
ok(Math.abs(fase(Array.from({length:32},(_,i)=>Math.cos((i/32-.3)*Math.PI*2)))-.3)<1e-6,"la fase si trova dal segnale");
{ const p={Idle_Loop:1}; for(let i=0;i<40;i++) versoPesi(p,{Jump_Loop:1},14,1/60); ok(p.Jump_Loop===1&&!p.Idle_Loop,"i pesi arrivano davvero a 1 (le misure da seduti lo aspettano)",p); versoPesi(p,{Idle_Loop:1},14,1/60); ok(Math.abs(somma(p)-1)<1e-9,"e a metà passaggio sommano 1"); }
// il pad
const finto=(premuti={},assi=[0,0,0,0],altro={})=>({index:0,connected:true,id:"finto",axes:assi,buttons:Array.from({length:17},(_,i)=>{ const n=Object.keys(TASTI).find(k=>TASTI[k]===i), v=premuti[n]||0; return {pressed:v>.5,value:v}; }),...altro});
{ const P=nuovoPad(); let e=P.leggi([finto()],0); ok(e.c&&!Object.keys(e.giu).length,"pad fermo: niente"); e=P.leggi([finto({x:1})],16); ok(e.giu.x,"X premuto"); e=P.leggi([finto({x:1})],32); ok(!e.giu.x&&e.tenuto.x,"tenuto: un salto solo"); e=P.leggi([finto()],48); ok(e.su.x,"lasciato");
  e=P.leggi([finto({l2:.4})],64); ok(e.tenuto.l2&&e.giu.l2,"L2 a metà corsa mira già"); ok(P.leggi([null,null],80).c===false,"pad staccato: niente errori"); ok(P.leggi(null,90).c===false,"browser senza pad: niente errori"); }
ok(leva(.1,.1)[0]===0&&Math.hypot(...leva(1,0))>=.99&&leva(.2,0)[0]<.08,"zona morta senza scatto");
{ const P=nuovoPad(); let n=0; for(let t=0;t<1000;t+=16) if(P.leggi([finto({giu:1})],t).freccia.giu) n++; ok(n>=5&&n<=7,"nei menù la freccia tenuta ripete, con calma",n); }
for(const g of ["raffica","furgone","incastri","inalto","mattoni","spazio","serpente"]){ const s=readFileSync(new URL(`../giochi/${g}.js`,import.meta.url),"utf8"), m=NEI_GIOCHI[g]||NEI_GIOCHI._; const manca=["sinistra","destra"].filter(k=>!s.includes(m[k])); ok(!manca.length,`${g}: capisce i tasti che il pad gli manda`,manca); }
// due funzioni con lo stesso nome nello stesso blocco: JavaScript tace e tiene la seconda. L'1/1/2027 la «manda» del pad aveva
// preso il posto della «manda» della chat: niente messaggi e niente posizioni agli altri. Il blocco si legge dal rientro
function doppioni(testo){ const visti=[], fuori=[]; for(const r of testo.split("\n")){ if(!r.trim()||r.trim().startsWith("//")) continue; const q=r.match(/^ */)[0].length; visti.length=Math.min(visti.length,q+1);
  const m=r.match(/^ *(?:async )?function\*? ?([\w$]+)/); if(m){ const S=visti[q]=visti[q]||new Set(); if(S.has(m[1])) fuori.push(m[1]); S.add(m[1]); } } return fuori; }
ok(doppioni("function a(){\n  function manda(o){ }\n  x();\n  function manda(t){ }\n}").join()==="manda"&&!doppioni("function a(){\n  function f(){ }\n}\nfunction b(){\n  function f(){ }\n}").length,"il controllo dei doppioni li trova, e solo quelli veri");
{ const d=doppioni(readFileSync(new URL("../citta.html",import.meta.url),"utf8")); ok(!d.length,"citta.html: nessuna funzione ne copre un'altra con lo stesso nome",d); }
// quanto può il telefono (2/1/2027: si scendeva a cascata fino a perdere erba e ombre)
{ const {giudice,GRADINI}=await import("../lib/fluido.js"); const corri=(G,ms,sec,scatto=0)=>{ let t=corri.t||0, e=[]; const fine=t+sec; let n=0; while(t<fine){ const dt=(scatto&&n++%25===0?scatto:ms)/1000; t+=dt; const g=G.conta(dt,t); if(g!==null) e.push(g); } corri.t=t; return e; };
  ok(GRADINI.every(g=>g.punti>=1.5&&g.erba>=.5&&g.ombre<=4),"nessun gradino toglie ombre o erba, né scende sotto 1,5 punti",GRADINI);
  let G=giudice({}); ok(!corri(G,20,30,300).length,"scatti di 0,3 secondi ogni tanto non fanno scendere"); G=giudice({}); corri.t=0; ok(!corri(G,33.4,40).length,"30 fissi (risparmio energetico): si sta fermi");
  G=giudice({}); corri.t=0; ok(corri(G,50,60).join()==="2,3","a 20 al secondo si scende un gradino per volta, fino all'ultimo",G.gradino); ok(corri(G,16.7,60).join()==="","e non si risale dove non ce la faceva"); G=giudice({}); corri.t=0; ok(corri(G,16.7,40).join()==="0","a 60 si sale"); }
// le foglie dell'Albero: attaccate ai rami, ferme in cima e mosse dal vento più scendono
{ const H=readFileSync(new URL("../citta.html",import.meta.url),"utf8"); ok(!/_chioma\.rotation/.test(H),"la chioma dell'Albero non gira"); }
console.log(no?`\nROSSO ${no}`:"\nVERDE"); process.exit(no?1:0);
