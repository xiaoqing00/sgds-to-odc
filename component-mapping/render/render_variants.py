import sys, time, subprocess, os, json
sys.path.insert(0, "/home/claude/render")
from variant_specs import S
from playwright.sync_api import sync_playwright
PKG = "/home/claude/render"
cells = "".join(f'<div class="vcell" id="v{i}"><div class="demo">{m}</div></div>' for i, (_, _, m) in enumerate(S))
css = "body{margin:0;font-family:sans-serif;background:#fff} .vcell{display:inline-block;vertical-align:top;padding:12px;margin:2px;width:300px;box-sizing:border-box} .demo{min-height:60px;position:relative;overflow:hidden;transform:translateZ(0)}"
html = ('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="themes/day.css"><link rel="stylesheet" href="sgds.css"><style>' + css + '</style></head><body>'
        + cells + '<script type="module" src="sgds-bundle.js"></script><script src="helper.js"></script></body></html>')
open(os.path.join(PKG, "_variants.html"), "w").write(html)
srv = subprocess.Popen(["python3", "-m", "http.server", "8770", "--bind", "127.0.0.1"], cwd=PKG, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
index = []; fail = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1000, "height": 800})
        pg.goto("http://127.0.0.1:8770/_variants.html", wait_until="load")
        pg.wait_for_selector("body[data-ready='1']", timeout=60000)
        pg.wait_for_timeout(500)
        for i, (key, cap, _) in enumerate(S):
            fn = f"variants/{key}_{i}.png"
            try:
                pg.locator(f"#v{i} .demo").screenshot(path=os.path.join(PKG, fn), timeout=8000)
                index.append({"key": key, "caption": cap, "file": fn})
            except Exception as e:
                fail.append((key, cap, str(e)[:80]))
        b.close()
finally:
    srv.terminate()
json.dump(index, open(os.path.join(PKG, "variants/index.json"), "w"), indent=1)
print("OK", len(index), "FAIL", len(fail), fail[:5])
