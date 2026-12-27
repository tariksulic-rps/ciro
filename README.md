# Ćiro

Društvena igra o putovanju vozom kroz Bosnu i Hercegovinu. Do pet putnika igra zajedno preko istog linka, svako na svom telefonu ili tabletu.

Igra: https://tariksulic-rps.github.io/ciro/

- `engine.js`: pravila i računarski putnici
- `data.js`: gradovi, pruge i razglednice (tekstovi su još nacrt)
- `game.js`: ekrani, soba i tok igre
- `net.js`: veza između telefona (javni MQTT relej, poruke su šifrirane kodom sobe)
- `board.js`, `avatar.js`: mapa, voz i likovi
- `mqtt.min.js` (MQTT.js, MIT) i `qrcode.js` (qrcode-generator, MIT): gotove biblioteke

Pravila verzija 0.3 (27. 12. 2026).
