# PawBlock

[English](README.md) · **Polski**

🏠 Strona główna Antler & Paw Labs: https://antlerpaw.github.io/

Mała gra skyblock w przeglądarce, od Antler & Paw Labs.

Twoja własna latająca wyspa, drzewo, skała, trzy miniony, które nigdy
nie śpią, i portal do Huba. Rąb, kop, uprawiaj i walcz, żeby rosnąć
w siłę: umiejętności, kolekcje, poziomy ekwipunku, rynek monet, który
się rusza, i bank, który pilnuje twoich pieniędzy, gdy dorwie cię
zombie.

Zagraj tutaj: https://antlerpaw.github.io/skyblock/

Zbudowane na frameworku PawCraft: https://github.com/antlerpaw/pawcraft
Wspólny rdzeń mechanik w stylu Minecrafta jest vendoringowany jako
`pawcraft.js` w tym repo, bajt w bajt identyczny z kanonicznym repo
PawCraft i z Bedwars, więc gry Antler & Paw dzielą jedną implementację
ekwipunku, craftingu i item entities zamiast ją dublować.

Oryginalna gra. Gatunek skyblock zainspirował mechaniki, ale każda
nazwa, wyspa, przedmiot i tekstura są nasze. Tekstury to proceduralny
pixel art generowany w kodzie. Zero grafiki generowanej przez AI.

## Aktualności

- 2026-12-28: PawCraft 0.73.0 zwendorowane bajt w bajt
  (sha256 258bfd8c17be), skok core z ery 0.22.0 az do
  activator rail use. Testy przechodza z
  PAWCRAFT_VERSION 0.73.0. Uczciwa luka: nowe helpery
  core nie sa jeszcze wpiete w mape ani UI PawBlock,
  pelne 1:1 nie jest deklarowane.


- 2026-12-27: PawCraft 0.22.0 zwendorowane bajt w bajt,
  obszary splash i lingering w core (splashPotionEffect,
  splashPotionTargets, createLingeringCloud, tickLingeringCloud,
  advanceLingeringCloud): splash promien 4 ze spadkiem liniowym,
  trafienie bezposrednie pelne, prog 1 sekundy; chmura
  lingering promien 3 w 600 tickow, 1/4 czasu, 0,5 promienia
  za uzycie. Helpery re-eksportowane z logic.mjs i pokryte
  testami. Uczciwa luka: rzucane mikstury nie sa jeszcze
  wpiete w mape ani UI PawBlock, pelne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.21.0 zvendorowane bajt-identycznie,
  czas i paliwo stojaka alchemicznego w rdzeniu
  (createBrewingStand, tickBrewingStand, advanceBrewingStand):
  400 tickow na warzenie, do 3 butelek dzieli 1 skladnik, 20
  ladunkow paliwa z 1 proszku blaze wydawanych tylko przy
  starcie, spoczynek nic nie pali. Helpery re-eksportowane z
  logic.mjs i pokryte testami. Uczciwa luka: stojak nie jest
  jeszcze wpiety w mape ani UI PawBlock, pelne 1:1 nie jest
  deklarowane.

- 2026-12-27: PawCraft 0.17.0 zvendorowane bajt-identycznie,
  aktualizacje sąsiadów płynów: uspokojony płyn generatora
  nic nie planuje, a wykopanie bruku jest aktualizacją bloku
  (notifyFluidNeighborUpdate), która budzi wodę obok i źródło
  lawy, więc cykl startuje po wykopaniu zamiast na okresowym
  timerze. Testy 52/52. Uczciwa luka: koryto jest za krótkie
  na front wody poziomu 7, więc komórka płynącej lawy jest
  barierą w modelu płynów, a komórka powrotu jest wstawiana
  na ticku lawy, pełne 1:1 nie jest deklarowane.

- 2026-12-27: PawCraft 0.16.0 zvendorowane bajt-identycznie,
  a generator bruku jest podpięty w pętlę klatek: świat płynów
  PawCraft ticka per klatka przez advanceFluidWorld(dt) przy
  20 TPS, woda naprawdę wpływa w środkową komórkę na swoim
  zegarze 5 ticków (widoczna, można pływać), lawa wraca i bruk
  powstaje na zegarze lawy 30 ticków zamiast starego timera
  1,2 s. Testy 51/51. Uczciwa luka: koryto jest za krótkie na
  front wody poziomu 7, więc komórka płynącej lawy jest
  barierą w modelu płynów, a komórka powrotu jest wstawiana
  na ticku lawy, pełne 1:1 nie jest deklarowane.

