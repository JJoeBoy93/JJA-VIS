// QUANTO PUÒ IL TELEFONO — 2/1/2027. Prima si guardava la media di due secondi e si scendeva di livello ricompilando tutti i materiali:
// quello scatto faceva sembrare lento il telefono, e si scendeva ancora, fino a perdere erba e ombre (JJ: «non vedo l'erba sotto
// l'albero, non ci sono le ombre per terra e i primi 10 secondi va a scatti»). Ora: la durata TIPICA del fotogramma (la mediana: uno
// scatto non conta), gradini che non ricompilano niente, tre finestre lente di fila per scendere, e si può risalire.
// Ogni gradino tiene ombre ed erba. La definizione si tocca per ultima, e mai sotto 1,5.
export const GRADINI=[
  {punti:2,    lisci:4, raggi:true,  ombre:2, erba:1},
  {punti:1.75, lisci:4, raggi:true,  ombre:2, erba:1},      // si parte da qui: se avanza si sale
  {punti:1.75, lisci:2, raggi:false, ombre:3, erba:.75},
  {punti:1.5,  lisci:2, raggi:false, ombre:4, erba:.55}];
export function giudice({gradino=1, da=0, quanti=GRADINI.length, finestra=2.5}={}){
  let g=gradino, parte=da, somma=0, lenti=0, svelti=0, tipico=0; let tempi=[]; const bocciati=new Set();
  const svuota=()=>{ somma=0; tempi=[]; };
  return { get gradino(){ return g; }, get tipico(){ return tipico; }, parte(t){ parte=t; lenti=svelti=0; svuota(); },
    // dt in secondi, t l'orologio della scena. Torna il gradino nuovo, o null
    conta(dt,t){ if(t<parte||dt<=0) return null; if(dt>0.4){ svuota(); return null; } somma+=dt; tempi.push(dt); if(somma<finestra) return null;
      tempi.sort((a,b)=>a-b); tipico=tempi[tempi.length>>1]; svuota(); lenti=tipico>.0365?lenti+1:0; svelti=tipico<.0195?svelti+1:0;   // sotto i 27 e sopra i 51 al secondo: in mezzo (i 30 fissi del risparmio energetico) si sta fermi
      if(lenti>=3&&g<quanti-1){ bocciati.add(g); g++; lenti=svelti=0; parte=t+3; return g; }
      if(svelti>=4&&g>0&&!bocciati.has(g-1)){ g--; lenti=svelti=0; parte=t+3; return g; } return null; } }; }
