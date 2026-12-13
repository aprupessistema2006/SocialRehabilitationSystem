# Sociālās rehabilitācijas sistēma — drošības arhitektūra un testu dokumentācija

**Datums:** 2026-12-13 · **Versija:** 1.5 (8 h sesijas taimeris ar brīdinājumiem publicēts 2026-12-13, frontends 2.1.14, commit `af59604`; dzīvā pārbaude ar `srsSessionTest()` vēl veicama)
**Statusa skala:** `PASS` = pārbaudīts dzīvajā produkcijā un darbojas pareizi ·
`FAIL` = pārbaudīts un atrasta problēma · `NOT TESTED` = nav pārbaudīts dzīvajā produkcijā
(ja tests veikts lokālā simulācijā, tas ir skaidri atzīmēts — simulācijas PASS **nav** dzīvs PASS).

> Šajā dokumentā nav īstu PIN, tokenu vērtību, Google Sheet ID vai pilnu deploymentu adrešu.
> Deploymenti norādīti tikai ar prefiksu. Darbinieku vārdi testu rezultātos nav publicēti.

---

## A. Sistēmas arhitektūra

### A.1. Komponenti

| Komponents | Tehnoloģija | Kur glabājas | Kas tam var piekļūt |
|---|---|---|---|
| Saskarne (frontend) | HTML/CSS/JavaScript, GitHub Pages | Publisks GitHub repozitorijs | Jebkurš ar interneta pieslēgumu (tikai programmas kods, nevis dati) |
| Serveris | Google Apps Script projekts `SRS-production` (`code.gs`, `excel-veidne.gs`) | Īpašnieka Google konts | Tikai īpašnieks (kods); izpilde — kā Web App |
| Datu bāze | Google Sheets (viena izklājlapa) | Īpašnieka Google Drive | **Restricted — tikai īpašnieks** |
| Aktivitātes trackeris | Atsevišķs Apps Script projekts `SRS-Activity-Tracker` | Īpašnieka Google konts | Tikai īpašnieks (kods); raksta lapā `LietotajuSesijas` |

**Ko tas nozīmē praksē?** Saskarne ir publiska kā jebkura mājaslapa, bet visi dati dzīvo īpašnieka
Google Sheetā, kuram ir piekļuve **tikai īpašniekam**. Darbinieks nekad nepieslēdzas īpašnieka
Google kontam — viņš runā ar serveri, izmantojot savu PIN.

### A.2. Pieteikšanās no jebkura datora — solis pa solim

1. Darbinieks jebkurā pārlūkā (arī savā personīgajā datorā, bez īpašnieka Google konta)
   atver saskarnes adresi (GitHub Pages).
2. Pārlūks lejupielādē statiskos failus (HTML/JS). **Šajā brīdī dati vēl netiek saņemti.**
3. Saskarne no servera (`getEmployees`) iegūst aktīvo darbinieku sarakstu **tikai ar ID, vārdu un lomu**
   (bez PIN). Darbinieks izvēlas sevi dropdownā.
4. Darbinieks ievada PIN. Saskarne nosūta serverim `login` pieprasījumu: darbinieka ID + PIN.
   PIN pārbauda **serveris** (Google), nevis pārlūks.
5. Ja PIN ir pareizs un konts aktīvs/nebloķēts, serveris izveido sesiju lapā `Sesijas`
   un atdod pārlūkam **sesijas tokenu** (random vērtība). Lapā `Sesijas` tiek glabāts tikai
   tokena SHA-256 hash — pati tokena vērtība Sheetā nekad netiek rakstīta.
6. Pārlūks glabā tokenu (`sessionStorage`, atslēga `srs_access_token`; E solis — pārlūka aizvēršana = izrakstīšanās; **NOT TESTED** dzīvajā vēl) un katram turpmākajam
   pieprasījumam to pievieno kā `access_token`.
7. Serveris katru pieprasījumu pārbauda: tokens → sesija lapā `Sesijas` (hash atbilst?,
   nav beidzies (8 h), nav atsaukts, darbinieks vēl aktīvs?) → darbinieks un viņa loma
   tiek lasīti no `Darbinieki` lapas → tikai tad tiek izpildīta darbība.

**Ko tas nozīmē praksē?** Jā — ar derīgu PIN pietiek, lai pieslēgtos no jebkura datora,
un īpašnieka Google konts darbiniekam nav nepieciešams. Serveris "zina", ka tas ir konkrētais
darbinieks, jo PIN tiek pārbaudīts pret **tā konkrētā konta** ierakstu servera pusē, un pēc
pieteikšanās visas darbības tiek piesaistītas šai sesijai. Telefons/tokena nozagšana pārlūkā
tomēr nozīmē piekļuvi līdz 8 h — tāpēc tokens ir jāsargā kā parole.

### A.3. PIN drošība (D solis — deployots 2026-12-13; D2 — 2026-12-13, aktuālais deployments sākas ar `AKfycbxOVji…` (F redeploy 2026-12-13))

PIN aizsardzība (darbībā kopš D deploya):

