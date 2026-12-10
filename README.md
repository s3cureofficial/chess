# ♞ Schach

Ein vollständiges Schachspiel im Browser – reines HTML, CSS und JavaScript, ohne Abhängigkeiten.

## Features

- Alle Regeln: Rochade, En passant, Bauernumwandlung (mit Auswahl), Schach, Schachmatt, Patt
- Remis durch 50-Züge-Regel, dreifache Stellungswiederholung und ungenügendes Material
- Zwei Modi: **2 Spieler** an einem Gerät oder **gegen den Computer** (Alpha-Beta-Suche mit Schlagzug-Verlängerung)
- **3D-Ansicht** (three.js): Licht und Schatten, Brett mit der Maus drehen und zoomen, animierte Züge – oder klassisch in 2D
- Modernes, responsives Design mit Animationen, Ziehen & Ablegen oder Klicken
- Drei Stärkestufen, geschlagene Figuren und Materialvorteil
- Zugliste in algebraischer Notation, Zug zurücknehmen (auch Strg+Z), Brett drehen
- Hervorhebung von möglichen Zügen, letztem Zug und Schach

## Spielen

`index.html` im Browser öffnen – fertig, auch offline.

In 3D: Klicken wählt und zieht Figuren, Ziehen mit der Maus dreht das Brett, das Mausrad zoomt. Oder über GitHub Pages veröffentlichen.

## Dateien

| Datei | Inhalt |
|---|---|
| `chess.js` | Regel-Engine und KI (auch in Node nutzbar: `require('./chess.js')`) |
| `pieces.js` | Eigene Schachfiguren als Vektorgrafik (SVG) |
| `board3d.js` | 3D-Brett und 3D-Figuren |
| `ui.js` | Brett-Darstellung und Bedienung |
| `vendor/three.min.js` | [three.js](https://threejs.org) r158 (MIT-Lizenz) |
| `style.css` | Aussehen |

Die Zuggenerierung ist per Perft geprüft (20 / 400 / 8.902 / 197.281 Stellungen für Tiefe 1–4).

## Lizenz

MIT
