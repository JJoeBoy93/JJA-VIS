"""Collaudo del pad nella città di prova (citta-prova.html), con un pad finto che preme i tasti (1/1/2027).   python3 collaudo/pad.py
JJ: X salta, l'analogico si accovaccia, L2 mira, R2 spara, quadrato interagisce, cerchio torna indietro.
La lettura del pad da sola è provata in collaudo/movimento.mjs, senza browser."""
import asyncio,sys,os,json,time
from playwright.async_api import async_playwright
CASA=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE="https://jjoeboy93.github.io/JJA-VIS/"
ROSSE=[]
async def rotta(r):
    u=r.request.url
    if u.startswith(BASE):
        f=os.path.join(CASA,u[len(BASE):].split("#")[0].split("?")[0] or "index.html")
        if os.path.isfile(f):
            t={"html":"text/html","js":"text/javascript","png":"image/png","jpg":"image/jpeg","glb":"model/gltf-binary","webp":"image/webp"}.get(f.rsplit(".",1)[-1],"application/json")
            return await r.fulfill(body=open(f,"rb").read(),content_type=t)
        return await r.fulfill(status=404,body="")
    await r.abort()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        c=await b.new_context(viewport={"width":480,"height":760}); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e:err.append(str(e)[:400]))
        await pg.add_init_script("localStorage.setItem('jjavis-citta',JSON.stringify({mestiere:'corriere',vestito:'corriere',giroVisto:true}))")
        await pg.route("**/*",rotta)
        if os.environ.get("LENTO"): await (await c.new_cdp_session(pg)).send("Emulation.setCPUThrottlingRate",{"rate":int(os.environ["LENTO"])})   # come il computer di Hera
        await pg.goto(BASE+"citta-prova.html?grafica=leggera"); await pg.wait_for_function("window.CITTA&&window.CITTA.pronta",timeout=180000); await pg.wait_for_timeout(9000); await pg.wait_for_function("CITTA.tuo&&CITTA.skinTua().ossi&&CITTA.gesto().clip",timeout=120000)
        N={"x":0,"o":1,"q":2,"t":3,"l2":6,"r2":7,"l3":10,"su":12,"giu":13,"sx":14,"dx":15}
        async def pad(t=(),assi=(0,0,0,0),ms=600):
            bt=[1 if i in [N[k] for k in t] else 0 for i in range(17)]
            await pg.evaluate("([b,a])=>{window.CITTA._padFinto={index:0,connected:true,id:'finto',axes:a,buttons:b.map(v=>({pressed:!!v,value:v}))}}",[bt,list(assi)])
            # a fotogrammi, non a orologio: il computer di Hera ne fa meno di due al secondo, e un tasto premuto e lasciato
            # fra due fotogrammi non lo vede nessuno (1/1/2027: cinque rosse false)
            f=await pg.evaluate("CITTA.fotogrammi()"); await pg.wait_for_timeout(ms); await pg.wait_for_function("f=>CITTA.fotogrammi()>=f+3",arg=f,timeout=60000)
        async def q(j): return await pg.evaluate(j)
        async def presto(j,t=40000):   # diventa vero entro t? (quello che ha un tempo suo: frenare, mirare, aprirsi)
            try: await pg.wait_for_function(j,timeout=t); return True
            except Exception: return False
        def ok(c,m,d=""): ROSSE.append(m) if not c else None; print(("  ok  " if c else "  NO  ")+m+("" if c else " "+str(d)))
        print("fps",await q("new Promise(r=>{const a=CITTA.fotogrammi();setTimeout(()=>r((CITTA.fotogrammi()-a)/3),3000)})"))
        await pg.evaluate("const c=document.getElementById('chiudi-conto');c&&c.click()"); await pad(); ok(await q("document.body.classList.contains('con-pad')"),"pad riconosciuto")
        d0=await q("CITTA.dove()"); await pad(assi=(0.9,0,0,0),ms=1500)
        g=await q("CITTA.gesto()"); d1=await q("CITTA.dove()"); ok(abs(d1["x"]-d0["x"])>1,"la levetta fa muovere",[d0,d1]); ok(await presto("['Jog_Fwd_Loop','Sprint_Loop'].includes(CITTA.gesto().clip)"),"con la corsa",g)
        await pad(ms=1500); ok(await presto("CITTA.gesto().clip==='Idle_Loop'"),"lasciata, si ferma",await q("CITTA.gesto()"))
        await pad(["x"],ms=100); await pad(ms=100); ok(await presto("!CITTA.gesto().salto&&CITTA.gesto().alto>0.2"),"X salta",await q("CITTA.gesto()"))
        await pad(["l3"],ms=500); await pad(ms=300); ok((await q("CITTA.gesto()"))["giu"],"l'analogico premuto si accovaccia"); await pad(["l3"],ms=500); await pad(ms=300); ok(not (await q("CITTA.gesto()"))["giu"],"e di nuovo in piedi")
        await pad(["l2"],ms=2500); ok(await presto("+document.getElementById('mirino').style.opacity>0.8"),"L2 mira: c'è il mirino"); await pg.evaluate("window.CITTA._fotoDa=null"); await pad(["l2","r2"],ms=250); ok(await q("CITTA.sparati()")>=1,"R2 spara"); await pad(ms=1500)
        await pad(["t"],ms=500); await pad(ms=300); ok(await q("document.getElementById('foglio').classList.contains('aperto')"),"triangolo apre Vai a…"); await pad(["giu"],ms=300); await pad(ms=200); await pad(["giu"],ms=300); await pad(ms=200); print("     scelto:",await q("document.activeElement.textContent.slice(0,40)"))
        await pad(["o"],ms=400); await pad(ms=300); ok(not await q("document.getElementById('foglio').classList.contains('aperto')"),"cerchio lo chiude")
        await pg.evaluate("CITTA.vaiVerso('giochi')"); 
        try: await pg.wait_for_function("document.body.classList.contains('in-stanza')",timeout=60000)
        except Exception: pass
        await pad(ms=3000); ok(await q("document.body.classList.contains('in-stanza')"),"nella Sala giochi")
        
        await pg.evaluate("CITTA.dialogo(CITTA.cose()[1])"); await pad(ms=600); ok(await q("!document.getElementById('dialogo').hidden"),"un dialogo aperto"); await pad(["giu"],ms=300); await pad(ms=200); print("     scelto:",await q("document.activeElement.textContent.slice(0,40)")); await pad(["o"],ms=400); await pad(ms=300); ok(await q("document.getElementById('dialogo').hidden"),"cerchio chiude il dialogo")
        await pad(["o"],ms=400); await pad(ms=900); ok(not await q("document.body.classList.contains('in-stanza')"),"cerchio di nuovo: fuori dalla stanza")
        ok(not err,"nessun errore JavaScript",err[:3]); print("ROSSO: %d"%len(ROSSE) if ROSSE else "VERDE"); await b.close()
asyncio.run(main()); sys.exit(1 if ROSSE else 0)
