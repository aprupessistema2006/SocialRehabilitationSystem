# Sociālās rehabilitācijas nodarbību uzskaites sistēma

**Dokumentācijas līmenis:** konceptuāls arhitektūras pārskats. Dokuments raksturo
sistēmas mērķi, uzbūvi, datu modeli, galvenos procesus un drošības principus
tādā līmenī, kas ir droši nododams trešajām pusēm (auditoriem, vadībai,
sadarbības partneriem). Tas nesatur pirmkodu, iekšējos datu pārsūtīšanas
punktus, konfigurācijas vērtības vai citus ekspluatējamus tehniskus parametrus.

---

## 1. Sistēmas kopsavilkums un domēna konteksts

### 1.1. Misija un risināmā problēma

Sistēma nodrošina sociālās rehabilitācijas pakalpojumu **nodarbību uzskaiti,
dokumentēšanu un pārskatu veidošanu** nelielai speciālistu komandai. Tās
devums domeinā ir aizstāt papīra vai izkliedētu elektronisku pierakstu praksi
ar vienotu, centralizēti kontrolētu darba vidi, kurā katra nodarbība tiek
reģistrēta pēc vienādiem noteikumiem, klasificēta pēc klasifikatoru sistēmas
un ir pieejama statistikai un atskaitēm.

Sistēma risina trīs savstarpēji saistītas problēmas:

1. **Vienveidība** — katra nodarbība tiek aprakstīta pēc vienotas shēmas
   (veids, mērķis, problēma, uzdevums, norise, novērtējums), nevis brīvā tekstā.
2. **Atbildība** — katra ieraksta autors un izmaiņu vēsture ir zināma un
   atribūējama konkrētam darbiniekam.
3. **Pārskatāmība** — vadība un kontrole var apkopot darba apjomu un saturu
   pa darbiniekiem, klientiem un laika periodiem.

### 1.2. Mērķauditorija

| Lietotāju grupa | Loma sistēmā |
|---|---|
| Speciālisti | Dienas darba veikšana: nodarbību reģistrēšana, klientu datu uzturēšana |
| Kontroles personāls | Pilns satura pārraudzības apjoms bez tiesībām mainīt speciālistu ierakstus |
| Vadība | Tikai lasāma pārskatāmība visā sistēmā |
| Administrators (sistēmas īpašnieks) | Pilna administrēšana, ieskaitot lietotāju un iestatījumu pārvaldību |

### 1.3. Sistēmas robežas

**Ietilpst sistēmā:** nodarbību reģistrācija un vēsture; klientu pamatreģistrs
un profili; klasifikatoru (kaskāžu) pārvaldība; statistika un vizualizācija;
nodarbību eksportēšana uz standartizētu dokumentu veidni; lietotāju un
tiesību administrēšana; sistēmas iestatījumi; aktivitātes (darba laika)
uzskaite; drošības žurnāls.

**Neietilpst sistēmā:** medicīniskā dokumentācija un diagnozes; finanšu
uzskaite un norēķini; ārējas integrācijas ar citām informācijas sistēmām;
elektroniskā parakstīšana; saziņa ar klientiem.

### 1.4. Darbības principi

- **Minimāli dati:** sistēmā tiek glabāts tikai nodarbību uzskaitei nepieciešamais
  informācijas apjoms.
- **Serveris kā patiesības avots:** identitāte, tiesības, ierakstu autori un
  laika zīmogi tiek noteikti servera pusē, nekad neuzticoties lietotāja
  pārlūkam.
- **Noraidījums pēc noklusējuma:** nezināma vai nepilnvarota darbība tiek
  noraidīta, nevis izpildīta daļēji.
- **Proporcionāla drošība un nulles ekspluatācijas izmaksas:** risinājums
  balstīts tikai uz bezmaksas platformām un ir piemērots mazas komandas
  iekšējai lietošanai.

---

## 2. Sistēmas arhitektūra un tehnoloģiskais steks

### 2.1. Augsta līmeņa arhitektūra

Sistēma ir **klienta–servera arhitektūras** risinājums ar trim konceptuāliem
slāņiem:

