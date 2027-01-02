"""Collaudo dei giochi della Sala in 3D (giochi/palco3d.js, scene3d.js) — 1/1/2027.   python3 collaudo/palco.py
Ogni gioco: la scena si monta e disegna; se la scheda grafica cede si torna al disegno piatto e si gioca ancora; senza scheda
si gioca col disegno piatto; uscendo non resta niente. Le regole dei giochi si provano altrove (collaudo/giochi.mjs)."""
import asyncio,os,re
from playwright.async_api import async_playwright
CASA=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE="https://jjoeboy93.github.io/JJA-VIS/"
PAGINA='''<!doctype html><meta name=viewport content="width=device-width"><script type=importmap>{"imports":{"three":"./lib/three.module.min.js"}}</script><style>body{margin:0}#campo-gioco{position:fixed;inset:0}</style><div id=campo-gioco></div>'''
GIOCHI=sorted(f[:-3] for f in os.listdir(os.path.join(CASA,"giochi")) if f.endswith(".js") and 'import("./palco3d.js")' in open(os.path.join(CASA,"giochi",f),encoding="utf-8").read())
ROSSE=[]
def ok(nome,v,det=""):
    print(("  ok  " if v else "  NO  ")+nome+(f" — {det}" if det and not v else ""),flush=True)
    if not v: ROSSE.append(nome)
async def rotta(r):
    u=r.request.url
    if u.endswith("/gioco.html"): return await r.fulfill(body=PAGINA,content_type="text/html")
    f=os.path.join(CASA,u[len(BASE):].split("?")[0]) if u.startswith(BASE) else ""
    if f and os.path.isfile(f): return await r.fulfill(body=open(f,"rb").read(),content_type="text/javascript" if f.endswith(".js") else "application/octet-stream")
    await r.abort()