- 2026-12-27: licznik fps w HUD obok HP (okno 500 ms), a panel celów
  PAWBLOCK jest węższy i niższy na niskich ekranach landscape, żeby
  napisy w świecie, np. generatora cobble, mniej chowały się pod
  nim. Dowód screenshot 740x360, testy 49/49. Uczciwy brak: napis
  generatora dalej może wejść pod panel zależnie od kąta kamery.

- 2026-12-27: PawCraft 0.10.1 zvendorowane bajt-identycznie, plus
  clamp dt klatki: stary timestamp requestAnimationFrame po wolnym
  ładowaniu robił dt ujemne i upuszczał gracza pod wyspę na śmierć
  w pustce, teraz naprawione w rdzeniu i tutaj. Nowy hak dowodowy
  ?shot&swim stawia gracza w wodzie generatora w trzeciej osobie.
  HUD landscape na telefonie: panel celów nie nachodzi już na
  przyciski dotykowe, maskotka chowa się na niskich ekranach, żeby
  sterowanie było czyste. Testy 48/48.

- 2026-12-27: PawCraft 0.10.0 zvendorowane bajt-identycznie, ruch
  i generator bruku. Pętla gry woła teraz PawCraft tickMovement:
  Ctrl albo pełny joystick to sprint z prędkością z wiki, Shift to
  sneak z niższą wysokością oczu i strażnikiem krawędzi, pływanie
  w wodzie, obrażenia od upadku z wierzchołka, step assist na
  półki jednoblokowe, przyciski dotykowe SNEAK i SPRINT. Prywatna
  wyspa ma działający generator bruku na zachód od spawnu: źródło
  lawy i płynąca lawa spotykają płynącą wodę, rdzeniowe
  tickFluidInteractions formuje bruk, wykop go, a lawa wraca
  i formuje więcej. Woda na źródle lawy robi obsydian, a lawa
  z góry na wodę robi kamień w zasadach rdzenia i testach. Lawa
  parzy, koniec wodny pływa. Testy 48/48. Uczciwe luki: kanały
  generatora są stałe, symulacji swobodnego przepływu płynów
  w świecie jeszcze nie ma, pełne 1:1 nie jest deklarowane.
- 2026-12-27: ikony narzędzi, zbroi i jedzenia to wspólne ręcznie
  rysowane sprite'y pikselowe 16x16 PawCraft 0.8.0 z vendoringowanego
  `pawcraft-ui.js`, bajt-identyczne w PawCraft, Bedwars i Skyblock.
  Bloki i surowce zachowują lokalne sprite'y.
- 2026-12-27: ręcznie rysowane ikony pikselowe 16x16 dla każdego
  bloku i przedmiotu (wszystkie 45), własna grafika PawBlock bez
  tekstur Mojanga i bez emoji jako grafiki przedmiotów. Każdy
  kształt to dosłowna mapa pikseli 16x16 w kodzie, materiały ją
  przekolorowują (drewno, kamień, żelazo, liść, złota łapa), a ikony
  pokazują się w ekwipunku, hotbarze, skrzyni, piecu, kursorze,
  książce receptur, kartach sprzętu sklepu Merchanta, rynku,
  kolekcjach, minionach i dropach w świecie. Martwe pola ikon emoji
  usunięte z definicji przedmiotów, testy przypinają pełne pokrycie
  45 przedmiotów. Ten sam wycinek roju: pule wytrzymałości Minecraft
  Java, zużycie, łamanie, pasek slotu od zielonego do czerwonego
  i tooltip statystyk. Testy 45/45.
- 2026-12-27: ikony pikselowe ekwipunku i poprawki sterowania. Ikony
  przedmiotów w ekwipunku, hotbarze, skrzyni, kursorze i dropach to
  teraz ręcznie rysowane sprite'y pikselowe 16x16 rysowane w kodzie,
  bez realistycznej grafiki emoji. Kopanie i stawianie działają bez
  pointer locka (klik nie jest już zjadany przez prośbę o lock,
  środkowe przeciągnięcie rozgląda), górne przyciski nie nachodzą
  już na sloty hotbara 8 i 9, podpowiedź przewodnika dotykowego mówi
  USE jak przycisk, a trzymana kłoda albo deska renderuje się jako
  brązowy sześcian, nie cienka różowa płyta. Testy 41/41 na tym kroku.