1. **Saskarnes slānis** — statiska tīmekļa saskarne, kas tiek izplatīta no
   publiski pieejamas statisko failu mitināšanas vides. Saskarne pati par
   sevi neglabā nekādus lietotāju datus; tā tikai attēlo servera atbildes un
   nosūta lietotāja darbības.
2. **Servera loģikas slānis** — mākoņa skriptu vidē (īpašnieka kontā)
   izvietota aplikācijas loģika. Tā ir **vienīgais ieejas punkts** datiem:
   katrs pieprasījums pirms izpildes iziet autentifikācijas, autorizācijas un
   ievades pārbaudes centrālo secību.
3. **Datu slānis** — viena īpašnieka kontrolēta tabulu datubāze izklājlapu
   platformā ar ierobežotu piekļuvi (tikai īpašnieks). Darbinieki datubāzei
   tieši nekad nepiekļūst.

Papildus darbojas **palīgmodulis aktivitātes uzskaitei**, kas reģistrē
darbinieku darba sesiju sākumu, aktivitāti un beigas. Tas darbojas uz uzticamības
principa: aktivitātes signālus tas pieņem tikai ar servera parakstītu
apliecinājumu, tāpēc aktivitātes ierakstus nevar viltot no pārlūka.

### 2.2. Konceptuāla arhitektūras plūsma

```mermaid
flowchart LR
    U["Darbinieks<br/>(tīmekļa pārlūks)"] --> UI["Statiskā saskarne<br/>(bez datu glabāšanas)"]
    UI -->|"Šifrēts savienojums"| SRV["Servera loģika<br/>(centrālā piekļuves kontrole)"]
    SRV --> DB[("Datu krātuve<br/>(tikai īpašniekam pieejama)")]
    SRV -->|"Veidnes dokuments"| DOC["Standarta<br/>datiņu fails"]
    SRV -->|"Parakstīts apliecinājums"| ACT["Aktivitātes<br/>palīgmodulis"]
    ACT --> DB
```

### 2.3. Tehnoloģiskais steks (konceptuāli)

| Slānis | Tehnoloģija |
|---|---|
| Saskarne | HTML, CSS un JavaScript; bez ietvara (framework) — vienkārša, ātri ielādējama, bez kompilēšanas posma |
| Statiskā mitināšana | Publiska statisko failu platforma |
| Servera loģika | Mākoņa skriptu izpildes vide (bez atsevišķa servera uzturēšanas) |
| Datu glabāšana | Izklājlapu datubāze īpašnieka kontā ar ierobežotu koplietošanu |
| Datu apstrāde un vizualizācija saskarnē | Atvērtā koda bibliotēkas izklājlapu failu veidošanai un grafiku attēlošanai, ielādētas ar integritātes pārbaudes (integrity) mehānismu |

Sistēmas drošība **nav** atkarīga no saskarnes adreses slepenības — tā jebkurā
gadījumā tiek uzskatīta par publisku zināmu. Drošopio nodrošina servera puses
pārbaudes (5. sadaļa).

### 2.4. Vispārīgā datu plūsma

1. Lietotājs piesakās saskarnē ar personīgo piekļuves kodu.
2. Saskarne nosūta pieprasījumu serverim (identifikācija un darbības nodoms).
3. Serveris pārbauda identitāti, tiesības un ievades korektumu.
4. Tikai pēc veiksmīgas pārbaudes serveris nolasa vai ieraksta datus un
   attērošanai nepieciešamo rezultātu atgriež saskarnei minimālā apjomā.

---

## 3. Datu modelis un entītiju relācijas

### 3.1. Entītijas

