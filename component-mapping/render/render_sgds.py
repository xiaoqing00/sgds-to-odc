import sys, time, subprocess, os
sys.path.insert(0, "/home/claude/render")
from sgds_samples import SAMPLES
from playwright.sync_api import sync_playwright
PKG = "/home/claude/render"
cells = "".join(f'<div class="cell" id="c-{k}"><div class="lbl">sgds-{k}</div><div class="demo">{v}</div></div>' for k, v in SAMPLES.items())
css = "body{margin:0;font-family:sans-serif;background:#fff} .cell{display:inline-block;vertical-align:top;padding:16px;margin:4px;width:460px;min-height:90px;box-sizing:border-box;border:1px solid #eee} .lbl{font:12px monospace;color:#666;margin-bottom:8px} .demo{min-height:50px;position:relative;overflow:hidden;transform:translateZ(0)}"
html = ('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="themes/day.css"><link rel="stylesheet" href="sgds.css"><style>' + css + '</style></head><body>'
        + cells + '<script type="module" src="sgds-bundle.js"></script><script src="helper.js"></script></body></html>')
open(os.path.join(PKG, "_render.html"), "w").write(html)
srv = subprocess.Popen(["python3", "-m", "http.server", "8768", "--bind", "127.0.0.1"], cwd=PKG, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
ok, fail = [], []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = b.new_page(viewport={"width": 1000, "height": 800})
        pg.goto("http://127.0.0.1:8768/_render.html", wait_until="load")
        pg.wait_for_selector("body[data-ready='1']", timeout=30000)
        pg.wait_for_timeout(600)
        for k in SAMPLES:
            try:
                pg.locator(f"#c-{k} .demo").screenshot(path=f"/home/claude/render/sgds/{k}.png", timeout=8000)
                ok.append(k)
            except Exception as e:
                fail.append((k, str(e)[:100]))
        b.close()
finally:
    srv.terminate()
print("OK", len(ok)); print("FAIL", fail)
