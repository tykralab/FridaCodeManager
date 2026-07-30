# Pocket Saga 2.5D

RPG creature-collector in prospettiva 2.5D, racchiuso in una scocca portatile CSS, consegnato come **un solo file HTML** offline.

## File

Apri `index.html` con doppio click (o trascinalo nel browser). Nessun server, nessun CDN, nessuna build.

## Controlli

| Input | Azione |
|-------|--------|
| D-pad / frecce / WASD | Muovi |
| A / Z / Invio | Conferma / parla |
| B / X | Annulla / corsa (tenuto) |
| START / Spazio | Menu |
| SELECT | Cicla sub-display LCD |
| \` (backtick) | Overlay debug |

Touch: multi-touch su scocca (D-pad + A/B).

## Cosa c’è nella vertical slice

- Scocca CSS (plastica, tasti con travel, D-pad basculante, LED, griglia, sub-display)
- Renderer WebGL2 2.5D (snapping, billboard, luce a bande, nebbia)
- Intro → starter (Flamix / Aquara / Verdant) → Borgo Aurora → Percorso 1 → Città Pietra → Palestra Roccia
- Battaglia (selvatici + allenatori), cattura, esperienza, salvataggio `localStorage`

## Contenuto (numeri veri, non il brief completo da 20h)

Il brief completo resta la direzione; questa consegna è una **vertical slice giocabile** con conteggi dichiarati in `CONTENT STATS` dentro il file. Non dichiara 15 ore se non le ha.

## Debug

Backtick apre l’overlay (FPS, draw call, asserzioni, stats).

## Rigenerare da sorgenti

```bash
python3 pocketsaga-2.5d/gen/assemble.py
```

I moduli stanno in `pocketsaga-2.5d/gen/`; `index.html` è l’unico deliverable runtime.