- Darbinieku lapā jaunas kolonnas: `pin_hash`, `pin_salt`, `failed_attempts`, `locked`, `locked_at`.
- PIN netiek glabāts atklāti: tiek glabāts **hash** — 1000 kārtas SHA-256 no `"sāls + PIN"`
  (katram darbiniekam savs random sāls). Pašu PIN no Sheeta nevar nolasīt atpakaļ.
- **Migrācija:** pirmajā veiksmīgajā pieteikšanās reizē pēc deploy vecais atklātais PIN tiek
  pārvērsts hashā un `pin` kolonnas šūna tiek iztīrīta. Jauni lietotāji un PIN maiņas tiek
  rakstīti tikai kā hash no paša sākuma.
- **Bloķēšana:** 5 neveiksmīgi PIN pēc kārtas → konts tiek bloķēts (`locked`), pareizais PIN
  arī vairs nedarbojas. Skaitītājs glabājas **servera Sheetā pie konta**, nevis pārlūkā —
  datora/IP/pārlūka maiņa bloķēšanu neapiet. ADMIN atbloķē Lietotāji lapā (poga *Atbloķēt*).
- **Deploy apstiprinājums:** īpašnieks 2026-12-13 deployēja D (`AKfycbx8_5Yf…`) un vēlāk D2 (`AKfycbyVAHQy…`); Darbinieki lapā vizuāli apstiprinātas kolonnas F–J (`pin_hash, pin_salt, failed_attempts, locked, locked_at`). Anonīmie testi pret jaunajiem deploymentiem — N-01…N-07 un P-01…P-07 zemāk (PASS).
- **⚠️ Dzīvā migrācijas/bloķēšanas pārbaude vēl gaida:** īpašnieka pirmā pieteikšanās migrē viņa kontu (jāpārbauda, ka `pin` šūna kļūst tukša), un bloķēšanas tests veicams ar testa kontu (5 nepareizi PIN → bloķēts → ADMIN *Atbloķēt*). Līdz tam šie punkti ir **NOT TESTED** dzīvajā produkcijā, lai gan simulācijas ir 26/26 un 29/29.

### A.3.1. PIN maiņa — admins un pašapkalpošanās ar admina atļauju (D2)

- **Veco PIN neviens nevar redzēt vai atgūt** (arī admins) — hash ir vienvirziena. Admins var tikai **uzstādīt jaunu PIN**.
- **Admins maina jebkura lietotāja PIN:** Lietotāji → *Labot* → PIN lauks (tukšs = nemainās). Jaunais PIN glabājas tikai kā hash; visas tā darbinieka sesijas tiek atsauktas; bloķēšana tiek atiestatīta. Ja lietotājs PIN ir aizmirstis, admins uzstāda jaunu un nodod klātienē.
- **Pašapkalpošanās (“Mans profils”)**: darbojas tikai, ja administrators attiecīgajam lietotājam Lietotāji formā ir atzīmējis *“Atļaut lietotājam pašam mainīt savu PIN”* (kolonna `can_change_pin`, pēc noklusējuma FALSE visiem). Servera darbība `changeMyPin` pārbauda: sesija → konts nav bloķēts → `can_change_pin` TRUE → esošais PIN pareizs → jaunais nav tāds pats. Nepareizs esošais PIN palielina kopīgo neveiksmju skaitītāju (5× → bloķēts). Pēc veiksmīgas maiņas visas sesijas (arī strādājošā) tiek atsauktas — jāpiesakās no jauna.
- **Bloķēts konts** pats PIN mainīt nevar — vispirms administrators nospiež *Atbloķēt* (Bloķēts badge + poga Lietotāji sarakstā) vai uzstāda jaunu PIN.
- **Ārkārtas atjaunošana bez neviena pieslēgta admina** (tikai īpašnieks, Sheetā): savā `Darbinieki` rindā iztīra `pin_hash` un `pin_salt`, kolonnā `pin` ieraksta pagaidu PIN, `failed_attempts`=0, `locked`=FALSE, `locked_at` tukšs; piesakās — pirmā pieteikšanās automātiski izveido hash un iztīra `pin` kolonnu. Bez `pin_hash` dzēšanas atklātais PIN netiek lietots (hash ir autoritatīvs).

**Ko tas nozīmē praksē?** PIN uzminēšana internetā darbojas lēni un pēc 5 kļūdām apstājas —
neatkarīgi no tā, no kura datora mēģina. D ir deployots (2026-12-13) — ierobežojums darbojas serverī; dzīvā bloķēšanas pārbaude vēl veicama (sk. B.4).

### A.4. Sesijas tokens

- Izveidošana: `tok_` + random UUID + laiks. Derīgums: **8 stundas**.
- Glabāšana serverī: tikai SHA-256 hash lapā `Sesijas` (`session_id, token_hash, employee_id,
  created_at, expires_at, status, revoked_at, revoke_reason`).
- Atsaukšana: logout, PIN maiņa (visas darbinieka sesijas), deaktivizācija (sesijas kļūst nederīgas,
  jo katrā pieprasījumā tiek pārbaudīts konta `active` statuss).
