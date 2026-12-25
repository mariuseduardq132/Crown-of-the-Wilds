# Crown of the Wilds 0.14

Deschide Crown-of-the-Wilds.html într-un browser modern. Pentru a muta progresul între fișiere sau dispozitive, exportă partida din Journal → Saves înainte de a schimba copia jocului.

## Royal Council

Alege Start Game, națiunea și apoi Council pe harta campaniei. Achizițiile sunt permanente pentru națiunea aleasă în Story. Cele 14 misiuni acordă maximum 42 de stele. Pentru o campanie nouă, toate deblocările Recruit costă 21 de stele și toate decretele încă 21. Deblocările vechi păstrate gratuit pot lăsa un sold suplimentar. În timpul luptei, Journal păstrează accesul la obiective, administrarea așezărilor, cercetare, echipament, diplomație, abilități și salvări.

| Decret | Stele | Efect |
|---|---:|---|
| Royal treasury | 2 | 60 de aur suplimentar la începutul misiunii |
| Master masons | 3 | Viteză de reconstrucție cu 30% mai mare |
| Trade routes | 3 | Venit în aur din așezări cu 15% mai mare |
| Tempered armor | 4 | Viață suplimentară de 12% pentru trupele noi, rotunjită în sus |
| Siege engines | 4 | Zidurile pot ceda în 4,5 secunde la presiune maximă, față de 6 |
| Blades of the crown | 5 | Trupele aliate provoacă cu 12% mai multe daune |

## Luptă și grafică

Soldații atacă imediat ce ajung în raza zidurilor și au lovitura disponibilă. Între lovituri continuă să încercuiască așezarea. Apărătorii au prioritate. IA plătește detașamentul întreg și îl trimite împreună. Un detașament nou de goblini are 16 soldați. Pierderile din luptă sunt reale, iar supraviețuitorii pot apăra garnizoana. Comandanții și gardienii speciali rămân individuali.

Sala consiliului, cele șase embleme, rocile pentru cele opt teritorii și podurile de piatră sunt incluse în HTML. Efectele de seară, reflexiile și scânteile se reduc la calitate Low. Dimensiunea mai mare a pachetului poate prelungi încărcarea inițială.

## Verificări

Reconstruire cu python src/build.py. Testele Playwright folosesc Chromium în /usr/bin/chromium. python tests/court.py verifică bugetul, bonusurile, persistența, recrutarea adversă, asediile și valurile. python tests/check.py acoperă navigarea pe desktop și mobil, salvările și rezultatele simulate ale misiunilor. Verificarea pe mobil este o simulare de browser. Campaniile nu au fost rejucate manual în întregime.

## Istoric

# Crown of the Wilds 0.13

Deschide Crown-of-the-Wilds.html într-un browser modern. Înainte de a muta partida, exportă din Council → Saves. Browserul poate păstra salvările locale separat pentru fiecare copie a jocului.

## Drumuri și deplasare

Harta, previzualizarea comenzilor și navigația folosesc același curs al râului și aceleași poduri. Albia ocolește așezările. Podurile apropiate pot fi folosite de mai multe drumuri. Trupele care trec râul strâng frontul, iar cele trimise din garnizoane diferite urmează drumurile de la propria poartă. Un clic în apă mută destinația pe o celulă accesibilă apropiată. În câmp deschis rămâne posibilă deplasarea liberă. La încărcarea unei partide anterioare, rutele active sunt recalculate și pozițiile din albia nouă sunt corectate.

## Peisaj și efecte

Fundațiile sunt pictate pe stratul de teren, cu umbre de contact simulate, dale, poteci, pământ, pietre, garduri, ierburi și un strat de prim-plan care maschează marginile bazelor. Fumul, sclipirile turnurilor și praful ridicat în mers se dezactivează la calitate Low. Paleta se alege după teritoriul local. Vegetația verifică biomul la rădăcină și în jurul coroanei, iar harta pădurilor se golește la regenerarea terenului. Contururile vechi din imaginile de fundal rămân parte din textură. Rocile mici sunt decorative. Podurile și malurile afectează deplasarea.

## Progresie

Am eliminat meniul Evolution, experiența acumulată din lovituri, ramurile de rang, bonusurile automate de rang și condiționarea promovării de nivelul speciei. Abilitățile active rămân în Council → Army, iar stelele se cheltuiesc pe harta campaniei. Training hall accelerează vindecarea garnizoanei de la 3,5% la 5,5% din viața maximă pe secundă. Altar produce suplimentar 0,8 mana/s înainte de bonusurile locale. Am redus multiplicatorul de dificultate aplicat trupelor adverse la fiecare două niveluri. Unitățile deja prezente într-o salvare își păstrează statisticile. Câmpurile vechi pentru rang sunt tolerate pentru compatibilitate.

## Verificare

- python src/build.py regenerează cele două copii HTML.
- ALL=1 node tests/roads.cjs verifică segmentele a 1.727 de legături rutiere și trimite un grup de 16 goblini pe câte o rută peste râu în fiecare din cele 112 combinații națiune–nivel. Au ajuns 1.792 din 1.792 de soldați, fără luptă. Acesta este un test al mișcării izolate.
- python tests/terrain.py verifică drumurile și generează capturi pentru toate națiunile. python tests/crossings.py verifică ordinul prin clic, trecerea pe pod, migrarea unei salvări simulate, două garnizoane și nivelul 10 al Violet Legion.
- python tests/field.py verifică inclusiv asediile și formațiile de 20 și 100 de soldați și desenează 300 de unități. python tests/check.py acoperă meniuri, salvări, campanii și rezultate simulate. Testele folosesc Chromium prin Playwright.
- Nu am jucat manual toate campaniile și nu am măsurat performanța pe telefoane fizice. Efectele folosesc motorul Canvas 2D existent. Geometria generală a hărților este păstrată, iar detaliile sunt generate procedural.


## Istoric

# Crown of the Wilds 0.12

Deschide Crown-of-the-Wilds.html într-un browser modern. Înainte de a schimba fișierul sau browserul, exportă partida din Saves. Stocarea locală poate fi separată pentru fiecare adresă.

## Campanie

