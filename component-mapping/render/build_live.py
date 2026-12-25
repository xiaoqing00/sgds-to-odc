import html, json, sys
sys.path.insert(0, "/home/claude/render")
from sgds_samples import SAMPLES
from variant_specs import S
MD = "/home/claude/SGDS_ODC_all_components.md"
rows = []
for line in open(MD, encoding="utf-8"):
    if not line.startswith("| ") or line.startswith("| #") or line.startswith("|---"):
        continue
    c = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(c) < 7 or not c[0].isdigit():
        continue
    rows.append(dict(num=c[0], name=c[1], tag=c[2].strip("`"), subs=c[3].replace("`", ""), match=c[4],
                     osui=c[5].replace("`", ""), sgds=c[6].replace("`", ""), key=c[1].lower().replace(" ", "-")))
NOT_RENDERED = {"subnav", "sidebar"}
def cls(m):
    m = m.lower()
    return "direct" if m.startswith("direct") else ("partial" if m.startswith("partial") else "none")
def demo(key):
    if key in NOT_RENDERED:
        return '<div class="noimg">Not rendered in this preview. The sample needs an app layout to show its items.</div>'
    return f'<div class="demo">{SAMPLES.get(key, "")}</div>' if key in SAMPLES else '<div class="noimg">No sample</div>'
cards = []
for r in rows:
    subs = f'<div class="sub">Sub-elements: {html.escape(r["subs"])}</div>' if r["subs"] else ""
    vitems = [(c, m) for k, c, m in S if k == r["key"]]
    vhtml = ""
    if vitems:
        cells = "".join(f'<figure class="vitem"><div class="vdemo">{m}</div><figcaption>{html.escape(c)}</figcaption><code class="vcode">{html.escape(m)}</code></figure>' for c, m in vitems)
        vhtml = f'<div class="vhead">Variants (live)</div><div class="vgrid">{cells}</div>'
    cards.append(f'''<article class="card" data-search="{html.escape((r['name']+' '+r['tag']+' '+r['match']).lower())}">
  <div class="head"><span class="num">{r['num']}</span><h3>{html.escape(r['name'])}</h3><span class="badge {cls(r['match'])}">{html.escape(r['match'])}</span></div>
  <div class="tagrow"><code>{html.escape(r['tag'])}</code><button onclick="copyTag(this,'{html.escape(r['tag'])}')">Copy</button></div>
  {subs}
  <div class="livebox">{demo(r['key'])}</div>
  {vhtml}
  <dl><dt>SGDS variants and sizes</dt><dd>{html.escape(r['sgds'])}</dd><dt>OutSystems UI</dt><dd>{html.escape(r['osui'])}</dd></dl>
</article>''')
css_all = open("/home/claude/render/sgds-all.css", encoding="utf-8").read()
bundle = open("/home/claude/render/sgds-bundle.js", encoding="utf-8").read()
helper = open("/home/claude/render/helper.js", encoding="utf-8").read()
page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SGDS components for ODC (live)</title>
<style>{css_all}</style>
<style>
body{{margin:0;font-family:Inter,system-ui,sans-serif;background:#f5f5f7;color:#1a1a1a}}
header{{background:#fff;border-bottom:1px solid #e3e3e8;padding:20px 28px;position:sticky;top:0;z-index:2}}
h1{{margin:0 0 6px;font-size:22px}} .meta{{color:#555;font-size:14px;margin:0 0 12px}}
input#q{{width:100%;max-width:420px;padding:9px 12px;border:1px solid #bbb;border-radius:8px;font-size:14px}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px;padding:20px 28px}}
.card{{background:#fff;border:1px solid #e3e3e8;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}}
.head{{display:flex;align-items:center;gap:8px}} .num{{color:#888;font-size:13px;width:24px}} h3{{margin:0;font-size:17px;flex:1}}
.badge{{font-size:12px;padding:3px 8px;border-radius:999px;white-space:nowrap}}
.badge.direct{{background:#dff5e6;color:#17633a}} .badge.partial{{background:#fff1d6;color:#7a5200}} .badge.none{{background:#fde1e1;color:#8a1c1c}}
.tagrow{{display:flex;align-items:center;gap:8px}} code{{background:#f1efff;color:#4b2cc4;padding:4px 8px;border-radius:6px;font-size:12px;flex:1;word-break:break-all}}
button{{font-size:12px;padding:5px 10px;border:1px solid #bbb;border-radius:6px;background:#fff;cursor:pointer}}
.sub{{font-size:12px;color:#666}}
.livebox,.demo{{position:relative;overflow:hidden;transform:translateZ(0);background:#fff;border:1px dashed #d0d0d8;border-radius:8px;padding:10px;min-height:70px}}
.noimg{{color:#888;font-size:13px;text-align:center;padding:12px}}
.vhead{{font-size:12px;font-weight:600;color:#333;margin-top:4px}}
.vgrid{{display:flex;flex-wrap:wrap;gap:10px}}
.vitem{{margin:0;background:#fafafa;border:1px solid #eee;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px;max-width:100%;min-width:0;flex:1 1 220px}}
.vdemo{{position:relative;overflow:hidden;transform:translateZ(0);background:#fff;padding:6px;min-height:50px}}
.vitem figcaption{{font:11px monospace;color:#555}}
.vcode{{font-size:10px;background:#fff;color:#444;padding:4px;border-radius:4px}}
dl{{margin:0;font-size:13px;display:grid;gap:4px}} dt{{font-weight:600;color:#333}} dd{{margin:0 0 6px;color:#444}}
footer{{padding:12px 28px 28px;color:#666;font-size:13px}}
</style></head><body>
<header>
  <h1>SGDS components for OutSystems ODC</h1>
  <p class="meta">Live SGDS web components (v3.34.0) with the tag to use, variants and sizes, and the match to OutSystems UI. Sample text and sizes are examples only.</p>
  <input id="q" placeholder="Filter by name, tag or match (e.g. button, partial)" oninput="filter(this.value)">
</header>
<main id="grid">{''.join(cards)}</main>
<footer>Subnav and Sidebar are not rendered in this preview. OutSystems UI column is from the source package and is not visually checked.</footer>
<script type="module">{bundle}</script>
<script>{helper}</script>
<script>
function filter(v){{v=v.toLowerCase();document.querySelectorAll('.card').forEach(c=>{{c.style.display=c.dataset.search.includes(v)?'':'none'}})}}
function copyTag(btn,t){{navigator.clipboard.writeText(t).then(()=>{{btn.textContent='Copied';setTimeout(()=>btn.textContent='Copy',1200)}}).catch(()=>{{btn.textContent='Select text';}})}}
</script></body></html>'''
open("/home/claude/SGDS_ODC_live_preview.html", "w", encoding="utf-8").write(page)
print(len(rows), "cards;", len(page)//1024, "KB")