- Vienlaicīgas sesijas: iespējamas — katra pieteikšanās izveido jaunu tokenu; atsauksana notiek
  pa vienai (logout) vai visām (PIN maiņa).

**Ko tas nozīmē praksē?** Tokens ir kā pagaidu atslēga ar 8 h termiņu. Ja darbinieks nomaina PIN
vai tiek deaktivizēts, visas viņa pagaidu atslēgas pārstāj darboties nekavējoties.

### A.5. Lomas un tiesības

Loma tiek noteikta **serverī** no sesijas — klientam nosūtītā loma netiek uzticēta.

| Darbība | ADMIN | KONTROLE | USER | VADĪTĀJS |
|---|---|---|---|---|
| Skatīt/laabot klientus | ✔ | tikai skatīt | ✔ | tikai skatīt |
| Veidot/labot **savas** nodarbības | ✔ | ✘ | ✔ | ✘ |
| Skatīt nodarbības | visas | visas | tikai savas | visas |
| Dzēst nodarbības | ✔ | ✘ | ✘ | ✘ |
| Kaskādes pārvaldība | ✔ | ✔ | ✘ (tikai nolasa izvēlēm) | ✘ (tikai lasa) |
| Eksports uz veidni (`fillVeidne`) | jebkurš ieraksts | ✘ | tikai savs | ✘ |
| Lietotāju pārvaldība, iestatījumi (rakstīšana) | ✔ | ✘ | ✘ | ✘ |
| Statistika | ✔ | ✔ | ✔ | ✔ |

Datu apjoma ierobežojumi serverī: USER `getNodarbibas`/`getSakums` atgriež tikai paša ierakstus;
nodarbības autors (`employee_id`) tiek piespiests no sesijas — klientam nosūtītais autors tiek
ignorēts; `fillVeidne` USER pārbauda ieraksta autoru serverī. Klientiem atsevišķas "īpašumtiesības"
nav definētas (tie ir kopīgs saraksts) — aizsardzība ir lomu līmeņa: lasīt var visi autentificētie,
rakstīt tikai ADMIN/USER. Tas atbilst apstiprinātajai lomu matricai.

**Ko tas nozīmē praksē?** Pat ja kāds zina servera tehnisko adresi un mēģina funkcijas izsaukt
tieši (apejot pogas), serveris katru reizi pārbauda sesiju un lomu. UI tikai “paslēpj” pogas,
bet īstā aizsardzība ir serverī.

### A.6. Google resursu aizsardzība

- **Sheet:** kopīgs tikai īpašniekam (Restricted). Adrese (Sheet ID) vēsturiski ir bijusi publiska
  GitHub vēsturē — pieņemts risks; aizsardzība ir kopīgošanas iestatījums, nevis adreses slepenība.
- **Apps Script projekti:** piekļuve tikai īpašniekam. Web App ir publiski sasniedzams
  (anonymous), bet izpildās "Execute as Me" — tāpēc **visa** piekļuves kontrole notiek
  aplikācijas kodā (PIN + sesija + lomas), ko šī dokumentācija pārbauda.
- **Īpašnieka konts:** divpakāpju verifikācija ieslēgta (kopš 2024-02-03). Tas ir kritisks punkts:
  konta pārņemšana = pilna piekļuve datiem neatkarīgi no PIN sistēmas.
- **Noslēpumi:** `SHARED_SECRET` glabājas Script Properties (nekad nav bijis Gitā — pārbaudīts A1).
  Kopējā parole no vēstures ir mirusi kopš B1 (serveris to vairs nepārbauda).
- **CDN bibliotēkas:** no 2026-12-13 tiek ielādētas ar SRI `integrity` sha384 hash (xlsx, Chart.js, datalabels, Font Awesome; aprēķināti no pašiem CDN baitiem, commit `da2a09b`) —
  piegādes ķēdes risks, jo tokens ir pieejams lapas JavaScript kontekstā. SRI ieviests (**NOT TESTED** dzīvajā — jāpārbauda, ka statistikas grafiki un xlsx eksports darbojas); papildu iespēja:
  pašhostēšana (H solis).

---

## B. Veiktie testi

### B.1. Dzīvie anonīmie testi (2026-12-13, pret pašreizējo produkcijas deploymentu)

Veikšanas metode: HTTP pieprasījumi no datora, kurš **nav** pieslēgts īpašnieka Google kontam.
Jaudīgākā robeža ievērota: netika mēģināti īstu kontu PIN (lai neradītu bloķēšanu/kaitējumu);
izmantots tikai neesošs konta ID `D999`. Vienīgais ieraksts, kas tika izveidots, ir viena
skaidri marķēta trackera testsesija (`AUDITTEST_2026_12_13`) — īpašniekam tā jādzēš lapā
`LietotajuSesijas` (sk. L-13).

