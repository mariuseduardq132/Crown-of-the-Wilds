# Crown of the Wilds 0.14 — ediție modulară

Extrage arhiva completă sau ambele arhive mici în același director. Deschide Crown-of-the-Wilds/index.html în Chrome ori Edge. Păstrează directoarele lângă index.html. Toate resursele sunt locale. Dacă browserul blochează adresele file://, deschide un terminal în directorul cu index.html, rulează `python -m http.server 8000 --bind 127.0.0.1` cu Python 3 și accesează http://127.0.0.1:8000/ . Oprește serverul cu Ctrl+C. Dacă folosești varianta în două părți, prima conține jocul, texturile și sunetele, iar a doua conține modelele grafice 2D.

Pentru a transfera progresul din copia veche, exportă din Journal → Saves înainte de mutare și apoi importă salvarea în noua copie. Browserul poate păstra stocarea locală separat pentru fiecare adresă.

## Dezvoltare

- index.html conține structura interfeței și ordinea de încărcare.
- js/ conține logica jocului și evenimentele. Scripturile clasice defer se execută în ordine și permit utilizarea offline prin file://.
- css/ conține stilurile în ordinea originală a regulilor.
- assets/models/ conține planșele 2D pentru unități, conducători, construcții și decor. Jocul folosește Canvas 2D, fără modele 3D.
- assets/textures/ conține terenul, hărțile și imaginile interfeței.
- assets/audio/ conține music, effects și ambience în format MP3.
- tests/ conține testele. Rulează python tests/assets.py, python tests/check.py și python tests/court.py cu Playwright și Chromium în /usr/bin/chromium. Testul de drumuri folosește node tests/roads.cjs.
- docs/ conține istoricul. Referințele istorice la src/build.py și HTML monolitic se aplică edițiilor anterioare. Editează direct fișierele curente, fără compilare.