| Entītija | Semantiskā nozīme |
|---|---|
| Darbinieks | Sistēmas lietotājs ar personīgu kontu un lomu |
| Klients | Pakalpojuma saņēmējs, kura rehabilitācijas darbs tiek uzskaitīts |
| Nodarbība | Vienota darba vienība: viena speciālista vadīta nodarbība ar klientu noteiktā datumā |
| Nodarbības veids | Nodarbību klasifikators (formas un rakstura kategorijas) |
| Mērķis | Rehabilitācijas mērķu klasifikators |
| Problēma | Adresējamās problēmas klasifikators |
| Uzdevums | Veicamo uzdevumu klasifikators | 4. kaskādes līmenis, piesaistīts Problēmai; ir ar **Loma** atribūtu (SA / SR / SD) |
| Iestatījumi | Konfigurējamie etiķešu un klasifikatoru teksti |
| Sesija | Autentifikācijas sesijas ieraksts (drošības kontrolei) |
| Audita notikums | Apend-only (append-only) drošības un darbību žurnāla ieraksts |
| Aktivitātes sesija | Darbinieka darba aktivitātes ieraksts uzskaitei |

### 3.2. Relāciju struktūra

- **Darbinieks 1 : N Nodarbība** — katru nodarbību vada un paraksta viens
  darbinieks; autors ierakstā tiek fiksēts servera pusē piesakīšanās brīdī un
  nav maināms no klienta puses.
- **Klients 1 : N Nodarbība** — klientam var būt neierobežots nodarbību skaits;
  nodarbība vienmēr attiecas uz vienu klientu.
- **Nodarbība N : 1 Nodarbības veids / Mērķis / Problēma / Uzdevums** —
  klasifikatori veido nodarbības satura taksonomiju; katra nodarbība tilpums
  tiek klasificēts ar vienu vērtību no katra klasifikatora.
- **Darbinieks 1 : N Sesija, Aktivitātes sesija, Audita notikums** — darbību
  vēsture tiek attibūēta kontam, lai nodrošinātu atbildību un izmeklējamību.

**Hierarhiskās kaskādes:** četri klasifikatori darbojas kā savstarpēji
neatkarīgas izvēles kaskādes nodarbības ievades formā, veidojot strukturētu
nodarbības aprakstu bez brīva teksta kategorijām.

**Referenciālā integritāte:** atsaukšanās uz klientu, klasifikatoriem un
autoriem tiek pārbaudīta servera pusē katras saglabāšanas brīdī; ierakstu
dzēšana notiek kontrolēti un ar tiesību pārbaudi, nevis automātiski ar
kaskādes sekām.

### 3.3. Konceptuāla ER diagramma

```mermaid
erDiagram
    DARBINIEKS ||--o{ SESIJA : "izveido"
    DARBINIEKS ||--o{ NODARBIBA : "vada"
    DARBINIEKS ||--o{ AUDITA_NOTIKUMS : "ģenerē"
    DARBINIEKS ||--o{ AKTIVITATES_SESIJA : "ģenerē"
    KLIENTS ||--o{ NODARBIBA : "saņem"
    NODARBIBA }o--|| NODARBIBAS_VEIDS : "tiek klasificēta"
    NODARBIBA }o--|| MERKIS : "tiek klasificēta"
    NODARBIBA }o--|| PROBLEMA : "tiek klasificēta"
    NODARBIBA }o--|| UZDEVUMS : "tiek klasificēta"
```

Diagramma attēlo tikai entītiju semantiskās saites; datu lauka līmeņa struktūra
un iekšējā drošības realizācija tajā netiek atklāta.

---

## 4. Kodola biznesa loģika un procesi

### 4.1. Pieteikšanās un sesijas dzīves cikls

```
Noklausīšanās (nav sesijas)
   → piesakīšanās ar personīgo kodu
   → AKTĪVA sesija ar ierobežotu derīguma termiņu
   → brīdinājums (10 min pirms termiņa beigām)
   → pastiprināts brīdinājums (2 min pirms beigām)
   → automātiska izrakstīšanās termiņa sasniegšanas brīdī
```

Sesijas pamatprincipi:

- Sesijas derīguma termiņš ir **absolūts** (aktivitāte to nepagarina), un to
  nosaka serveris piesakīšanās brīdī; klienta atskaite tiek sinhronizēta ar
  šo termiņu un darbojas vienoti visās atvērtajās cilnēs.
- Termiņa beigās sistēma droši izraksta lietotāju un aicina pieslēgties no jauna.
- Manuāla izrakstīšanās, konta deaktivizācija vai piekļuves koda maiņa
  **atsauc** spēkā esošās sesijas.