| ID | Tests | Sagaidāmais | Faktiskais | Statuss |
|---|---|---|---|---|
| L-01 | Datu lasīšana ar GET (`doGet`) | Noraidījums | `ok:false, reason:"izlasi_POST"` | **PASS** |
| L-02 | `getAppInfo` bez tokena | Tikai versija | `ok:true`, versija | **PASS** |
| L-03 | `getEmployees` bez tokena | Darbinieku saraksts **bez PIN** | 6 aktīvi darbinieki, lauki tikai `employee_id, employee_name, role` | **PASS** (enumerācija — zināms risks, pieņemts pēc dizaina; mazina D bloķēšana) |
| L-04 | `getKlienti` bez tokena | Noraidījums | `nav_piekļuve` | **PASS** |
| L-05 | `getNodarbibas` bez tokena | Noraidījums | `nav_piekļuve` | **PASS** |
| L-06 | `getLietotaji` bez tokena | Noraidījums | `nav_piekļuve` | **PASS** |
| L-07 | `saveKlients` bez tokena (rakstīšana) | Noraidījums, nekas nesaglabājas | `nav_piekļuve` | **PASS** |
| L-08 | Pieteikšanās neesošam darbiniekam | Ģenērisks noraidījums | `nepareizs_pin` | **PASS** |
| L-09 | `getKlienti` ar viltotu tokenu | Noraidījums | `nav_piekļuve` | **PASS** |
| L-10 | Nezināma darbība ar viltotu tokenu | Noraidījums | `nav_piekļuve` | **PASS** |
| L-11 | `logout` ar viltotu tokenu | Noraidījums | `nav_piekļuve` | **PASS** |
| L-12 | Trackeris: heartbeat neesošai sesijai | Noraidījums | `sesija_nav_atrasta` | **PASS** |
| L-13 | Trackeris: `startSession` **bez assertion**, viltoti darbinieka dati | Noraidījums | **`ok:true`** — sesija izveidota ar izdomātu darbinieku | **FAIL** (T1 — sk. zemāk) |
| L-14 | Trackeris: heartbeat viltotajai sesijai | Noraidījums | `ok:true` | **FAIL** (T1 sekas) |
| L-15 | Trackeris: `endSession` viltotajai sesijai | Noraidījums | `ok:true` | **FAIL** (T1 sekas) |

#### B.1.1. Jaunais D deployments (2026-12-13, anonīmi testi)

| ID | Tests | Faktiskais | Statuss |
|---|---|---|---|
| N-01 | `getAppInfo` jaunajā | `ok:true` | **PASS** |
| N-02 | `getEmployees` jaunajā | 6 darbinieki, lauki bez PIN | **PASS** |
| N-03 | `getKlienti` bez tokena jaunajā | `nav_piekļuve` | **PASS** |
| N-04 | `getNodarbibas` bez tokena jaunajā | `nav_piekļuve` | **PASS** |
| N-05 | `getKlienti` ar viltotu tokenu jaunajā | `nav_piekļuve` | **PASS** |
| N-06 | Pieteikšanās neesošam kontam (D kolonnas izveides probes) | `nepareizs_pin`; īpašnieks apstiprināja, ka Sheetā parādījušās kolonnas F–J — jaunais kods darbojas | **PASS** |
| N-07 | Nezināma darbība ar viltotu tokenu jaunajā | `nav_piekļuve` | **PASS** |

#### B.1.2. D2 deployments (2026-12-13, anonīmi testi)

| ID | Tests | Faktiskais | Statuss |
|---|---|---|---|
| P-01 | `getAppInfo` D2 | `ok:true` | **PASS** |
| P-02 | `getEmployees` D2 | 6 darbinieki, lauki bez PIN | **PASS** |
| P-03 | `getKlienti` bez tokena D2 | `nav_piekļuve` | **PASS** |
| P-04 | `changeMyPin` bez tokena D2 | `nav_piekļuve` | **PASS** |
| P-05 | `changeMyPin` ar viltotu tokenu D2 | `nav_piekļuve` | **PASS** |
| P-06 | Pieteikšanās neesošam kontam (kolonnas K `can_change_pin` probes) | `nepareizs_pin` | **PASS** |
| P-07 | `getLietotaji` ar viltotu tokenu D2 | `nav_piekļuve` | **PASS** |

#### B.1.3. F/T1 redeploy deployments (2026-12-13, anonīmi testi)

Īpašnieks deployēja jaunu galveno serveri (`AKfycbxOVji…`, F audits + higiēna) un jaunu trackerī (`AKfycbx7C…`, T1 labojums). Frontends pārslēgts uz tiem (versija 2.1.13, commit `0d1395e`).

| ID | Tests | Faktiskais | Statuss |
|---|---|---|---|
| R-01 | `getAppInfo` jaunajā serverī | `ok:true`, versija 2.1.12 | **PASS** |
| R-02 | `getEmployees` jaunajā | 6 darbinieki, lauki tikai `employee_id, employee_name, role` | **PASS** |
| R-03 | `getKlienti` bez tokena | `nav_piekļuve` | **PASS** |
| R-04 | `getNodarbibas` bez tokena | `nav_piekļuve` | **PASS** |
| R-05 | `getLietotaji` bez tokena | `nav_piekļuve` | **PASS** |
| R-06 | `changeMyPin` bez tokena | `nav_piekļuve` | **PASS** |
| R-07 | `getKlienti` ar viltotu tokenu | `nav_piekļuve` | **PASS** |
| R-08 | Pieteikšanās neesošam kontam | `nepareizs_pin` | **PASS** |
| R-09 | `createFirstEmployee` (higiēna) | `nav_piekļuve` — endpoints noņemts, nekas netika izveidots | **PASS** |
| T-01 | Trackeris: `startSession` bez assertion (viltots darbinieks) | `nav_piekļuve` — sesija netika izveidota | **PASS** |
| T-02 | Trackeris: `startSession` ar garbage assertion | `nav_piekļuve` | **PASS** |
| T-03 | Trackeris: `heartbeat` bez assertion | `nav_piekļuve` | **PASS** |