În Story, alege o națiune și apasă „Unlock recruits” pe hartă. Stelele sunt separate pentru cele opt națiuni. Fiecare dintre cele 14 misiuni acordă o stea pentru victorie, una pentru mai puțin de patru pierderi și una pentru victorie înainte de 3 minute. Contractul secundar prelungește pragul la 4 minute. O rejucare adaugă doar diferența față de record. De exemplu, trecerea de la o stea la trei adaugă două.

Primele două specii sunt disponibile de la început. Lupul, orcul, omul-șopârlă, magul și dragonul costă 2, 3, 4, 5 și 7 stele. Fiecare variantă folosește baza speciei, un portret adaptat și trăsătura națiunii. Deblocarea permite recrutarea repetată contra aur în clădirile eligibile. Realm rămâne separat. Modurile din afara campaniei păstrează accesul liber.

## Asedii și hartă

Terenul are 640 × 332 unități în loc de 480 × 249. Selectarea marchează așezarea cu un inel. Zidurile noi pornesc cu viața întreagă. Loviturile se acumulează, cu o limită de pierdere de 1/6 din viața maximă pe secundă. Zidurile cedează progresiv. După breșă, păstrează armata lângă ruine timp de 2,5 secunde fără opoziție. Trupele intră în garnizoană. Reconstrucția necesită o garnizoană și durează aproximativ 8 secunde pentru sate și turnuri sau 12 pentru castele. Dacă retragi toți soldații, reparația se oprește până trimiți întăriri.

## Verificare și limite

Regenerează HTML cu python src/build.py. Testele Playwright folosesc Chromium în /usr/bin/chromium. Rulează separat python tests/check.py, python tests/field.py, python tests/controls.py, python tests/starshop.py și python tests/territory.py. Testele combină clicuri reale cu simulări accelerate și pregătirea de stări de joc. Rezultatele celor 112 combinații națiune–nivel sunt simulate, nu partide jucate integral. Nu sunt măsurate performanțele pe telefoane fizice. Variantele naționale reutilizează grafica speciilor. Compatibilitatea cu salvările vechi depinde de istoricul disponibil. În lipsa scorului se acordă minimum o stea pe nivel terminat.

## Istoric

# Crown of the Wilds 0.11 — teritorii și armate naționale

## Harta și cucerirea

Toată harta, inclusiv zidurile și așezările adverse, este vizibilă de la început. Settings → Hide distant enemy troops ascunde opțional soldații îndepărtați, păstrând harta vizibilă. În misiunile Explore trimite o trupă la mai puțin de 56 de unități de fiecare așezare marcată cu un romb auriu. Așezările proprii sunt vizitate de la început.

În src/territories.js fiecare punct al hărții aparține unei așezări pe baza distanței și a unor variații deterministe la frontieră. O zonă neutră păstrează regiunea de origine. La distrugere rămâne terenul fostului proprietar până la ocupare. Când ocupația se încheie, se schimbă clădirea, solul, vegetația și particulele locale, iar minimapa se actualizează. Schimbarea terenului durează 2,4 secunde de simulare sau este imediată pe Low. Traseele și obstacolele se păstrează. Salvarea în timpul tranziției reține proprietatea, iar la reluare se afișează terenul rezultat.

## Recrutare

Castelele deschid Realm. Grupele sunt de 16 soldați ușori, 10 luptători la distanță și 6 soldați grei. Satele oferă rolul ușor. Turnurile rămân dedicate creaturilor magice. Recruit păstrează speciile și evoluțiile comune. Culturile opționale din War Table își păstrează trupele proprii când sunt selectate în loc de Native kingdom.

| Națiune | Ușoare | La distanță | Grele | Trăsătură |
|---|---|---|---|---|
| Kingdom of Down | Swordsman | Longbow | Knight | Apărare suplimentară |
| Frostveil Elves | Ice Lancer | Elf Archer | Frost Guard | Încetinire |
| Desert Scorpions | Dune Blade | Sand Sniper | Scorpion | Otravă |
| Violet Legion | Goblin Rogue | Warlock | Orc Chief | Recuperare de viață la lovire |
| Ironpeak Hold | Axeman | Gunner | Ironbreaker | Atac suplimentar asupra zidurilor |
| Tideborn Court | Corsair | Tide Hunter | Shellguard | Daune sporite lângă apă |
| Emberwing Clan | Drake Scout | Fire Mage | Lava Golem | Foc asupra unui al doilea inamic din apropiere |
| Astral Order | Sky Lancer | Sun Priest | Paladin | Vindecarea unui aliat rănit |

Statisticile și efectele se află în src/nations.js. Portretele sunt incluse în src/assets/27. AI-ul de campanie și coalițiile recrutează trupe regionale. Gardienii, valurile și trupele vechi din salvări își păstrează profilurile existente.

Testele au trecut în Chromium prin HTTP local. tests/territory.py verifică pornirea fără ceață și capturarea unui sat cu arcașii elfi. tests/field.py include tests/nations.js pentru cele 24 de tipuri, cele opt trăsături, regiuni și reluare din salvare. tests/controls.py și tests/check.py acoperă comenzile, simulările și interfața. Verificarea nu acoperă echilibrul tuturor confruntărilor și campaniile integrale pe dispozitive fizice.

## Istoric

# Crown of the Wilds 0.10 — așezări și garnizoane

## Comenzi
- Cu selecția liberă, apasă clădirea aliată pentru administrare. Panoul de jos arată numele, tipul, nivelul, rezistența zidurilor și portretele garnizoanei. Recruit și Realm afișează grupele eligibile. Build arată construcțiile de pe parcela principală. Council → City păstrează îmbunătățirile avansate.
- Clic sau atingere pe un singur portret deasupra clădirii ori în panoul de jos selectează doar grupa respectivă, inclusiv atunci când ai mai multe grupe din aceeași specie. Următorul clic pe teren sau pe altă clădire trimite selecția.
- Cu butonul drept apăsat, trasează un chenar în jurul portretelor de pe hartă pentru a selecta împreună grupele dorite. Chenarul include și soldații de pe teren și grupele lor. All se aplică numai armatei de pe teren. Clic dreapta simplu eliberează selecția. Pe ecranele fără mouse poți trimite grupele pe rând.
- Comenzile de apărare automată și revenire rămân active. Un ordin manual al jucătorului are prioritate.

