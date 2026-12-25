import html, json, sys, base64
sys.path.insert(0, "/home/claude/render")
from sgds_samples import SAMPLES
from variant_specs import S
from parse_catalogue import parse
from component_blocks import MAP
BLOCKS = parse()
MD = "/home/claude/SGDS_ODC_all_components.md"
MAPMD = "/home/claude/SGDS_vs_OutSystems_UI_mapping.md"
rows = []
for line in open(MD, encoding="utf-8"):
    if not line.startswith("| ") or line.startswith("| #") or line.startswith("|---"): continue
    c = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(c) < 7 or not c[0].isdigit(): continue
    rows.append(dict(num=c[0], name=c[1], tag=c[2].strip("`"), subs=c[3].replace("`",""), match=c[4], key=c[1].lower().replace(" ","-")))
# OutSystems UI counterpart name, from the mapping file
osui = {}
for line in open(MAPMD, encoding="utf-8"):
    if not line.startswith("| ") or line.startswith("| #") or line.startswith("|---"): continue
    c = [x.strip() for x in line.strip().strip("|").split("|")]
    if len(c) >= 4 and c[0].isdigit():
        osui[c[1].lower().replace(" ","-").split("(")[0].strip("-")] = c[2].replace("`","")
def cls(m):
    m = m.lower()
    return "direct" if m.startswith("direct") else ("partial" if m.startswith("partial") else "none")
def block_html(key):
    out = []
    for blk, note in MAP.get(key, []):
        info = BLOCKS.get(blk)
        head = f'<div class="odcname">OutSystems: <b>{html.escape(blk)}</b>' + (f' <span class="note">({html.escape(note)})</span>' if note else "") + "</div>"
        if not info or not info["inputs"]:
            out.append(head + '<div class="noinputs">Client action or no inputs listed in the catalogue.</div>')
            continue
        trs = "".join(f'<tr><td><code>{html.escape(i["name"])}</code></td><td>{html.escape(i["type"])}</td><td>{html.escape(i["default"]) or "-"}</td><td>{html.escape(i["use"])}</td></tr>' for i in info["inputs"])
        out.append(head + f'<table class="inputs"><thead><tr><th>Input</th><th>Type</th><th>Default</th><th>Value to set in OutSystems</th></tr></thead><tbody>{trs}</tbody></table>')
    return "".join(out)
def demo(key):
    if key in {"subnav","sidebar"}:
        return '<div class="noimg">Not rendered in this preview yet.</div>'
    return f'<div class="demo">{SAMPLES.get(key,"")}</div>' if key in SAMPLES else ""
