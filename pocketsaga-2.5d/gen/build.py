#!/usr/bin/env python3
"""Build Pocket Saga 2.5D as a single closed HTML file."""
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "index.html"

def main():
    parts = []
    parts.append(HEADER)
    parts.append(CSS)
    parts.append(BODY_START)
    parts.append(SCRIPT_OPEN)
    parts.append(JS_CORE)
    parts.append(JS_GL)
    parts.append(JS_ATLAS)
    parts.append(JS_WORLD)
    parts.append(JS_BATTLE)
    parts.append(JS_DATA)
    parts.append(JS_SCRIPT)
    parts.append(JS_UI)
    parts.append(JS_AUDIO)
    parts.append(JS_SHELL)
    parts.append(JS_BOOT)
    parts.append(SCRIPT_CLOSE)
    parts.append(BODY_END)
    html = "\n".join(parts)
    OUT.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT} ({len(html):,} bytes, {html.count(chr(10))+1} lines)")

HEADER = r'''<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>Pocket Saga 2.5D</title>
'''

BODY_START = r'''</head>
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
        <div class="dpad" id="dpad">
          <div class="dpad-cross" id="dpadCross">
            <button class="arm up" data-k="up" aria-label="Su"></button>
            <button class="arm down" data-k="down" aria-label="Giù"></button>
            <button class="arm left" data-k="left" aria-label="Sinistra"></button>
            <button class="arm right" data-k="right" aria-label="Destra"></button>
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
          <button class="pill" data-k="select" id="btnSelect">SELECT</button>
          <button class="pill" data-k="start" id="btnStart">START</button>
        </div>
      </div>
      <div class="ab-wrap">
        <button class="round btn-b" data-k="b" id="btnB"><span>B</span></button>
        <button class="round btn-a" data-k="a" id="btnA"><span>A</span></button>
      </div>
    </div>
    <div class="bot-chrome">
      <div class="grille" aria-hidden="true"></div>
      <div class="screw s3"></div>
      <div class="screw s4"></div>
    </div>
  </div>
</div>
<div id="debug" class="debug" hidden></div>
<script type="module">
'''

SCRIPT_OPEN = ""
SCRIPT_CLOSE = "</script>"
BODY_END = "</body>\n</html>"

# Continue in next writes - this file will be assembled
print("scaffold ok")
# We'll write modules separately and assemble
Path("/tmp/ps_build_ok").write_text("1")
