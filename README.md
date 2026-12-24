# Crown of the Wilds

## Windows x64

[Descarcă ultima versiune publicată](https://github.com/mariuseduardq132/Crown-of-the-Wilds/releases/latest) și alege installerul Crown-Setup din Assets. Jocul funcționează offline. Comută între fereastră și ecran complet cu F11.

În versiunea 0.15.0 deschide Settings → Updates, introdu `mariuseduardq132/Crown-of-the-Wilds` și apasă Save source & restart. Apoi folosește Check for updates și, după descărcare, Install & restart. Versiunile oficiale ulterioare includ deja sursa de actualizare.

[Salvări, recuperare și compilare](WINDOWS.md) · [Rezultatele testelor Windows](https://github.com/mariuseduardq132/Crown-of-the-Wilds/actions/workflows/release.yml)

## Versiunea web

Deschide index.html în Chrome sau Edge. Păstrează directoarele lângă index.html. Dacă browserul blochează resursele locale, rulează `python -m http.server 8000 --bind 127.0.0.1` în directorul proiectului și deschide http://127.0.0.1:8000/.

Jurnalul se găsește pe harta campaniei. Progresul, stelele și timpii record se păstrează la victorie. La ieșire, misiunea curentă se resetează. Salvările vechi pot fi deschise din Legacy saves. Actualizările sunt în Settings din meniul principal.

## Dezvoltare

- index.html conține structura interfeței și ordinea de încărcare.
- js/ conține logica jocului și evenimentele. Scripturile clasice defer se execută în ordine și permit utilizarea offline prin file://.
- css/ conține stilurile în ordinea originală a regulilor.
- assets/models/ conține planșele 2D pentru unități, conducători, construcții și decor. Jocul folosește Canvas 2D, fără modele 3D.
- assets/textures/ conține terenul, hărțile și imaginile interfeței.
- assets/audio/ conține music, effects și ambience în format MP3.
- tests/ conține testele. Rulează python tests/assets.py, python tests/check.py și python tests/court.py cu Playwright și Chromium în /usr/bin/chromium. Testul de drumuri folosește node tests/roads.cjs.
- docs/ conține istoricul. Referințele istorice la src/build.py și HTML monolitic se aplică edițiilor anterioare. Editează direct fișierele curente, fără compilare.
