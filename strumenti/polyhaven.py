"""Poly Haven per JJA-VIS: cerca e scarica modelli CC0 (JJ, 9/10: «fai una action diretta per usare poly, io ho difficoltà
a scaricarle sul telefono»). Gira nelle Actions (.github/workflows/polyhaven.yml), che hanno la rete; la sandbox di Athena no.

  python3 strumenti/polyhaven.py catalogo            -> modelli/polyhaven/catalogo.json e catalogo.md
  python3 strumenti/polyhaven.py scarica id1,id2 1k  -> modelli/polyhaven/<id>.glb (un file solo, texture dentro)
  python3 strumenti/polyhaven.py catalogo-texture    -> modelli/polyhaven/catalogo-texture.md (le texture: pavimenti, prati, sassi)
  scarica riconosce da solo una texture: ne prende colore, normali (GL) e ruvidità in jpg -> modelli/polyhaven/tex/<id>_*.jpg

Le regole (verificate il 9/10 su github.com/Poly-Haven/Public-API, ToS.md): gli asset sono CC0, senza attribuzione; l'API
è gratis anche per uso commerciale ma vuole uno User-Agent col nome del programma. Il credito «Powered by Poly Haven»
serve solo se un prodotto chiama l'API dal vivo per mostrare i loro contenuti: la città no, i file stanno nel nostro repo.
Endpoint (swagger.yml del loro repo): /assets?type=models, /files/{id} -> gltf[ris].gltf = {url, md5, size, include}.
"""
import hashlib, json, os, subprocess, sys, urllib.request

API = "https://api.polyhaven.com"
UA = "JJA-VIS-polyhaven/1.0 (+https://jjoeboy93.github.io/JJA-VIS/)"
DOVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "modelli", "polyhaven")

def prendi(url):
    # 29/12 (Ares): gli indirizzi dei file li scrive l'API di Poly Haven. Si va solo in https, mai a un file di questo computer.
    if not url.startswith("https://"): raise ValueError(f"indirizzo non https: {url[:80]}")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=120) as r:  # nosemgrep: dynamic-urllib-use-detected
        return r.read()

