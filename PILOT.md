# Crown of the Wilds – pilot de randare și frontiere

Branch-ul visual/river-pilot izolează modificările vizuale în misiunea 5 a Kingdom of Dawn. Filmarea compară 1765017 și 8f0b000. Comenzile, pașii de simulare și seria aleatorie sunt identice. Testul verifică pozițiile, HP și ultimul atac la fiecare cadru. Rulează python3 tests/river_pilot.py before și apoi python3 tests/river_pilot.py after cu istoricul Git disponibil local.

Branch-ul update/border-and-depth combină experimentul cu modificările de gameplay. Nu este o versiune publicată. În acest branch se aplică și următoarele modificări.

- High înlocuiește Ultra, păstrează detaliul în aglomerație și limitează lățimea pânzei la 1920 pe dispozitive tactile și 2560 pe desktop. Medium folosește 1280 sau 1440 și mai puține particule. Low folosește 800 sau 960 și omite norii, urmele, reflexiile dinamice și pânza de zoom. Limita FPS se setează separat.
- Texturile forest, ice, dunes și marsh au 1672×941. Atlasul shores are 1672×941 împărțit între patru regiuni. Zona vizibilă la zoom beneficiază de redesenarea drumurilor și malurilor, fără creșterea artificială a dimensiunii fișierelor sursă. Pe telefon, pânza suplimentară de zoom ocupă maximum aproximativ 7,3 MiB în RGBA. Aceasta nu este memoria totală a jocului.
- Misiunile 2, 5, 9, 13, 17, 20 și 23 au umbre de nori. Pauza și reducerea mișcării se aplică noilor efecte.
- Misiunile 9, 11, 14 și 17 au câte cinci așezări. La granițe sunt trei națiuni, în interior două, în misiunile centrale 12 și 24 toate opt. Regiunile de graniță sunt aproximări bazate pe poziția steagului pe hartă. Fiecare rival are venituri, moral și planificarea atacurilor separate.
- Trupele aliate din grupuri distincte se pot intersecta în marș. Asediile durează mai mult, cu timp suplimentar pentru stele. Reconstrucția încetinește sub atac. Dragonii păstrează clasa de asediu și au emblemă proprie. Specialiștii folosesc portretele naționale în mers lateral. Vederile verticale încă folosesc siluete comune pentru unele clase.

## Măsurători

python3 tests/graphics.py folosește Chromium în mediul cloud, 27 de soldați, o stare fixată după 60 de pași și 24 de intervale măsurate după încălzire. Sunt măsurători scurte de randare, fără simulare activă. Nu prezic FPS pe hardware Windows, Android sau iOS.

| Profil | Mobil 1× | Mobil 3× | Desktop 1× | Desktop 3× |
| --- | ---: | ---: | ---: | ---: |
| High | 8,6 | 9,1 | 5,6 | 7,9 |
| Medium | 17,6 | 28,8 | 11,2 | 10,1 |
| Low | 46,4 | 40,0 | 13,0 | 14,7 |

Mobil emulat la 852×393 cu DPR 3, desktop 1440×900 la DPR 1. Capturile și filmarea sunt ale pilotului vizual anterior integrării, nu ale tuturor profilurilor.

## Verificări și limite

- node tests/frontiers.cjs verifică 192 de configurații. node tests/roads.cjs verifică geometria și marșuri pe hărți eșantionate.
- python3 tests/frontier_play.py simulează misiunile 7, 9, 11 și 12 și testează recucerirea în timpul reparațiilor. python3 tests/breach.py verifică luptele la breșă și formațiile mixte.
- Rămân de măsurat pe dispozitive reale costul schimbării zoomului și memoria în bătălii lungi. Echilibrul finalelor nu a fost verificat prin campanii complete. Prioritatea următoare este reducerea timpului de randare la High și înlocuirea atlasului shores cu surse de rezoluție mai mare.
