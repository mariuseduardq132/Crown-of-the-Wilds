# Crown of the Wilds • Windows x64

Rulează Crown-Setup-<versiune>-x64.exe și alege folderul. Installerul include motorul Electron și resursele jocului. Jocul funcționează offline. Comută între fereastră și ecran complet cu F11. Pachetul local nu este semnat digital. Verifică sursa și compară rezultatul comenzii PowerShell Get-FileHash -Algorithm SHA512 .\Crown-Setup-<versiune>-x64.exe cu SHA512SUMS.

Profilul desktop rămâne în %APPDATA%\CrownOfTheWilds între actualizări. Salvările din browser sunt separate. Pentru o copie manuală închide jocul și copiază tot folderul profilului. Nu modifica appId, calea profilului sau originea wilds://game între versiuni.

## Actualizări fără reinstalare manuală

Instalează jocul o singură dată. Versiunile oficiale fixează sursa GitHub a proiectului, verifică automat la pornire și la fiecare 15 minute și descarcă în fundal. Nu trebuie să cauți sau să deschizi manual un nou fișier Setup. Jocul rulează și offline; actualizarea e reluată când conexiunea este disponibilă.

În Settings → Updates (Actualizări), poți vedea progresul, cantitatea transferată, viteza și notele. Dacă este disponibilă o descărcare diferențială, launcherul folosește blocurile modificate și verifică pachetul rezultat cu SHA-512. Dacă blocurile necesare nu sunt disponibile sau transferul diferențial eșuează, poate descărca pachetul complet. SHA-512 verifică integritatea față de latest.yml; nu autentifică editorul.

După descărcarea verificată, din meniul principal vizibil și activ apare o numărătoare inversă de 15 secunde: jocul salvează automat copia de siguranță a profilului, aplică actualizarea silențios în aceeași instalare și repornește singur. Nu trebuie să apeși Update & restart. Later amână actualizarea până la ieșire, când se aplică fără repornire. Numărătoarea nu rulează în timpul unei misiuni, când fereastra este minimizată, ascunsă ori nu are focus, sau când alt dialog este deschis; la revenire începe din nou. Pentru surse personalizate, rămâne disponibilă instalarea manuală cu confirmare.

Dacă o actualizare eșuează, poți relua verificarea. Profilul rămâne în %APPDATA%\CrownOfTheWilds; opțiunea Restore backup păstrează o copie a progresului curent înainte să restaureze salvările. O revenire manuală la un executabil anterior rămâne o procedură separată.

## Dezvoltare și distribuție

Pe Windows x64 cu Node.js 24 rulează npm ci, npm test, npm start și npm run dist. Instalarea dependențelor și prima compilare necesită internet. Rezultatele sunt în dist. Testul interactiv tests/electron.cjs necesită Playwright 1.58.2 și un profil de test gol, deoarece scrie în slotul I.

Pune conținutul arhivei la rădăcina depozitului, inclusiv .github, după verificarea drepturilor de distribuție. Nu publica secrete. Activează Actions. Windows release → Run workflow pe main produce artefacte de test. Dacă încărcarea etichetei nu declanșează automat publicarea, rulează manual workflow-ul pe etichetă cu gh workflow run release.yml --ref v0.17.1. Pentru publicare, pe o ramură cu modificările comise, rulează:

    npm version patch
    git push --follow-tags

Tagul v0.17.1 trebuie să corespundă versiunii din package.json. Workflow-ul testează installerul, scurtătura și jocul pe Windows, apoi publică executabilul, .blockmap, latest.yml, SHA512SUMS și notele generate. Pentru semnare configurează secretele WIN_CSC_LINK (certificatul PFX în base64) și WIN_CSC_KEY_PASSWORD. Testează trecerea între două versiuni pe un profil de test înainte de distribuția publică.

## Verificări locale

Testele automate ale actualizărilor folosesc evenimente simulate. Jocul a fost testat în Electron Linux cu F11, recrutare și reîncărcarea unei salvări. Rularea nativă Windows, actualizarea reală prin Releases și măsurarea FPS/RAM pe hardware Windows rămân de verificat.
