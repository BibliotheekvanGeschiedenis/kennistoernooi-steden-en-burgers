# Bouwt index.html uit de losse bronnen: python3 src/build.py
import base64, pathlib, sys
d = pathlib.Path(__file__).resolve().parent; R = lambda n: (d / n).read_text(encoding='utf8')
font = '@font-face{font-family:"Jacquard 24";src:url(data:font/woff;base64,' + base64.b64encode((d / 'jacquard24.woff').read_bytes()).decode() + ') format("woff")}\n'
app = R('app.js'); i = app.index('/* =================== Duel-engine'); k = app.index('checkTeacher();\nif (')
js = R('questions.js') + '\n' + app[:i] + R('audio.js') + '\n' + R('art.js') + '\n' + app[i:k] + R('self.js') + '\n' + app[k:]
html = ('<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kennistoernooi Steden en burgers 1050–1700</title><style>'
  + font + R('style.css') + R('theme.css') + '</style></head><body><div id="app"></div><noscript>Open dit bestand in Chrome, Edge of Firefox (niet in het voorbeeldvenster van Teams).</noscript>\n<script>'
  + R('peerjs.min.js') + '</script><script>\n' + js + '</script></body></html>\n')
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else d.parent / 'index.html'
out.write_text(html, encoding='utf8'); print(out, len(html))