- 2026-12-27: animacja niszczenia bloku, jak w Minecrafcie.
  Trzymanie ataku kopie teraz w czasie zamiast niszczyć od razu:
  etapy pęknięć 0 do 9 rozchodzą się po bloku, cząstki kopania
  lecą, dźwięk kopania tyka przy każdym zamachu, a blok wybucha
  w cząstki, gdy pęka. Czas kopania podąża za twardością z wiki
  i prędkością narzędzia (kłoda 3 s ręką, bruk 10 s ręką i 1,5 s
  drewnianym kilofem, pszenica i pochodnie od razu). Działa dla
  węzłów surowców i postawionych bloków, trzymanie myszy i dotyku.
  Testy 37/37.

- 2026-12-26: PawCraft 0.6.0, wycinek NPC villagerów, vendor bajt
  w bajt. Guide Pawa (farmer), Merchant (rzeźnik), Banker
  (bibliotekarz) i Market Broker (kartograf) mają teraz profesje
  i wygląd villagerów PawCraft: wielki nos, jedna brew, szata,
  skrzyżowane ręce, odznaka poziomu. Ceny w monetach zostają
  skyblockowe, handel szmaragdami to opt-in rdzenia. Testy zielone,
  uczciwe braki na checkliście PawCraft. Pełne 1:1 jeszcze nie jest
  deklarowane.

- 2026-12-26: PawCraft 0.5.0 vendoringowany bajt w bajt. Rdzeń
  survival: prędkości ruchu jak w Javie, obrażenia od upadku,
  wytrzymałość, tarcza, głód, nasycenie, wyczerpanie, krzywa XP,
  zbroja, efekty, warzenie, handel, cykl dnia, płyny, ogień, TNT
  i silnik redstone'a z zanikiem pyłu, repeaterami, komparatorami,
  pochodniami, tłokami, obserwatorami i hopperami. HUD z sercami,
  pałkami głodu, zbroją, bąbelkami, paskiem XP i celownikiem.
  Uwaga skyblockowa: głód i XP w Hypixel Skyblock są customowe,
  więc waniliowy rdzeń głodu i XP to opt-in per tryb wyspy, nie
  wymuszony na zapisach.

