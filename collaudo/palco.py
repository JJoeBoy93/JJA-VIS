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
        await b.close()
    print(f"\nROSSO {len(ROSSE)}" if ROSSE else "\nVERDE")
asyncio.run(main())