## Grafică
- 24 de modele pentru cele opt națiuni de campanie. Fiecare are propriile sate, castele și turnuri. Castelele culturilor opționale din War Table își păstrează modelele speciale. Modelele așezărilor ocupate reflectă proprietarul actual.
- Numele sunt generate în engleză la pornirea unei partide și sunt unice în interiorul acelei hărți. Numele rămân după capturare și sunt incluse în salvări. Hărțile vechi primesc nume la prima încărcare, pe care le păstrează dacă salvezi din nou.
- Am introdus umbre de contact, 16 variante de vegetație, urme de uzură pe drumuri, reflexii și curenți de apă și poduri cu grinzi și stâlpi. Traversările foarte apropiate folosesc un singur pod desenat.
- Interfața păstrează cele șase resurse, minimapa și zoomul. Pe desktop, panoul de acțiuni ocupă aproximativ 60% din lățimea barei inferioare. Pe telefon, comenzile se împart pe rânduri pentru a putea fi atinse.
- src/settlements.js gestionează grafica, denumirile, inspectorul și chenarul de selecție. Ilustrațiile originale sunt în src/assets/24, 25 și 26. Distribuția HTML include imaginile și sunetele.

Testele Chromium pe server local au trecut. Rulați python3 src/build.py, apoi python3 tests/controls.py, python3 tests/field.py, python3 tests/check.py și python3 tests/visual.py. Am verificat selecția separată a grupelor de șase orci și cinci magi, selectarea prin chenar și plecarea tuturor celor 11. Am testat generarea și restaurarea numelor, încărcarea celor opt națiuni, meniurile și finalurile simulate ale campaniilor. Capturile au fost inspectate pentru câteva configurații reprezentative. Testele nu acoperă fiecare combinație de teren, stare și zoom sau telefoanele fizice.

## Istoric

# Crown of the Wilds 0.9 — comenzi de grupă și apărarea așezărilor

- Clic pe soldat sau pe portretul circular pentru a selecta grupa. Un ordin comun păstrează apartenența la grupă. Dreptunghiul tras cu butonul drept include fiecare grupă pe care o atinge printr-un soldat. Clic dreapta simplu anulează selecția.
- Cu selecția liberă, apasă o clădire aliată ocupată. Poți apăsa și oricare dintre portretele sale. Se selectează întreaga garnizoană. Clic pe destinație pentru a o trimite. Dacă ai trupe selectate și apeși clădirea în sine, trupele primesc ordin să meargă acolo.
- Inelul arată proporția membrilor vii din efectivul inițial al grupei. Nu se golește la simpla rănire. Viața individuală se vindecă în garnizoană, pierderile rămân. Pentru grupe mixte vezi portrete separate. În timpul intrării într-o clădire, membrii aflați încă pe teren și cei dinăuntru pot avea temporar două portrete cu aceeași proporție.
- La apropierea unui atac asupra satului, castelului sau turnului, apărătorii ies și luptă în zona clădirii. Dacă tabăra lor păstrează așezarea, supraviețuitorii revin după retragerea sau eliminarea inamicilor. Un ordin manual în timpul ieșirii înlocuiește întoarcerea automată. Marcajul așezării apărate se salvează în partidă.
- Aceste comenzi înlocuiesc Deploy și selectarea individuală cu Shift. Numerele de sub clădiri rămân rezistența zidurilor, iar cele din oferta de recrutare sunt prețuri în aur.

Testare în Chromium prin HTTP local. tests/controls.py a verificat clicuri reale pe portret, soldat și sat cu două grupe. tests/field.py a trecut inclusiv scenariile din tests/defence.js pentru o pierdere din șase, garnizoană mixtă, ieșirea și întoarcerea apărătorilor în toate cele trei clădiri după salvare și reluare. Comenzile de garnizoană au trecut la patru rezoluții. Suitele din tests/check.py au trecut verificările de regresie și finalurile simulate ale campaniilor. Rămân netestate dispozitivele fizice și toate situațiile cu atacuri simultane asupra mai multor așezări.

## Istoric

# Crown of the Wilds 0.8 — asedii și așezări

## Cum se joacă

La începutul unei partide, selectează Castle, Village sau Mage Tower din bara de sub hartă. Alegerea schimbă clădirea principală înainte de prima comandă care pornește simularea. Celelalte așezări aliate rămân pe hartă.

- Castle oferă toate tipurile deblocate din Recruit și Realm.
- Village oferă Slime, Goblin, Magic Wolf și prima trupă din Realm, în limitele deblocărilor.
- Mage Tower oferă Slime, Magic Wolf, Mage și Dragon. Am clasificat aceste patru specii drept magice. Magii sunt disponibili direct în turn, inclusiv în prima misiune. Lupii și dragonii păstrează deblocările de campanie. Turnul produce mană și poate trage asupra inamicilor după ocupare.
- La cumpărare, un clic recrutează o grupă completă. Cardul arată efectivul și prețul total. Dacă nu ai bani sau loc pentru întreaga grupă, achiziția este oprită. De exemplu, 16 goblini costă 144 de aur la prețul de bază. Nu se cumpără soldați individuali.
- Ține apăsat butonul drept și trasează un dreptunghi peste trupele proprii de pe teren. Clic stânga le dă destinația. Clic dreapta simplu anulează selecția. All, Shift + clic, selectarea grupelor și deplasarea camerei cu butonul stâng rămân disponibile. Pe ecrane tactile folosește grupele și All.
- Deploy stabilește doar câți soldați ies din garnizoană. Alege efectivul și selectează pictograma deasupra clădirii, apoi destinația. La adăpost, un soldat recuperează 3,5% din viața maximă în fiecare secundă cât clădirea este funcțională.

## Reguli noi

Armatele se deplasează la 58% din viteza precedentă. Hărțile noi depărtează așezările unde marginile permit și au un turn neutru suplimentar conectat la două vecinătăți. Hărțile din partidele salvate anterior păstrează drumurile și numărul inițial de obiective.

Trupele se desfășoară în jurul țintei. Atacă apărătorii și zidurile. Ruinele sunt neutre. Ocuparea cere 2,5 secunde cu o singură tabără prezentă. Când ambele sunt prezente progresul se oprește. După captură, satul și turnul se refac în 8 secunde, castelul în 12. Schelele și procentul de reconstrucție indică progresul. Veniturile locale, recrutarea și vindecarea revin după reconstrucție.

