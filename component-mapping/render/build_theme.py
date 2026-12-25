import re, html
css = open('/home/claude/render/sgds-all.css', encoding='utf-8').read()
COLOUR_WORDS = {'red','blue','green','yellow','purple','cyan','gray','danger','warning','success','accent','neutral','primary','bg','surface','text','border','outline','color','link','icon'}
vals = {}
for m in re.finditer(r'--sgds-([a-z0-9-]+):\s*([^;]+);', css):
    name, v = m.group(1), m.group(2).strip()
    if name in vals: continue
    vals[name] = v
def is_colour(v):
    return v.startswith('#') or v.startswith('rgb') or v.startswith('hsl') or v.startswith('oklch') or 'var(--sgds-' in v and any(c in v for c in ['color'])
groups = {}
for name, v in vals.items():
    if re.match(r'(red|blue|green|yellow|purple|cyan|gray)-\d{3}$', name): continue
    if is_colour(v): continue
    if re.search(r'var\(--sgds-(red|blue|green|yellow|purple|cyan|gray)-', v) or re.search(r'(surface|text|bg|color|danger|success|warning|accent|primary|neutral|outline|link)', name): continue
    if 'color' in name or name.split('-')[0] in {'text','surface','outline','bg','primary','accent','success','danger','warning','purple','cyan','neutral','link','red','blue','green','yellow','gray'}: continue
    first = name.split('-')[0]
    groups.setdefault(first, []).append((name, v))
ORDER = ['dimension','spacer','padding','margin','gap','component','density','container','layout','breakpoint','gutter','font','letter','line','paragraph','heading','display','body','border','z','elevation','motion','opacity','icon','form','list','header','mainnav','product','structure','overlay','interactive','indicator','label','gradient','color']
def bar(name, v):
    if name.startswith('dimension') or name.startswith('spacer') or name.startswith('padding') or name.startswith('margin') or name.startswith('gap') or name.startswith('component-gap') or name.startswith('component-padding') or name.startswith('density-gap') or name.startswith('density-padding'):
        m = re.match(r'^(\d+(\.\d+)?)px$', v)
        if m: return f'<div class="bar" style="width:{min(float(m.group(1)),400)}px"></div>'
    if name.startswith('border-radius'):
        return f'<div class="rad" style="border-radius:{v}"></div>'
    if name.startswith('border-width'):
        return f'<div class="bw" style="border-width:{v}"></div>'
    if name.startswith('elevation') or name.startswith('shadow'):
        return f'<div class="shadow" style="box-shadow:{html.escape(v)}"></div>'
    return ''
sections = []
for g in ORDER:
    items = groups.get(g, [])
    if not items: continue
    rows = ''.join(f'<tr><td><code>--sgds-{html.escape(n)}</code></td><td>{html.escape(v)}</td><td>{bar(n, v)}</td></tr>' for n, v in sorted(items))
    sections.append(f'<details{" open" if g=="dimension" else ""}><summary><b>{g}</b> <span class="cnt">({len(items)} tokens)</span></summary><table class="tok"><thead><tr><th>Token</th><th>Value</th><th>Preview</th></tr></thead><tbody>{rows}</tbody></table></details>')
extra = [g for g in groups if g not in ORDER]
for g in extra:
    items = groups[g]
    rows = ''.join(f'<tr><td><code>--sgds-{html.escape(n)}</code></td><td>{html.escape(v)}</td><td>{bar(n, v)}</td></tr>' for n, v in sorted(items))
    sections.append(f'<details{" open" if g=="dimension" else ""}><summary><b>{g}</b> <span class="cnt">({len(items)} tokens)</span></summary><table class="tok"><thead><tr><th>Token</th><th>Value</th><th>Preview</th></tr></thead><tbody>{rows}</tbody></table></details>')
CATS = [
 ('spacing','Spacing',['spacer','padding','margin','gap','component','density','gutter']),
 ('sizes','Sizes',['dimension','container']),
 ('font','Font',['font','letter','line','paragraph']),
 ('borders','Borders',['border']),
 ('layout','Layout, motion and other',['layout','breakpoint','elevation','z','motion','opacity','icon','form','list','header','mainnav','structure','overlay','interactive','indicator','gradient']),
]
ddmap = {}
for g_name in [x for x in sections]:
    pass
def block_for(g):
    items = groups.get(g, [])
    if not items: return ''
    rows = ''.join(f'<tr><td><code>--sgds-{html.escape(n)}</code></td><td>{html.escape(v)}</td><td>{bar(n, v)}</td></tr>' for n, v in sorted(items))
    return f'<details{" open" if g=="dimension" else ""}><summary><b>{g}</b> <span class="cnt">({len(items)} tokens)</span></summary><table class="tok"><thead><tr><th>Token</th><th>Value</th><th>Preview</th></tr></thead><tbody>{rows}</tbody></table></details>'
cat_html = ''
index = ''
for cid, cname, members in CATS:
    body = ''.join(block_for(g) for g in members)
    count = sum(len(groups.get(g, [])) for g in members)
    index += f'<a href="#cat-{cid}">{cname} ({count})</a> '
    cat_html += f'<div class="catsec" id="cat-{cid}"><h3>{cname} <span class="cnt">({count} tokens)</span></h3>{body}</div>'
total = sum(len(v) for v in groups.values())
out = f'<section class="other"><h2>Spacing, size and other tokens</h2><p>{total} non-colour tokens from the SGDS theme. Use them as <code>var(--sgds-…)</code> in a style sheet.</p><nav class="catindex">{index}</nav>' + cat_html + '</section>'
out = out
open('/home/claude/render/theme_other.html', 'w', encoding='utf-8').write(out)
print('groups', len(groups), 'tokens', total, 'extra', extra)
