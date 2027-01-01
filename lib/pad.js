// IL PAD — 1/1/2027. JJ: «che si possa giocare anche con il pad se lo collego al telefono: se premo X salta, se premo
// l'analogico si accovaccia, se premo L2 mira, se premo R2 spara, con il quadrato interagisce e con cerchio è indietro».
// I numeri sono quelli della disposizione «standard» del browser (pad PlayStation e Xbox): w3.org/TR/gamepad.
// Puro: legge un pad (o uno finto) e dice cosa è cambiato. Le prove in collaudo/pad.mjs.
export const TASTI={x:0,cerchio:1,quadrato:2,triangolo:3,l1:4,r1:5,l2:6,r2:7,l3:10,r3:11,su:12,giu:13,sinistra:14,destra:15,options:9};
// la zona morta: sotto 0,16 la levetta è ferma, sopra riparte da zero (niente scatto) e con una curva dolce
export function leva(x,y,morta=0.16){ const l=Math.hypot(x,y); if(l<morta) return [0,0]; const f=Math.min(1,(l-morta)/(0.97-morta)); return [x/l*f,y/l*f]; }
export function nuovoPad(){ let prima={}, quale=null, ripete={};
  return { leggi(lista, ora){ const tutti=[...(lista||[])].filter(p=>p&&p.connected!==false&&p.axes&&p.buttons&&p.buttons.length>=8);
      // vince quello che si sta usando
      const vivo=tutti.find(p=>p.buttons.some(b=>b.pressed||b.value>0.4)||p.axes.slice(0,4).some(a=>Math.abs(a)>0.5)); if(vivo) quale=vivo.index;
      const p=tutti.find(q=>q.index===quale)||tutti[0]; if(!p){ const c=Object.keys(prima).length>0; prima={}; return {c:false,appenaVia:c,giu:{},su:{},tenuto:{},sx:[0,0],dx:[0,0]}; }
      const ten={}, giu={}, su={}; for(const n in TASTI){ const b=p.buttons[TASTI[n]], v=!!b&&(b.pressed||b.value>0.35); if(v) ten[n]=b.value||1; if(v&&!prima[n]) giu[n]=true; if(!v&&prima[n]) su[n]=true; }
      const sx=leva(p.axes[0]||0,p.axes[1]||0), dx=leva(p.axes[2]||0,p.axes[3]||0);
      // per i menù: le frecce, o la levetta spinta tutta da una parte; tenuta, ripete
      const d={su:ten.su||sx[1]<-0.6,giu:ten.giu||sx[1]>0.6,sinistra:ten.sinistra||sx[0]<-0.6,destra:ten.destra||sx[0]>0.6}, freccia={};
      for(const k in d){ if(!d[k]){ delete ripete[k]; continue; } if(ripete[k]==null){ freccia[k]=true; ripete[k]=ora+380; } else if(ora>ripete[k]){ freccia[k]=true; ripete[k]=ora+130; } }
      prima=ten; return {c:true,nome:p.id,giu,su,tenuto:ten,sx,dx,freccia,dir:d}; } }; }
// che tasto della tastiera capisce ogni gioco della Sala, per ogni tasto del pad
export const NEI_GIOCHI={
  _:{sinistra:"ArrowLeft",destra:"ArrowRight",su:"ArrowUp",giu:"ArrowDown",x:" ",options:"p"},
  raffica:{sinistra:"ArrowLeft",destra:"ArrowRight",x:"ArrowUp",r2:" ",quadrato:" "},
  furgone:{sinistra:"ArrowLeft",destra:"ArrowRight",x:" ",su:"ArrowUp"},
  incastri:{sinistra:"ArrowLeft",destra:"ArrowRight",giu:"ArrowDown",x:"ArrowUp",r2:" ",quadrato:" "}};
