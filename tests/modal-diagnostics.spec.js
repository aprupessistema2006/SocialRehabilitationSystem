const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const VIEWPORTS = [
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '2560x1440', width: 2560, height: 1440 },
  { name: '3840x2160', width: 3840, height: 2160 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 }
];

const MAX_DEVIATION_PX = 1;
// LIVE SITE: https://aprupessistema2006.github.io/SocialRehabilitationSystem - PASSWORD PROTECTED
// For local testing: npx serve .  (then use http://localhost:3000)
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const ACCESS_PASSWORD = process.env.TEST_PASSWORD || '';

async function getScreenInfo(page) {
  return await page.evaluate(() => ({
    screen: {
      width: screen.width,
      height: screen.height,
      availWidth: screen.availWidth,
      availHeight: screen.availHeight,
      devicePixelRatio: window.devicePixelRatio
    },
    window: {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      outerWidth: window.outerWidth,
      outerHeight: window.outerHeight
    },
    document: {
      clientWidth: document.documentElement.clientWidth,
      clientHeight: document.documentElement.clientHeight
    }
  }));
}

async function getModalMetrics(page) {
  return await page.evaluate(() => {
    const dialog = document.querySelector('.sp-modal-dialog');
    if (!dialog) return null;
    const rect = dialog.getBoundingClientRect();
    return {
      x: rect.x,
      y: rect.y,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      left: rect.left,
      width: rect.width,
      height: rect.height
    };
  });
}

async function calculateDeviation(page, viewportWidth, viewportHeight) {
  const modal = await getModalMetrics(page);
  if (!modal) return null;

  const viewportCenterX = viewportWidth / 2;
  const viewportCenterY = viewportHeight / 2;
  const modalCenterX = modal.left + modal.width / 2;
  const modalCenterY = modal.top + modal.height / 2;

  return {
    viewportCenter: { x: viewportCenterX, y: viewportCenterY },
    modalCenter: { x: modalCenterX, y: modalCenterY },
    horizontalDeviation: Math.round((modalCenterX - viewportCenterX) * 100) / 100,
    verticalDeviation: Math.round((modalCenterY - viewportCenterY) * 100) / 100,
    withinViewport: modal.left >= 0 && modal.top >= 0 && modal.right <= viewportWidth && modal.bottom <= viewportHeight,
    modal
  };
}

async function handleAccessPage(page) {
  const passwordInput = page.locator('textbox[name="Kopējā piekļuves parole"], input[placeholder="Ievadiet paroli"], input[type="password"]').first();
  const continueBtn = page.locator('button:has-text("Turpināt"), button:has-text("Continue")').first();
  
  if (ACCESS_PASSWORD && await passwordInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    await passwordInput.fill(ACCESS_PASSWORD);
    await continueBtn.click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
  }
}

async function openActivityPicker(page) {
  await page.goto(`${BASE_URL}/pages/jauna-nodarbiba.html`);
  await page.waitForLoadState('networkidle');
  await handleAccessPage(page);
  await page.waitForSelector('#spTriggerNv', { state: 'visible', timeout: 15000 });
  await page.click('#spTriggerNv');
  await page.waitForSelector('.sp-modal:not([hidden])', { state: 'visible', timeout: 5000 });
  await page.waitForSelector('.sp-modal-dialog', { state: 'visible', timeout: 5000 });
  await page.waitForTimeout(300);
}

async function closeModal(page) {
  await page.click('#spModalClose');
  await page.waitForSelector('.sp-modal[hidden]', { state: 'attached', timeout: 3000 });
}

async function testDrag(page, viewportWidth, viewportHeight) {
  const header = await page.locator('.sp-modal-head');
  const dialog = await page.locator('.sp-modal-dialog');
  
  const initialRect = await dialog.boundingBox();
  if (!initialRect) return { success: false, error: 'Dialog not found' };

  const startX = initialRect.x + initialRect.width / 2;
  const startY = initialRect.y + 20;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  
  const targetX = startX + 200;
  const targetY = startY + 150;
  await page.mouse.move(targetX, targetY, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);

  const afterDragRect = await dialog.boundingBox();
  if (!afterDragRect) return { success: false, error: 'Dialog not found after drag' };

  const moved = Math.abs(afterDragRect.x - initialRect.x) > 5 || Math.abs(afterDragRect.y - initialRect.y) > 5;
  const withinBounds = afterDragRect.x >= 0 && afterDragRect.y >= 0 && 
                       afterDragRect.x + afterDragRect.width <= viewportWidth &&
                       afterDragRect.y + afterDragRect.height <= viewportHeight;

  return {
    success: moved && withinBounds,
    initialPosition: { x: initialRect.x, y: initialRect.y },
    finalPosition: { x: afterDragRect.x, y: afterDragRect.y },
    moved,
    withinBounds
  };
}