AVVIA="async id=>{const m=await import('./giochi/'+id+'.js');window.P=m.gioco.avvia(document.getElementById('campo-gioco'),{punti(){},tempo(){},esito(){},fine(){},ora:()=>Date.now()})}"
# quanto cambia la tela piatta da sola: se il gioco disegna lì, c'è qualcosa anche in mezzo al campo
PIATTO="()=>{const c=[...document.querySelectorAll('#campo-gioco canvas')].find(q=>!q.classList.contains('palco-3d')); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4*97) if(d[i]>0) n++; return n/(d.length/4/97);}"
async def main():
    ok("i giochi in 3D sono sette", len(GIOCHI)==7, GIOCHI)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for scheda in (True,False):
            for g in GIOCHI:
                c=await b.new_context(viewport={"width":300,"height":500},is_mobile=True,has_touch=True); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e,err=err:err.append(str(e)[:300]))
                await pg.add_init_script("globalThis.__lento=1;"+("" if scheda else "{const o=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,...a){ return /webgl/.test(t)?null:o.call(this,t,...a); };}"))
                await pg.route("**/*",rotta); await pg.goto(BASE+"gioco.html"); await pg.evaluate(AVVIA,g)
                if not scheda:
                    await pg.wait_for_timeout(1500); await pg.touchscreen.tap(150,250); await pg.wait_for_timeout(900)
                    ok(f"{g}: senza scheda grafica si gioca col disegno piatto", await pg.evaluate(PIATTO)>.9 and not err and not await pg.locator(".palco-3d").count(), err[:2]); await c.close(); continue
                try: await pg.wait_for_function("(()=>{const t=document.querySelector('.palco-3d'); return t&&t.width>200;})()",timeout=30000); su=True
                except Exception: su=False
                await pg.touchscreen.tap(150,250); await pg.wait_for_timeout(2500)
                for k in ("ArrowRight","ArrowUp"): await pg.keyboard.press(k); await pg.wait_for_timeout(300)
                ok(f"{g}: la scena in 3D si monta e disegna, senza errori", su and not err and await pg.evaluate(PIATTO)<.9, (su,err[:2],await pg.evaluate(PIATTO)))
                await pg.evaluate("(()=>{const t=document.querySelector('.palco-3d'); t&&t.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();})()")
                try: await pg.wait_for_function("!document.querySelector('.palco-3d')",timeout=20000); await pg.wait_for_timeout(600); giu=await pg.evaluate(PIATTO)
                except Exception: giu=0
                ok(f"{g}: se la scheda cede, torna il disegno piatto e si gioca ancora", giu>.9 and not err, (giu,err[:2]))
                await pg.evaluate("P.ferma()"); await pg.wait_for_timeout(200); ok(f"{g}: uscendo non resta la scena", await pg.locator(".palco-3d").count()==0 and not err, err[:2]); await c.close()
        # i tre sintomi di JJ (1/1/2027: «il serpentone non è giocabile», «diventa nero lo schermo»), con l'orologio finto
        OROLOGIO="""(()=>{ let t=1000, f=null; performance.now=()=>t; window.requestAnimationFrame=q=>{ f=q; return 1; }; window.cancelAnimationFrame=()=>{ f=null; }; window.scorri=ms=>{ t+=ms; const q=f; f=null; if(q) q(t); };
          window.__prog=0; const o=WebGL2RenderingContext.prototype.linkProgram; WebGL2RenderingContext.prototype.linkProgram=function(...a){ __prog++; return o.apply(this,a); }; })()"""
        c=await b.new_context(viewport={"width":300,"height":500}); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e:err.append(str(e)[:300])); await pg.add_init_script("globalThis.__lento=1;"+OROLOGIO); await pg.route("**/*",rotta)
        async def serpe(): await pg.goto(BASE+"gioco.html"); await pg.evaluate(AVVIA,"serpente"); await pg.evaluate("scorri(16)")
        KEY="k=>document.dispatchEvent(new KeyboardEvent('keydown',{key:k}))"
        await serpe(); await pg.evaluate(KEY,"ArrowRight")
        r=await pg.evaluate("()=>{ const L=P.stato.larghezza; for(let i=0;i<400&&P.stato.testa.x<L-1;i++) scorri(16); const ogni=1000/7; for(let q=0;q<ogni+60;q+=16) scorri(16); const vivo=P.stato.vivo; document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'})); for(let i=0;i<5;i++) scorri(16); return {bordo:P.stato.testa.x===L-1,vivo,dopo:P.stato.vivo,su:P.stato.direzione}; }")
        ok("serpente: arrivati al bordo si può ancora svoltare, un attimo dopo il passo", r["bordo"] and r["vivo"] and r["dopo"] and r["su"]=="su", r)
        r=await pg.evaluate("()=>{ for(let i=0;i<3;i++) scorri(100); const y=P.stato.testa.y; scorri(390); return y-P.stato.testa.y; }")
        ok("serpente: un intoppo del telefono non fa saltare caselle", r<=1, r)
        await serpe(); await pg.evaluate(KEY,"ArrowRight"); r=await pg.evaluate("()=>{ for(let i=0;i<200;i++) scorri(16); return P.stato.vivo; }"); ok("serpente: contro il muro senza svoltare si perde, come prima", r is False, r); await c.close()
        for g in GIOCHI+["furgone"]:
            c=await b.new_context(viewport={"width":300,"height":500},device_scale_factor=2); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e,err=err:err.append(str(e)[:300])); await pg.add_init_script(OROLOGIO); await pg.route("**/*",rotta); await pg.goto(BASE+"gioco.html")
            await pg.evaluate("async id=>{const m=await import('./giochi/'+id+'.js');window.P=m.gioco.avvia(document.getElementById('campo-gioco'),{punti(){},tempo(){},esito(){},fine(){},ora:()=>Date.now(),pronto(){ window.__ok=1; }})}",g)
            try: await pg.wait_for_function("window.__ok",timeout=40000,polling=200); su=True
            except Exception: su=False
            r=await pg.evaluate("""()=>{ const q=()=>document.querySelector('.palco-3d,.furgone-3d'), T=q(); if(!T) return {tela:false}; scorri(16); scorri(16); const larga=T.width, prog=__prog; let nero=0;
              for(let i=0;i<110;i++){ scorri(40); const s=q(); if(!s) break; if(i%5===0){ const c=document.createElement('canvas'); c.width=c.height=8; const x=c.getContext('2d'); x.drawImage(s,0,0,8,8); const d=x.getImageData(0,0,8,8).data; let m=0; for(let k=0;k<d.length;k+=4) m=Math.max(m,d[k]+d[k+1]+d[k+2]); if(m<12) nero++; } }
              return {tela:q()===T,larga,stretta:T.width,programmi:__prog-prog,nero}; }""")
            ok(f"{g}: avvisa quando è pronto; a 25 fotogrammi al secondo si alleggerisce senza rifare la scena, senza compilare e senza nero", su and r["tela"] and r.get("stretta",9e9)<r.get("larga",0) and r["programmi"]==0 and r["nero"]==0 and not err, (su,r,err[:2])); await c.close()
        # i tasti sullo schermo si toccano davvero, col DITO, a scena 3D accesa (JJ, 2/1/2027: «non vanno i comandi delle frecce»:
        # la tela copriva i tasti, e le prove premevano la tastiera)
        for g in GIOCHI+["furgone"]:
            c=await b.new_context(viewport={"width":390,"height":700},is_mobile=True,has_touch=True); pg=await c.new_page(); await pg.add_init_script("globalThis.__lento=1"); await pg.route("**/*",rotta); await pg.goto(BASE+"gioco.html"); await pg.evaluate(AVVIA,g)
            await pg.wait_for_selector(".palco-3d,.furgone-3d",timeout=40000); await pg.wait_for_timeout(600)
            r=await pg.evaluate("[...document.querySelectorAll('#campo-gioco button')].map(b=>{ const q=b.getBoundingClientRect(); return [b.textContent,document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)===b]; })")
            ok(f"{g}: i tasti non sono coperti ({len(r)})", all(x[1] for x in r) and (len(r)>0 or g not in ("serpente","furgone")), r)
            if g=="serpente":
                v=[]
                for d in ("destra","su","sinistra","giu"):
                    q=await pg.evaluate("d=>{const q=document.querySelector(`[data-direzione=${d}]`).getBoundingClientRect(); return [q.x+q.width/2,q.y+q.height/2];}",d); await pg.touchscreen.tap(*q)
                    try: await pg.wait_for_function("d=>P.stato.direzione===d",arg=d,timeout=6000); v.append(d)
                    except Exception: pass
                ok("serpente: toccando le quattro frecce col dito si svolta dalle quattro parti", v==["destra","su","sinistra","giu"], v)
            await c.close()
        await b.close()
    print(f"\nROSSO {len(ROSSE)}" if ROSSE else "\nVERDE")
asyncio.run(main())
