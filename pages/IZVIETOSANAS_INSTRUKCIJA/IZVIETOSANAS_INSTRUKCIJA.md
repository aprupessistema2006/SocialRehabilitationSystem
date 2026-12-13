# 🚀 IZVIETOŠANAS INSTRUKCIJA — jaunās sistēmas kopijas (replikas) palaišana soli pa solim

![Posms 0/6](https://img.shields.io/badge/Posms_0_of_6-Karte-blue?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Kop%C4%81_aptuveni-1--2_stundas-green?style=for-the-badge)
![Izmaksas](https://img.shields.io/badge/Izmaksas-0_EUR_arb%C4%ABgā-green?style=for-the-badge)
![Dro%C5%A1%C4%ABba](https://img.shields.io/badge/Dro%C5%A1%C4%ABba-Servera_p%C4%81rbaudes-red?style=for-the-badge)

> [!IMPORTANT]
> Šī ir **praktiskā rokasgrāmata**. Tā parāda, kur klikšķināt, ko kopēt un kur ielīmēt, lai palaistu pilnvērtīgu sistēmas kopiju jaunā Google kontā. Konceptuālais pārskats par sistēmu ir atsevišķā dokumentā (README) — tas šeit netiek dublēts.
>
> **Personas datu un noslēpumu politika:** instrukcijā visur lietoti vietturi (`<TAVS_TABULAS_ID>`, `<GALVENA_SKRIPTA_URL>`, `<KOPIGAIS_NOSLEPUMS>` utt.). Nekad neieraksti šajā dokumentā reālas vērtības un neglabā šo failu kopā ar aizpildītiem laukiem publiski.

**Ko tu iegūsi:** pilnībā strādājošu sistēmu — datubāzi, galveno serveri, aktivitātes uzskaiti, publisku saskarni, pirmo administratoru un pārbaudītu drošības konfigurāciju.

**Vajadzēs:** vienu jaunu Google kontu (sistēmas īpašniekam), piekļuvi GitHub (vai citam statiskam hostingam), ~30–60 brīvas minūtes katram posmam (1.–4. posms), vēl ~10 minūtes pārbaudēm (5. posms).

---

## 0. Vizuālā sistēmas karte — kā viss savienojas

![Posms 0](https://img.shields.io/badge/Posms_0-Karte-8B5CF6?style=flat-square)

```mermaid
flowchart TD
    DB[("🗄️ 1. IZKLĀJLAPU DATABĀZE<br/>Google Sheets<br/>(tikai īpašniekam)")]
    SRV["⚙️ 2. GALVENAIS SERVERIS<br/>Apps Script projekts #1<br/>(standalone)"]
    ACT["⏱️ 3. AKTIVITĀTES MODULIS<br/>Apps Script projekts #2<br/>(saistīts ar to pašu tabulu)"]
    WEB["🌐 4. SASKARNE<br/>GitHub Pages<br/>(statiski faili)"]

    WEB -->|"1. Pieteikšanās<br/>darbinieks + PIN"| SRV
    SRV -->|"2. Pārbaude: PIN hash,<br/>konts, bloķēšana"| DB
    SRV -->|"3. Sesijas tokens (8 h)<br/>+ parakstīts apliecinājums"| WEB
    WEB -->|"4. Aktivitātes signāli<br/>+ apliecinājums"| ACT
    ACT -->|"5. Paraksta pārbaude<br/>ar kopīgo noslēpumu"| ACT
    ACT -->|"6. Darba sesiju<br/>ieraksti"| DB
    SRV -->|"7. Eksporta veidnes<br/>aizpildīšana"| DB

    classDef db fill:#1d4ed8,color:#fff,stroke:#1e3a8a
    classDef srv fill:#b45309,color:#fff,stroke:#92400e
    classDef act fill:#047857,color:#fff,stroke:#065f46
    classDef web fill:#7c3aed,color:#fff,stroke:#5b21b6
    class DB db
    class SRV srv
    class ACT act
    class WEB web
```

### 0.1. Saites bultu tabula — no kurienes ņemam ➡️ ko kopējam ➡️ kur ielīmējam

| # | No kurienes ņemam | Ko tieši kopējam | Kur ielīmējam |
|---|---|---|---|
| 1 | Jaunās izklājlapas adreses josla | `<TAVS_TABULAS_ID>` (skat. 1.3.) | Galvenā servera koda **1. rinda** (`const SS_ID = ...`) |
| 2 | Jaunās izklājlapas adreses josla | Tas pats `<TAVS_TABULAS_ID>` | Aktivitātes moduļa koda **7. rinda** (`const TRACKER_SS_ID = ...`) |
| 3 | Veidnes izklājlapas adreses josla | `<VEIDNES_TABULAS_ID>` | Eksporta moduļa koda **8. rinda** (`const VEIDNE_SS_ID = ...`) — ja veidne dzīvo tajā pašā tabulā, ID ir tas pats |
| 4 | Galvenā servera publicēšanas logs | `<GALVENA_SKRIPTA_URL>` | Saskarnes failā `js/config.js`, **1. rinda** (`const WEBAPP_URL = ...`) |
| 5 | Aktivitātes moduļa publicēšanas logs | `<AKTIVITATES_SKRIPTA_URL>` | Saskarnes failā `js/activity.js`, **2. rinda** (TRACKER_URL noklusējums) |
| 6 | Savs drošs vārdnīcas/paroles ģeneratora logs | `<KOPIGAIS_NOSLEPUMS>` (garš nejaušs teksts) | **Abu** Apps Script projektu *Iestatījumi → Skripta rekvizīti* (Script Properties), atslēga tieši `SHARED_SECRET` |

> [!CAUTION]
> Bulta Nr. 6 ir viskritiskākā: abiem serveriem jāizmanto **viena un tā pati** noslēpuma vērtība, bet **katrai organizācijai — jauna, savējā**. Nedrīkst kopēt noslēpumu no citas organizācijas sistēmas.

```text
┌─────────────────────────────────────────────────────────────────┐
│  ATMIŅAS KARTE (viena lapa, izdrukā pie sienas)             │
├─────────────────────────────────────────────────────────────────┤
│  Google Sheets URL ──ID──▶  code.gs 1.rinda                    │
│                       └──▶  tracker.gs 7.rinda                 │
│                       └──▶  excel-veidne.gs 8.rinda (veidne)   │
│  Deploy logs #1 ──URL───▶  js/config.js 1.rinda                │
│  Deploy logs #2 ──URL───▶  js/activity.js 2.rinda              │
│  Ģenerators ──NOSLEPUMS──▶  Script Properties ABOS projektos   │
└─────────────────────────────────────────────────────────────────┘
```

- [ ] Esmu izlasījis karti un saprotu, kuras 6 vērtības man būs jāpārkopēs

---

## 1. Posms — datubāzes (izklājlapas) sagatavošana

![Posms 1](https://img.shields.io/badge/Posms_1_of_6-Datub%C4%81ze-2563EB?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Laiks-~10_min-orange?style=for-the-badge)
![Drosiba](https://img.shields.io/badge/Dro%C5%A1%C4%ABba-Kriti%C5%A1ka-red?style=for-the-badge)

### 1.1. Izveido datubāzi

1. Piesakies **jaunajā** Google kontā (sistēmas īpašnieka konts).
2. Atver **Google Sheets** → **Blank spreadsheet** (tukša izklājlapu tabula).
3. Pārsauc to saprotami, piem., „Sociālās rehabilitācijas sistēma”.
4. Pārliecinies, ka kopīgošana ir **Restricted** (tikai tu): poga **Share** → *General access: Restricted*. Nevienam darbiniekam tabula nav jāatver — darbinieki strādā tikai caur saskarni.

### 1.2. Izveido lapas (tabulas) ar precīziem nosaukumiem

Apakšā pievieno lapas ar **tieši šādiem nosaukumiem** (simboliem ir nozīme — kods tās meklē pēc vārda):

| Lapa | Galvenes (1. rinda) | Piezīme |
|---|---|---|
| `Darbinieki` | `employee_id` · `employee_name` · `pin` · `role` · `active` | Kolonnas F–K (**pin_hash, pin_salt, failed_attempts, locked, locked_at, can_change_pin**) sistēma pievienos pati pie pirmajām darbībām — tās iepriekš rakstīt nevajag |
| `Klienti` | `id` · `vards` · `statuss` · `piezimes` | Pirmos ierakstus izveidosi caur saskarni |
| `Nodarbibas` | `id` · `klients` · `datums` · `nodarbiba_nosaukums` · `merkis` · `problema` · `uzdevums` · `refleksija` · `motivacija` · `gaita` · `garastavoklis` · `vertejums` · `pildits` · `komentars` · `employee_id` · `darbinieks` | Saraksts paliks tukšs līdz pirmajai nodarbībai |
| `Nodarbibu_veidi` | `id` · `nosaukums` · `aktivs` | 1. kaskādes līmenis |
| `Merki` | `id` · `nv_id` · `nosaukums` · `aktivs` | 2. līmenis — piesaistīts veidam |
| `Problemas` | `id` · `merkis_id` · `nosaukums` · `aktivs` | 3. līmenis — piesaistīts mērķim |
| `Uzdevumi` | `id` · `problema_id` · `nosaukums` · `aktivs` | 4. līmenis — piesaistīts problēmai |
| `Iestatijumi` | `atslega` · `verteba` (2 kolonnas: atslēga un vērtība) | Skat. zemāk par `app_version` |

<details>
<summary>📋 Kuras lapas sistēma izveido pati (nav jāveido ar roku)?</summary>

- `Sesijas` — izveido galvenais serveris pie pirmās pieteikšanās
- `Notikumu_Logs` — izveido galvenais serveris pie pirmā audita notikuma
- `LietotajuSesijas` — izveido aktivitātes modulis pie pirmā aktivitātes ieraksta

Tās nekur manuāli nav jāveido. Ja redzi, ka tās automātiski neparādās pēc pirmās pieteikšanās, skati 6. posma tabulu.

Papildinājums: arī 8 pamatlapas (1.2. tabula) var izveidot ar funkciju `atjaunotSistemasLapas()` galvenajā serverī (`code.gs` 586. rinda) — Apps Script redaktorā izvēlies šo funkciju un nospied **Run**. Manuālā izveide paliek ieteicamā, jo tā uzreiz parāda kļūdas nosaukumos.

</details>

<details>
<summary>📋 Iestatījumu lapas saturs</summary>

Pievieno rindas (kolonna A = atslēga, kolonna B = vērtība), vismaz:

| atslega | verteba | Komentārs |
|---|---|---|
| `app_version` | tā pati vērtība kā saskarnes `APP_VERSION` | Saskarne salīdzina šo kā kešatmiņas versiju; ja rinda nav, sistēma lieto rezervi no koda |

Pārējās etiķetes un virsrakstus administrators var pievienot vēlāk caur iestatījumu lapu saskarnē.

</details>

### 1.3. Atrodi `<TAVS_TABULAS_ID>`

```text
Adreses josla izskatās šādi:
https://docs.google.com/spreadsheets/d/<TAVS_TABULAS_ID>/edit

              adresē starp  /d/  un  /edit  ← šis garais teksts
              (sākas aptuveni ar "1" un satur burtus, ciparus un - _ )
              TIE ir tavas tabulas ID — nokopē to veselu.
```

### 1.4. Veidnes dokuments (eksportam)

- Eksporta funkcija aizpilda vienu **veidnes lapu**. Nokopē savu veidnes failu (`.xlsx` paraugu) savā Google diskā un atver to kā izklājlapu **vai** pievieno veidnes lapu tajā pašā datubāzes tabulā.
- Veidnes lapas nosaukumam jābūt tieši: **`Nodarbību gaita`** (to nosaka konstante eksporta modulī; ja lapu pārsauc, jānomaina arī konstante `VEIDNE_LAPA`).
- Ja veidne ir atsevišķā failā, tā ID ir vietturis `<VEIDNES_TABULAS_ID>`; ja tā ir lapa galvenajā tabulā, ID ir tas pats `<TAVS_TABULAS_ID>`.

### 1.5. Entītiju relācijas (kā lapas sazinās)

```mermaid
erDiagram
    Darbinieki ||--o{ Nodarbibas : "employee_id (autors)"
    Klienti ||--o{ Nodarbibas : "klients (vards)"
    Nodarbibu_veidi ||--o{ Merki : "id = nv_id"
    Merki ||--o{ Problemas : "id = merkis_id"
    Problemas ||--o{ Uzdevumi : "id = problema_id"
    Nodarbibas }o--|| Nodarbibu_veidi : "klases izvēle"
    Darbinieki ||--o{ Sesijas : "sesiju vēsture"
    Darbinieki ||--o{ Notikumu_Logs : "audita ieraksti"
    Darbinieki ||--o{ LietotajuSesijas : "aktivitate"
```

Hierarhija ir **četru līmeņu kaskāde**: Nodarbības veids → Mērķis → Problēma → Uzdevums. Nodarbības ieraksts glabā izvēlēto vērtību tekstu (nevis tikai ID), tāpēc klasifikatoru vēlāka labošana nemaina jau saglabāto ierakstu saturu.

- [ ] Tabula izveidota, koplietošana = tikai īpašnieks
- [ ] Visas 8 lapas izveidotas ar pareiziem nosaukumiem un galvenēm
- [ ] `<TAVS_TABULAS_ID>` nokopēts piezīmēs
- [ ] Veidnes lapa `Nodarbību gaita` sagatavota

---

## 2. Posms — galvenā servera loģika (Apps Script #1)

![Posms 2](https://img.shields.io/badge/Posms_2_of_6-Serveris-D97706?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Laiks-~15_min-orange?style=for-the-badge)

```text
┌──────────────────────────────────────────────────────────────┐
│ KUR KLIKŠĶINĀT          →  KO KOPĒT               →  KUR LIKT │
├──────────────────────────────────────────────────────────────┤
│ script.google.com       →  code.gs saturs       →  jauns     │
│   New project                                              │
│                           excel-veidne.gs saturs →  2. fails │
│                           <TAVS_TABULAS_ID>      →  code.gs   │
│                                                    1. rinda   │
│                           <VEIDNES_TABULAS_ID>   →  excel-    │
│                                                    veidne.gs │
│                                                    8. rinda   │
│                           <KOPIGAIS_NOSLEPUMS>   →  Script      │
│                                                    Properties │
└──────────────────────────────────────────────────────────────┘
```

### 2.1. Izveido projektu un iekopē kodu

1. Atver `script.google.com` → **New project** (Jauns projekts). Pārsauc projektu, piem., `SRS-production`.
2. Atver esošā faila `Code.gs` saturu (dzēs noklusēto paraugu) un ielīmē **visa `code.gs` faila** saturu no savas lokālās kopijas.
3. Kreisajā joslā **Files** → **+** → `Script` → nosaukumam dod `excel-veidne` un ielīmē visa `excel-veidne.gs` saturu.
4. Pārbaudi, vai projektā ir tieši šie divi faili un nekādu citu.

### 2.2. Ievieto tabulas ID

- `code.gs` **1. rindā** nomaini konstantes `SS_ID` vērtību pret `<TAVS_TABULAS_ID>`.
- `excel-veidne.gs` **8. rindā** nomaini `VEIDNE_SS_ID` vērtību pret `<VEIDNES_TABULAS_ID>` (ja veidne ir galvenajā tabulā — tas pats ID).
- `excel-veidne.gs` **9. rindā** ir `VEIDNE_LAPA` — atstāj `Nodarbību gaita`, ja veidnes lapa tā saucas.
- `excel-veidne.gs` **10. rindā** ir `VEIDNE_GID` (lapas gid no URL `#gid=...`). Pašreizējā kodā šī konstante netiek izmantota — veidne tiek meklēta pēc lapas nosaukuma (`VEIDNE_LAPA`) — tāpēc to vari atstāt kā ir; ja vēlies, aizstāj to ar savas veidnes lapas gid.

> [!TIP]
> ID aizstāj **tikai vērtību starp pēdiņām** — konstantes nosaukumu un struktūru neaiztiec.
> `code.gs` **2. rindā** ir `APP_VERSION` — tā ir tikai rezerves vērtība. Aktīvā versija tiek lasīta no lapas `Iestatijumi` rindas `app_version` (1.2.), tāpēc tur ieliec to pašu vērtību, kas ir saskarnes `APP_VERSION`.

### 2.3. Izveido kopīgo noslēpumu

1. Izģenerē garu, nejaušu noslēpumu (32+ rakstzīmes; paroles pārvaldnieks vai drošs ģenerators). Tas ir `<KOPIGAIS_NOSLEPUMS>` — to izmantosi arī 3. posmā.
2. Šajā (galvenajā) projektā: kreisajā joslā apakšā **Project settings** (Iestatījumi) → sadaļa **Script properties** (Skripta rekvizīti) → **Add script property**: atslēga tieši `SHARED_SECRET`, vērtība `<KOPIGAIS_NOSLEPUMS>` → **Save**.

> [!CAUTION]
> Neizpaud noslēpumu nekad publiskā repozitorijā, frontend kodā, e-pastā vai šajā instrukcijā. Tas, kurš to uzzina, var viltot aktivitātes apliecinājumus jebkuram darbiniekam.

### 2.4. Publicē serveri

1. Augšā pa labi **Deploy** (Izvietot) → **New deployment** (Jauns izvietojums).
2. Pie **Select type** izvēlies **Web app**.
3. **Execute as:** `Me` (īpašnieks) · **Who has access:** `Anyone` (jebkurš — anonīmi). Tas ir apzināti: drošību nodrošina nevis adrese, bet servera puses pārbaudes katram pieprasījumam.
4. **Deploy** → atļauj piekļuvi (ja Google prasa) → nokopē parādīto **Web app URL**. Tas ir `<GALVENA_SKRIPTA_URL>` (beidzas ar `/exec`).

> [!WARNING]
> Publicēšanas piezīmes:
> - Vienmēr izmanto **New deployment** — „Manage deployments → Edit → New version” šajā vidē vairākkārt ir bijis neefektīvs (neradīja izmaiņas).
> - Sistēmai jābūt **vienam** aktīvam galvenā servera izvietojumam. Vecos izvietojumus arhivē: *Deploy → Manage deployments → izvēlies → Archive deployment*. Arhivēts izvietojums vairs neatbild — tā ir pareizā pazīme.
> - Ja izvietojumu līmenī izvēlies citus iestatījumus (nevis Me / Anyone), sistēma, visticamāk, nestrādās darbiniekiem bez Google konta.

- [ ] Abi faili iekopēti, ID ievietoti
- [ ] `<KOPIGAIS_NOSLEPUMS>` ielikts Script Properties
- [ ] Jauns izvietojums izveidots (Me / Anyone), `<GALVENA_SKRIPTA_URL>` nokopēts

---

## 3. Posms — aktivitātes palīgmoduļa (Apps Script #2) sasaiste

![Posms 3](https://img.shields.io/badge/Posms_3_of_6-Aktivit%C4%81te-059669?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Laiks-~10_min-orange?style=for-the-badge)

Aktivitātes modulis reģistrē darbinieku darba sesijas (pieteikšanās, aktivitāte, beigas). Tas dzīvo **saistītā projektā** tajā pašā tabulā, tāpēc vispirms atver tieši savu jauno tabulu.

```mermaid
flowchart LR
    LOGIN["Pieteikšanās<br/>galvenajā serverī"] -->|"atgriežas apliecinājums<br/>(parakstīts ar noslēpumu)"| BROWSER["Pārlūks"]
    BROWSER -->|"aktivitātes sākums<br/>+ apliecinājums"| TRACKER["Aktivitātes modulis"]
    TRACKER -->|"pārbauda parakstu<br/>ar to pašu noslēpumu"| TRACKER
    TRACKER -->|"derīgs: ieraksta sesiju<br/>tabulā LietotajuSesijas"| DB[("Tabula")]
    TRACKER -.->|"nederīgs: noraida<br/>(nav piekļuves)"| BROWSER

    classDef ok fill:#047857,color:#fff;
    class TRACKER ok;
```

### 3.1. Izveido saistīto projektu tabulā

1. Atver savu jauno tabulu (1. posms) → izvēlne **Extensions** (Paplašinājumi) → **Apps Script**.
2. Atvērsies jauns saistīts projekts ar vienu noklusēto failu (parasti `Code.gs`). Izdzēs tā noklusēto saturu un ielīmē visa **`tracker.gs`** saturu — `tracker.gs` saturs ir **vienīgais skripta fails** šajā projektā. Faila nosaukums Apps Script saskarnē nav svarīgs; būtiski, lai kodā būtu tieši `tracker.gs` saturs un nekādu citu `.gs` failu.
3. Pārbaudi: projektā ir tieši šis viens skripta fails (jaunai replikai nevajag citus failus šajā projektā).

### 3.2. Ievieto tabulas ID un noslēpumu

- `tracker.gs` **7. rindā** nomaini `TRACKER_SS_ID` vērtību pret `<TAVS_TABULAS_ID>`.
- **Project settings → Script properties**: pievieno atslēgu `SHARED_SECRET` ar **tieši to pašu** `<KOPIGAIS_NOSLEPUMS>` kā 2. posmā.

> [!IMPORTANT]
> Abu projektu noslēpumiem jāsakrīt burtu pa burtam. Ja tie atšķiras, aktivitātes modulis noraidīs **visus** signālus (ieraksti neveidosies), lai gan galvenā sistēma strādās normāli — tā ir biežākā replikācijas kļūda.

### 3.3. Publicē aktivitātes moduli

1. **Deploy → New deployment → Web app** (tieši tāpat kā 2. posmā): *Execute as = Me*, *Who has access = Anyone*.
2. Nokopē URL — tas ir `<AKTIVITATES_SKRIPTA_URL>`.

> [!WARNING]
> Modulis pieņem signālus **tikai** ar derīgu galvenā servera apliecinājumu. Adrese vien nedod neko — tā ir droši zināma arī publiskajā frontend kodā. Vecos šī moduļa izvietojumus arhivē tāpat kā galvenā servera (skat. 2.4.) — aktīvam jābūt tikai vienam.

- [ ] Saistītam projektam ielīmēts `tracker.gs`
- [ ] Tabulas ID ievietots (7. rinda)
- [ ] Tas pats noslēpums ielikts Script Properties
- [ ] Jauns izvietojums izveidots, `<AKTIVITATES_SKRIPTA_URL>` nokopēts

---

## 4. Posms — saskarnes (frontend) pielāgošana un publicēšana

![Posms 4](https://img.shields.io/badge/Posms_4_of_6-Saskarne-7C3AED?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Laiks-~10_min-orange?style=for-the-badge)

```text
┌──────────────────────────────────────────────────────────────┐
│ KUR MAINĪT                 →  KO IERAKSTĪT                  │
├──────────────────────────────────────────────────────────────┤
│ js/config.js (1. rinda)     <GALVENA_SKRIPTA_URL>            │
│ js/activity.js (2. rinda)   <AKTIVITATES_SKRIPTA_URL>        │
│                             (TRACKER_URL noklusējums)         │
└──────────────────────────────────────────────────────────────┘
```

### 4.1. Ievieto abas adreses

1. Nokopē saskarnes failus savā repozitorijā (GitHub *fork*/klons vai jauns repozitorijs ar tiem pašiem failiem). Obligāti iekopē arī tukšu failu **`.nojekyll`** repozitorija saknē — bez tā statiskā mitināšana var sagrozīt lapu ceļus.
2. Failā `js/config.js` **1. rindā** nomaini `WEBAPP_URL` vērtību pret `<GALVENA_SKRIPTA_URL>`.
3. Failā `js/activity.js` **2. rindā** nomaini `TRACKER_URL` noklusēto vērtību pret `<AKTIVITATES_SKRIPTA_URL>`.

> [!CAUTION]
> Nekad neieliec šajos failos noslēpumu, tabulas ID vai paroles. Adreses ir publiskas pēc konstrukcijas — drošība balstās servera pārbaudēs, nevis adreses slepenībā.

> [!NOTE]
> Pilns instalācijai specifisko vērtību saraksts frontendā (pārbaudīts pret kodu): mainās tikai abas deployment adreses (`WEBAPP_URL`, `TRACKER_URL` noklusējums) un versijas vērtības (4.3.). CDN bibliotēku adreses ar SRI integritātes hashiem (XLSX, Chart.js, datalabels, Font Awesome) ir vienādas visām kopijām — tās nemaini. Visu tīkla pieprasījumu mērķi ir tikai šīs divas adreses; tabulu ID, noslēpumu un e-pastu frontendā nav. Kosmētika: lapu `<title>` beidzas ar sistēmas nosaukumu — to vari pārsaukt pēc vēlēšanās, funkciju tas neietekmē.

### 4.2. Publicē saskarni

1. GitHub: repozitorijs → **Settings → Pages** → *Deploy from a branch* → filiāle `main`, mape `/ (root)` → **Save**.
2. Pēc minūtes–pāris minūtēm saskarne būs pieejama mitināšanas adresē. Pārliecinies, ka ielādējas pieteikšanās ekrāns (nevis kļūda 404).

### 4.3. Kešatmiņas piezīme

Saskarnes faili tiek ielādēti ar versijas parametriem. Pēc jebkādas adreses vai koda maiņas:

- palielini `APP_VERSION` vērtību `js/config.js` failā (piem., no `2.1.14` uz `2.1.15`),
- visos HTML failos nomaini `config.js?v=` parametra skaitli par vienu,
- un pārbaudi pārlūkā ar **Ctrl+F5** (cietā pārlādēšana).

Bez tam lietotāji var turpināt redzēt veco versiju ar vecajām adresēm.

- [ ] Abas adreses ievietotas (`config.js`, `activity.js`)
- [ ] `.nojekyll` ir repozitorija saknē
- [ ] GitHub Pages ieslēgts, pieteikšanās ekrāns ielādējas

---

## 5. Posms — pirmā palaišana, administrators un „dūmu tests”

![Posms 5](https://img.shields.io/badge/Posms_5_of_6-Parbaudes-DC2626?style=for-the-badge)
![Laiks](https://img.shields.io/badge/Laiks-~15_min-orange?style=for-the-badge)

### 5.1. Izveido pirmo administratoru (pirms jebkādas pieteikšanās)

Tā kā īpaša „pirmā darbinieka” iespēja sistēmā vairs nepastāv (drošības iemeslu dēļ), pirmais administrators jāieraksta tabulā **manuāli**:

1. Atver lapu `Darbinieki` savā tabulā un 2. rindā aizpildi:

   | Kolonna | Vērtība |
   |---|---|
   | `employee_id` | piemēram, `D001` (unikāls ID) |
   | `employee_name` | Administratora vārds un uzvārds |
   | `pin` | Pagaidu PIN (piem., 6 cipari) — **tikai sākumam** |
   | `role` | `ADMIN` |
   | `active` | `TRUE` |

2. Piesakies saskarnē ar šo kontu un pagaidu PIN. **Pirmajā pieteikšanās reizē** sistēma pagaidu PIN pārvērtīs drošā hash formā un `pin` kolonnu iztīrīs — pārbaudi, ka kolonna C šai rindai kļūst tukša un parādās kolonnas F–K.

> [!WARNING]
> Pagaidu PIN nedrīkst palikt ilgāk par pirmo pieteikšanos. Uzreiz pēc tam administrators caur **Lietotāji → Labot** uzstāda īstos PIN kodus pārējiem darbiniekiem un tos nodod **klātienē** (ne e-pastā, ne ziņojumapmaiņā). Jaunu PIN katram darbiniekam personīgi — nekad kopīgu visiem.

### 5.2. Pieteikšanās un sesiju plūsma (ko tu redzēsi)

```mermaid
sequenceDiagram
    participant U as Darbinieks (pārlūks)
    participant S as Galvenais serveris
    participant D as Datubāze
    participant A as Aktivitātes modulis
    U->>S: Pieteikšanās (darbinieks + PIN)
    S->>D: PIN hash pārbaude, konta statuss, bloķēšanas skaitītājs
    D-->>S: atbilst / neatbilst
    alt PIN nepareizs
        S-->>U: ģenērisks atteikums (skaitītājs +1)
    else PIN pareizs
        S->>D: Sesijas ieraksts (tikai hash no tokena)
        S-->>U: Sesijas tokens (derīgs 8 h) + aktivitātes apliecinājums
        U->>A: Aktivitātes sākums + apliecinājums
        A->>A: Paraksta pārbaude ar kopīgo noslēpumu
        A->>D: Darba sesijas ieraksts
        U->>U: Atlikušā laika atskaite (brīdinājumi 10 min / 2 min)
        U->>U: 8 h beigās: automātiska izrakstīšanās
    end
```

### 5.3. Dūmu testa kontrolsaraksts (izpildi visu — tas ir ~15 minūtes)

**Pamata plūsma**
- [ ] Pieteikšanās ar administratora kontu strādā; izvēlne rāda visas sadaļas
- [ ] Izveido testa klientu (statuss `Aktīvs`) un testa nodarbību ar visu kaskādi (veids → mērķis → problēma → uzdevums); saglabājas bez kļūdas
- [ ] Nodarbību vēsturē ieraksts redzams; labošana strādā
- [ ] Eksports uz veidni: atveras aizpildīts Excel dokuments ar testa ierakstu
- [ ] Statistika atveras un rāda grafikus (ja tukši — pēc testa ierakstiem jābūt redzamiem)

**Lomas un tiesības (izmanto otro, testa kontu ar lomu `USER`)**
- [ ] `USER` konts redz tikai savus ierakstus un nevar dzēst nodarbības
- [ ] `USER` nevar atvērt lietotāju pārvaldību un iestatījumus (sadaļas nav pieejamas)
- [ ] Pagaidu testa kontus pēc pārbaudes deaktivizē vai dzēš

**Drošības mehānismi**
- [ ] **Bloķēšana:** ar testa kontu 5× ievada nepareizu PIN → 6. mēģinājums (arī ar pareizu PIN) tiek noraidīts kā bloķēts; administrators Lietotāji lapā nospiež **Atbloķēt** → pieteikšanās atkal strādā. (Nekad nemēģini šo ar īstu kontu!)
- [ ] **Sesijas taimeris:** piesakies → jebkurā lapā **pēc** pieteikšanās (funkcija dzīvo `js/layout.js` un ir pieejama visās iekšējās lapās; pieteikšanās ekrānā `index.html` tās nav) nospied **F12** → cilne **Console** → ieraksti `srsSessionTest(0.5)` un Enter → pēc ~30 sekundēm programma automātiski izraksta un pieteikšanās lapā rāda paziņojumu par beigušos sesiju. Arguments ir minūtes: `0.5` = 30 sekundes, pilns scenārijs: `srsSessionTest(12)`. Testa āķis apzināti atstāts kodā — tas maina tikai sava pārlūka lokālo termiņu un servera sesijas derīgumu neietekmē.
- [ ] **Pārlūka aizvēršana:** piesakies → aizver pārlūku pilnībā → atver no jauna → esi izrakstīts (sesija dzīvo tikai atvērtā pārlūkā)
- [ ] **Audits:** lapā `Notikumu_Logs` ir ieraksti par pieteikšanās panākumu, testa bloķēšanu/atbloķēšanu un eksportu
- [ ] **Aktivitāte:** lapā `LietotajuSesijas` ir izveidojusies tava darba sesija ar sākuma laiku un statusu

<details>
<summary>🔍 Detalizēti: ko pārbaudīt tabulās pēc dūmu testa</summary>

- `Darbinieki`: administratora rindā kolonna `pin` tukša; F–K kolonnas aizpildītas; testa kontam pēc bloķēšanas testa `failed_attempts` un `locked` vērtības atbilst notikušajam.
- `Sesijas`: katrai pieteikšanās reizei jauna rinda ar statusu `active`, `revoked` (pēc izrakstīšanās) vai `expired`.
- `Notikumu_Logs`: ieraksti par katru nozīmīgo darbību ar laiku, darbinieku un tipu — **bez** jebkādām kodu/tokenu vērtībām.
- `LietotajuSesijas`: rindas ar tavu vārdu un ieraksta ID; statuss mainās pēc izrakstīšanās.

Ja kāds no šiem ierakstiem neparādās — skati 6. posma tabulu.

</details>

- [ ] Viss dūmu tests izpildīts; testa dati sakopti vai deaktivizēti

---

## 6. Ātrā palīdzība — „Ja kaut kas nestrādā”

![Posms 6](https://img.shields.io/badge/Posms_6_of_6-Pal%C4%ABdz%C4%ABba-111827?style=for-the-badge)

| Simptoms (ko redz lietotājs) | Iespējamais iemesls | Kur skatīties un kā salabot (~1 min) |
|---|---|---|
| Pieteikšanās ekrānā darbinieku saraksts tukšs | Saskarne nesasniedz galveno serveri vai adrese nepareiza | atver `js/config.js` — salīdzini `WEBAPP_URL` ar publicēšanas loga URL (2. posms); pārliecinies, ka URL beidzas ar `/exec` |
| Vienmēr „Nepareizs PIN” (arī ar pareizu) | Konts bloķēts, vai migrācija nav notikusi | Lapa `Darbinieki`: administrators atbloķē (Lietotāji → Atbloķēt); pārliecinies, ka kolonna `pin` pagaidu sākumam tika aizpildīta (5.1.) |
| Pēc dažām minūtēm programma pati izraksta | Atlikušais „srs_session_deadline” no vecākas sesijas | Piesakies no jauna — pieteikšanās termiņu pārraksta; pārliecinies, ka jaunā versija ielādēta (Ctrl+F5) |
| Aktivitātes ieraksti neveidojas, pārējais strādā | Noslēpumu nesakrišana starp projektiem vai nepareiza aktivitātes adrese | Script Properties **abos** projektos — vērtībai jābūt identiskai; `js/activity.js` 2. rinda = 3. posma URL |
| Aktivitātes modulis atbild „nav piekļuves” jebkuram signālam | Tas pats: apliecinājumu paraksta ar citu noslēpumu | Skati iepriekšējo rindu; pēc noslēpuma labošanas lietotāji piesakās no jauna |
| Eksports neizdodas / kļūda par veidni | Veidnes ID vai lapas nosaukums nepareizs | `excel-veidne.gs` 8. rinda = `<VEIDNES_TABULAS_ID>`; lapas nosaukums tabulā = tieši `Nodarbību gaita` |
| Pārlūkā vecā versija / vecās adreses | Kešatmiņa | Palielini `APP_VERSION` (`config.js`) un `config.js?v=` skaitli HTML failos; Ctrl+F5 (skat. 4.3.) |
| Jaunas lapas (`Sesijas`, `Notikumu_Logs`) neparādās | Serveris nesaņem vai noraida pieprasījumus | Pārbaudi galvenā servera izvietojumu (2.4.): *Execute as = Me*, *Who has access = Anyone*; pārliecinies, ka saskarnes adrese ir jaunākā |
| Klases (kaskādes) izvēlnes tukšas | Nav ierakstu klasifikatoros | Administrators → Kaskāžu pārvaldība: izveido vismaz vienu veidu → mērķi → problēmu → uzdevumu ķēdi |
| „Aizvērās programma” bez brīdinājumiem | Agrāks termiņš no cita pārlūka/atvērtās cilnes | Tā ir norma: termiņš ir viens visam pārlūkam. Piesakies no jauna visās vajadzīgajās cilnēs pēc kārtas |

> [!TIP]
> Vispārīgs princips diagnostikā: ja **dati neatveras** — skaties galveno serveri (2. posms). Ja **aktivitāte nestrādā, bet dati strādā** — skaties noslēpumu un aktivitātes moduli (3. posms). Ja **izskatās veca versija** — skaties kešatmiņu (4.3.).

---

## Pielikums A. Jaunas sistēmas kopijas drošības minimums

- [ ] Katrai organizācijai — **savs** `<KOPIGAIS_NOSLEPUMS>` (nekad nekopē no citas instalācijas)
- [ ] Katram darbiniekam — personīgs PIN, nodots klātienē; kopīgas paroles nav
- [ ] Tabulas koplietošana — tikai īpašniekam; īpašnieka Google kontam ieslēgta divu faktoru autentifikācija
- [ ] Aktīvs ir **viens** izvietojums katram serverim; vecie arhivēti
- [ ] Publiskajā repozitorijā — tikai saskarnes faili un konceptuāla dokumentācija; servera kods un šī instrukcija ar aizpildītām vērtībām paliek lokāli

## Pielikums B. Sistēmas atjaunināšana vēlāk

1. Ielīmē jauno kodu Apps Script redaktorā (pirms tam saglabā lokālu rezerves kopiju).
2. **Deploy → New deployment** ar to pašu konfigurāciju (Me / Anyone) → jauna adrese.
3. Nomaini adresi saskarnē (4.1.), palielini versijas skaitļus (4.3.), publicē.
4. Kad jaunā versija pārbaudīta — arhivē veco izvietojumu.
5. Ja mainījies aktivitātes modulis — atkārto 3. posmu un nomaini otro adresi.

---

*Instrukcija sagatavota balstoties uz reālo projekta struktūru. Vietturu vērtības aizpildīšanas brīdī dokumentam nekad nepievieno reālus noslēpumus.*