async function testResize(page, viewportWidth, viewportHeight) {
  const seHandle = await page.locator('.sp-resize-se');
  const dialog = await page.locator('.sp-modal-dialog');
  
  const initialRect = await dialog.boundingBox();
  if (!initialRect) return { success: false, error: 'Dialog not found' };

  const handleBox = await seHandle.boundingBox();
  if (!handleBox) return { success: false, error: 'Resize handle not found' };

  const startX = handleBox.x + handleBox.width / 2;
  const startY = handleBox.y + handleBox.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  
  const targetX = startX + 150;
  const targetY = startY + 100;
  await page.mouse.move(targetX, targetY, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);

  const afterResizeRect = await dialog.boundingBox();
  if (!afterResizeRect) return { success: false, error: 'Dialog not found after resize' };

  const resized = afterResizeRect.width > initialRect.width || afterResizeRect.height > initialRect.height;
  const withinLimits = afterResizeRect.width >= 480 && afterResizeRect.height >= 360 &&
                       afterResizeRect.width <= Math.min(980, viewportWidth - 24) &&
                       afterResizeRect.height <= Math.min(920, viewportHeight - 24);

  return {
    success: resized && withinLimits,
    initialSize: { width: initialRect.width, height: initialRect.height },
    finalSize: { width: afterResizeRect.width, height: afterResizeRect.height },
    resized,
    withinLimits
  };
}

async function takeScreenshot(page, viewportName) {
  const screenshotDir = path.join(__dirname, 'screenshots');
  if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });
  const filename = `modal-${viewportName}-${Date.now()}.png`;
  const filepath = path.join(screenshotDir, filename);
  await page.screenshot({ path: filepath, fullPage: false });
  return filename;
}

function generateHtmlReport(results, timestamp) {
  const reportDir = path.join(__dirname, 'reports');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  
  const html = `
<!DOCTYPE html>
<html lang="lv">
<head>
  <meta charset="UTF-8">
  <title>Modāla loga diagnostikas pārskats</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 20px; background: #0f0a1e; color: #f8fafc; }
    h1 { color: #c084fc; }
    .summary { background: rgba(139,92,246,.15); border: 1px solid rgba(168,85,247,.3); border-radius: 12px; padding: 20px; margin-bottom: 20px; }
    .test-case { background: rgba(15,10,30,.8); border: 1px solid rgba(168,85,247,.2); border-radius: 12px; padding: 20px; margin-bottom: 16px; }
    .pass { border-left: 4px solid #22c55e; }
    .fail { border-left: 4px solid #f43f5e; }
    .metric { display: inline-block; background: rgba(168,85,247,.1); border-radius: 6px; padding: 8px 12px; margin: 4px; font-family: monospace; }
    .deviation-ok { color: #22c55e; }
    .deviation-fail { color: #f43f5e; font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid rgba(168,85,247,.15); }
    th { color: #c084fc; }
    img { max-width: 100%; border-radius: 8px; border: 1px solid rgba(168,85,247,.2); margin-top: 10px; }
    .error { color: #f43f5e; background: rgba(244,63,94,.1); padding: 10px; border-radius: 8px; margin-top: 10px; }
  </style>
</head>
<body>
  <h1>📊 Modāla loga diagnostikas pārskats</h1>
  <p>Ģenerēts: ${new Date(timestamp).toLocaleString('lv-LV')}</p>
  <div class="summary">
    <h2>Kopsavilkums</h2>
    <p>Kopējie testi: ${results.length}</p>
    <p>Veiksmīgi: ${results.filter(r => r.centeringPass && r.boundsPass).length}</p>
    <p>Neveiksmīgi: ${results.filter(r => !r.centeringPass || !r.boundsPass).length}</p>
  </div>
  ${results.map(r => `
    <div class="test-case ${r.centeringPass && r.boundsPass ? 'pass' : 'fail'}">
      <h3>${r.viewport.name} (${r.viewport.width}×${r.viewport.height})</h3>
      <div class="metric">Viewport: ${r.screen.window.innerWidth}×${r.screen.window.innerHeight}</div>
      <div class="metric">Modal: ${r.deviation?.modal?.width?.toFixed(0)}×${r.deviation?.modal?.height?.toFixed(0)}</div>
      <div class="metric">Modal Center: ${r.deviation?.modalCenter?.x?.toFixed(1)}, ${r.deviation?.modalCenter?.y?.toFixed(1)}</div>
      <div class="metric">Viewport Center: ${r.deviation?.viewportCenter?.x?.toFixed(1)}, ${r.deviation?.viewportCenter?.y?.toFixed(1)}</div>
      <div class="metric">
        Horizontal Deviation: <span class="${Math.abs(r.deviation?.horizontalDeviation || 0) <= MAX_DEVIATION_PX ? 'deviation-ok' : 'deviation-fail'}">${r.deviation?.horizontalDeviation?.toFixed(2) || 'N/A'}px</span>
      </div>
      <div class="metric">
        Vertical Deviation: <span class="${Math.abs(r.deviation?.verticalDeviation || 0) <= MAX_DEVIATION_PX ? 'deviation-ok' : 'deviation-fail'}">${r.deviation?.verticalDeviation?.toFixed(2) || 'N/A'}px</span>
      </div>
      <div class="metric">Within Viewport: ${r.deviation?.withinViewport ? '✅' : '❌'}</div>
      <div class="metric">Centering: ${r.centeringPass ? '✅ PASS' : '❌ FAIL'}</div>
      <div class="metric">Bounds: ${r.boundsPass ? '✅ PASS' : '❌ FAIL'}</div>
      <div class="metric">Drag: ${r.drag?.success ? '✅' : '❌'}</div>
      <div class="metric">Resize: ${r.resize?.success ? '✅' : '❌'}</div>
      ${r.error ? `<div class="error">${r.error}</div>` : ''}
      ${r.screenshot ? `<img src="screenshots/${r.screenshot}" alt="Screenshot">` : ''}
    </div>
  `).join('')}
</body>
</html>
  `;
  const reportPath = path.join(reportDir, `modal-diagnostics-${timestamp}.html`);
  fs.writeFileSync(reportPath, html);
  return reportPath;
}