În luptele obișnuite, AI-ul adună rezerve plătite și păstrează apărători acasă. La dificultatea normală, în primul nivel, prima ofensivă poate pleca după 65 de secunde de simulare. Reacțiile defensive sunt permise mai devreme. Ritmul variază cu dificultatea și nivelul. Survival și Endless păstrează raidurile programate. Startul primește mai mult aur pentru a putea finanța grupe complete.

## Verificare

Reconstruire cu python3 src/build.py. Testele folosesc Chromium prin Playwright și un server local. Rulează python3 tests/controls.py, python3 tests/field.py și python3 tests/check.py. Testele actualizate verifică achiziția grupelor fixe și vindecarea în locul vechilor așteptări de achiziții individuale și viață constantă.

Toate cele trei suite au trecut. În browser am selectat două grupe complete de 16 goblini, apoi doar 20 din cei 32. Testele au urmărit distrugerea, ocuparea și reconstrucția celor trei tipuri de așezări, un asediu individual, vindecarea, rezervele AI și o salvare sintetică cu harta veche. Mișcarea și garnizoanele au fost verificate la patru rezoluții. Am verificat 300 de unități desenate și am simulat 112 victorii și 112 înfrângeri. Deschiderea directă prin file:// este blocată în mediul de testare. Documentul HTML a fost verificat prin HTTP local. Nu am parcurs manual toate misiunile sau combinațiile de dificultate și nu am testat dispozitive fizice. În spații înguste formația de asediu se adaptează și poate rămâne incompletă.

## Istoric

# Crown of the Wilds 0.7 — drumuri și grupe

Motorul rămâne Canvas 2D și JavaScript. Deschide Crown-of-the-Wilds.html local. Arhiva include planul de lucru în PLAN.md. Pentru reconstrucție folosește python3 src/build.py. Pentru verificare rulează python3 tests/field.py și python3 tests/check.py.

## Teren

Drumurile curbe aveau 6 unități utile, iar podurile 10. Acum ambele au 22, suficient pentru o coloană de trei soldați de dimensiuni normale. Urmele de roți și pietrele de la margine se desenează la pregătirea terenului. Traversările folosesc lățimea drumului și o toleranță de jumătate de celulă. Grila de 8 unități aproximează malurile. Trupele pot circula și în afara drumurilor. Distanța de marș a scăzut de la 8,6 la 7,6 și ajunge la 7 în zonele înguste.

## Grupe

Am ales puterea de bază drept criteriu pentru mărimea grupei. Astfel, o evoluție sau o rană nu rupe grupa în mijlocul luptei.

| Tip | Soldați într-o grupă completă |
|---|---:|
| Slime | 20 |
| Goblin | 16 |
| Magic Wolf | 10 |
| Lizardfolk | 8 |
| Orc | 6 |
| Mage | 5 |
| Dragon | 3 |
| Realm Scout / Ranged / Heavy | 16 / 10 / 6 |

În Recruit și Realm, cifra de lângă nume este capacitatea grupei. Troops controlează efectivul total cumpărat sau scos din garnizoană. Comanda inițială se aplică întregii achiziții. După deselectare, clic pe un soldat selectează grupa lui. Shift + clic selectează un singur soldat, iar All selectează întreaga armată de pe teren. O nouă comandă comună regrupează soldații compatibili. Ultima grupă poate fi incompletă. Pierderile nu generează înlocuitori. Fiecare soldat păstrează viața și costul propriu.

Identificatorii de grupă se salvează în formatul existent. Pentru fișierele vechi fără acești identificatori, încărcarea atribuie grupe după tip și tabără. În marș soldații ocupă rânduri pe grupe. La destinație se distribuie pe locurile libere. În luptă soldații aleg individual ținte. La ocuparea satului, comanda se face prin pictograma garnizoanei.

## Testare 0.7

Ambele suite Chromium au trecut. Testul squads.js verifică grupele celor șapte specii și trei roluri Realm, selecția, restaurarea, separarea unui contingent și centrul drumurilor pe harta de test. Toți cei 20 și apoi 100 de goblini au revenit la castel. În confruntarea de 100 contra 100 au rămas 174 de soldați, iar numărul desenat a fost 174. Testul separat cu 300 de soldați a trecut. Comenzile de garnizoană au trecut la cele patru rezoluții din testele 0.6.

Cele 651 de verificări de regresie și cele 112 victorii și 112 înfrângeri simulate au trecut. Meniurile parcurse la 1440 × 900 și 390 × 844 nu au produs erori de consolă. Testele nu acoperă fiecare buton, toate traseele la capacitate maximă, audiția playlistului sau parcurgerea integrală a campaniilor pe telefoane reale. Numărul victimelor în luptă poate varia.

## Istoric

# Crown of the Wilds — versiunea 0.6

## Armate și garnizoane

În Recruit sau Realm, selectează o clădire aliată și introdu în Troops cantitatea dorită. Butoanele 1, 5, 20 și 100 sunt scurtături. Prețul afișat acoperă tot lotul. Dacă nu ai aur suficient, redu cantitatea. Pentru a testa imediat 100 de soldați, intră în War Table → Sandbox și selectează 100 înainte de recrutare.

- Clic sau atingere pe destinație trimite selecția. Pe teren trupele ocupă poziții, într-un sat sau castel aliat intră în garnizoană. Într-un asediu atacă apărătorii și zidurile. Garnizoana ripostează prin rotație, cu două poziții de tragere în sat și patru în castel.
- Pictograma deasupra clădirii arată efectivul, portretul primului apărător și bara comună de viață. Indicatorul de dedesubt arată zidurile. Pentru a muta cinci soldați, eliberează selecția, alege 5, apasă pictograma și apoi destinația. Dacă sunt mai puțini, pleacă toți cei disponibili. Selecția folosește ordinea recrutării. Într-o garnizoană mixtă nu există încă filtrare după specie.
- Pe teren, clic selectează o formație, Shift + clic un singur soldat, All selectează trupele de pe teren. Escape anulează selecția. Rotirea rotiței schimbă zoomul. Pe ecrane mici folosește și butoanele de sub minimapă.
- Nu se mai recrutează automat în clădiri. Barracks reduce prețul local cu 20%, rotunjit în sus. Fiecare soldat consumă 0,028 hrană pe secundă, inclusiv în garnizoană, în afara Sandbox. Aurul se acumulează din venituri. Adversarii cumpără trupe din buget. Gardienii scenariilor, ajutorul diplomatic contra cost și raidurile din modurile de supraviețuire rămân mecanici distincte.
- Limita este de 600 de soldați pe tabără, inclusiv cei staționați. Este o limită de recrutare. Toți soldații vii de pe teren, aflați în cadru și vizibili prin ceață, au propria reprezentare inclusiv pe Low. Garnizoanele apar grupate sub pictograma cerută.
- Salvările 0.6 includ identificatori, viață, poziții, obiective, selecție și formații. La importul formatului 5 se păstrează entitățile existente. Vechile valori numerice ale așezărilor devin rezistența zidurilor. Efectivele individuale care nu existau în fișier nu pot fi reconstituite.

