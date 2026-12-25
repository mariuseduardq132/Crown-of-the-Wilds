# Crown of the Wilds 0.33.8

## Probleme reproduse

| Versiune | Nivel | Pași | Rezultat și verificare |
|---|---|---|---|
| 0.33.7 | The Wilds, Down Keep | Selectează așezarea de jos pe telefon. | Panoul putea acoperi loturi. În 0.33.8, pe ecran emulat de 852 × 393, loturile verificate rămân accesibile și panoul se pliază. |
| 0.33.7 | Tutorial și regiuni înghețate | Compară un sat pe zăpadă la zoom normal. | Satul avea contrast redus. Am adăugat contur și umbră la bază și am mărit satele și turnurile pe ecrane tactile. |
| 0.33.7 | Capitalele ambelor continente | Revino pe hartă după victorie. | O cetate putea deveni un cătun. În 0.33.8 regiunea folosește direct ilustrația națiunii. |
| 0.33.7 | Misiuni cu castele inamice | Compară limita pentru stele înainte și după ocupare. | Limita varia. Acum rămâne fixă. Verificarea pentru un sat pierdut rămâne negativă după recucerire. |
| 0.33.7 | Down Keep | Selectează trupa în timpul trecerii prin poartă. | Se puteau afișa două iconițe și pleca doar o parte dintre soldați. Selecția folosește acum identitatea întregii trupe. |
| 0.33.8, probă intermediară | Down Keep | Adu trei trupe de câte cinci la reconstrucție, cu primul soldat la poartă. | Primul rând bloca următorul. Testul de coeziune verifică acum ambele tabere la fiecare pas. Toți soldații vii din aceeași trupă intră simultan. |

## Acoperire

- În Chromium am încărcat versiunea 0.33.7, am câștigat o misiune prin simulare, am cheltuit stele, am salvat un instantaneu vechi și am închis pagina în timpul misiunii următoare. În 0.33.8 progresul, deblocările și salvarea sunt disponibile. Misiunea întreruptă repornește de la zero.
- Harta are opt variante de cucerire. Testele verifică toate națiunile, ambele capitole, măștile, scorurile secundare și păstrarea aceleiași hărți la schimbarea capitolului. Testul de evoluție compară pixelii la fiecare victorie din The Wilds, la rejucare și la reîncărcare.
- Verificările pentru licență folosesc evenimente locale simulate, date fictive, o plată acceptată, una nereușită și o sesiune expirată. Am verificat redeschiderea confirmării și reactivarea după ștergerea locală a licenței. Nu s-au efectuat plăți reale sau tranzacții într-un cont Stripe de test.
- Prima simulare a celor 24 de misiuni cu Kingdom of Down a precedat schimbările finale de hartă și de garnizoană. S-au testat atacuri în grup, apoi recrutări alternative, cu maximum 360 de secunde de joc pe încercare. Au existat victorii la 20 de niveluri. La 15 și 20 s-au înregistrat o înfrângere și o depășire a timpului, la 17 două înfrângeri, la 24 două depășiri. Aceste rezultate nu demonstrează că misiunile sunt imposibile. La nivelul 4 s-au înregistrat cinci observații de staționare lângă un pod în prima încercare și zero la repetare. Ambele încercări s-au încheiat cu victorie.
- Stres, versiune intermediară, Down Keep. Test de 15 minute cu 120 de soldați, reaprovizionare la două secunde, viteză 2×, Chromium la 852 × 393, CPU încetinit de patru ori pe o mașină virtuală partajată cu alte teste. Media celor 15 ferestre a fost de 1,63 FPS, cu sacadări severe. Rezultatul nu măsoară un telefon fizic. Încălzirea și performanța pe hardware real rămân neverificate.