function generateJsonReport(results, timestamp) {
  const reportDir = path.join(__dirname, 'reports');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  const json = JSON.stringify({ timestamp, maxDeviationPx: MAX_DEVIATION_PX, results }, null, 2);
  const reportPath = path.join(reportDir, `modal-diagnostics-${timestamp}.json`);
  fs.writeFileSync(reportPath, json);
  return reportPath;
}

for (const viewport of VIEWPORTS) {
  test(`Modal centering & diagnostics - ${viewport.name}`, async ({ page }) => {
    const timestamp = Date.now();
    const results = [];
    
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    
    const screenInfo = await getScreenInfo(page);
    
    await openActivityPicker(page);
    await page.waitForTimeout(500);
    
    const deviation = await calculateDeviation(page, viewport.width, viewport.height);
    const screenshot = await takeScreenshot(page, viewport.name);
    
    const dragResult = await testDrag(page, viewport.width, viewport.height);
    await closeModal(page);
    await page.waitForTimeout(300);
    
    await openActivityPicker(page);
    await page.waitForTimeout(300);
    const resizeResult = await testResize(page, viewport.width, viewport.height);
    await closeModal(page);
    
    const centeringPass = deviation && Math.abs(deviation.horizontalDeviation) <= MAX_DEVIATION_PX && Math.abs(deviation.verticalDeviation) <= MAX_DEVIATION_PX;
    const boundsPass = deviation?.withinViewport === true;
    
    const result = {
      viewport,
      timestamp: new Date().toISOString(),
      screen: screenInfo,
      deviation,
      centeringPass,
      boundsPass,
      drag: dragResult,
      resize: resizeResult,
      screenshot
    };
    
    results.push(result);
    
    const jsonPath = generateJsonReport(results, timestamp);
    const htmlPath = generateHtmlReport(results, timestamp);
    
    console.log(`\n=== ${viewport.name} ===`);
    console.log(`Viewport: ${viewport.width}×${viewport.height}`);
    console.log(`Modal: ${deviation?.modal?.width?.toFixed(0)}×${deviation?.modal?.height?.toFixed(0)}`);
    console.log(`Center deviation: H=${deviation?.horizontalDeviation?.toFixed(2)}px V=${deviation?.verticalDeviation?.toFixed(2)}px`);
    console.log(`Centering: ${centeringPass ? 'PASS' : 'FAIL'}`);
    console.log(`Bounds: ${boundsPass ? 'PASS' : 'FAIL'}`);
    console.log(`Drag: ${dragResult.success ? 'PASS' : 'FAIL'}`);
    console.log(`Resize: ${resizeResult.success ? 'PASS' : 'FAIL'}`);
    console.log(`JSON: ${jsonPath}`);
    console.log(`HTML: ${htmlPath}`);
    
    expect(centeringPass).toBeTruthy();
    expect(boundsPass).toBeTruthy();
    expect(dragResult.success).toBeTruthy();
    expect(resizeResult.success).toBeTruthy();
  });
}