## Audit și implementare 0.6

Versiunea anterioară desena una sau trei figurine pentru o entitate și absorbea întăririle în valoarea așezării. Modulul army.js gestionează acum recrutarea și identitatea individuală. legions.js memorează portretele la scară redusă, decalează animațiile, desenează viața, insignele de rang și efectele de protecție. march.html conține comenzile pentru cantitate. battle.js separă viața soldaților de ziduri. Comandantul evaluează apărarea și presiunea asupra așezărilor înainte de a alege între atac și întăriri.

Formațiile își schimbă lățimea în apropierea vadurilor și pădurilor. Pozițiile se refac după pierderi. Separarea folosește celule spațiale și rezervă pozițiile anterioare până la validarea pasului următor. În timpul testării doi soldați din 100 rămâneau în urmă la râu. Am adăugat rute inverse partajate și verificarea fiecărei celule traversate până la următorul punct. Simularea împarte cadrele lungi în pași de maximum 50 ms. Minimapă actualizată la aproximativ 10 Hz în timpul deplasării, cu actualizare imediată la schimbarea camerei. Scrierile de XP generate de atacuri sunt grupate pe secundă.

## Verificări 0.6

- Rulează și `python3 tests/field.py`. Testele din legions.js trimit 20 și 100 de goblini peste râu, restaurează partida în marș, verifică distanțele la fiecare patru pași, salvează în sat și verifică viața unui rănit și întoarcerea la castel. Distanța minimă observată a fost de cel puțin 7 unități între centre. Am verificat refuzul unei achiziții fără bani și 60 de secunde de Sandbox fără recrutare.
- La 1440 × 900, 390 × 844, 844 × 390 și 1280 × 720, comenzile din interfață au trimis 20 de goblini la sat și au adus 5 înapoi în castel. Am folosit atingere emulată la 390 × 844. Timpii de marș au fost avansați programatic.
- combat.js verifică un asediu cu garnizoană ostilă, pierderile într-o confruntare 100 contra 100, corespondența dintre supraviețuitori și numărul desenat și încă un scenariu cu 300 de soldați în deplasare. Numărul victimelor variază din cauza loviturilor critice. Testul verifică apelurile de desenare, fără a garanta o anumită rată de cadre.
- Rămân de verificat toate traseele cu mai multe armate la capacitate maximă. La înghesuială, în special lângă clădiri, barele de viață și efectele mari pot acoperi porțiuni din alte imagini. Grila reprezintă râurile și trecerile, iar pădurile cresc costul deplasării. Unele elemente decorative nu au coliziuni proprii.

- În Chromium, tests/check.py a trecut cele 651 de verificări existente și suita nouă outcomes.js. Pentru cele 112 combinații regat–misiune am simulat separat înfrângerea și victoria, am verificat stelele și progresul salvat. Am verificat migrarea unui exemplu sintetic în format 5. Aceste teste pornesc de la stări pregătite. Parcurgerea integrală a celor 112 partide, fiecare buton și toate combinațiile de abilități rămân de verificat. Nu au apărut erori de consolă în traseele monitorizate de check.py.

## Istoric • Crown of the Wilds — planul versiunii 0.5

1. Separarea surselor de distribuția offline și regresia versiunii 0.4.
2. Navigație, vizibilitate, luptă, economie și persistența partidelor.
3. Progresie, obiective, AI, moduri de joc și interfață.
4. Teste automate, capturi și documentarea limitelor.

## Distribuție și reproducere

Jocul folosește un singur document HTML, fără server obligatoriu. Deschideți index.html într-un browser modern. Sursele din src sunt fișiere JavaScript cu stare partajată, ordonate de src/build.py. Directorul src/assets conține resursele locale sub formă de URI de date. Nu modificați manual rezultatele generate.

- Pentru reconstrucție rulați `python3 src/build.py` din rădăcina proiectului.
- Pentru testare instalați Playwright pentru Python și Chromium. Rulați `python3 tests/check.py`. Testul folosește un server temporar pe interfața locală și un profil izolat. În afara mediului de dezvoltare, adaptați calea către Chromium.
- Păstrați aceeași origine în browser pentru a reutiliza localStorage. Înainte de mutare folosiți Council → Saves → Export JSON. La reîncărcare folosiți Saved Games. Versiunea 0.4 păstra doar misiunile și evoluțiile pe regat, nu poziția armatelor.

## Implementare

- core, battle, navigation și loop gestionează simularea, lupta, grila A*, rețeaua rutieră și separarea locală a grupurilor. Grila are 60 × 31 celule. Râurile limitează mișcarea liberă. Drumurile dintre așezări au prioritate. Fog of War ascunde trupele și numărul apărătorilor. Pozițiile fortărețelor rămân cunoscute.
- systems, heritage și chronicle gestionează resurse, întreținere, moral, 30 de contracte secundare, gardieni regionali, elemente, protecție, îngheț, vindecare, încetinire și șanse de lovitură critică. Reputația sau resursele din misiunea următoare depind de alegerea din jurnal.
- commands, council și panel oferă acces la oraș, cercetare, echipament, tratate, comandanți, abilități și salvări. Se păstrează cele opt campanii și cele două continente. În War Table se pot alege cinci culturi suplimentare, inclusiv curtea pădurii, orcii și dragonii. Aceste culturi modifică regatul ales și nu au campanii separate.
- Progresia include două ramuri, zece ranguri F–EX și o cale ascunsă condiționată de altar și reputație. Un altar permite EX. Echipamentul este un set al întregului regat cu patru poziții și șapte grade.
- coalition și systems gestionează comenzile AI, întăririle, bugetele, retragerea, acordurile și raidurile. War Table oferă Skirmish, Sandbox, Survival, Endless și Custom Battle cu până la trei regate adverse pe aceeași parte. Story se deschide prin Start Game.
- terrain, sound și music gestionează desenarea, vremea, lumina, efectele și playlistul. Imaginile de teren se decodează la prima utilizare. Există un grup reutilizabil pentru efectele loviturilor. Imaginile și sunetele noi sunt generate pentru proiect.
- saves gestionează trei sloturi manuale și unul automat la fiecare 20 de secunde de simulare. Importul reface bătălia, fără a reduce numărul misiunilor încheiate. Un browser poate refuza stocarea locală. Nu este sincronizare în cloud.