- 2026-12-26: synchronizacja PawCraft 0.3.0 (DAO #431). Vendoringowany
  rdzeń niesie teraz wspólną fizykę, voxel raycast, stawianie
  i helpery kopania, bajt w bajt jak kanoniczny PawCraft i Bedwars.
  Trafienia środkiem ekranu w Skyblock używają wspólnej stałej
  zasięgu 4.5 bloku, a stawianie odmawia komórek przecinających
  wspólne AABB gracza 0.6x1.8. Uczciwe limity: ruch, punkty życia
  węzłów i kolizje wyspy są nadal lokalne dla gry, pełny ruch 1:1
  jeszcze nie jest skończony.

- 2026-12-25: synchronizacja PawCraft 0.2.1. Wydawanie tylko
  z magazynu, sprawdzanie stacków zależne od poziomu, shift-klik
  zakładania zbroi z zamianą, walidacja slotów zbroi w rdzeniu
  i shift-craft aż do wyczerpania składników albo miejsca, jak
  w Javie.

- 2026-12-25: wycinek zasad skyblock. Śmierć zachowuje cały
  ekwipunek, zbroję i offhand, po skyblockowemu: tracisz tylko 10%
  monet z sakiewki, a monety w banku są bezpieczne. Zbroja to pełne
  zestawy 4 części (Leaf, Stone i Iron: hełm, napierśnik, nogawice,
  buty) z klasycznymi kształtami craftingu z pszenicy, cobble'a
  i sztabek żelaza, a obrona sumuje się ze wszystkich noszonych
  części (5, 12 i 23 za pełny zestaw). Merchant sprzedaje pełny
  zestaw i daje tylko brakujące części. Poziomy kolekcji odblokowują
  receptury: kamienny kilof i piec na Cobblestone I, zestaw Stone
  na Cobblestone II, żelazny sprzęt na Raw Iron I, zestaw Iron
  na Raw Iron II, plus pochodnia, chleb, łuk, tarcza, skrzynia,
  tabliczka, mączka kostna i zestaw Leaf z własnych kolekcji.
  Zablokowane receptury zostają w książce receptur wyszarzone
  z kłódką i wymaganiem i nie craftują się przed odblokowaniem.
  Podstawy jak deski, patyki, stół i drewniany sprzęt nigdy się
  nie blokują. Fortune jest osobne per umiejętność: kopanie,
  uprawa, zbieractwo i walka podnoszą tylko własną szansę na
  dodatkowe dropy.


Stare zapisy zachowują napierśniki, które są teraz slotem klatki
każdego zestawu.

- 2026-12-25: audyt craftingu według Minecraft Wiki i piec. Raw Iron
  przetapia się teraz na Iron Ingots w craftowanym piecu (pierścień
  z 8 cobblestone, 10 sekund na przedmiot, węgiel pali się na 8),
  a żelazne narzędzia potrzebują sztabek jak w Minecrafcie. Nowe
  receptury z wiki: skrzynia, chleb, mączka kostna, łuk, tarcza,
  tabliczka, drewniane/kamienne/żelazne miecze i siekiery, kamienne
  i żelazne napierśniki. Ekwipunek używa układu Java z podglądem
  gracza, książką receptur z wyszukiwaniem i duchami wzorów,
  rozkładaniem przeciąganiem, F zamienia ręce (prawy klik teraz
  rozmawia i używa rzeczy), klawiszami liczb i Q przy najechaniu,
  fioletowym tooltipem i cichym craftingiem. Zbroja to tylko
  napierśnik i nie stackuje się już cztery razy, podwójny klik
  zbiera, śmierć upuszcza też siatkę craftingu i kursor, a oba
  przeżywają odświeżenie. PawCraft 0.2.1 vendoringowany.

- 2026-12-25: wybór maskotki. Stuknij SKIN, żeby wybrać oryginalną
  chibi maskotkę w stylu Live2D (Oguri, Pai, Lumina, Tao, Raidenka,
  Gany, Amiya, Arona, Klee albo żadna), rysowaną w kodzie z kiwaniem
  i mruganiem, bez kopiowanych modeli gacha i bez grafiki AI. Wybór
  zapisuje się w przeglądarce.

- 2026-12-25: ekwipunek jak w Minecrafcie, 1:1. Koniec presetowych
  przedmiotów hotbara: zaczynasz z pustymi rękami jak w survivalu
  Minecrafta i rąbiesz pierwsze drzewo pięścią. Prawdziwy ekwipunek:
  9 slotów hotbara, 27 głównych, 4 zbroi i offhand. Większość
  przedmiotów stackuje się do 64, narzędzia i zbroja się nie
  stackują. E otwiera ekwipunek z craftingiem 2x2, postawiony stół
  craftingu otwiera 3x3. Craftuj deski, patyki, stół craftingu,
  pochodnie oraz drewniane, kamienne i żelazne kilofy. Lewy klik
  przenosi całe stacki, prawy dzieli na pół albo stawia jeden,
  shift-klik przenosi między hotbarem a głównym, podwójny klik
  zbiera, klik poza upuszcza trzymany stack, Q upuszcza jeden
  przedmiot, Ctrl+Q cały stack. Zbiory, loot i zniszczone bloki
  upuszczają item entities w świecie, które się łączą, znikają po
  5 minutach i zbiera się je przechodząc po nich. Śmierć upuszcza
  cały ekwipunek. Wybrany slot hotbara to twoja ręka: decyduje
  o sile niszczenia, obrażeniach i stawianym bloku. Zbudowane na
  frameworku PawCraft, patrz wyżej.

- 2026-12-25: MVP PawBlock jest live. Prywatna wyspa z celami
  tutoriala, Hub z Merchantem, Bankerem i Market Brokerem oraz
  wyspy Farm, Forest i Mine. Cztery umiejętności (Mining, Farming,
  Foraging, Combat) z poziomami XP, kolekcje z poziomami, trzy
  miniony (cobble, drewno, pszenica) produkujące online i offline
  z limitem magazynu, monety, sprzedaż NPC, ruchomy rynek, depozyty
  bankowe, progresja narzędzi i zbroi, budowanie na wyspie, zombie
  i pająki, lokalny zapis z kodami eksportu i importu, sterowanie
  pointer lock na desktopie i dotykowe landscape na telefonie.

## Jak grać

1. Zrąb 3 Oak Logs z drzewa na wyspie, potem wykop 3 Cobblestone
   ze skały. Panel po prawej zawsze pokazuje cele.
2. Przejdź przez fioletowy portal do Huba. Rozmawiaj z Merchantem,
   żeby sprzedawać, z Bankerem, żeby wpłacać monety, i z Market
   Brokerem, żeby handlować po ruchomych cenach. Portale w Hubie
   prowadzą na wyspy Farm, Forest i Mine.
3. Zbieraj pszenicę na Farm, rąb drzewa w Forest (uważaj na pająki)
   i kop cobble, węgiel i żelazo w Mine (uważaj na zombie). Węgiel
   wymaga drewnianych narzędzi, żelazo kamiennych albo lepszych.
4. Trzy miniony na prywatnej wyspie produkują cobble, drewno
   i pszenicę do własnego magazynu, też gdy cię nie ma. Magazyn ma
   limit, więc zbieraj często i ulepszaj je dla szybkości i miejsca.
5. Wydawaj monety i surowce na lepsze narzędzia i zbroję
   u Merchanta. Kupiony sprzęt to prawdziwy przedmiot: narzędzia
   trafiają do ekwipunku i działają tylko wybrane w hotbarze,
   zestawy zbroi zakładają brakujące części do slotów hełmu,
   napierśnika, nogawek i butów, a obrona sumuje się ze wszystkich
   noszonych części. Umiejętności rosną podczas gry i dają stałe
   bonusy, w tym osobne fortune per umiejętność. Kolekcje liczą to,
   co zbierasz sam, nie to, co kupujesz, a poziomy kolekcji
   odblokowują receptury (lista w zakładce Skills).
6. Buduj na wyspie: wybierz blok w hotbarze (ziemia, deski, cobble,
   kłody, stoły craftingu, pochodnie) i postaw go. Zniszczenie
   postawionego bloku upuszcza go z powrotem jako przedmiot.

### Ekwipunek i crafting, jak w Minecrafcie

Rozpalony piec zużywa rozpoczęte paliwo także po wyczerpaniu wsadu lub
zapełnieniu wyjścia. Kolejnej porcji paliwa użyje dopiero, gdy może przetapiać.

- 9 slotów hotbara, 27 głównych, 4 zbroi, 1 offhand. Puste sloty
  są naprawdę puste, a liczba pokazuje się tylko powyżej 1.
- Większość przedmiotów stackuje się do 64. Perły Endera, jajka,
  śnieżki i tabliczki do 16. Narzędzia i zbroja do 1.
- Narzędzia, broń, zbroja, łuk i tarcza zużywają się pulami
  wytrzymałości Minecraft Java (drewno 59, kamień 131, żelazo 250,
  Złota Łapa 32, łuk 384, tarcza 336). Łamanie twardych bloków,
  bicie mobów i przyjmowanie ciosów w zbroi zużywają sprzęt; przy
  zerze pęka. Slot pokazuje klasyczny pasek wytrzymałości od
  zielonego do czerwonego pod ikoną po uszkodzeniu, liczba stacka
  siedzi w prawym dolnym rogu, a fioletowy tooltip pokazuje
  obrażenia ataku, siłę niszczenia, obronę, dokładną wytrzymałość
  i id przedmiotu. Zużycie przeżywa zapisy, skrzynie, kursor
  i upuszczanie przedmiotu w świecie.
- Lewy klik podnosi i odkłada całe stacki oraz zamienia różne
  przedmioty. Prawy klik podnosi połowę stacka (nieparzyste
  zostawiają mniejszą połowę) albo stawia jeden przedmiot.
  Shift-klik przenosi stack między hotbarem a głównym ekwipunkiem
  albo zakłada zbroję. Podwójny klik zbiera każdy stack przedmiotu
  na kursor. Klik poza ekwipunkiem upuszcza trzymany stack. Na
  telefonach przełącznik Split działa jak prawy klik.
- E otwiera ekwipunek z siatką craftingu 2x2. Postawiony stół
  craftingu otwiera 3x3 (prawy klik na niego albo F obok).
  Receptury kształtowe mogą ślizgać się po siatce i lustrzanie się
  odbijać. Receptury: 1 kłoda = 4 deski, 2 deski pionowo = 4 patyki,
  4 deski = stół craftingu, węgiel nad patykiem = 4 pochodnie,
  3 deski/cobble/żelazo na górze i 2 patyki w środku = kilof.
  Zestawy zbroi używają klasycznych kształtów (hełm, napierśnik,
  nogawice, buty) z pszenicy, cobble'a albo sztabek żelaza. Część
  receptur jest zablokowana do odblokowania poziomem kolekcji:
  książka receptur pokazuje je wyszarzone z kłódką i wymaganiem.
  Shift-klik wyniku craftuje wielokrotnie. Zamknięcie ekwipunku
  zwraca przedmioty z siatki do torby, a to, co się nie mieści,
  upada pod nogi.
- Dropy to item entities: kiwają się i wirują w świecie, łączą
  z pobliskimi stackami tego samego przedmiotu, można je podnieść
  po 0.5 sekundy (2 sekundy dla wyrzuconych Q), znikają po
  5 minutach i tylko to, co się mieści, trafia do ekwipunku.
  Kolekcje i XP umiejętności liczą się przy podniesieniu, nie przy
  zbiorze.
- Stare zapisy migrują automatycznie: ekwipunki oparte na liczbach
  stają się prawdziwymi stackami, a stare poziomy narzędzi i zbroi
  prawdziwymi przedmiotami.

Mechaniki podążają za publicznymi opisami wiki:
[Stack](https://minecraft.fandom.com/wiki/Stack),
[Crafting Table](https://minecraft.fandom.com/wiki/Crafting_Table)
i [Item (entity)](https://minecraft.fandom.com/wiki/Item_(entity)).

Śmierć zachowuje cały ekwipunek, zbroję i offhand, po
skyblockowemu. Odradzasz się na wyspie i tracisz tylko 10% monet
z sakiewki. Monety w banku są zawsze bezpieczne, więc wpłać przed
wyprawą do kopalni.

### Sterowanie

Desktop:

- Kliknij grę, żeby złapać mysz, mysz rozgląda, WASD porusza
- Lewy klik: niszcz, zbieraj, atakuj, rozmawiaj, odbieraj
- Prawy klik: postaw wybrany blok albo użyj stołu craftingu
- Spacja: skok, Ctrl: sprint, Shift: sneak ze strażnikiem krawędzi
- E: ekwipunek i crafting 2x2, F: rozmawiaj, odbieraj albo używaj
- Q: upuść jeden przedmiot, Ctrl+Q: upuść cały wybrany stack
- 1 do 9 i kółko myszy: wybór slotu hotbara
- F5 albo V: kamera pierwszo/trzecioosobowa, Esc: zamknij albo
  zwolnij kursor

Telefon (tylko landscape, portrait pokazuje ekran obracania):

- Lewy joystick porusza, przeciąganie prawej strony rozgląda
- Przyciski HIT, JUMP, USE i PLACE, stuknij hotbar, żeby wybrać
- Przycisk ekwipunku otwiera ekwipunek Minecrafta; przełącznik
  Split działa jak prawy klik przy dzieleniu stacków i stawianiu
  pojedynczych przedmiotów

## Uczciwe limity

- To statyczna gra webowa. Nie ma serwera, konta ani wspólnej
  ekonomii. Zapis żyje w localStorage przeglądarki, a offline'owy
  postęp minionów liczy się z prawdziwego czasu po powrocie, jak
  w grze idle. Ceny rynkowe to deterministyczna funkcja zegara,
  więc ruszają się dla wszystkich bez serwera, ale nie ma
  prawdziwego handlu między graczami.
- Lokalny zapis można edytować. Kody eksportu służą przenoszeniu
  wyspy między własnymi urządzeniami, nie dowodzeniu czegokolwiek.
  To przytulna gra o wyspie, nie skarbiec bankowy.
- Nie ma jeszcze multiplayera. Wspólne odwiedziny wysp, questy
  slayera, lochy, pety i więcej wysp są na roadmapie, gdy to MVP
  udowodni, że jest fajne.
- Budowanie jest proste: bloki stackują się na wyspie i możesz
  wchodzić na jednoblokowe stopnie, ale nie ma pełnej fizyki voxeli
  ani redstone'a.

## Development

Statyczna strona, bez kroku budowania. `index.html` to gra (three.js
jest vendoringowane w `vendor/`), `pawcraft.js` to vendoringowany
rdzeń frameworka PawCraft (kanoniczne repo: antlerpaw/pawcraft,
trzymaj bajt-identyczne, sprawdzaj przez
`node ../pawcraft/tools/check-vendored.mjs`), `logic.mjs` to logika
PawBlock na nim (przedmioty i ceny, umiejętności, miniony, rynek,
bank, zapisy, cele), a `tests/logic.test.mjs` pokrywa oba:

```
node --test tests/logic.test.mjs
python3 -m http.server 8000
```

Branche: `main` to to, co serwuje GitHub Pages, `alpha` to ta sama
gra przed następnym wydaniem, gdy playtestujemy.

Zrobione przez Antler & Paw Labs. Ręcznie budowane, zero grafiki AI.

Kontakt: pedalator@muse.ai
