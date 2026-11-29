# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests\modal-diagnostics.spec.js >> Modal centering & diagnostics - 768x1024
- Location: tests\modal-diagnostics.spec.js:549:3

# Error details

```
Error: expect(received).toBeTruthy()

Received: false
```

# Page snapshot

```yaml
- generic [ref=f3e2]:
  - complementary [ref=f3e3]:
    - generic [ref=f3e4]:
      - generic [ref=f3e5]: Sociālās rehabilitācijas sistēma
      - generic [ref=f3e10]: ADMIN
    - navigation [ref=f3e12]:
      - generic [ref=f3e13]: Darbi un nodarbības
      - link "Sākums" [ref=f3e14] [cursor=pointer]:
        - /url: sakums.html
      - link "Jauna nodarbība" [ref=f3e16] [cursor=pointer]:
        - /url: jauna-nodarbiba.html
      - link "Nodarbību vēsture" [ref=f3e18] [cursor=pointer]:
        - /url: nodarbibu-vesture.html
      - generic [ref=f3e20]: Klienti
      - link "Klienti" [ref=f3e21] [cursor=pointer]:
        - /url: klienti.html
      - link "Klienta profils" [ref=f3e23] [cursor=pointer]:
        - /url: klienta-profilis.html
      - generic [ref=f3e25]: Sistēmas administracija
      - link "Kaskādes" [ref=f3e26] [cursor=pointer]:
        - /url: kaskades.html
      - link "Lietotāji" [ref=f3e28] [cursor=pointer]:
        - /url: lietotaji.html
      - link "Iestatījumi" [ref=f3e30] [cursor=pointer]:
        - /url: iestatijumi.html
      - generic [ref=f3e32]: Analīze
      - link "Statistika" [ref=f3e33] [cursor=pointer]:
        - /url: statistika.html
    - link "Iziet" [ref=f3e36] [cursor=pointer]:
      - /url: "#"
  - main [ref=f3e37]:
    - generic [ref=f3e38]:
      - button "Atvērt navigācijas izvēlni" [ref=f3e39] [cursor=pointer]: ☰
      - heading "Jauna nodarbība" [level=1] [ref=f3e40]
    - generic [ref=f3e41]:
      - generic [ref=f3e42]:
        - heading "Jauna nodarbība" [level=2] [ref=f3e43]
        - paragraph [ref=f3e44]: Reģistrēt jaunu sociālās rehabilitācijas nodarbību
      - generic [ref=f3e45]:
        - generic [ref=f3e46]:
          - heading "Nodarbības pamatinformācija" [level=3] [ref=f3e48]
          - generic [ref=f3e49]:
            - generic [ref=f3e50]:
              - generic [ref=f3e51]: Klients *
              - combobox "Klients *" [ref=f3e52]:
                - option "Izvēlieties..." [selected]
            - generic [ref=f3e53]:
              - generic [ref=f3e54]: Datums *
              - textbox "Datums *" [ref=f3e55]: 2026-11-29
            - generic [ref=f3e56]:
              - generic [ref=f3e57]: Darbinieks
              - textbox "Darbinieks" [ref=f3e58]
        - generic [ref=f3e59]:
          - generic [ref=f3e60]:
            - heading "Nodarbības kaskādes izvēles" [level=3] [ref=f3e61]
            - paragraph [ref=f3e62]: Izvēlieties soli pa solim. Meklējiet tekstā, lai ātri atrastu vajadzīgo.
          - generic [ref=f3e63]:
            - generic "Kaskādes soļi" [ref=f3e64]:
              - button "1 Nodarbība" [ref=f3e65] [cursor=pointer]:
                - generic [ref=f3e66]: "1"
                - generic [ref=f3e67]: Nodarbība
              - button "2 Mērķis" [ref=f3e69]:
                - generic [ref=f3e70]: "2"
                - generic [ref=f3e71]: Mērķis
              - button "3 Problēma" [ref=f3e73]:
                - generic [ref=f3e74]: "3"
                - generic [ref=f3e75]: Problēma
              - button "4 Uzdevums" [ref=f3e77]:
                - generic [ref=f3e78]: "4"
                - generic [ref=f3e79]: Uzdevums
            - generic [ref=f3e81]:
              - generic [ref=f3e82]: "Pilnība: 0% (0 no 4 solī)"
              - generic [ref=f3e83]:
                - checkbox "Auto-izvēles režīms" [checked] [ref=f3e84] [cursor=pointer]
                - generic [ref=f3e85] [cursor=pointer]: Auto-izvēles režīms
            - generic [ref=f3e87]:
              - generic [ref=f3e88]: Nodarbības nosaukums *
              - button "Nodarbības nosaukums *" [active] [ref=f3e89] [cursor=pointer]:
                - generic [ref=f3e90]: Izvēlieties nodarbības veidu...
                - generic [ref=f3e91]:
                  - generic [ref=f3e92]: Atvērt
                  - generic [ref=f3e93]: ↗
            - generic [ref=f3e94]:
              - generic [ref=f3e95]: Mērķis *
              - button "Mērķis *" [ref=f3e96]:
                - generic [ref=f3e97]: Vispirms izvēlieties nodarbības nosaukumu
                - generic [ref=f3e98]: ↗
            - generic [ref=f3e100]:
              - generic [ref=f3e101]: Klienta problēma *
              - button "Klienta problēma *" [ref=f3e102]:
                - generic [ref=f3e103]: Vispirms izvēlieties mērķi
                - generic [ref=f3e104]: ↗
            - generic [ref=f3e106]:
              - generic [ref=f3e107]: Uzdevums *
              - button "Uzdevums *" [ref=f3e108]:
                - generic [ref=f3e109]: Vispirms izvēlieties klienta problēmu
                - generic [ref=f3e110]: ↗
            - generic [ref=f3e112]:
              - heading "Nodarbības apraksts" [level=3] [ref=f3e114]
              - generic [ref=f3e115]:
                - generic [ref=f3e116]:
                  - generic [ref=f3e117]: Saglabātas atbildes / predloġi
                  - combobox "Saglabātas atbildes / predloġi" [ref=f3e118]:
                    - option "Izvēlieties saglabāto..." [selected]
                  - textbox "Jauns nosaukums..." [ref=f3e119]
                  - generic [ref=f3e120]:
                    - button "Saglabā kā jaunu" [ref=f3e121] [cursor=pointer]
                    - button "Notīrīt laukus" [ref=f3e122] [cursor=pointer]
                - generic [ref=f3e123]:
                  - generic [ref=f3e124]: Refleksija
                  - combobox "Refleksija" [ref=f3e125]:
                    - option "Izvēlieties..." [selected]
                    - option "Pozitīva"
                    - option "Neutrāla"
                    - option "Negatīva"
                - generic [ref=f3e126]:
                  - generic [ref=f3e127]: Klienta sadarbība un motivācija
                  - combobox "Klienta sadarbība un motivācija" [ref=f3e128]:
                    - option "Izvēlieties..." [selected]
                    - option "Augsta"
                    - option "Vidēja"
                    - option "Zema"
                - generic [ref=f3e129]:
                  - generic [ref=f3e130]: Nodarbības gaita
                  - combobox "Nodarbības gaita" [ref=f3e131]:
                    - option "Izvēlieties..." [selected]
                    - option "Paceli jūtā"
                    - option "Neutrāli"
                    - option "Savākurbi"
                - generic [ref=f3e132]:
                  - generic [ref=f3e133]: Klienta garastāvoklis
                  - combobox "Klienta garastāvoklis" [ref=f3e134]:
                    - option "Izvēlieties..." [selected]
                    - option "Normāls"
                    - option "Pieņemams"
                    - option "Jābūt uzmanīgam"
                - generic [ref=f3e135]:
                  - generic [ref=f3e136]: Nodarbības vērtējums
                  - combobox "Nodarbības vērtējums" [ref=f3e137]:
                    - option "Izvēlieties..." [selected]
                    - option "1 – ļoti slikti"
                    - option "2 – slikti"
                    - option "3 – vidēji"
                    - option "4 – labi"
                    - option "5 – izcili"
                - generic [ref=f3e138]:
                  - generic [ref=f3e139]: Pēc apmācību programmas tika pildīts
                  - combobox "Pēc apmācību programmas tika pildīts" [ref=f3e140]:
                    - option "Izvēlieties..." [selected]
                    - option "Jā"
                    - option "Nē"
                - generic [ref=f3e141]:
                  - generic [ref=f3e142]: Komentārs/piezīme
                  - textbox "Komentārs/piezīme" [ref=f3e143]
            - generic [ref=f3e144]:
              - button "Saglabāt" [ref=f3e145] [cursor=pointer]
              - button "Notīrīt formu" [ref=f3e146] [cursor=pointer]
              - link "Atcelt" [ref=f3e147] [cursor=pointer]:
                - /url: sakums.html
```