## Limite cunoscute și etape următoare

1. Cele 112 combinații folosesc 14 configurații de bază și 16 câmpuri de luptă suplimentare, cu rețele de drumuri definite individual în src/chronicle.js pentru regatele 3 și 4, misiunile 3–10. Există 30 de contracte secundare. Scenariile refolosesc unele obiective și fundaluri. Dialogul are consecințe economice scurte. Nu există încă o poveste cu ramificații extinse.
2. AI conduce o coaliție împotriva jucătorului. Mai trebuie implementate războaiele între adversari, negocierea bilaterală cu contraoferte, explorarea AI sub aceeași ceață și o economie AI completă pe șase resurse. Armistițiul nu neutralizează toate efectele deja aplicate.
3. Evoluția schimbă statisticile și deblochează abilități. Mai trebuie forme desenate separat pentru fiecare treaptă, arbori individuali mai adânci, cercetări specifice fiecărui popor și un inventar cu obiecte individuale transferabile.
4. Cele cinci niveluri sunt ale așezării. Clădirile auxiliare se cumpără separat, dar nu au cinci modele individuale. Mai trebuie grafică pentru fiecare anexă, animații scheletice și cicluri de mers complete. Suprafața de apă are reflexii animate. Unele grupuri de copaci se mișcă pe Medium și peste. Adaptive music schimbă opțional muzica între luptă și explorare.
5. În versiunea 0.5 coliziunile erau aproximative la nivel de escadron. Mai trebuie ajustată navigarea de urmărire a țintelor mobile, profilată memoria la partide lungi și măsurată rata de cadre pe telefoane reale. Nu există o garanție de 60 FPS.
6. Suitele automate nu înlocuiesc parcurgerea completă a campaniilor. Rămân de verificat balansul tuturor dificultăților, compatibilitatea Safari și Firefox, fiecare combinație de comenzi și situațiile de stocare insuficientă.

## Rezultatele verificării 0.5

Ultima rulare a comenzii `python3 tests/check.py` a trecut în Chromium. Sunt 651 de aserțiuni în cele patru suite JavaScript. Nu reprezintă 651 de partide jucate.

| Suită | Aserțiuni | Acoperire |
| --- | ---: | --- |
| simulation | 41 | Traversarea râului, ceață, venituri, economie, sloturi, restaurare, moduri, ranguri, abilități, gardieni și simulare cu 300 de escadroane |
| regions | 576 | 8 regate × 14 misiuni, rute finite între noduri, puncte de pornire, recrutare, ordine AI, vrăji |
| roundtrip | 22 | Restaurare pentru 14 poziții în campanie, 5 culturi suplimentare, victorie, înfrângere și 30 de contracte distincte |
| advanced | 12 | Coaliție cu 3 adversari, bugete, import respins, cercetare, dificultăți și victorie simulată după 8 valuri |

Playwright a verificat în plus deschiderea filelor Council, trecerea dintre War Table și campanie, exportul cu descărcare și reimportul fișierului. Nu s-au observat erori JavaScript sau mesaje de eroare în consolă pe rutele testate la 1440 × 900 și 390 × 844 cu atingere emulată. Testul de 300 de escadroane a verificat 30 de pași de simulare fără randare. Acesta nu măsoară FPS. În cursul dezvoltării a fost verificată separat reluarea progresului din versiunea anterioară cu șase misiuni terminate.

## 0.15.2
New squads start inside the recruiting site and keep their own banner. Regular sizes are 9, 9, 7, 6, 7, 5, 3. Realm sizes are 9, 7, 6. Existing saves retain their soldiers. Per-soldier prices stay fixed. Production and AI budget growth scale by 0.85. Scenario rewards and starting stock are unchanged. Run tests/recruitment.js in a loaded game page after preloading terrain textures.

## 0.15.4
Terrain now has a per-biome base fill before image decode. The cached layer is replaced only after composition and decoration. Asset completion refreshes paused maps. Run python3 tests/map-loading.py with Chromium and Playwright to check delayed and failed texture requests, pause and level changes.

## 0.16.0
Two-resource economy. Version 7 saves store [coins, mana]. Save imports from versions 5 and 6 retain balances at indices 0 and 3. Removed resources are retired without conversion. Each operational mage settlement or magic tower adds 1 mana/s after multipliers. Markets produce both currencies, mines produce coins and sawmills discount recruitment. Escape opens Settings, where Journal, Map and Restart are available. Run python3 tests/royal.py to check navigation, balances, migration and the tower bonus.

## 0.17.0
Settlement footings now blend with local soil. Road layers use one compound path. Movement and previews use an eight-neighbor grid with road discounts and blocked river cells. Run ALL=1 node tests/roads.cjs to inspect all 112 layouts.

Campaign victory requires every site, including neutral villages and mage towers. Captured sites count immediately during reconstruction. Three stars up to 180 seconds plus 20 seconds per site beyond five, two stars for another 120 seconds, one thereafter. Defeating remaining troops is optional. Survival and Endless retain their wave rules.

The campaign Journal shows the best time and stars. Battle management moved to Settings → Manage. Battle snapshots are no longer saved automatically. Legacy saves are still readable. Run python3 tests/conquest.py with Playwright and Chromium.

Castles have three plots, villages and mage towers two. Use the + signs or Build. A House costs 60 coins and adds one squad to the four starting slots. Losing capacity never deletes existing soldiers. Mint and Sanctum stack. Test with python3 tests/plots.py. The built-in plot layout checks in tests/roads.cjs reject missing slots, blocked river cells and overlapping centers.

## 0.18.0
Click an operational friendly settlement to open its local shop. Realm, Recruit and Build reuse the dock actions. Mage towers offer magic recruits and construction. Click × to restore the dock. Campaign sites without an explicit starting owner belong to the defending nation. Other modes retain neutral sites. Friendly strikes, sieges and residual friendly siege damage are ignored. Run python3 tests/market.py in Chromium to exercise the three site types and friendly damage guards.

