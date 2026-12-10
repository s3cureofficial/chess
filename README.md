# ♞ Schach

Ein vollständiges Schachspiel im Browser – reines HTML, CSS und JavaScript, ohne Abhängigkeiten.

## Features

- Alle Regeln: Rochade, En passant, Bauernumwandlung (mit Auswahl), Schach, Schachmatt, Patt
- Remis durch 50-Züge-Regel, dreifache Stellungswiederholung und ungenügendes Material
- Zwei Modi: **2 Spieler** an einem Gerät oder **gegen den Computer** (Alpha-Beta-Suche mit Schlagzug-Verlängerung)
- Modernes, responsives Design mit Animationen, Ziehen & Ablegen oder Klicken
- Drei Stärkestufen, geschlagene Figuren und Materialvorteil
- Zugliste in algebraischer Notation, Zug zurücknehmen (auch Strg+Z), Brett drehen
- Hervorhebung von möglichen Zügen, letztem Zug und Schach

## Spielen

`index.html` im Browser öffnen – fertig. Oder über GitHub Pages veröffentlichen.

## Dateien

| Datei | Inhalt |
|---|---|
| `chess.js` | Regel-Engine und KI (auch in Node nutzbar: `require('./chess.js')`) |
| `pieces.js` | Eigene Schachfiguren als Vektorgrafik (SVG) |
| `ui.js` | Brett-Darstellung und Bedienung |
| `style.css` | Aussehen |

Die Zuggenerierung ist per Perft geprüft (20 / 400 / 8.902 / 197.281 Stellungen für Tiefe 1–4).

## Lizenz

MIT