def catalogo():
    dati = json.loads(prendi(f"{API}/assets?type=models"))
    voci = {}
    for i, a in dati.items():
        voci[i] = {"nome": a.get("name"), "categorie": a.get("categories", []), "tag": a.get("tags", []),
                   "poligoni": a.get("polycount"), "dimensioni_mm": a.get("dimensions")}
    os.makedirs(DOVE, exist_ok=True)
    json.dump(voci, open(os.path.join(DOVE, "catalogo.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    per = {}
    for i, v in voci.items():
        for c in v["categorie"] or ["(senza categoria)"]: per.setdefault(c, []).append(i)
    righe = [f"# Catalogo dei modelli di Poly Haven — {len(voci)} modelli", "",
             "Scritto dalla Action «polyhaven» (strumenti/polyhaven.py). Tutti CC0. Per scaricarne uno: Action → scarica → id.", ""]
    for c in sorted(per):
        righe.append(f"## {c} ({len(per[c])})"); righe.append(", ".join(sorted(per[c]))); righe.append("")
    open(os.path.join(DOVE, "catalogo.md"), "w", encoding="utf-8").write("\n".join(righe))
    print(f"catalogo: {len(voci)} modelli, {len(per)} categorie")

def catalogo_texture():
    dati = json.loads(prendi(f"{API}/assets?type=textures"))
    per = {}
    for i, a in dati.items():
        for c in a.get("categories") or ["(senza categoria)"]: per.setdefault(c, []).append(i)
    righe = [f"# Catalogo delle texture di Poly Haven — {len(dati)} texture", "", "Tutte CC0. Per scaricarne una: Action → scarica → id.", ""]
    for c in sorted(per):
        righe.append(f"## {c} ({len(per[c])})"); righe.append(", ".join(sorted(per[c]))); righe.append("")
    os.makedirs(DOVE, exist_ok=True)
    open(os.path.join(DOVE, "catalogo-texture.md"), "w", encoding="utf-8").write("\n".join(righe))
    print(f"catalogo texture: {len(dati)}, {len(per)} categorie")

def texture(i, f, ris):
    # le mappe che servono alla città: colore, normali (convenzione GL, quella di three.js) e ruvidità; in jpg, già piccole
    tex = os.path.join(DOVE, "tex"); os.makedirs(tex, exist_ok=True); fatte = []
    for chiave, nome in (("Diffuse", "col"), ("nor_gl", "nor"), ("Rough", "rough")):
        m = f.get(chiave, {})
        if not m: continue
        r = ris if ris in m else sorted(m, key=lambda k: int(k.rstrip("k") or 0))[0]
        voce = m[r].get("jpg") or m[r].get("png")
        b = prendi(voce["url"])
        if voce.get("md5") and hashlib.md5(b, usedforsecurity=False).hexdigest() != voce["md5"]: raise RuntimeError(f"md5 diverso per {chiave}")  # nosemgrep: insecure-hash-algorithm-md5 — è l'impronta che pubblicano loro, vede un file rovinato
        est = os.path.splitext(voce["url"])[1]; p = os.path.join(tex, f"{i}_{nome}{est}"); open(p, "wb").write(b); fatte.append(nome)
    if "col" not in fatte: raise RuntimeError("niente mappa del colore")
    return f"{i} (texture {r}: {', '.join(fatte)})"

def scarica(ids, ris):
    os.makedirs(DOVE, exist_ok=True); fatti, mancati = [], []
    for i in [x.strip() for x in ids.split(",") if x.strip()]:
        try:
            f = json.loads(prendi(f"{API}/files/{i}"))
            # il tipo lo dice /info (0 hdri, 1 texture, 2 modello): la mappa del colore ce l'hanno anche i modelli, e l'11/10 gli
            # alberi erano stati scaricati come texture
            if json.loads(prendi(f"{API}/info/{i}")).get("type") == 1:
                fatti.append(texture(i, f, ris)); continue
            g = f.get("gltf", {})
            r = ris if ris in g else sorted(g, key=lambda k: int(k.rstrip("k") or 0))[0]
            voce = g[r]["gltf"]; tmp = os.path.join("/tmp/polyhaven", i); os.makedirs(tmp, exist_ok=True)
            for rel, ff in [(os.path.basename(voce["url"]), voce)] + list(voce.get("include", {}).items()):
                b = prendi(ff["url"])
                if ff.get("md5") and hashlib.md5(b, usedforsecurity=False).hexdigest() != ff["md5"]: raise RuntimeError(f"md5 diverso per {rel}")  # nosemgrep: insecure-hash-algorithm-md5 — è l'impronta che pubblicano loro, vede un file rovinato
                p = os.path.join(tmp, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, "wb").write(b)
            fuori = os.path.join(DOVE, f"{i}.glb")
            subprocess.run(["npx", "--yes", "gltf-pipeline@4.1.0", "-i", os.path.join(tmp, os.path.basename(voce["url"])), "-o", fuori], check=True)
            fatti.append(f"{i} ({r}, {os.path.getsize(fuori)//1024} kB)")
        except Exception as e:   # un guasto si dice: «non ci sono riuscito» non è «zero»
            mancati.append(f"{i}: {e}")
    print("scaricati:", fatti or "nessuno"); print("NON scaricati:", mancati or "nessuno")
    for m in mancati: print(f"::error::{m}")   # il registro dalla sandbox non si legge: le annotazioni sì
    if fatti: print(f"::notice::scaricati {', '.join(fatti)}")
    if mancati: sys.exit(1)

if __name__ == "__main__":
    cosa = sys.argv[1] if len(sys.argv) > 1 else ""
    if cosa == "catalogo": catalogo()
    elif cosa == "catalogo-texture": catalogo_texture()
    elif cosa == "scarica": scarica(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "1k")
    else: sys.exit(__doc__)