- Sesijas identifikators pastāv tikai atvērtā pārlūka sesijā; pārlūka
  aizvēršana faktiski beidz darbu.

### 4.2. Konta aizsardzības dzīves cikls

```
Aktīvs konts → atkārtoti kļūdaini mēģinājumi → BLOĶĒTS konts
BLOĶĒTS → administratora atbloķēšana → Aktīvs konts
```

Atkārtotu kļūdainu mēģinājumu skaita pārsniegšana bloķē kontu līdz
administratora atbloķēšanai; skaitītājs glabājas servera pusē pie konta, tāpēc
pārlūka vai tīkla maiņa bloķēšanu neapej.

### 4.3. Nodarbības dzīves cikls

```
Projekts (aizpildīta forma) → SAGLABĀTS ieraksts → iespējama labošana (pēc tiesībām)
SAGLABĀTS → eksports uz veidnes dokumentu → DZĒŠANA (tikai administrators)
```

- Saglabāšanas brīdī serveris fiksē autoru no sesijas — klientam nosūtītais
  autors netiek ņemts vērā.
- Biežāk izmantotās ievades vērtības tiek atcerētas, lai paātrinātu atkārtotu
  ievadi; nesaglabātas izmaiņas serverī nepastāv.
- Dzēšana ir atsevišķa, tiesību kontrolēta darbība ar audita ierakstu.

### 4.4. Klienta un klasifikatoru dzīves cikli

Klients tiek reģistrēts pamatreģistrā ar statusu un piezīmēm; klienta profils
apvieno viņa nodarbību vēsturi. Klasifikatori (nodarbību veidi, mērķi,
problēmas, uzdevumi) tiek pārvaldīti atsevišķā pārvaldības sadaļā un veido
nodarbību ievades strukturētās izvēles. Pārvaldības tiesības atkarīgas no
lomas (5. sadaļa).

### 4.5. Statistikas un eksporta procesi

Statistika tiek aprēķināta servera pusē atbilstoši pieprasītāja tiesību
apjomam (speciālists redz savus datus, vadība un kontrole — visus) un attēlota
grafiski saskarnē. Eksports uz standartizētu dokumentu veidni aizpilda veidni
ar viena autorizēta ieraksta datiem (masveida eksports — tikai
administratoram) un tiek ierakstīts audita žurnālā.

### 4.6. Aktivitātes uzskaite

Saskarne piesakīšanās brīdī saņem īslaicīgu, servera parakstītu apliecinājumu
un to pievieno aktivitātes signāliem. Palīgmodulis apliecinājumu pārbauda un
identitāti ņem no tā — aktivitātes ierakstus nevar izveidot citu personu
vārdā, apejot saskarni.

---

## 5. Drošības arhitektūra un privātums

### 5.1. Autentifikācija

- Katram darbiniekam ir **personīgs** piekļuves kods; kopīgas paroles sistēmā nav.
- Kodu pārbauda tikai serveris; pārlūks kodu nekādā veidā neglabā.
- Glabāšanā kods pastāv tikai **vienvirziena pārveidotā (hash) veidā** ar katram
  kontam unikālu papildu vērtību, tāpēc no datubāzes to nevar nolasīt atpakaļ.
- Kļūdu atbildes ir ģenēriskas: sistēma neatklāj, vai kļūdains bija konts, kods
  vai konta statuss (izņemot paša lietotāja bloķēšanas gadījumā).
- Jauno kodu drīkst uzstādīt administrators jebkuram lietotājam; veco kodu
  neatgūst un neparāda neviens. Pašapkalpošanās koda maiņa iespējama tikai ar
  administratora atļauju konkrētajam kontam.

### 5.2. Autorizācija (RBAC)

Tiesības tiek pārbaudītas **servera pusē katram pieprasījumam** pēc četrām
funkcionālām pakāpēm:

| Pakāpe | Varēsība (summāri) |
|---|---|
| Administrēšana | Viss, ieskaitot lietotāju pārvaldību, iestatījumus un ierakstu dzēšanu |
| Kontrole | Pilna satura pārvaldība un uzraudzība, bet bez speciālistu ierakstu veidošanas un dzēšanas tiesībām kā administratoram; klientus tikai lasa |
| Speciālista darbs | Veido un labo tikai savus ierakstus; klientu sarakstu izmanto darbam |
| Vadība | Tikai lasāma pārskatāmība visā sistēmā |