## 0.19.0
The permanent recruitment dock is retired. Click a settlement for its shop and garrison, or + for Build. Minimap toggles the radar and zoom controls. Escape → Back to Map returns to the current campaign chapter. Back to Main Menu ends the battle in any mode. Construction effects and menu transitions respect reduced motion. Run tests/navigation19.py, tests/plots.py and tests/market.py with Chromium and Playwright.

## 0.20.0
Settlement entrances now share the road palette, with tapered approaches, staggered paving and clear verges. Friendly plots use dirt paths on the same riverbank and a biome-tinted construction sprite. Empty and built lots keep the same hit area. Ground is cached until ownership, architecture or assets change. Check with python3 tests/plots.py and python3 tests/yards.py.

## 0.21.0
All eight biomes now clear baked background scenery beneath settlement and plot footprints before painting roads. Cached terrain, projected roof shadows, broken paving and foreground stonework share the local palette. Playable rivers and collision geometry are unchanged. Run python3 tests/biomes.py for 3× campaign screenshots and python3 tests/yards.py for a tower ownership change.

## 0.22.0
Enemy kingdoms build on the same limited plots and use the same price table, site income and four-squad base capacity as the player. A House costs 60 coins and grants one slot. Surviving squads retain their slot until their last soldier dies. The commander reserves room for housing and can purchase production, recruitment discounts and fortification. Custom command keeps track their own budgets and limits. Empty enemy worksites have no + and cannot be purchased. Scripted wave modes still fund waves separately and respect the recruitment cap. Run python3 tests/rivals.py and python3 tests/plots.py.

## 0.23.0 — Banners and formations

Select a squad or box-select several, then click the level button to cycle Ranks, Shield wall, Wedge and Volley. The order marker is red for attacks. Use Esc → Manage → Field Guide for the symbols and counters. Red tabs mark hostile squads. The ring still represents living soldiers, and small gold notches indicate veteran levels. XP is individual and lasts for the battle. The displayed level belongs to the selected soldier. XP thresholds are 12, 20 and 28. Each promotion grants 2 HP and 8% attack.

The 24 national troops retain their existing art. The new hosts.webp atlas supplies 56 specialist illustrations. Class symbols denote battlefield roles, including wolves as cavalry and dragons as siege. Canvas animation combines the existing portraits with procedural movement and weapon poses. There are no separate skeletal rigs. Fort pennants and water follow the world clock. In large battles the battlefield canvas switches to 1280×664 above 175 field units at zoom below 1.6 except on Ultra. Below 136 field units or at closer zoom it returns to 1920×996. Unit counts remain exact.

Spring weakens ranged hits, summer favors cavalry, autumn favors cover and winter slows movement. Each season lasts 90 seconds. Research offers two national specialties with two levels each. The second requires one general research level and improves veterans. A first capture per side and site rewards nearby troops. Orders grant a one-time field reward or a journal check at victory. Envoys, alliances, promotion to commander and timed combat events are retired. Existing construction, coins, mana and housing remain. First Story mission AI planning starts after 32 seconds at normal difficulty.

Verification scripts: tests/hosts.py (rendering, live attack and stress), tests/doctrine.py (menus, persistence and formations), tests/conquest.py, tests/rivals.py and node tests/roads.cjs. Combat fixture isolates the initial siege from AI reinforcement. The separate live raid exercises strategy. The synthetic timing includes tick and draw calls, not display refresh or end-to-end frame rate. Full manual playthroughs of all missions, hardware-specific frame rates and all matchup combinations are unverified.

## 0.24.0 — Tutorial
Choose Tutorial under Start Game. The English lesson uses the live battle simulation with a passive opponent. Follow the gold prompts to build a House, recruit nine Swordsmen, select the squad, change formation and take Frostford. Wait for the garrison to restore the village. Exit returns home and Esc → Restart resets the exercise. Campaign stars and unlocks are independent of training.

Run npm test and python3 tests/training.py (Python Playwright and /usr/bin/chromium). Set WIDTH=390 HEIGHT=844 to check portrait layout. The browser test accelerates the siege through simulation ticks.

## 0.24.1 — Breach combat and ranged support
Units contesting ruins close on enemy occupiers and retain their siege orders. Ranged squads use a deeper marching rank on open ground, fire from the approach and step back when screened by friendly melee fighters. They advance to occupy breached sites. A great helm distinguishes Kingdom Knights from Swordsmen without changing combat classes.

Run python3 tests/breach.py to check both sides attacking at three kinds of ruins, capture, badge separation, firing distance, screened movement and mixed marching ranks. The scenarios use the tutorial map in Chromium.

## 0.24.2 — Garrison recovery and balance
Both sides earn 12% less recurring coin income. Mana is unchanged. National scout, ranged and heavy companies field 9, 5 and 5 troops for 81, 90 and 125 coins before discounts. Generic archers also field five.

An operational friendly garrison restores 2% max HP per second (3.5% with the healing upgrade). Every 12 continuous seconds with all survivors stationed together, a damaged squad recovers one rookie for free until it reaches its original size. Sorties and repairs interrupt this timer. No new squads are generated. Run python3 tests/garrison.py for player and AI checks.

## 0.24.3 — Roadside woods
A luminance detail pass runs once per terrain rebuild, before the roads and scenery. Existing texture sizes are unchanged. Roadside clusters, smaller outlying trees and understory are baked into the terrain. Tree locations persist across captures while their species follow the current owners. Rocks avoid tree bases and road shoulders. The existing forest bonuses use the updated tree locations.

Run python3 tests/woodland.py to check the opening battlefield of each nation for roadside woods, road and plot clearance, and stable positions across captures. Also run tests/map-loading.py and tests/training.py.

## 0.25.0 — Settlement economy and combat motion
Base rates per game second (coins / mana) are castle 3/1, village 2/0, tower 1/2. Mint adds 2 coins, Sanctum 2 mana and Market 1 of each before upgrades. Recurring income replaces the hidden weather multiplier and periodic 24-resource payout. Campaign opponents start with 100 coins. Squad prices include the entire squad before discounts. National squads cost 100/120/180. Specialist squads cost 100/100/180/180/120/200/300 in roster order. Plots cost 100 coins except Market (150). Fortify costs 350 through either menu. These are tuning choices based on the provided screenshot, not a verified external price list.