cards = []
for r in rows:
    vitems = [(c, m) for k, c, m in S if k == r["key"]]
    vhtml = ""
    if vitems:
        blk = MAP.get(r["key"], [("", None)])[0][0]
        def odc_caption(c):
            attr, _, val = c.partition(": ")
            return f"{attr[:1].upper()+attr[1:]} = {val}"
        cells = "".join(f'<figure class="vitem"><div class="vdemo">{m}</div><figcaption>{html.escape(odc_caption(c))}</figcaption><span class="vcode">{html.escape(blk)}</span></figure>' for c, m in vitems)
        vhtml = f'<div class="vhead">Variants (live)</div><div class="vgrid">{cells}</div>'
    cards.append(f'''<article class="card" data-search="{html.escape((r['name']+' '+r['tag']+' '+osui.get(r['key'],'')+' '+' '.join(b for b,_ in MAP.get(r['key'],[]))).lower())}">
  <div class="head"><span class="num">{r['num']}</span><h3>{html.escape(r['name'])}</h3><span class="badge {cls(r['match'])}">{html.escape(r['match'])}</span></div>
  <div class="sgdsname">SGDS: <code>{html.escape(r['tag'])}</code></div>
  <div class="osuiname">OutSystems UI: <b>{html.escape(osui.get(r['key'],'No counterpart'))}</b></div>
  {block_html(r['key'])}
  <div class="livebox">{demo(r['key'])}</div>
  {vhtml}
</article>''')
css_all = open("/home/claude/render/sgds-all.css", encoding="utf-8").read()
bundle = open("/home/claude/render/sgds-bundle.js", encoding="utf-8").read()
helper = open("/home/claude/render/helper.js", encoding="utf-8").read()
page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SGDS components for OutSystems ODC</title>
<style>{css_all}</style>
<style>
body{{margin:0;font-family:Inter,system-ui,sans-serif;background:#f5f5f7;color:#1a1a1a}}
header{{background:#fff;border-bottom:1px solid #e3e3e8;padding:20px 28px;position:sticky;top:0;z-index:2}}
h1{{margin:0 0 6px;font-size:22px}} .meta{{color:#555;font-size:14px;margin:0 0 12px}}
input#q{{width:100%;max-width:420px;padding:9px 12px;border:1px solid #bbb;border-radius:8px;font-size:14px}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:16px;padding:20px 28px}}
.card{{background:#fff;border:1px solid #e3e3e8;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;min-width:0}}
.head{{display:flex;align-items:center;gap:8px}} .num{{color:#888;font-size:13px;width:24px}} h3{{margin:0;font-size:18px;flex:1}}
.badge{{font-size:12px;padding:3px 8px;border-radius:999px;white-space:nowrap}}
.badge.direct{{background:#dff5e6;color:#17633a}} .badge.partial{{background:#fff1d6;color:#7a5200}} .badge.none{{background:#fde1e1;color:#8a1c1c}}
.sgdsname,.osuiname{{font-size:13px;color:#333}} .osuiname{{color:#0b5cad}}
.odcname{{font-size:13px;margin-top:6px}} .note{{color:#666;font-weight:normal}}
code{{background:#f1efff;color:#4b2cc4;padding:2px 6px;border-radius:5px;font-size:12px}}
table.inputs{{border-collapse:collapse;width:100%;font-size:12px}} table.inputs th,table.inputs td{{text-align:left;border-top:1px solid #eee;padding:5px 6px;vertical-align:top}}
table.inputs th{{background:#fafafa;color:#333}}
.noinputs,.noimg{{color:#777;font-size:12px;padding:4px 0}}
.livebox,.demo{{position:relative;overflow:hidden;transform:translateZ(0);background:#fff;border:1px dashed #d0d0d8;border-radius:8px;padding:10px;min-height:70px}}
.vhead{{font-size:12px;font-weight:600;color:#333;margin-top:4px}}
.vgrid{{display:flex;flex-wrap:wrap;gap:10px}}
.vitem{{margin:0;background:#fafafa;border:1px solid #eee;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:6px;max-width:100%;min-width:0;flex:1 1 220px}}
.vdemo{{position:relative;overflow:hidden;transform:translateZ(0);background:#fff;padding:6px;min-height:50px}}
.vitem figcaption{{font:11px monospace;color:#555}} .vcode{{font-size:10px;background:#fff;color:#444;padding:4px;border-radius:4px;word-break:break-all}}
footer{{padding:12px 28px 28px;color:#666;font-size:13px}}
.catindex{{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}} .catindex a{{font-size:13px;padding:6px 12px;border:1px solid #bbb;border-radius:999px;background:#fff;color:#4b2cc4;text-decoration:none}} .catsec h3{{font-size:16px;margin:24px 0 4px;border-bottom:2px solid #4b2cc4;padding-bottom:4px}}
.other{{padding:20px 28px}} .other h2{{font-size:18px;margin:0 0 6px}} .other h4{{margin:18px 0 6px;font-size:14px}} .other .cnt{{color:#888;font-weight:normal}} table.tok{{border-collapse:collapse;width:100%;max-width:900px;font-size:12px;background:#fff}} table.tok th,table.tok td{{text-align:left;padding:4px 8px;border-top:1px solid #eee}} table.tok th{{background:#fafafa}} .bar{{height:10px;background:#6b4fd8;border-radius:2px}} .rad{{width:48px;height:32px;background:#e6e0ff;border:1px solid #6b4fd8}} .bw{{width:60px;height:0;border-color:#333;border-style:solid;border-left:none;border-right:none}} .shadow{{width:60px;height:30px;background:#fff;border-radius:6px}}
.menu{{display:flex;gap:8px;margin:0 0 12px}} .tab{{font-size:14px;padding:7px 14px;border:1px solid #bbb;border-radius:999px;background:#fff}} .tab.on{{background:#4b2cc4;color:#fff;border-color:#4b2cc4}}
.colours{{padding:20px 28px 0}} .colours h2{{font-size:18px;margin:0 0 6px}} .colours p{{font-size:13px;color:#444}} .pal{{margin:10px 0}} .pal h4{{margin:0 0 6px;font-size:14px;text-transform:capitalize}} .swrow{{display:flex;flex-wrap:wrap;gap:8px}} .sw{{width:96px;font-size:11px;display:flex;flex-direction:column;gap:3px}} .chip{{height:44px;border-radius:6px;border:1px solid #ddd}} .sw code{{font-size:10px;padding:1px 3px}} .sw span{{color:#555;font-size:10px}}
</style></head><body>
<header>
  <h1>SGDS components for OutSystems ODC</h1>
  <p class="meta">For each SGDS component: the OutSystems UI name, then the ODC block (SGDS_…) and the input values to set in OutSystems. The live component and its variants are below. Values come from blocks/CATALOGUE.md on main.</p>
  <nav class="menu"><button class="tab on" data-view="view-components" onclick="show(this)">Components</button><button class="tab" data-view="view-theme" onclick="show(this)">Theme (colours)</button></nav>
  <input id="q" placeholder="Filter by name, block, OutSystems UI name (e.g. button, SGDS_Field, card)" oninput="filter(this.value)">
</header>
<div id="view-theme" class="view" style="display:none">{open('/home/claude/render/colours_section.html',encoding='utf-8').read()}{open('/home/claude/render/theme_other.html',encoding='utf-8').read()}</div>
<div id="view-components" class="view"><main id="grid">{''.join(cards)}</main></div>
<footer>Subnav and Sidebar are not rendered in the live view. The OutSystems UI names come from the source package and are not visually checked.</footer>
<script type="module">{bundle}</script>
<script>{helper}</script>
<script>
function show(btn){{document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));btn.classList.add('on');document.querySelectorAll('.view').forEach(v=>v.style.display=(v.id===btn.dataset.view?'':'none'));}}
function filter(v){{v=v.toLowerCase();document.querySelectorAll('.card').forEach(c=>{{c.style.display=c.dataset.search.includes(v)?'':'none'}})}}
</script></body></html>'''
open("/home/claude/SGDS_ODC_live_preview.html", "w", encoding="utf-8").write(page)
print(len(cards), "cards;", len(page)//1024, "KB")
