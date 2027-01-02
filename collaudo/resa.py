"""Collaudo della resa della città (lib/resa.js, lib/unione.js) — 1/1/2027.   python3 collaudo/resa.py
Bagliore, raggi e riflesso si accendono al livello giusto; gli oggetti fermi sono uniti e quelli che si muovono ne escono; il
numero di disegni per fotogramma non risale (è quello che fa arrancare il telefono); senza tele a mezza precisione si disegna come prima."""
import asyncio,os
from playwright.async_api import async_playwright
CASA=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BASE="https://jjoeboy93.github.io/JJA-VIS/"; ROSSE=[]
def ok(n,v,d=""):
    print(("  ok  " if v else "  NO  ")+n+(f" — {d}" if d and not v else ""),flush=True)
    if not v: ROSSE.append(n)
async def rotta(r):
    u=r.request.url; f=os.path.join(CASA,u[len(BASE):].split("#")[0].split("?")[0]) if u.startswith(BASE) else ""
    if f and os.path.isfile(f): return await r.fulfill(body=open(f,"rb").read(),content_type={"html":"text/html","js":"text/javascript","png":"image/png","jpg":"image/jpeg","glb":"model/gltf-binary"}.get(f.rsplit(".",1)[-1],"application/json"))
    await (r.fulfill(status=404,body="") if u.startswith(BASE) else r.abort())