#### Atradums T1 — trackeris bez autentifikācijas (FAIL)

Galvenais serveris pieteikšanās brīdī izsniedz HMAC assertion (`issueTrackingToken`, 8 h),
un saskarne to saglabā — bet `js/activity.js` to **nekad nesūta**, un trackera
`startSession/heartbeat/activity/endSession` funkcijas to **nekad nepārbauda** (`verifyAssertion()`
ir definēta trackerī, bet netiek izsaukta). L-13…L-15 to pierāda dzīvajā produkcijā:
jebkurš ar publisko trackera adresi var izveidot aktivitātes sesiju jebkura darbinieka vārdā.
Ietekme: tikai `LietotajuSesijas` statistikas integritāte; piekļuve klientu/nodarbību datiem
caur trackerī netika konstatēta. **Labojuma statuss (2026-12-13):** klienta puse publicēta — `js/activity.js` sūta assertion visos izsaukumos (commit `da2a09b`); servera puse `tracker.gs` lokāli labota (pārbauda assertion, darbinieku ņem no assertion; simulācija 12/12) Trackera redeploy veikts 2026-12-13 (jauns deployments `AKfycbx7C…`); atkārtotais anonīmais tests (T-01…T-03) tagad atbild `nav_piekļuve` — **PASS**. Vēsturiskais L-13…L-15 **FAIL** attiecās uz veco deploymentu, kas vēl arhivējams. Plānotā uzvedība: saskarne sūta assertion visos izsaukumos;
trackeris pārbauda to un darbinieku ņem no assertion, ne no klienta datiem. **Īpašniekam:**
dzēst testa rindu ar `session_id = AUDITTEST_2026_12_13` lapā `LietotajuSesijas`.

**Ko tas nozīmē praksē?** Klientu dati ir droši, bet aktivitātes statistiku šobrīd var viltot
jebkurš cilvēks, kurš zina trackera adresi. Tas jālabo, bet tas neapdraud klientu informāciju.

### B.2. Vecā deploymenta pārbaude (2026-12-13)

Pret veco B1 deploymentu (prefikss `AKfycbwwuA…`, vēl dzīvs) veikti tikai lasīšanas/abonēšanas
testi bez īstiem PIN:

| ID | Tests | Faktiskais | Statuss |
|---|---|---|---|
| O-01 | Vecais deployment vēl atbild (`getAppInfo`) | `ok:true` | **FAIL** — deployments ir dzīvs un arhivējams |
| O-02 | `getEmployees` bez tokena vecajā | Aktīvo darbinieku saraksts bez PIN | **FAIL** (tā pati enumerācija) |
| O-03 | `getKlienti`/`getNodarbibas` bez tokena vecajā | `nav_piekļuve` | **PASS** |
| O-04 | Lomu pieejas apiešana vecajā ar derīgu PIN | Netika testēts dzīvajā (nav izmantoti īsti PIN); koda vēsture rāda: pre-C2 kodam **nav** lomu pārbaudes — jebkurš derīgs PIN varēja saukt arī administrēšanas funkcijas | **NOT TESTED** (dzīvi); **FAIL pēc koda analīzes** — novēršams tikai arhivējot deploymentu |

**Ko tas nozīmē praksē?** Vecais deployments ir kā otra durvju atslēga, kas vēl der — līdzīgi kā
jaunajam, bet bez lomu striktuma. Kamēr tas nav arhivēts īpašnieka Google UI, sistēmas drošību
vājina. Tas ir steidzamākais ROTĀCIJAS solis.

### B.3. Lokālās simulācijas testi (NAV dzīvi testi — statusu nevar atzīmēt PASS)

Šie testi izpilda īstās servera funkcijas lokālā simulācijā ar testa datiem. Tie pierāda loģiku,
bet **ne** pierāda dzīvo produkciju (dzīvie testi pēc deploy vēl veicami).