Saskarnes pogu slēpšana ir tikai lietotāja ērtības jautājums — patiesā
aizsardzība ir servera pārbaudes. Lietotājs nevar mainīt savas tiesības,
deaktivizēt pats sevi vai atcelt pēdējo administratoru.

### 5.3. Datu integritātes un auditējamības principi

- Katrs pieprasījums pirms izpildes iziet vienotu pārbaudes secību;
  neautorizēta vai neskaidra darbība tiek noraidīta pēc noklusējuma.
- Serveris klientam atgriež **tikai darbam vajadzīgos laukus** — nekad piekļuves
  kodus, to pārveidotos attēlus, citu sesiju datus vai konfigurācijas noslēpumus.
- Notikumu žurnāls (append-only) reģistrē drošībai būtiskus notikumus:
  piesakīšanās panākumus un kļūmes, bloķēšanu un atbloķēšanu, koda un lomu
  maiņas, dzēšanu, eksportu un izrakstīšanos. Žurnālā nekad netiek rakstītas
  kodu vai pilnvaru vērtības.
- Jaunu deployments (jauna servera versija) tiek veikts kontrolēti; novecojušas
  versijas tiek deaktivizētas, lai nedarbotos paralēlas vājas pieejas.

### 5.4. Personas datu aizsardzība (VDAR principi)

- **Tiesiskais pamats un mērķis:** dati tiek apstrādāti nodarbību uzskaites un
  pakalpojumu kvalitātes kontroles mērķim.
- **Minimlālība (minimization):** klientu kartītē ir tikai vārds, statuss un
  darba piezīmes; īpašu kategoriju dati (piemēram, diagnozes vai personu kodi)
  sistēmā neietilpst. Darbiniekiem ir instrukcija rakstīt tikai nodarbības
  aprakstam nepieciešamo.
- **Ierobežota piekļuve:** datu krātuve ir pieejama tikai sistēmas īpašniekam;
  darbinieki datubāzi neatver un neredz.
- **Integritāte un konfidencialitāte:** šifrēti savienojumi, servera puses
  piekļuves kontrole un audita izsekojamība.
- **Glabāšanas pārvaldība:** datu un kodu rezerves kopijas veido īpašnieks;
  piekļuves kodu rotācija un novecojušu piekļuves punktu deaktivizēšana ir
  daļa no drošības uzturēšanas kārtības.

### 5.5. Proporcionālība un pieņemtie riski

Sistēma ir veidota mazai iekšējai komandai un **nav** augstākā drošības līmeņa
(ne banku, ne valsts sektora) risinājums. Pieņemti riski ietver: ukradzētu
atbloķētu ierīci sesijas darbības laikā, personīgā koda izpaušanu trešajām
personām un īpašnieka konta kompromitēšanu. Pēdējais risks tiek mazināts ar
divu faktoru autentifikāciju īpašnieka kontam un stingru datubāzes
koplietošanas ierobežojumu — īpašnieka konts ir sistēmas drošības pamats.

---

## 6. Funkcionālo moduļu pārskats