Movement uses accepted distance after collision resolution. Attack preparation reads the existing cooldown, with directional lunges, bow release, arrows following a ballistic arc, staff movement and hit recoil. Damage timing is unchanged. Check tests/economy_motion.py, tests/plots.py, tests/rivals.py, tests/garrison.py, tests/training.py, tests/breach.py and tests/royal.py with Python Playwright and Chromium.

## 0.25.1 — Combat visibility
Field badges prefer free space above the melee. The 3× zoom test in tests/economy_motion.py checks ten adjacent squads. In dense battles badges fall back to a free badge slot if all nearby positions are occupied.

## 0.26.0 — Campaigns, roads and mobile
Each nation has two chapters of twelve missions. Each finale is central. The first flag starts in home territory. Campaign saves keep ordinal progress, best ratings, purchases and unlocks. The second map opens after twelve wins. Older Market and Sawmill plots become Mines. House, Mine and Sanctum are the only plot choices. City still offers settlement improvements.

Settlement orders from garrisons use the reduced road graph. Field orders still allow free movement. A company slows for its rear ranks, compresses at bridges and temporarily accelerates stragglers. Tap to order, pinch to zoom, hold for 360 ms and drag to select. Shorter HUD labels put season and star thresholds in the clock tooltip and Orders.

Run node build/mobile.cjs after changing client files. Commit the generated sw.js for Pages on main. The mobile-dist directory is a standalone alternative for the Mobile game workflow. Install from Safari Share → Add to Home Screen or Chrome Install app. Open the installed app online until Offline ready. Saves are local to the device and browser profile. Close all game windows and reopen to activate a downloaded update.

Verification: ALL=1 node tests/roads.cjs checks the graph and a 16-soldier crossing on each of 192 layouts. Python Playwright tests/campaign24.py opens every mission and simulates sequential victories. tests/mobile_offline.py checks a local offline reload, touch gestures and construction. Physical iOS and Android devices and full-length balance playthroughs are unverified.

## 0.27.0 — Marching columns

- Road generation adds at most one useful shortcut on smaller maps and two from ten settlements up. Castles have at most two approaches. Orders join the road graph near the unit. File offsets follow arc length through bends. Field orders, collision avoidance and combat can leave the road.
- Movement uses accepted displacement with smoothing and axis hysteresis. Attack direction takes priority. Front and rear views are class-based canvas drawings shared across some skins. Side views retain the illustrated atlas.
- Gate placement defers reserve searches. Offscreen troops remain simulated but skip depth sorting. The mobile cache has been regenerated.
- Run ALL=1 node tests/roads.cjs for 192 layouts and one sixteen-soldier crossing per map. Observed 3072 arrivals and 232 of 49420 mid-route samples outside the lane. This is a sampled test, not exhaustive route coverage.
- Run python3 tests/directions.py for Chromium movement, facing, target changes and an atlas proof. Run tests/breach.py and tests/training.py for combat and the tutorial.

## 0.27.1 — Campaign fronts

Each chapter uses eleven consecutive trail segments for twelve flags, ending at the centre. Story battles partition sites by their position relative to the two starting keeps before generating roads. Each side has connected internal roads and one or two routes across the front. Saved owners remain unchanged on import. The roads test checks connected territories and the campaign test checks flag sequence and trail count.

## 0.28.0 — Frontline and siege balance

Raid targets use the first hostile site along each road. Retreats prefer the closest operational refuge. Difficulty now scales damage half as sharply, with a 30-second minimum between scheduled campaign raids. Emergency defence uses a separate response. Unit prices and production are unchanged.

At sustained pressure, villages fall in 4.5 seconds, towers in 5.5 and keeps in 7 before bonuses. Occupation still takes 2.5 uncontested seconds. The objective ring shows remaining walls, occupation or repair. Approach paving is baked into the terrain. Use python3 tests/fronts.py to check full-range attacks, breach timing and raid routes.

## 0.29.0 — Garrison response and faction buildings

Guards respond out to the ranged attacker's actual reach and deploy toward the threat. Melee fighters close to contact before hitting units. Survivors return to their post. Damaged occupied sites mend when safe, using a full health bar duration of 14 seconds for villages, 16 for towers and 20 for castles before bonuses. A breached site still uses the separate occupation and rebuilding phases.

The realm-plots sprite atlas provides 24 faction-specific structures for the map and build cards. Run tests/realm_plots.py and tests/clash.py with Python and Playwright Chromium for art, garrison, contact and repair regression checks.

Recruitment keeps the active market open without assigning orders or selecting the new squad. Tutorial prompts still close the market. The walking atlases contain front, back and profile illustrations for the 24 national classes and seven creature types. Left uses a mirrored right profile. Creature specialists share species art with a faction badge. The renderer caches each direction at miniature resolution. Run tests/market.py and tests/directions.py for the updated purchase and facing checks.

## 0.30.0 — Three settlement tiers

Castles, villages and mage towers upgrade locally for 240 and 390 coins. The Realm tab offers the national elite at II and a pair of faction catapults at III for 260 coins. Training at a settlement grants +12% base attack and maximum health per additional tier, keeps the current health fraction and never stacks on repeated entry. A unit trained elsewhere keeps its highest tier. Existing levels above III are capped on import. The squad panel reports pooled health, summed attack and longest range.

Run python3 tests/tiers.py to check 24 settlement/nation combinations, locked purchases, siege damage, distinct art, the selection panel and save restoration.

## 0.30.1 — Recruitment tiers

This supersedes the training rule from 0.30.0. Only newly purchased troops receive the recruiting site's bonus, for both player and AI. Returning soldiers keep their equipment and replacement soldiers inherit the existing squad tier. Combat veterancy remains separate. Older saves retain previously granted bonuses because they lack a purchase history.

Bronze, silver and gold medallions display I, II or III. The surrounding arc shows surviving numbers. Mixed groups show their tier range. Site levels now appear once on the settlement plaque. Biome-specific riverbank textures are baked with the terrain. Run python3 tests/recruit_tiers.py for purchasing, re-entry, reinforcement, badge selection and saved tiers.

Each nation has dedicated tier III village, tower and castle art on the battlefield and in the settlement menu. Run python3 tests/high_sites.py to verify all 24 cached frames and their shadows.
