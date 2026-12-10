# ♞ Schach

Ein vollständiges Schachspiel im Browser – reines HTML, CSS und JavaScript, ohne Abhängigkeiten.

## Features

- Alle Regeln: Rochade, En passant, Bauernumwandlung (mit Auswahl), Schach, Schachmatt, Patt
- Remis durch 50-Züge-Regel, dreifache Stellungswiederholung und ungenügendes Material
- Drei Modi: **gegen den Computer** (Alpha-Beta-Suche mit Schlagzug-Verlängerung), **lokal** zu zweit an einem Gerät oder **online live** gegen jemanden auf einem anderen Gerät
- **3D-Ansicht** (three.js): Licht und Schatten, Brett mit der Maus drehen und zoomen, animierte Züge – oder klassisch in 2D
- Modernes, responsives Design mit Animationen, Ziehen & Ablegen oder Klicken
- Drei Stärkestufen, geschlagene Figuren und Materialvorteil
- Zugliste in algebraischer Notation, Zug zurücknehmen (auch Strg+Z), Brett drehen
- Hervorhebung von möglichen Zügen, letztem Zug und Schach

## Spielen

`index.html` im Browser öffnen – fertig, auch offline.

In 3D: Klicken wählt und zieht Figuren, Ziehen mit der Maus dreht das Brett, das Mausrad zoomt. Oder über GitHub Pages veröffentlichen.

## Online spielen

1. Spiel über die Website öffnen: https://s3cureofficial.github.io/chess
2. Rechts bei **Gegner** auf **Online** stellen und **Einladungslink erstellen** klicken.
3. Link kopieren und dem Gegner schicken. Sobald er ihn öffnet, seid ihr verbunden – du spielst Weiß, er Schwarz.

Die Züge laufen direkt von Browser zu Browser (WebRTC). Der öffentliche [PeerJS](https://peerjs.com)-Dienst wird nur kurz zum Verbindungsaufbau genutzt. Lädt ein Spieler die Seite neu, kann er über denselben Link wieder in die laufende Partie einsteigen. In seltenen Fällen blockieren strenge Firmen- oder Schulnetzwerke direkte Verbindungen.

## Dateien

| Datei | Inhalt |
|---|---|
| `chess.js` | Regel-Engine und KI (auch in Node nutzbar: `require('./chess.js')`) |
| `pieces.js` | Eigene Schachfiguren als Vektorgrafik (SVG) |
| `board3d.js` | 3D-Brett und 3D-Figuren |
| `online.js` | Online-Verbindung zwischen zwei Browsern |
| `ui.js` | Brett-Darstellung und Bedienung |
| `vendor/peerjs.min.js` | [PeerJS](https://peerjs.com) 1.5.5 (MIT-Lizenz) |
| `vendor/three.min.js` | [three.js](https://threejs.org) r158 (MIT-Lizenz) |
| `style.css` | Aussehen |

Die Zuggenerierung ist per Perft geprüft (20 / 400 / 8.902 / 197.281 Stellungen für Tiefe 1–4).

## Lizenz

MIT