CONTA="(()=>{const P=WebGL2RenderingContext.prototype; window.__D=0; for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=P[f]; P[f]=function(...a){__D++; return o.apply(this,a);};}})();"
SENZA="{const g=WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension=function(n){ return /color_buffer/.test(n)?null:g.call(this,n); };}"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        for liv,senza in (("alta",False),("media",False),("leggera",False),("alta",True)):
            c=await b.new_context(viewport={"width":300,"height":540}); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e,err=err:err.append(str(e)[:300])); pg.on("console",lambda m,err=err:err.append(m.text[:300]) if m.type=="error" and "ERR_FAILED" not in m.text and "404" not in m.text else None)
            await pg.add_init_script(CONTA+(SENZA if senza else "")+"localStorage.setItem('jjavis-citta',JSON.stringify({mestiere:'corriere',vestito:'corriere',giroVisto:true}));sessionStorage.setItem('jjavis-conto-dopo','1')"); await pg.route("**/*",rotta)
            await pg.goto(BASE+"citta.html?grafica="+liv); await pg.wait_for_function("window.CITTA&&window.CITTA.aperta",timeout=120000); nome=liv+(" senza tele a mezza precisione" if senza else "")
            d=await pg.evaluate("async()=>{ const f=CITTA.fotogrammi(), d=__D; while(CITTA.fotogrammi()<f+4) await new Promise(r=>setTimeout(r,60)); return Math.round((__D-d)/(CITTA.fotogrammi()-f)); }")
            r=await pg.evaluate("CITTA.resa()")
            ok(f"{nome}: bagliore e riflesso come devono", r["bagliore"]==(liv!="leggera" and not senza) and r["specchio"]==(liv=="alta" and not senza), r)
            ok(f"{nome}: in piazza non più di {550 if liv=='alta' else 430} disegni per fotogramma", d<=(550 if liv=="alta" else 430), d)
            # quello che c'è nel mezzo dello schermo: né nero né tutto bianco
            l=await pg.evaluate("async()=>{ await new Promise(r=>requestAnimationFrame(r)); const s=[...document.querySelectorAll('canvas')][0], c=document.createElement('canvas'); c.width=c.height=24; const x=c.getContext('2d'); return new Promise(r=>{ const f=CITTA.fotogrammi(); const q=()=>{ if(CITTA.fotogrammi()===f) return requestAnimationFrame(q); x.drawImage(s,0,0,24,24); const d=x.getImageData(0,0,24,24).data; let t=0,alti=0; for(let i=0;i<d.length;i+=4){ const v=(d[i]+d[i+1]+d[i+2])/3; t+=v; if(v>250) alti++; } r([Math.round(t/576),alti]); }; requestAnimationFrame(q); }); }")
            ok(f"{nome}: si vede (né nero né bruciato)", 20<l[0]<190 and l[1]<60, l)
            if liv=="alta" and not senza:
                u=await pg.evaluate("async()=>{ const U=CITTA._unione, n=U.dentro, a=U.primo(); a.position.x+=1; const f=CITTA.fotogrammi(); while(CITTA.fotogrammi()<f+52) await new Promise(r=>setTimeout(r,80)); return {n,dopo:U.dentro,strato:a.layers.mask}; }")
                ok("gli oggetti fermi sono uniti; uno che si muove ne esce e si rivede", u["n"]>150 and u["n"]*.8<u["dopo"]<u["n"] and u["strato"]==1, u)
                await pg.evaluate("CITTA.mettiGrafica('leggera')"); await pg.wait_for_timeout(1500); await pg.evaluate("CITTA.mettiGrafica('alta')"); await pg.wait_for_timeout(1500)
            ok(f"{nome}: nessun errore", not err, err[:3]); await c.close()
        # alleggerirsi non deve togliere ombre ed erba, né ricompilare (era quello lo scatto che faceva scendere ancora: JJ, 2/1/2027)
        c=await b.new_context(viewport={"width":300,"height":540}); pg=await c.new_page(); err=[]; pg.on("pageerror",lambda e:err.append(str(e)[:300]))
        await pg.add_init_script("sessionStorage.setItem('jjavis-conto-dopo','1');window.__P=0;{const o=WebGL2RenderingContext.prototype.linkProgram; WebGL2RenderingContext.prototype.linkProgram=function(...a){__P++;return o.apply(this,a);};}"); await pg.route("**/*",rotta); await pg.goto(BASE+"citta.html?grafica=alta"); await pg.wait_for_function("window.CITTA&&window.CITTA.aperta",timeout=120000); await pg.wait_for_timeout(4000)
        r=await pg.evaluate("async()=>{ const p=__P, v=[]; for(const g of [1,2,3,0]){ CITTA.mettiGradino(g); const f=CITTA.fotogrammi(); while(CITTA.fotogrammi()<f+5) await new Promise(r=>setTimeout(r,60)); const q=CITTA.resa(); v.push([g,q.ombre,q.erba>3000]); } return {v,programmi:__P-p}; }")
        e=await pg.evaluate("()=>{ const v=Array(24).fill(0); for(const [x,y,z] of CITTA._fili){ const r=Math.hypot(x,z); if(r<4.2) v[(Math.floor((Math.atan2(x,z)+Math.PI)/(2*Math.PI)*8)%8)*3+Math.min(2,Math.floor((r*r-1.44)/(17.3-1.44)*3))]++; } return [Math.min(...v),Math.max(...v)]; }")
        ok("l'erba copre tutta l'isola dell'Albero, in ogni spicchio", e[0]>100 and e[1]<2*e[0], e)
        ok("ogni gradino tiene ombre ed erba e non ricompila niente", r["programmi"]==0 and all(x[1] and x[2] for x in r["v"]) and not err, (r,err[:2])); await c.close()
        # la nitidezza su uno schermo da telefono (JJ, 2/1/2027: «le parole e la definizione è calata di molto rispetto a prima»)
        c=await b.new_context(viewport={"width":200,"height":360},device_scale_factor=2.75); pg=await c.new_page(); await pg.add_init_script("sessionStorage.setItem('jjavis-conto-dopo','1')"); await pg.route("**/*",rotta); await pg.goto(BASE+"citta.html?grafica=alta"); await pg.wait_for_function("window.CITTA&&window.CITTA.aperta",timeout=120000)
        n={}
        for l in ("alta","media","leggera"): n[l]=await pg.evaluate("l=>{ CITTA.mettiGrafica(l); return +(document.querySelector('canvas').width/innerWidth).toFixed(2); }",l)
        ok("la definizione non scende: almeno 2, 1,8 e 1,5 punti per punto", n["alta"]>=1.99 and n["media"]>=1.79 and n["leggera"]>=1.49, n); await c.close()
        await b.close()
    print(f"\nROSSO {len(ROSSE)}" if ROSSE else "\nVERDE")
asyncio.run(main())