| ID | Komplekts | Saturs | Lokāls rezultāts | Dzīvais statuss |
|---|---|---|---|---|
| S-01 | C1 sesijas | Tokena hash, derīgums, revoke, PIN maiņas atsaukšana, expired | 22/22 passed | **NOT TESTED** pēc pēdējām izmaiņām (C1 fāzē bija dzīvs tests ar īpašnieku — logout/revoke strādāja) |
| S-02 | C2 lomas | 4 lomu matrica serverī, USER datu apjoms, autora piespiešana, `fillVeidne` savs/cits, pašdemotēšanas aizsardzība | 48/48 passed | **NOT TESTED** (ADMIN dzīvi apstiprināts agrāk — “Viss strādā!”; pārējās lomas jāpārbauda dzīvajā UI) |
| S-03 | D PIN (jaunais) | Legacy migrācija, hash+sāls, nepareizs PIN skaitītājs, bloķēšana pēc 5, pareizs PIN bloķētā kontā noraidīts, ADMIN unlock, PIN maiņa tikai hashā, `getLietotaji` bez noslēpumiem | 26/26 passed; deployots 2026-12-13 (N-06 probes + kolonnas apstiprinātas) | **NOT TESTED** — dzīvā migrācija/bloķēšana gaida īpašnieka testa konta pārbaudi |
| S-04 | Struktūras tests | Failu un maršrutu struktūra | 38/38 PASS | **NOT TESTED** (struktūras pārbaude, ne drošības E2E) |
| S-05 | D2 PIN maiņa | `can_change_pin` OFF noraidīts; admina ieslēgšana; nepareizs esošais skaitās un bloķē 5; veiksmīga maiņa hashā + sesiju atsaukšana; tāds pats/jaunais formāts noraidīts; admina tiešā atiestate strādā neatkarīgi no flag | 29/29 passed; D2 deployots (P-04…P-06) | **NOT TESTED** — dzīvā “Mans profils” pārbaude ar testa kontu vēl veicama |
| S-06 | T1 trackeris | Assertion pārbaude visās 4 darbībās; darbinieks no assertion (klienta viltotie dati ignorēti); cita darbinieka heartbeat/activity/end noraidīti; garbage/expired assertion noraidīts | 12/12 passed (klienta puse publicēta `da2a09b`) | **NOT TESTED** — deployots 2026-12-13 (`AKfycbx7C…`); dzīvie anonīmie T-01…T-03 **PASS**; pozitīvā plūsma ar īstu assertion vēl **NOT TESTED** |
| S-07 | F audits (`Notikumu_Logs`) | Login neveiksmes/bloķēšana/migrācija, PIN maiņas (admins/pats), lomas maiņa, `can_change_pin` flag, izveide, deaktivizācija, nodarbības dzēšana, eksports; žurnāla rakstīšanas kļūda netraucē login | 14/14 passed; pēc F refactorācijas atkārtoti D 26/26, D2 29/29, C2 48/48 | Deployots 2026-12-13 (`AKfycbxOVji…`); R-01…R-09 **PASS**; `Notikumu_Logs` ierakstu dzīvā pārbaude vēl **NOT TESTED** |

### B.4. Obligāto drošības testu pārklājums (C punkts)