# Test source

```ts
  505 |     <p>Kopējie testi: ${results.length}</p>
  506 |     <p>Veiksmīgi: ${results.filter(r => r.centeringPass && r.boundsPass).length}</p>
  507 |     <p>Neveiksmīgi: ${results.filter(r => !r.centeringPass || !r.boundsPass).length}</p>
  508 |   </div>
  509 |   ${results.map(r => `
  510 |     <div class="test-case ${r.centeringPass && r.boundsPass ? 'pass' : 'fail'}">
  511 |       <h3>${r.viewport.name} (${r.viewport.width}×${r.viewport.height})</h3>
  512 |       <div class="metric">Viewport: ${r.screen.window.innerWidth}×${r.screen.window.innerHeight}</div>
  513 |       <div class="metric">Modal: ${r.deviation?.modal?.width?.toFixed(0)}×${r.deviation?.modal?.height?.toFixed(0)}</div>
  514 |       <div class="metric">Modal Center: ${r.deviation?.modalCenter?.x?.toFixed(1)}, ${r.deviation?.modalCenter?.y?.toFixed(1)}</div>
  515 |       <div class="metric">Viewport Center: ${r.deviation?.viewportCenter?.x?.toFixed(1)}, ${r.deviation?.viewportCenter?.y?.toFixed(1)}</div>
  516 |       <div class="metric">
  517 |         Horizontal Deviation: <span class="${Math.abs(r.deviation?.horizontalDeviation || 0) <= MAX_DEVIATION_PX ? 'deviation-ok' : 'deviation-fail'}">${r.deviation?.horizontalDeviation?.toFixed(2) || 'N/A'}px</span>
  518 |       </div>
  519 |       <div class="metric">
  520 |         Vertical Deviation: <span class="${Math.abs(r.deviation?.verticalDeviation || 0) <= MAX_DEVIATION_PX ? 'deviation-ok' : 'deviation-fail'}">${r.deviation?.verticalDeviation?.toFixed(2) || 'N/A'}px</span>
  521 |       </div>
  522 |       <div class="metric">Within Viewport: ${r.deviation?.withinViewport ? '✅' : '❌'}</div>
  523 |       <div class="metric">Centering: ${r.centeringPass ? '✅ PASS' : '❌ FAIL'}</div>
  524 |       <div class="metric">Bounds: ${r.boundsPass ? '✅ PASS' : '❌ FAIL'}</div>
  525 |       <div class="metric">Drag: ${r.drag?.success ? '✅' : '❌'}</div>
  526 |       <div class="metric">Resize: ${r.resize?.success ? '✅' : '❌'}</div>
  527 |       ${r.error ? `<div class="error">${r.error}</div>` : ''}
  528 |       ${r.screenshot ? `<img src="screenshots/${r.screenshot}" alt="Screenshot">` : ''}
  529 |     </div>
  530 |   `).join('')}
  531 | </body>
  532 | </html>
  533 |   `;
  534 |   const reportPath = path.join(reportDir, `modal-diagnostics-${timestamp}.html`);
  535 |   fs.writeFileSync(reportPath, html);
  536 |   return reportPath;
  537 | }
  538 | 
  539 | function generateJsonReport(results, timestamp) {
  540 |   const reportDir = path.join(__dirname, 'reports');
  541 |   if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  542 |   const json = JSON.stringify({ timestamp, maxDeviationPx: MAX_DEVIATION_PX, results }, null, 2);
  543 |   const reportPath = path.join(reportDir, `modal-diagnostics-${timestamp}.json`);
  544 |   fs.writeFileSync(reportPath, json);
  545 |   return reportPath;
  546 | }
  547 | 
  548 | for (const viewport of VIEWPORTS) {
  549 |   test(`Modal centering & diagnostics - ${viewport.name}`, async ({ page }) => {
  550 |     const timestamp = Date.now();
  551 |     const results = [];
  552 |     
  553 |     await page.setViewportSize({ width: viewport.width, height: viewport.height });
  554 |     
  555 |     const screenInfo = await getScreenInfo(page);
  556 |     
  557 |     await openActivityPicker(page);
  558 |     await page.waitForTimeout(500);
  559 |     
  560 |     const deviation = await calculateDeviation(page, viewport.width, viewport.height);
  561 |     const screenshot = await takeScreenshot(page, viewport.name);
  562 |     
  563 |     const dragResult = await testDrag(page, viewport.width, viewport.height);
  564 |     await closeModal(page);
  565 |     await page.waitForTimeout(300);
  566 |     
  567 |     await openActivityPicker(page);
  568 |     await page.waitForTimeout(300);
  569 |     const resizeResult = await testResize(page, viewport.width, viewport.height);
  570 |     await closeModal(page);
  571 |     
  572 |     const centeringPass = deviation && Math.abs(deviation.horizontalDeviation) <= MAX_DEVIATION_PX && Math.abs(deviation.verticalDeviation) <= MAX_DEVIATION_PX;
  573 |     const boundsPass = deviation?.withinViewport === true;
  574 |     
  575 |     const result = {
  576 |       viewport,
  577 |       timestamp: new Date().toISOString(),
  578 |       screen: screenInfo,
  579 |       deviation,
  580 |       centeringPass,
  581 |       boundsPass,
  582 |       drag: dragResult,
  583 |       resize: resizeResult,
  584 |       screenshot
  585 |     };
  586 |     
  587 |     results.push(result);
  588 |     
  589 |     const jsonPath = generateJsonReport(results, timestamp);
  590 |     const htmlPath = generateHtmlReport(results, timestamp);
  591 |     
  592 |     console.log(`\n=== ${viewport.name} ===`);
  593 |     console.log(`Viewport: ${viewport.width}×${viewport.height}`);
  594 |     console.log(`Modal: ${deviation?.modal?.width?.toFixed(0)}×${deviation?.modal?.height?.toFixed(0)}`);
  595 |     console.log(`Center deviation: H=${deviation?.horizontalDeviation?.toFixed(2)}px V=${deviation?.verticalDeviation?.toFixed(2)}px`);
  596 |     console.log(`Centering: ${centeringPass ? 'PASS' : 'FAIL'}`);
  597 |     console.log(`Bounds: ${boundsPass ? 'PASS' : 'FAIL'}`);
  598 |     console.log(`Drag: ${dragResult.success ? 'PASS' : 'FAIL'}`);
  599 |     console.log(`Resize: ${resizeResult.success ? 'PASS' : 'FAIL'}`);
  600 |     console.log(`JSON: ${jsonPath}`);
  601 |     console.log(`HTML: ${htmlPath}`);
  602 |     
  603 |     expect(centeringPass).toBeTruthy();
  604 |     expect(boundsPass).toBeTruthy();
> 605 |     expect(dragResult.success).toBeTruthy();
      |                                ^ Error: expect(received).toBeTruthy()
  606 |     expect(resizeResult.success).toBeTruthy();
  607 |   });
  608 | }
```