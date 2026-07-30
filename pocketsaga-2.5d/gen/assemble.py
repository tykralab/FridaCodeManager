#!/usr/bin/env python3
"""Assemble Pocket Saga 2.5D into a single closed HTML file."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "index.html"

ORDER = [
    "js_core.js",
    "js_gl.js",
    "js_atlas.js",
    "js_world.js",
    "js_data.js",
    "js_battle.js",
    "js_script.js",
    "js_ui.js",
    "js_audio.js",
    "js_boot.js",
]

css = (ROOT / "css.css").read_text(encoding="utf-8")
js = "\n\n".join((ROOT / n).read_text(encoding="utf-8") for n in ORDER)

html = f"""<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#5a6270">
<meta name="format-detection" content="telephone=no">
<title>Pocket Saga 2.5D</title>
<style>
{css}
</style>
</head>
<body>
<div id="boot" class="boot">
  <div class="boot-logo">POCKET SAGA</div>
  <div class="boot-sub">2.5D · ACCENSIONE</div>
  <div class="boot-bar"><i id="bootFill"></i></div>
  <div class="boot-phase" id="bootPhase">controllo capacità…</div>
</div>
<div id="fail" class="fail" hidden>WebGL2 non disponibile. Serve un browser moderno.</div>
<div id="shell" class="shell" hidden>
  <div class="shell-top">
    <div class="bezel">
      <canvas id="game" width="384" height="216"></canvas>
      <div class="glass" aria-hidden="true"></div>
    </div>
    <div class="top-chrome">
      <div class="led" id="led"></div>
      <div class="brand">POCKET SAGA</div>
      <div class="screw s1"></div>
      <div class="screw s2"></div>
    </div>
  </div>
  <div class="hinge"></div>
  <div class="shell-bot">
    <div class="controls">
      <div class="dpad-wrap">
        <div class="dpad" id="dpad" style="perspective:calc(var(--u)*70)">
          <div class="dpad-cross" id="dpadCross">
            <button type="button" class="arm up" data-k="up" aria-label="Su" tabindex="-1"></button>
            <button type="button" class="arm down" data-k="down" aria-label="Giù" tabindex="-1"></button>
            <button type="button" class="arm left" data-k="left" aria-label="Sinistra" tabindex="-1"></button>
            <button type="button" class="arm right" data-k="right" aria-label="Destra" tabindex="-1"></button>
            <div class="pivot"></div>
          </div>
        </div>
      </div>
      <div class="center-col">
        <div class="subdisplay" id="subdisplay">
          <div class="lcd" id="lcd">
            <div class="lcd-line" id="lcd1">MINIMAPPA</div>
            <div class="lcd-line" id="lcd2">—</div>
            <div class="lcd-line" id="lcd3">—</div>
          </div>
        </div>
        <div class="selrow">
          <button type="button" class="pill" data-k="select" id="btnSelect">SELECT</button>
          <button type="button" class="pill" data-k="start" id="btnStart">START</button>
        </div>
      </div>
      <div class="ab-wrap">
        <button type="button" class="round btn-b" data-k="b" id="btnB"><span>B</span></button>
        <button type="button" class="round btn-a" data-k="a" id="btnA"><span>A</span></button>
      </div>
    </div>
    <div class="bot-chrome">
      <div class="grille" aria-hidden="true"></div>
      <div class="screw s3"></div>
      <div class="screw s4"></div>
    </div>
  </div>
</div>
<div id="hint" class="hint" aria-hidden="true"></div>
<div id="debug" class="debug" hidden></div>
<script type="module">
{js}
</script>
</body>
</html>
"""

OUT.write_text(html, encoding="utf-8")
print(f"Wrote {OUT}")
print(f"Size: {OUT.stat().st_size:,} bytes")
print(f"Lines: {html.count(chr(10))+1}")
# basic sanity
assert html.strip().endswith("</html>")
assert "<script type=\"module\">" in html
assert "boot().catch" in html
assert "function initGL" in html
print("Sanity OK — HTML chiuso")