| Obligātais tests | Kā pārbaudīts | Statuss |
|---|---|---|
| Piekļuve no cita datora bez īpašnieka Google konta | L-01…L-15 veikti no datora bez Google pieslēgšanās | **PASS** (dati nepieejami; pieteikšanās ar PIN — pēc dizaina, īpašnieka iepriekšēja dzīvā pārbaude) |
| Piekļuve, zinot tikai Web App adresi | L-04…L-07, L-09 | **PASS** — adrese vien nedod datus |
| Piekļuve bez PIN | L-04…L-07 | **PASS** |
| Nepareizs PIN | L-08 (neesošs konts); īstu kontu PIN netika minēts drošības apsvērumu dēļ | **NOT TESTED** (dzīvi ar īstu kontu) |
| 5 neveiksmīgi PIN + bloķēšana | S-03 simulācija 26/26; D deployots (N-06) | **NOT TESTED** — dzīvā pārbaude ar testa kontu vēl veicama |
| Bloķēta konta izmantošana | S-03 simulācija (pareizs PIN bloķētā kontā noraidīts) | **NOT TESTED** — dzīvā pārbaude vēl veicama |
| Neesoša/nederīga tokena izmantošana | L-09 | **PASS** |
| Beidzies sesijas tokens | S-01 simulācija | **NOT TESTED** (dzīvi) |
| Atceltas sesijas atkārtota izmantošana (pēc logout) | S-01 simulācija; C1 fāzē dzīvi pārbaudīts | **PASS** (C1 dzīvā pārbaude; atkārtot pēc D deploy ieteicams) |
| Deaktivizēta darbinieka piekļuve | Koda pārbaude (`validateToken`/`sesijasDarbinieks_` katru reizi pārbauda `active`) + S-01/S-03 | **NOT TESTED** (dzīvi ar deaktivizētu testa kontu) |
| Visu 4 lomu ierobežojumi | S-02 simulācija 48/48; ADMIN dzīvajā apstiprināts | **NOT TESTED** (3 lomas dzīvajā UI) |
| Tieša funkciju izsaukšana bez tiesībām | L-09/L-10 dzīvajā; lomu apiešana — S-02 | **PASS** (bez tokena/viltots tokens); lomu līmenī **NOT TESTED** dzīvajā |
| Cita klienta/ieraksta datu iegūšana, mainot ID | S-02 simulācija (USER citu ierakstu labot/eksportēt noraidīts) | **NOT TESTED** (dzīvi). Piezīme: klienti pēc matricas ir kopīgs saraksts visām lomām — “cita klienta” ierobežojuma pēc dizaina nav |
| Veco deploymentu pieejamība | O-01…O-04 | **FAIL** — vismaz B1 deployments vēl dzīvs; arhivēt |
| Neautorizēta eksportēšana | S-02 simulācija (`fillVeidneMany` tikai ADMIN; `fillVeidne` USER tikai savs) | **NOT TESTED** (dzīvi) |
| PIN/tokenu/noslēpumu noplūdes riski | A1 git vēstures audits: `SHARED_SECRET` nekad Gitā; kopējā parole mirusi; Sheet ID vēsturē publisks (pieņemts risks) | **PASS** (izņemot pieņemtos riskus un vecos deploymentus) |
| PIN minēšanas masveida mēģinājumi | Dzīvajā bija bez ierobežojuma (pre-D); D deployots 2026-12-13 (N-06) — servera bloķēšana pēc 5 pēc koda darbojas | **NOT TESTED** — dzīvā bloķēšanas pārbaude ar testa kontu vēl veicama |
| Pašapkalpošanās PIN maiņa bez admina atļaujas | Bez tokena/viltots tokens: P-04/P-05 PASS; ar derīgu sesiju un flag OFF: S-05 simulācija | **NOT TESTED** (dzīvi ar derīgu sesiju) |
| Bloķēšanas apiešana, mainot datoru/IP | Koda analīze: skaitītājs Sheetā pie konta; dzīvais tests vēl nav veikts | **NOT TESTED** |
| Tokeni pārlūkā (E — `sessionStorage`) | Kods pārslēgts visur (commit `da2a09b`); pārlūka aizvēršana = logout pēc dizaina | **NOT TESTED** — dzīvā pārlūka/cilnes pārbaude vēl veicama; pēc publicēšanas visi piesakās no jauna vienu reizi |
| CDN SRI | sha384 `integrity` 5 tagiem, aprēķināti no CDN baitiem (commit `da2a09b`) | **NOT TESTED** — dzīvā statistikas grafiku un eksporta pārbaude vēl veicama |
| Servera audits F (`Notikumu_Logs`) | Simulācija 14/14; deployots 2026-12-13 (`AKfycbxOVji…`, R-01…R-09 PASS) | **NOT TESTED** — `Notikumu_Logs` ierakstu dzīvā pārbaude vēl veicama (lapa izveidojas automātiski pie pirmā žurnāla notikuma) |
| `createFirstEmployee` noņemšana | Lokālais `code.gs` un frontends attīrīti (commits `c7d02b1`, `da2a09b`); dzīvais serveris bija vecs līdz 2026-12-13 redeployam | **PASS** (anonīmi R-09: `nav_piekļuve`, nekas netika izveidots) |
| Trackera autentifikācija (T1) | Jaunais trackeris pārbauda assertion visās darbībās; anonīmi T-01…T-03 PASS; vecais trackeris vēl jāarhivē | **PASS** (anonīmi); pozitīvā plūsma ar īstu assertion dzīvajā vēl **NOT TESTED** |
| 8 h sesijas brīdinājums un automātiska izrakstīšanās | Deadline no servera `expires_in` pieslēgšanās brīdī; baneris 10 min (maigs) un 2 min (oranža) pirms beigām ar dzīvu atskaiti; 00:00 → logout uz login lapu ar paziņojumu; deadline `localStorage` sinhronizē cilnes; simulācija 14/14 | **NOT TESTED** — dzīvā pārbaude: konsolē `srsSessionTest(12)` (vai `srsSessionTest(0.5)` ātrāk) |

---

## 5. Vai vajadzīgs papildu drošības slānis?

| Variants | Priekšrocības | Trūkumi | Piemērotība |
|---|---|---|---|
| **Darbinieks + PIN (pašreizējā, ar D)** | Vienkāršs; strādā jebkurā datorā bez Google konta; servera bloķēšana pēc 5 kļūdām; lomas serverī | PIN ir zināms faktors — ja PIN izzina vai uzmin (pirms bloķēšanas), svešinieks ir “darbinieks” līdz sesijas beigām; tokens pārlūkā līdz 8 h | **Piemērots** mazai iekšējai komandai, ja PIN ir gari (6+ cipari vai frāze), tiek rotēti un vecie deploymenti arhivēti |
| Darbinieks + PIN + papildu apstiprinājums (piem. TOTP kods no telefona) | Blakus PIN nepieciešams arī otrais faktors — nozagts PIN nepalīdz | Jāievieš TOTP glabāšana un atkopšana Apps Scriptā; telefoni/zaudēšana; sarežģī ikdienu | Otrais solis, ja sistème piekļūst cilvēki ārpus uzticama loka vai PIN kādreiz noplūst |
| Google konta autentifikācija (katram darbiniekam savs Google konts) | Spēcīga, pārvaldāma centrāli; Google 2FA | Darbiniekiem jāizveido/pārvalda Google konti; Apps Script Web App “iespējot Google sign-in” prasa pārveidot piekļuves modeli (katra pieprasījuma Session.getActiveUser()); sarežģītāka uzstādīšana | Labākais, ja organizācijai jau ir Google Workspace konti darbiniekiem — šobrīd, pēc zināmiem datiem, nav |
| Cits 2FA (WebAuthn/magic link e-pasts) | Mūsdienīgi droši varianti | Apps Script + statiskais GitHub Pages frontends tos praktiski ierobežo; e-pasta sūtīšana, saites derīgums, uzturēšana | Ne visā nopietni realizējams bez maksas platformas ietvaros |

