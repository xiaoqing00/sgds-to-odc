import base64, html, os, re
MD = "/home/claude/SGDS_ODC_all_components.md"
rows = []
for line in open(MD, encoding="utf-8"):
    if not line.startswith("| ") or line.startswith("| #") or line.startswith("|---"):
        continue
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) < 7 or not cells[0].isdigit():
        continue
    num, name, tag, subs, match, osui, sgds = cells[:7]
    rows.append(dict(num=num, name=name, tag=tag.strip("`"), subs=subs, match=match, osui=osui, sgds=sgds,
                     key=name.lower().replace(" ", "-")))
NOT_RENDERED = {"subnav", "sidebar"}
def img_tag(key):
    if key in NOT_RENDERED:
        return '<div class="noimg">Not rendered in this preview. The sample needs an app layout to show its items.</div>'
    p = f"/home/claude/render/sgds/{key}.png"
    if not os.path.exists(p):
        return '<div class="noimg">No image</div>'
    b64 = base64.b64encode(open(p, "rb").read()).decode()
    return f'<img alt="SGDS {html.escape(key)} rendered sample" src="data:image/png;base64,{b64}">'
def cls(m):
    m = m.lower()
    return "direct" if m.startswith("direct") else ("partial" if m.startswith("partial") else "none")
import json
VAR = json.load(open("/home/claude/render/variants/index.json"))
def gallery(key):
    items = [v for v in VAR if v["key"] == key]
    if not items:
        return ""
    cells = []
    for v in items:
        b64 = base64.b64encode(open("/home/claude/render/" + v["file"], "rb").read()).decode()
        cells.append(f'<figure class="vitem"><img alt="" src="data:image/png;base64,{b64}"><figcaption>{html.escape(v["caption"])}</figcaption></figure>')
    return '<div class="vhead">Variants</div><div class="vgrid">' + "".join(cells) + '</div>'
cards = []
for r in rows:
    subs = f'<div class="sub">Sub-elements: {html.escape(r["subs"].replace("`",""))}</div>' if r["subs"] else ""
    cards.append(f'''<article class="card" data-search="{html.escape((r['name']+' '+r['tag']+' '+r['match']).lower())}">
  <div class="head"><span class="num">{r['num']}</span><h3>{html.escape(r['name'])}</h3><span class="badge {cls(r['match'])}">{html.escape(r['match'])}</span></div>
  <div class="tagrow"><code>{html.escape(r['tag'])}</code><button onclick="copyTag(this,'{html.escape(r['tag'])}')">Copy</button></div>
  {subs}
  <div class="imgbox">{img_tag(r['key'])}</div>
  {gallery(r["key"])}
  <dl>
    <dt>SGDS variants and sizes</dt><dd>{html.escape(r["sgds"].replace("`",""))}</dd>
    <dt>OutSystems UI</dt><dd>{html.escape(r["osui"].replace("`",""))}</dd>
  </dl>
</article>''')
page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SGDS components for ODC</title>
<style>
body{{margin:0;font-family:Inter,system-ui,sans-serif;background:#f5f5f7;color:#1a1a1a}}
header{{background:#fff;border-bottom:1px solid #e3e3e8;padding:20px 28px;position:sticky;top:0;z-index:2}}
h1{{margin:0 0 6px;font-size:22px}} .meta{{color:#555;font-size:14px;margin:0 0 12px}}
input#q{{width:100%;max-width:420px;padding:9px 12px;border:1px solid #bbb;border-radius:8px;font-size:14px}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px;padding:20px 28px}}
.card{{background:#fff;border:1px solid #e3e3e8;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px}}
.head{{display:flex;align-items:center;gap:8px}} .num{{color:#888;font-size:13px;width:24px}} h3{{margin:0;font-size:17px;flex:1}}
.badge{{font-size:12px;padding:3px 8px;border-radius:999px;white-space:nowrap}}
.badge.direct{{background:#dff5e6;color:#17633a}} .badge.partial{{background:#fff1d6;color:#7a5200}} .badge.none{{background:#fde1e1;color:#8a1c1c}}
.tagrow{{display:flex;align-items:center;gap:8px}} code{{background:#f1efff;color:#4b2cc4;padding:4px 8px;border-radius:6px;font-size:13px;flex:1}}
button{{font-size:12px;padding:5px 10px;border:1px solid #bbb;border-radius:6px;background:#fff;cursor:pointer}}
.sub{{font-size:12px;color:#666}}
.imgbox{{background:#fff;border:1px dashed #d0d0d8;border-radius:8px;min-height:90px;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:6px}}
.imgbox img{{max-width:100%;height:auto}} .noimg{{color:#888;font-size:13px;text-align:center;padding:12px}}
dl{{margin:0;font-size:13px;display:grid;gap:4px}} dt{{font-weight:600;color:#333}} dd{{margin:0 0 6px;color:#444}}
.vhead{{font-size:12px;font-weight:600;color:#333;margin-top:4px}} .vgrid{{display:flex;flex-wrap:wrap;gap:10px}} .vitem{{margin:0;background:#fafafa;border:1px solid #eee;border-radius:8px;padding:6px;display:flex;flex-direction:column;align-items:center;max-width:100%}} .vitem img{{max-width:100%;height:auto}} .vitem figcaption{{font:11px monospace;color:#555;margin-top:4px}}
footer{{padding:12px 28px 28px;color:#666;font-size:13px}}
</style></head><body>
<header>
  <h1>SGDS components for OutSystems ODC</h1>
  <p class="meta">SGDS web component v3.34.0 (tags to use in ODC), rendered samples, match to OutSystems UI v3.0.0. Images are rendered in Chrome with the SGDS day theme. Sample text and sizes are examples only.</p>
  <input id="q" placeholder="Filter by name, tag or match (e.g. button, partial)" oninput="filter(this.value)">
</header>
<main id="grid">{''.join(cards)}</main>
<footer>Visual check: confirm each component's look on its SGDS component page. The OutSystems UI column is from the source package and is not visually checked. Subnav and Sidebar are not rendered in this preview.</footer>
<script>
function filter(v){{v=v.toLowerCase();document.querySelectorAll('.card').forEach(c=>{{c.style.display=c.dataset.search.includes(v)?'':'none'}})}}
function copyTag(btn,t){{navigator.clipboard.writeText(t).then(()=>{{btn.textContent='Copied';setTimeout(()=>btn.textContent='Copy',1200)}}).catch(()=>{{btn.textContent='Select text';}})}}
</script></body></html>'''
open("/home/claude/SGDS_ODC_preview.html", "w", encoding="utf-8").write(page)
print(len(rows), "cards;", os.path.getsize("/home/claude/SGDS_ODC_preview.html")//1024, "KB")