| Modulis | Ievade | Apstrāde | Rezultāts |
|---|---|---|---|
| Pieteikšanās | Darbinieka izvēle, personīgais kods | Servera puses pārbaude, sesijas izveide | Autentificēta darba sesija ar lomu |
| Sākuma panelis | — | Apkopota dienas un perioda informācija pēc tiesību apjoma | Dienas darba pārskats |
| Jauna nodarbība | Klients, datums, klasifikatoru izvēles, norises apraksts | Servera validācija, autora fiksēšana no sesijas | Saglabāts nodarbības ieraksts |
| Nodarbību vēsture | Filtri (klients, periods, veids u.c.) | Servera puses datu apjoma filtrēšana pēc tiesībām | Ierakstu saraksts ar labošanas/eksporta iespējām |
| Klientu pārvaldība | Vārds, statuss, piezīmes | Reģistra uzturēšana ar tiesību pārbaudi | Klientu saraksts un profili |
| Klienta profils | Klienta identifikators | Ierakstu vēstures apkopošana | Vienota klienta darba aina |
| Klasifikatoru pārvaldība | Veidu, mērķu, problēmu, uzdevumu saraksti | Hierarhisku izvēļu uzturēšana | Strukturētas ievades izvēlnes |
| Statistika | Periods, piemērotie filtri | Servera aprēķini atbilstoši tiesību apjomam | Grafiski un skaitliski pārskati |
| Veidnes eksports | Izvēlēts nodarbības ieraksts | Tiesību pārbaude, veidnes aizpildīšana | Lejupielādējams standartizēts dokuments |
| Lietotāju administrēšana | Konti, lomas, kodu uzstādīšana, bloķēšanas pārvaldība | Servera puses aizsardzības noteikumi | Kontrolēts kontu dzīves cikls |
| Iestatījumi | Etiķetes un klasifikatoru virsraksti | Izmaiņas tikai administratoram | Vienota terminoloģija visā saskarnē |
| Mans profils | Esošais un jaunais personīgais kods | Administratora atļaujas un esošā koda pārbaude; sesiju atsaukšana | Nomainīts kods, atkārtota piesakīšanās |
| Aktivitātes uzskaite | Parakstīti aktivitātes signāli | Servera apliecinājuma pārbaude | Darba laika un aktivitātes vēsture |

---

## 7. Kvalitāte, mērogojamība un uzturēšana

### 7.1. Paplašināšanas principi

- **Datiem vadīta paplašināšanās:** jauni klasifikatori, etiķetes un iestatījumi
  tiek pievienoti caur pārvaldības saskarnēm, nepārrakstot sistēmas kodolu.
- **Jauns modulis** nozīmē jaunu saskarnes lapu un jaunu servera darbību, kas
  obligāti iziet centrālo piekļuves kontroli un tiesību matricu.
- **Jauna loma** tiek definēta vienuviet servera pusē un atspoguļojas gan
  tiesību pārbaudēs, gan saskarnē.

### 7.2. Kvalitātes nodrošināšana (konceptuāli)

Drošības un funkcionalitātes pārbaužu kopums ietver: automātiskas struktūras
pārbaudes; darbību simulācijas ar testa datiem (ar reāliem klientu datiem
testi netiek veikti); anonīmus piekļuves testus no ārpuses (dati nepieejami bez
derīgas piesakīšanās); atsevišķu, regulāri atjauninātu drošības testu pārskatu.

### 7.3. Kļūdu tolerēšana (fault tolerance)

- Audita žurnāla rakstīšanas kļūda nedrīkst bloķēt lietotāja pamatdarbību —
  žurnāls ir novērošanas, ne kritiskais ceļš.
- Klientam tiek attēlotas tikai īsas, ģenēriskas kļūdu ziņas; tehniskās detaļas
  paliek servera pusē.
- Pazaudētas vai nederīgas sesijas gadījumā saskarne pati atjaunojas un
  droši novirza uz piesakīšanās ekrānu.

### 7.4. Rezervēšana un atgriešanās (rollback)

- Saskarnes kods tiek versionēts; servera koda izmaiņas pirms ieviešanas tiek
  dublētas īpašnieka kontrolētā rezerves punktā.
- Datu krātuves rezerves kopiju veido īpašnieks mākoņa diskā pirms būtiskām
  izmaiņām (bez maksas pieejamas platformas iespējas).
- Katra jaunā servera versija tiek publicēta kā jauns izvietojums; jaunas
  versijas problēmu gadījumā darbību var atgriezt pie iepriekšējā rezerves
  punkta, novecojušos izvietojumus deaktivizējot.

---

*Šī dokumenta mērķis ir sniegt pietiekamu priekšstatu par sistēmas uzbūvi un
darbības principiem bez jebkādas ekspluatējamas tehniskas informācijas.
Detalizētāka drošības tehniskā dokumentācija tiek uzturēta atsevišķi un
drošības apsvērumu dēļ publiski netiek izplatīta plašāk par nepieciešamo.*