**Ieteikums (tehniski pamatots):** saglabāt darbinieks + PIN modeli mazai iekšējai komandai,
**obligāti** pabeidzot D deploy, arhivējot vecos deploymentus un rotējot PINus, plus garāki PIN
un īpašnieka konta 2FA jau ir. Ja nākotnē piekļūs cilvēki ārpus uzticības loka vai notiks incidenti —
otrais faktors (TOTP) ir nākamais loģiskais slānis, nevis sarežģītāka sākuma arhitektūra tagad.

**Ko tas nozīmē praksē?** Sistēma nav “jebkurš ar adresi tiek klāt”, bet arī nav bankas līmeņa
2FA. Ar D + arhivēšanu + gariem PIN risks ir samazināts līdz līmenim, kas atbilst mazas komandas
iekšējai sistēmai; uzticības robeža ir PIN slepenība un īpašnieka Google konta drošība.

---

## E. Gala secinājums (2026-12-13)

- **Vai sistēma ir gatava reālai lietošanai?** Nosacīti jā — pamata modelis (PIN + servera sesija +
  lomas serverī) ir pareizs, dzīvie anonīmie testi L-01…L-15/N-01…N-07 to apstiprina, un D ir
  deployots (kolonnas un jaunais kods apstiprināti). **Pirms nodošanas darbiniekiem obligāti:**
  (1) īpašnieka dzīvās D pārbaudes ar testa kontu — migrācija (PIN kolonnai jāiztukšojas),
  bloķēšana pēc 5 un ADMIN unlock; (2) arhivēt vecos deploymentus (O-01 FAIL; tagad arī pre-D
  deployments `AKfycbzKG…` ir “vecais”); (3) rotēt PINus uz garākiem; (4) izlabot trackerī —
  T1 deployots un atkārtoti pārbaudīts (T-01…T-03 PASS); dzēst testa rindu `AUDITTEST_2026_12_13`.
- **Vai ir neatrisināti drošības riski?** Jā: vecie deploymenti, trackera autentifikācijas trūkums,
  dzīvās D bloķēšanas/migrācijas pārbaude vēl neveikta, F/T1 deployoti un anonīmi pārbaudīti (R/T PASS), bet E/SRI/F ierakstu un T1 pozitīvās plūsmas dzīvās funkcionālās pārbaudes vēl **NOT TESTED**,
  publiska darbinieku enumerācija (mazinās ar D bloķēšanu, bet saraksts joprojām publisks).
- **Vai iespējams pieslēgties no cita datora?** Jā — pēc dizaina, ar darbinieka izvēli + derīgu PIN;
  īpašnieka Google konts nav vajadzīgs (A.2).
- **Vai Web App adrese ir publiski sasniedzama?** Jā — jebkurš var atvērt saskarni un sasniegt
  serveri, bet bez derīgas PIN-sesijas dati un darbības netiek atdotas (L-04…L-09).
- **Kas vēl jāizdara pirms nodošanas darbiniekiem:** dzīvās D/D2 pārbaudes ar testa kontiem (bloķēšana
  no cita datora, ADMIN unlock, migrācijas apstiprināšana Sheetā, “Mans profils” PIN maiņa ar
  admina atļauju un bez tās, deaktivizēta konta tests, 3 lomu dzīvās pārbaudes), veco deploymentu
  arhivēšana (t.sk. `AKfycbwwu…`, `AKfycbzKG…`, `AKfycbx8_5Yf…`),
  PIN rotācija uz garākiem, testa rindas dzēšana, E/SRI/F dzīvās funkcionālās pārbaudes (pārlūka aizvēršana = logout; statistikā grafiki un xlsx eksports; `Notikumu_Logs` ieraksti Sheetā pēc pieslēgšanās).
- **Dokumenta atjauninātība:** šis fails jāatjauno pēc D deploy ar faktiskajiem dzīvo testu
  rezultātiem. Simulāciju rezultāti nedrīkst pārtapt par dzīvo PASS bez atkārtotas pārbaudes.

**Ko tas nozīmē praksē kopumā?** Sistēma ļauj darbiniekam pieslēgties no jebkura datora ar savu
PIN, bet svešinieks bez PIN sesijas nevar piekļūt klientu datiem — to pierāda dzīvie testi.
Uzticēšanās balstās uz trim pīlāriem: PIN slepenību, īpašnieka Google konta drošību (2FA) un to,
ka vecie deploymenti tiek arhivēti. Pēc D deploy un ROTĀCIJAS sistēma ir piemērota mazas komandas
ikdienas darbam; līdz tam — lietot piesardzīgi un pabeigt atlikušos punktus augšā.
