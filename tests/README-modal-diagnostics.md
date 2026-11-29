# Modāla loga diagnostikas testi

Automatizēti Playwright testi modālā loga centrēšanas, izmēru un uzvedības pārbaudei.

## Instalācija

```bash
npm install -D @playwright/test
npx playwright install chromium
```

## Izpilde

### Lokāli (bez paroles)
```bash
# 1. Startē lokālo serveri
npx serve .

# 2. Atver http://localhost:3000/pages/jauna-nodarbiba.html pārlūkā, pieslēdzies

# 3. Izpildi testus (ar cookies/sesiju)
TEST_BASE_URL=http://localhost:3000 npx playwright test tests/modal-diagnostics.spec.js --reporter=line
```

### Live vietnē (ar paroli)
```bash
TEST_BASE_URL=https://aprupessistema2006.github.io/SocialRehabilitationSystem TEST_PASSWORD=tava_parole npx playwright test tests/modal-diagnostics.spec.js --reporter=line
```

## Testējamie viewport izmēri

- 1366 × 768 (lielāko daļu no datoriem)
- 1440 × 900 (MacBook Air)
- 1920 × 1080 (Full HD monitori)
- 2560 × 1440 (QHD monitori)
- 3840 × 2160 (4K monitori)
- 1280 × 800 (vairāki laptopi)
- 768 × 1024 (iPad portrēta)
- 390 × 844 (iPhone 12/13/14 portrēta)

## Pārbaudes

Katram viewport:
1. ✅ **Centēšana** - horizontālā un vertikālā novirze ≤ 1px no viewport centra
2. ✅ **Robežas** - logs pilnībā viewport iekšā
3. ✅ **Drag** - logs seko peles kustībai bez lēcieniem
4. ✅ **Resize** - logs maina izmēru robežās (480-980px platumā, 360-920px augstumā)
5. ✅ **Atkārtota centrēšana** - pēc aizvēršanas un atvēršanas atkal centrā

## Rezultāti

Testi ģenerē:
- `tests/reports/modal-diagnostics-{timestamp}.json` - detalizēti dati
- `tests/reports/modal-diagnostics-{timestamp}.html` - vizuālais pārskats ar screenshotiem
- `tests/screenshots/` - ekrānuzņēmumi katram viewport

## Pārskata saturs

HTML pārskatā:
- Testa datums/laiks
- Ekrāna un viewport parametri (screen.width, window.innerWidth, utt.)
- Modālā loga izmēri un koordinātas
- Aprēķinātais centra punkts
- Horizontālā un vertikālā novirze (ar krāsu kodējumu: zaļa = OK, sarkana = FAIL)
- Visa loga mala koordinātu tabula
- Drag/Resize testa rezultāti
- Ekrānuzņēmums ar atvērtu modālo logu

## Pieļaujamā novirze

`MAX_DEVIATION_PX = 1` - absolūtā horizontālā un vertikālā novirze nedrīkst pārsniegt 1 CSS pikseli.