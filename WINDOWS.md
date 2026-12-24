# Crown of the Wilds 0.15.1 • Windows x64

Rulează Crown-Setup-0.15.1-x64.exe și alege folderul. Installerul include motorul Electron și resursele jocului. Jocul funcționează offline. Comută între fereastră și ecran complet cu F11. Pachetul local nu este semnat digital. Verifică sursa și compară rezultatul comenzii PowerShell Get-FileHash .\Crown-Setup-0.15.1-x64.exe cu SHA256SUMS.txt.

Profilul desktop rămâne în %APPDATA%\CrownOfTheWilds între actualizări. Salvările din browser sunt separate. Pentru o copie manuală închide jocul și copiază tot folderul profilului. Nu modifica appId, calea profilului sau originea wilds://game între versiuni.

## Actualizări

Fără depozit jocul rămâne în modul offline. După crearea unui depozit public GitHub pe care îl controlezi, introdu proprietar/depozit în Settings → Updates → GitHub Releases. Alege Save source & restart. Nu folosi un depozit străin, deoarece poate furniza cod executabil. Versiunile construite prin Actions fixează sursa la depozitul de build.

Jocul verifică la pornire și din șase în șase ore sau la Check for updates. Descărcarea începe automat, cu note, dimensiune, progres și viteză. Păstrează versiunile precedente și fișierele .blockmap pentru descărcările diferențiale. Dacă acestea nu sunt disponibile, electron-updater poate descărca pachetul complet. SHA-512 verifică integritatea față de latest.yml. Nu autentifică editorul.

Install & restart solicită confirmare și face o copie înainte de instalare. Dacă descărcarea eșuează, reîncearcă verificarea. Dacă jocul nu mai pornește, reinstalează ultima versiune funcțională cu jocul închis, păstrând profilul. Restore backup restaurează salvările și preferințele jocului de la actualizare. Revenirea la executabilul anterior este manuală.

## Dezvoltare și distribuție

Pe Windows x64 cu Node.js 24 rulează npm ci, npm test, npm start și npm run dist. Instalarea dependențelor și prima compilare necesită internet. Rezultatele sunt în dist. Testul interactiv tests/electron.cjs necesită Playwright 1.58.2 și un profil de test gol, deoarece scrie în slotul I.

Pune conținutul arhivei la rădăcina depozitului, inclusiv .github, după verificarea drepturilor de distribuție. Nu publica secrete. Activează Actions. Windows release → Run workflow pe main produce artefacte de test. Dacă încărcarea etichetei nu declanșează automat publicarea, rulează manual workflow-ul pe etichetă cu gh workflow run release.yml --ref v0.15.2. Pentru publicare, pe o ramură cu modificările comise, rulează:

    npm version patch
    git push --follow-tags

Tagul v0.15.2 trebuie să corespundă versiunii din package.json. Workflow-ul testează installerul, scurtătura și jocul pe Windows, apoi publică executabilul, .blockmap, latest.yml, SHA512SUMS și notele generate. Pentru semnare configurează secretele WIN_CSC_LINK (certificatul PFX în base64) și WIN_CSC_KEY_PASSWORD. Testează trecerea între două versiuni pe un profil de test înainte de distribuția publică.

## Verificări locale

Testele automate ale actualizărilor folosesc evenimente simulate. Jocul a fost testat în Electron Linux cu F11, recrutare și reîncărcarea unei salvări. Rularea nativă Windows, actualizarea reală prin Releases și măsurarea FPS/RAM pe hardware Windows rămân de verificat.
