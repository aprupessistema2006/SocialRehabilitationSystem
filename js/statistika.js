/* Statistika - uber profesionāla vizualizācijas panele, augstākās klases standarts */
var ST = {
  nodarbibas: [],
  klienti: [],
  darbinieki: [],
  sakums: {},
  istatijumi: {},
  charts: [],
  colors: ['#a855f7','#ec4899','#818cf8','#f472b6','#c4b5fd','#fbcfe8','#22c55e','#f43f5e','#6366f1','#3b82f6'],
  fsTarget: null,
  filters: { dateFrom: '', dateTo: '', client: '', worker: '', year: '', month: '' },
  chartObservers: [],
  modalChart: null,
  ratingLabels: ['1 – ļoti slikti', '2 – slikti', '3 – vidēji', '4 – labi', '5 – izcili']
};

function isLightTheme(){ return document.documentElement.getAttribute('data-theme') === 'light'; }
function themeText(){ return isLightTheme() ? '#1f2430' : '#f8fafc'; }
function themeMuted(){ return isLightTheme() ? '#5b6472' : '#94a3b8'; }
function themeSub(){ return isLightTheme() ? '#3f4654' : '#cbd5e1'; }

Chart.register(ChartDataLabels);
Chart.defaults.color = themeMuted();
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 10, 30, 0.92)';
Chart.defaults.plugins.tooltip.titleColor = '#f8fafc';
Chart.defaults.plugins.tooltip.bodyColor = '#cbd5e1';
Chart.defaults.plugins.tooltip.titleFont = { weight: 'bold', size: 13 };
Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
Chart.defaults.animation.duration = 1200;
Chart.defaults.animation.easing = 'easeOutQuart';

// Re-render charts when theme changes so canvas text colors update
(function(){
  var obs = new MutationObserver(function(muts){
    muts.forEach(function(m){
      if(m.attributeName === 'data-theme'){
        Chart.defaults.color = themeMuted();
        Chart.defaults.plugins.tooltip.titleColor = '#f8fafc';
        Chart.defaults.plugins.tooltip.bodyColor = '#cbd5e1';
        try{ renderCharts(); }catch(e){}
        try{ renderYearlyChart(); }catch(e){}
      }
    });
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
async function initStatistika(){
  var u = requireUser();
  byId('statMsg').textContent = 'Ielādē analītiku...';
  try {
    await Promise.all([
      api('getSakums', { employee_id: u.id, stats: true }).then(function(r){ if (r.ok) ST.sakums = r; }),
      api('getIestatijumi').then(function(r){ ST.iestatijumi = (r.ok && r.iestatijumi) ? r.iestatijumi : {}; }),
      api('getNodarbibas', { access_token: getToken(), stats: true }).then(function(r){ ST.nodarbibas = (r.ok && r.nodarbibas) ? r.nodarbibas : []; }),
      api('getKlienti', { access_token: getToken() }).then(function(r){ ST.klienti = (r.ok && r.klienti) ? r.klienti : []; }),
      api('getEmployees').then(function(r){ ST.darbinieki = (r.ok && r.employees) ? r.employees : []; })
    ]);
    populateYearFilter();
    populateFilters();
    setupPeriodFilters();
    renderKPI(u);
    renderCharts();
    renderYearlyChart();
    renderInsights();
    initExport();
    setupDragAndFullscreen();
    initStatsHeaderPadding();
    window.addEventListener('resize', initStatsHeaderPadding);
    byId('statMsg').textContent = '';
  } catch (e) {
    byId('statMsg').textContent = 'Neizdevās ielādēt analītiku: ' + esc(String(e.message || e));
  }
}

function populateYearFilter(){
  var sel = byId('filterYear');
  if (!sel) return;
  var years = {};
  ST.nodarbibas.forEach(function(r){
    var d = parseDate(r.datums);
    if (d) years[d.getFullYear()] = true;
  });
  var yearKeys = Object.keys(years).sort().reverse();
  if (!yearKeys.length) yearKeys = [String(new Date().getFullYear())];
  sel.innerHTML = '';
  yearKeys.forEach(function(y){
    var opt = document.createElement('option'); opt.value = y; opt.textContent = y; sel.appendChild(opt);
  });
  var curYear = String(new Date().getFullYear());
  if (yearKeys.indexOf(curYear) >= 0) sel.value = curYear;
  ST.filters.year = sel.value;
  ST.filterDefaults = ST.filterDefaults || {};
  ST.filterDefaults.year = sel.value;
  ST.filterOptions = ST.filterOptions || {};
}

function setupPeriodFilters(){
  var btnApply = byId('btnApplyPeriod');
  var btnReset = byId('btnResetPeriod');
  if (btnApply) btnApply.addEventListener('click', function(){
    ST.filters.year = byId('filterYear').value;
    ST.filters.month = byId('filterMonth').value;
    renderAll();
    updateResetButtonState();
  });
  if (btnReset) btnReset.addEventListener('click', function(){
    resetFilters();
  });
  var yearSel = byId('filterYear');
  if (yearSel) yearSel.addEventListener('change', function(){ ST.filters.year = this.value; renderAll(); updateResetButtonState(); });
  var monthSel = byId('filterMonth');
  if (monthSel) monthSel.addEventListener('change', function(){ ST.filters.month = this.value; renderAll(); updateResetButtonState(); });
  var clientSel = byId('filterClient');
  if (clientSel) clientSel.addEventListener('change', function(){ ST.filters.client = this.value; renderAll(); updateResetButtonState(); });
  var workerSel = byId('filterWorker');
  if (workerSel) workerSel.addEventListener('change', function(){ ST.filters.worker = this.value; renderAll(); updateResetButtonState(); });
  setupFilterSearch('searchClient', 'filterClient', 'client');
  setupFilterSearch('searchWorker', 'filterWorker', 'worker');
  updateResetButtonState();
}

function setupFilterSearch(searchId, selectId, filterKey){
  var input = byId(searchId);
  var sel = byId(selectId);
  if (!input || !sel) return;
  var all = Array.from(sel.options).slice(1).map(function(o){ return o.cloneNode(true); });
  var first = sel.options[0];
  ST.filterOptions = ST.filterOptions || {};
  ST.filterOptions[selectId] = all;
  input.addEventListener('input', function(){
    var q = String(input.value || '').toLowerCase().trim();
    var had = sel.value;
    sel.innerHTML = '';
    sel.appendChild(first);
    all.forEach(function(o){
      if (q === '' || String(o.textContent || '').toLowerCase().indexOf(q) >= 0) {
        sel.appendChild(o.cloneNode(true));
      }
    });
    if (had && !Array.from(sel.options).some(function(o){ return o.value === had; })) {
      sel.value = '';
      ST.filters[filterKey] = '';
      renderAll();
    }
    renderAll();
    updateResetButtonState();
  });
}

function restoreFilterOptions(selectId){
  var sel = byId(selectId);
  var all = (ST.filterOptions || {})[selectId];
  if (!sel || !all) return;
  var first = sel.options[0];
  sel.innerHTML = '';
  sel.appendChild(first);
  all.forEach(function(o){ sel.appendChild(o.cloneNode(true)); });
}

function resetFilters(){
  var d = ST.filterDefaults || {};
  var yearSel = byId('filterYear');
  var monthSel = byId('filterMonth');
  var clientSel = byId('filterClient');
  var workerSel = byId('filterWorker');
  if (yearSel) yearSel.value = d.year || (yearSel.value || '');
  if (monthSel) monthSel.value = '';
  if (clientSel) clientSel.value = '';
  if (workerSel) workerSel.value = '';
  var sc = byId('searchClient'); if (sc) sc.value = '';
  var sw = byId('searchWorker'); if (sw) sw.value = '';
  restoreFilterOptions('filterClient');
  restoreFilterOptions('filterWorker');
  ST.filters = { dateFrom: '', dateTo: '', client: '', worker: '', year: d.year || '', month: '' };
  renderAll();
  updateResetButtonState();
}

function updateResetButtonState(){
  var btn = byId('btnResetPeriod');
  if (!btn) return;
  var d = ST.filterDefaults || {};
  var f = ST.filters;
  var sc = byId('searchClient');
  var sw = byId('searchWorker');
  var active = (f.month && f.month !== '') ||
    (f.client && f.client !== '') ||
    (f.worker && f.worker !== '') ||
    (d.year && f.year && f.year !== d.year) ||
    (sc && sc.value.trim() !== '') ||
    (sw && sw.value.trim() !== '');
  if (active) {
    btn.classList.add('btn-reset-active');
    btn.title = 'Atiestatīt visus filtrus uz noklusējumiem';
  } else {
    btn.classList.remove('btn-reset-active');
    btn.title = 'Atiestatīt visus filtrus uz noklusējumiem';
  }
}

function initStatsHeaderPadding(){
  var header = byId('dashboardHeader');
  var content = document.querySelector('.main-body');
  if (!header || !content) return;
  var navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h') || '56', 10);
  var headerH = Math.round(header.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--stats-header-h', headerH + 'px');
  content.style.paddingTop = (navH + headerH) + 'px';
}

/* ResizeObserver priekš fiksētās galvenes augstumamaiņām */
if (typeof ResizeObserver !== 'undefined') {
  var roHeader = new ResizeObserver(function(){
    initStatsHeaderPadding();
  });
  var hdrEl = document.getElementById('dashboardHeader');
  if (hdrEl) roHeader.observe(hdrEl);
}

function renderAll(){
  var u = requireUser();
  renderKPI(u);
  renderCharts();
  renderYearlyChart();
  renderInsights();
}

function populateFilters(){
  var clientSel = byId('filterClient');
  var workerSel = byId('filterWorker');
  if (!clientSel || !workerSel) return;

  var clients = {};
  ST.nodarbibas.forEach(function(r){ var c = r.klients || 'Nezināms'; clients[c] = (clients[c] || 0) + 1; });
  Object.keys(clients).sort().forEach(function(c){
    var opt = document.createElement('option'); opt.value = c; opt.textContent = c + ' (' + clients[c] + ')';
    clientSel.appendChild(opt);
  });

  var workers = {};
  ST.nodarbibas.forEach(function(r){ var w = r.darbinieks || 'Nezināms'; workers[w] = (workers[w] || 0) + 1; });
  Object.keys(workers).sort().forEach(function(w){
    var opt = document.createElement('option'); opt.value = w; opt.textContent = w + ' (' + workers[w] + ')';
    workerSel.appendChild(opt);
  });
}

function applyFilters(){
  ST.filters.dateFrom = byId('filterDateFrom').value || '';
  ST.filters.dateTo = byId('filterDateTo').value || '';
  ST.filters.client = byId('filterClient').value || '';
  ST.filters.worker = byId('filterWorker').value || '';
  renderKPI(requireUser());
  renderCharts();
  renderInsights();
}

function isRecordIncluded(r){
  if (ST.filters.dateFrom && r.datums) {
    var d = parseDate(r.datums);
    var f = parseDate(ST.filters.dateFrom);
    if (d && f && d.getTime() < f.getTime()) return false;
  }
  if (ST.filters.dateTo && r.datums) {
    var d = parseDate(r.datums);
    var f = parseDate(ST.filters.dateTo);
    if (d && f && d.getTime() > f.getTime()) return false;
  }
  if (ST.filters.client && String(r.klients || '') !== ST.filters.client) return false;
  if (ST.filters.worker && String(r.darbinieks || '') !== ST.filters.worker) return false;
  if (ST.filters.year) {
    var d = parseDate(r.datums);
    if (d && String(d.getFullYear()) !== String(ST.filters.year)) return false;
  }
  if (ST.filters.month) {
    var d = parseDate(r.datums);
    if (d) {
      var mm = String(d.getMonth() + 1).padStart(2, '0');
      if (mm !== ST.filters.month) return false;
    }
  }
  return true;
}

function getFiltered(){
  return (ST.nodarbibas || []).filter(isRecordIncluded);
}

function fmtNum(n){
  var v = parseFloat(n);
  if (isNaN(v)) return '-';
  return v.toLocaleString('lv-LV');
}

function fmtPct(n, dec){
  var v = parseFloat(n);
  if (isNaN(v)) return '-';
  return v.toLocaleString('lv-LV', { minimumFractionDigits: dec == null ? 0 : dec, maximumFractionDigits: dec == null ? 0 : dec }) + '%';
}

function renderKPI(u){
  var nb = getFiltered();
  var s = ST.sakums || {};

  var total = nb.length;
  var today = countToday(nb);
  var allActiveClients = ST.klienti.filter(function(k){ return String(k.statuss || '').toLowerCase().indexOf('akt') === 0; });
  var activeClients = allActiveClients.length;
  var activeClientNames = new Set(allActiveClients.map(function(k){ return k.vards || k.id || ''; }));
  var clientsInRecords = new Set();
  nb.forEach(function(r){ if(r.klients && r.klients !== 'Nezināms') clientsInRecords.add(r.klients); });
  var activeWithActivity = 0;
  allActiveClients.forEach(function(k){ var name = k.vards || k.id || ''; if(clientsInRecords.has(name)) activeWithActivity++; });
  var clientActivityPct = activeClients > 0 ? Math.round((activeWithActivity / activeClients) * 100) : 0;
  var mine = nb.filter(function(r){ return String(r.employee_id || r.darbinieks_id || '') === String(u.id || ''); }).length;
  var ratings = nb.map(function(r){ return parseFloat(String(r.vertejums||'').replace(',','.')); }).filter(function(v){ return !isNaN(v) && v > 0; });
  var avgRating = ratings.length > 0 ? Math.min(5, Math.max(1, (ratings.reduce(function(a,b){ return a + b; }, 0) / ratings.length))).toFixed(1) : '-';

  animateValue('statTotal', getElText('statTotal'), total);
  animateValue('statToday', getElText('statToday'), today);
  animateValue('statClients', getElText('statClients'), activeClients);
  animateValue('statMine', getElText('statMine'), mine);
  setText('statClientActivity', fmtPct(clientActivityPct) + ' (' + fmtNum(activeWithActivity) + '/' + fmtNum(activeClients) + ')');
  animateValue('statAvgRating', getElText('statAvgRating'), avgRating === '-' ? 0 : parseFloat(avgRating));
  var ratingEl = byId('statAvgRating');
  if (ratingEl) {
    ratingEl.textContent = avgRating === '-' ? '-' : avgRating.replace('.', ',') + '/5';
    ratingEl.className = 'kpi-value';
    if (avgRating !== '-') {
      var v = parseFloat(avgRating);
      if (v >= 4) ratingEl.classList.add('stat-rating-good');
      else if (v >= 2.5) ratingEl.classList.add('stat-rating-medium');
      else ratingEl.classList.add('stat-rating-bad');
    }
  }

  setDelta('statTotalDelta', total, s.kopskaits);
  setDelta('statTodayDelta', today, s.sodien);
  setDelta('statClientsDelta', activeClients, s.aktivie);
  setDelta('statMineDelta', mine, s.mani);
  setDelta('statClientActivityDelta', clientActivityPct + '%', '-');
  setDelta('statAvgRatingDelta', avgRating, '-');
}

function getElText(id){ var el=byId(id); return el ? el.textContent : '0'; }

function setText(id, v){ var el = byId(id); if (el) el.textContent = (v == null ? '0' : v); }

function animateValue(id, start, end, duration){
  var el = byId(id);
  if (!el) return;
  if (end == null) end = 0;
  start = parseFloat(String(start).replace(/[^\d.-]/g,'')) || 0;
  end = parseFloat(end) || 0;
  if (duration === undefined) duration = 900;
  var startTime = null;
  function step(timestamp){
    if (!startTime) startTime = timestamp;
    var progress = Math.min((timestamp - startTime) / duration, 1);
    var current = progress * (end - start) + start;
    if (Math.abs(end - Math.round(end)) < 1e-6) {
      el.textContent = fmtNum(Math.round(current));
    } else {
      el.textContent = fmtNum(Math.round(current * 10) / 10);
    }
    if (progress < 1) { window.requestAnimationFrame(step); }
  }
  window.requestAnimationFrame(step);
}

function setDelta(id, current, baseline){
  var el = byId(id);
  if (!el) return;
  if (baseline == null || baseline === '-' || baseline === '') { el.textContent = ''; el.className = 'kpi-delta kpi-delta-neutral'; return; }
  var curNum = parseFloat(String(current).replace('%','').replace(',','.'));
  var baseNum = parseFloat(String(baseline).replace('%','').replace(',','.'));
  if (isNaN(curNum) || isNaN(baseNum)) { el.textContent = ''; el.className = 'kpi-delta kpi-delta-neutral'; return; }
  var diff = curNum - baseNum;
  if (diff === 0) { el.textContent = ''; el.className = 'kpi-delta kpi-delta-neutral'; return; }
  var pct = baseNum === 0 ? (curNum > 0 ? 100 : 0) : Math.round((diff / baseNum) * 100);
  var cls = 'kpi-delta kpi-delta-neutral';
  var sign = '';
  if (diff > 0) { cls = 'kpi-delta kpi-delta-up'; sign = '+'; }
  else if (diff < 0) { cls = 'kpi-delta kpi-delta-down'; sign = ''; }
  el.textContent = sign + fmtPct(pct);
  el.className = cls;
}

function countToday(arr){
  var today = new Date();
  today.setHours(0,0,0,0);
  return (arr || []).filter(function(r){
    var d = parseDate(r.datums);
    return d && d.getTime() === today.getTime();
  }).length;
}

function parseDate(s){
  if(!s) return null;
  var str = String(s).trim();
  if(!str) return null;
  var m = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if(m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
  m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(m) return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
  m = str.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})$/);
  if(m) return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
  var d = new Date(str);
  if(!isNaN(d)) return d;
  return null;
}

function groupBy(arr, keyFn){
  var out = {};
  arr.forEach(function(r){
    var k = keyFn(r);
    out[k] = (out[k] || 0) + 1;
  });
  return out;
}

function destroyCharts(){
  ST.charts.forEach(function(c){ try{ c.destroy(); }catch(e){} });
  ST.charts = [];
  (ST.chartObservers || []).forEach(function(ro){ try{ ro.disconnect(); }catch(e){} });
  ST.chartObservers = [];
}

function renderYearlyChart(){
  var canvas = byId('chartYearly');
  if (!canvas) return;
  // destroy existing yearly chart if any
  ST.charts = ST.charts.filter(function(c){
    if (c.canvas && c.canvas.id === 'chartYearly') { try{ c.destroy(); }catch(e){} return false; }
    return true;
  });
  var year = ST.filters.year || String(new Date().getFullYear());
  var monthNames = ['Jan','Feb','Mar','Apr','Mai','Jūn','Jūl','Aug','Sep','Okt','Nov','Dec'];
  var counts = [0,0,0,0,0,0,0,0,0,0,0,0];
  // lieto vienu un to pašu filtrēšanas apgabalu kā citas diagrammas (gets + mēnesis)
  getFiltered().forEach(function(r){
    var d = parseDate(r.datums);
    if (!d) return;
    counts[d.getMonth()]++;
  });
  var ctx = canvas.getContext('2d');
  var total = counts.reduce(function(a,b){ return a + b; }, 0);
  var maxVal = Math.max.apply(null, counts);
  var gradient = ctx.createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(168,85,247,0.9)');
  gradient.addColorStop(1, 'rgba(236,72,153,0.6)');
  var chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: monthNames,
      datasets: [{
        label: 'Nodarbības',
        data: counts,
        backgroundColor: counts.map(function(v){
          return v === maxVal && maxVal > 0 ? 'rgba(236,72,153,0.9)' : 'rgba(168,85,247,0.65)';
        }),
        borderColor: 'rgba(168,85,247,0.8)',
        borderWidth: 1,
        borderRadius: 8,
        barPercentage: 0.7,
        categoryPercentage: 0.85
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        title: { display: true, text: 'Gada pārskats — ' + year + ' (' + total + ' nodarbības)', font: { size: 16, weight: 'bold' }, color: themeText(), padding: 12 },
        datalabels: {
          color: themeText(),
          font: { weight: '700', size: 10 },
          formatter: function(v){ return v > 0 ? v : ''; },
          anchor: 'end',
          align: 'top',
          offset: 2
        },
        tooltip: {
          backgroundColor: 'rgba(15,10,30,0.95)',
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: function(ctx){ return 'Nodarbības: ' + ctx.parsed.y; }
          }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: themeSub(), font: { size: 11, weight: '600' } } },
        y: { beginAtZero: true, grid: { color: 'rgba(168,85,247,0.10)', drawBorder: false }, ticks: { color: themeMuted(), font: { size: 10 }, stepSize: 1 } }
      },
      animation: { duration: 1200, easing: 'easeOutQuart' }
    }
  });
  ST.charts.push(chart);
  canvas.parentElement.style.cursor = 'zoom-in';
  canvas.parentElement.onclick = function(){ openModal(chart, 'Gada pārskats — ' + year + ' (' + total + ' nodarbības)'); };
}

function renderCharts(){
  destroyCharts();
  var nb = getFiltered();
  var ids = ['chartClients','chartWorkers','chartTimeline','chartTypes','chartClientActivity','chartMood','chartRating'];
  if (!nb.length){
    ids.forEach(function(id){
      var el = byId(id); if(el) el.innerHTML = '<div class="css-empty">Nav ierakstu analīzei.</div>';
    });
    return;
  }

  // 1. Bar: clients (horizontal, top 8)
  var byClient = groupBy(nb, function(r){ return r.klients || 'Nezināms'; });
  var clientItems = Object.entries(byClient).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 8).reverse();
  createChart('chartClients', 'bar', 'Nodarbības pēc klienta', clientItems.map(function(i){return i[0];}), clientItems.map(function(i){return i[1];}), false);

  // 2. Bar: workers workload
  var byWorker = groupBy(nb, function(r){ return r.darbinieks || 'Nezināms'; });
  var workerItems = Object.entries(byWorker).sort(function(a, b){ return b[1] - a[1]; }).reverse();
  createChart('chartWorkers', 'bar', 'Darbinieku darba apjoms', workerItems.map(function(i){return i[0];}), workerItems.map(function(i){return i[1];}), false);

  // 3. Line: timeline - pilns 14 dienu diapazons, tukās dienas ar 0, lai grafiks aizpilda visu platumu
  var today = new Date();
  var timelineLabels = [];
  for (var i = 13; i >= 0; i--) {
    var d = new Date(today);
    d.setDate(today.getDate() - i);
    timelineLabels.push(String(d.getDate()).padStart(2,'0') + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + d.getFullYear());
  }
  var byDate = groupBy(nb, function(r){ return r.datums || '-'; });
  var timelineValues = timelineLabels.map(function(d){ return byDate[d] || 0; });
  createChart('chartTimeline', 'line', 'Aktivitātes tendence (pēdējās 14 dienas)', timelineLabels, timelineValues, false);

  // 4. Doughnut: types
  var byType = groupBy(nb, function(r){ return r.nodarbiba_nosaukums || 'Nezināms'; });
  var typeItems = Object.entries(byType).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 6);
  createChart('chartTypes', 'doughnut', 'Nodarbību veidu sadalījums', typeItems.map(function(i){return i[0];}), typeItems.map(function(i){return i[1];}), true);

  // 5. Doughnut: client activity (active clients with vs without activity)
  var allActive = ST.klienti.filter(function(k){ return String(k.statuss || '').toLowerCase().indexOf('akt') === 0; });
  var activeNames = new Set(allActive.map(function(k){ return k.vards || k.id || ''; }));
  var withActivity = new Set();
  nb.forEach(function(r){ if(r.klients && r.klients !== 'Nezināms') withActivity.add(r.klients); });
  var withoutCount = 0;
  allActive.forEach(function(k){ var name = k.vards || k.id || ''; if(!withActivity.has(name)) withoutCount++; });
  createChart('chartClientActivity', 'doughnut', 'Klientu aktivitāte', ['Ar aktivitāti','Bez aktivitātes'], [withActivity.size, withoutCount], true);

  // 6. Bar: mood (horizontal, top 8)
  var byMood = groupBy(nb, function(r){ return r.garastavoklis || 'Nezināms'; });
  var moodItems = Object.entries(byMood).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 8).reverse();
  var cfg = ST.iestatijumi || {};
  moodItems = moodItems.map(function(i){ return [cfgLabel(cfg, 'cfg_garastavoklis', i[0]) || i[0], i[1]]; });
  createChart('chartMood', 'bar', 'Klienta garastāvoklis', moodItems.map(function(i){return i[0];}), moodItems.map(function(i){return i[1];}), false);

  // 7. Bar: rating distribution (1–5) – labeli no konfigurācijas (cfg_vertejums)
  var ratingCounts = [0,0,0,0,0];
  nb.forEach(function(r){
    var v = Math.round(parseFloat(String(r.vertejums||'').replace(',','.')));
    if (!isNaN(v) && v >= 1 && v <= 5) ratingCounts[v-1]++;
  });
  var cfg = ST.iestatijumi || {};
  var raw = cfg.cfg_vertejums;
  var ratingLabels = ['1','2','3','4','5'];
  if(raw){
    try{
      var items = JSON.parse(raw);
      items.forEach(function(it){ var vv=String(it.value||it.id); var n=parseInt(vv,10); if(!isNaN(n)&&n>=1&&n<=5) ratingLabels[n-1]=it.label||vv; });
    }catch(e){}
  }
  createChart('chartRating', 'bar', 'Vērtējumu sadalījums', ratingLabels, ratingCounts, true);
}

function createChart(canvasId, type, title, labels, values, isRound){
  var canvas = byId(canvasId);
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var total = values.reduce(function(a,b){ return a + b; }, 0);
  var chart = new Chart(ctx, {
    type: type,
    data: {
      labels: labels,
      datasets: [{
        label: isRound ? '' : 'Ieraksti',
        data: values,
        backgroundColor: ST.colors.slice(0, values.length),
        borderColor: isRound ? 'rgba(15,10,30,0.85)' : ST.colors.slice(0, values.length),
        borderWidth: isRound ? 2 : 0,
        borderRadius: isRound ? 0 : 6,
        borderSkipped: false,
        hoverOffset: isRound ? 12 : 8,
        barPercentage: 0.7,
        categoryPercentage: 0.85,
        barThickness: isRound ? undefined : 18,
        maxBarThickness: 26,
        tension: type === 'line' ? 0.35 : 0,
        fill: type === 'line',
        pointRadius: type === 'line' ? 3 : 0,
        pointHoverRadius: type === 'line' ? 5 : 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: (type === 'bar') ? 'y' : undefined,
      layout: {
        padding: {
          top: 26,
          right: type === 'bar' ? 115 : (isRound ? 40 : 40),
          bottom: isRound ? 90 : (type === 'bar' ? 30 : 40),
          left: type === 'bar' ? 140 : (isRound ? 40 : 60)
        }
      },
      plugins: {
        legend: isRound ? {
          display: true,
          position: 'bottom',
          align: 'center',
          labels: {
            color: themeSub(),
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 10,
            boxHeight: 10,
            padding: 16,
            font: { size: 12, weight: '600' }
          }
        } : { display: false },
        title: {
          display: true,
          text: title,
          font: { size: 15, weight: '800' },
          color: themeText(),
          padding: { top: 4, bottom: 16 }
        },
        datalabels: {
          color: themeText(),
          font: { weight: '800', size: 11 },
          formatter: function(value, ctx){
            var sum = ctx.chart.data.datasets[0].data.reduce(function(a,b){ return a + b; }, 0);
            if (!sum || value <= 0) return '';
            var pct = (value * 100 / sum);
            return pct >= 5 ? fmtPct(Math.round(pct), 0) : '';
          },
          display: function(ctx){
            if (!isRound) return ctx.dataset.data[ctx.dataIndex] > 0;
            var sum = ctx.chart.data.datasets[0].data.reduce(function(a,b){ return a + b; }, 0);
            var v = ctx.dataset.data[ctx.dataIndex];
            return sum > 0 && v > 0 && (v * 100 / sum) >= 5;
          },
          anchor: isRound ? 'center' : 'end',
          align: isRound ? 'center' : 'right',
          offset: isRound ? 0 : 6,
          clamp: true,
          clip: false,
          padding: 4
        },
        tooltip: {
          enabled: true,
          backgroundColor: 'rgba(15, 10, 30, 0.95)',
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          titleFont: { weight: 'bold', size: 13 },
          bodyFont: { size: 12 },
          padding: 12,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: function(ctx){
              var label = ctx.label || '';
              var val = (type === 'bar') ? ctx.parsed.x : (type === 'line' ? ctx.parsed.y : ctx.parsed);
              var pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
              return label + ': ' + fmtNum(val) + ' (' + pct.replace('.', ',') + '%)';
            }
          }
        }
      },
      scales: isRound ? undefined : {
        x: {
          beginAtZero: true,
          title: { display: true, text: type === 'line' ? 'Datums' : 'Skaits', color: themeSub(), font: { size: 11, weight: '700' } },
          grid: { color: 'rgba(168,85,247,0.10)', drawBorder: false },
          ticks: {
            color: themeMuted(),
            font: { size: 10 },
            maxTicksLimit: 8,
            autoSkip: true,
            padding: 6,
            callback: function(value){
              var label = String(this.getLabelForValue(value));
              if (label.length > 18) return label.slice(0, 15) + '...';
              return label;
            }
          }
        },
        y: {
          title: { display: type === 'bar' ? false : true, text: type === 'line' ? 'Skaits' : 'Kategorija', color: themeSub(), font: { size: 11, weight: '700' } },
          grid: { display: false },
          ticks: {
            color: themeSub(),
            font: { size: 11 },
            autoSkip: true,
            maxTicksLimit: 8,
            padding: 6,
            callback: function(value){
              var label = String(this.getLabelForValue(value));
              if (label.length > 28) return label.slice(0, 25) + '...';
              return label;
            }
          }
        }
      },
      animation: { duration: 1000, easing: 'easeOutQuart' }
    }
  });
  canvas.parentElement.style.cursor = 'zoom-in';
  canvas.parentElement.onclick = function(){ openModal(chart, title); };
  ST.charts.push(chart);

  // ResizeObserver - grafiks pārcalcējas, ja konteinera izmērs mainās
  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(function(){
      try{ chart.resize(); }catch(e){}
    });
    ro.observe(canvas.parentElement);
    ST.chartObservers = ST.chartObservers || [];
    ST.chartObservers.push(ro);
  }
}

function openModal(chartInstance, title){
  if (!chartInstance || !chartInstance.config || !chartInstance.config.data) return;
  var modal = byId('fsModal');
  if (!modal) return;
  var fsBody = byId('fsBody');
  var fsTitle = byId('fsTitle');
  fsTitle.textContent = title;
  fsBody.innerHTML = '';
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  var canvas = document.createElement('canvas');
  canvas.id = 'modalCanvas';
  fsBody.appendChild(canvas);

  // force reflow so flex container gives canvas real dimensions before Chart.js reads them
  var _reflow = canvas.offsetHeight;

  var ctx = canvas.getContext('2d');
  var clone = new Chart(ctx, {
    type: chartInstance.config.type,
    data: JSON.parse(JSON.stringify(chartInstance.config.data)),
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: chartInstance.config.type !== 'doughnut' ? chartInstance.config.options.indexAxis : undefined,
      layout: (function(){
        var t = chartInstance.config.type;
        var isBar = t === 'bar';
        var isRound = t === 'doughnut';
        var isLine = t === 'line';
        return { padding: isBar ? { top: 40, right: 220, bottom: 70, left: 240 }
          : isRound ? { top: 40, right: 70, bottom: 160, left: 70 }
          : isLine ? { top: 70, right: 120, bottom: 90, left: 120 }
          : { top: 40, right: 120, bottom: 70, left: 100 } };
      })(),
      plugins: {
        legend: chartInstance.config.options.plugins.legend ? Object.assign({}, chartInstance.config.options.plugins.legend, {
          labels: Object.assign({}, chartInstance.config.options.plugins.legend && chartInstance.config.options.plugins.legend.labels ? chartInstance.config.options.plugins.legend.labels : {}, { font: { size: 14, weight: '700' }, padding: 20 })
        }) : chartInstance.config.options.plugins.legend,
        title: { display: true, text: title, font: { size: 26, weight: '900' }, color: themeText(), padding: 20 },
        datalabels: Object.assign({}, chartInstance.config.options.plugins.datalabels, {
          font: { weight: '900', size: 14 },
          offset: chartInstance.config.type === 'bar' ? 0 : 10,
          padding: 8,
          clip: true,
          anchor: 'center',
          align: chartInstance.config.type === 'line' ? 'bottom' : 'center'
        }),
        tooltip: chartInstance.config.options.plugins.tooltip
      },
      scales: (function(){
        var s = chartInstance.config.options.scales || {};
        var x = s.x || {};
        var y = s.y || {};
        var xTitleText = (x.title && x.title.text) ? x.title.text : '';
        var yTitleText = (y.title && y.title.text) ? y.title.text : '';
        return Object.assign({}, s, {
          x: Object.assign({}, x, {
            title: { display: true, text: xTitleText, color: themeText(), font: { size: 14, weight: '800' } },
            ticks: { color: themeSub(), font: { size: 13 }, maxTicksLimit: 10, autoSkip: true, padding: 10 }
          }),
          y: Object.assign({}, y, {
            title: { display: true, text: yTitleText, color: themeText(), font: { size: 14, weight: '800' } },
            ticks: { color: themeSub(), font: { size: 13 }, maxTicksLimit: 10, autoSkip: true, padding: 10 }
          })
        });
      })(),
      animation: { duration: 800, easing: 'easeOutQuart' },
      clip: true
    }
  });
  ST.modalChart = clone;

  var ensureResize = function(){ try{ if (ST.modalChart) ST.modalChart.resize(); }catch(e){} };
  ensureResize();
  setTimeout(ensureResize, 50);
  setTimeout(ensureResize, 250);
  setTimeout(ensureResize, 500);

    if (typeof ResizeObserver !== 'undefined') {
      var roModal = new ResizeObserver(function(){
        ensureResize();
      });
      roModal.observe(canvas);
      ST.modalObserver = roModal;
      ST.chartObservers = ST.chartObservers || [];
      ST.chartObservers.push(roModal);
    }

  byId('fsClose').onclick = closeModal;
  modal.onclick = function(e){ if(e.target === modal) closeModal(); };
  document.onkeydown = function(e){ if(e.key === 'Escape') closeModal(); };
}

function closeModal(){
  var modal = byId('fsModal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
  if (ST.modalObserver){ try{ ST.modalObserver.disconnect(); }catch(e){} ST.modalObserver = null; }
  if (ST.modalChart){ try{ ST.modalChart.destroy(); }catch(e){} ST.modalChart = null; }
}

function renderInsights(){
  var nb = getFiltered();
  var container = byId('insightsContent');
  if (!container) return;
  if (!nb.length) { container.innerHTML = '<p style="color:#94a3b8;">Nav datu secinājumu ģenerēšanai.</p>'; return; }

  var total = nb.length;
  var insights = [];

  var byClient = groupBy(nb, function(r){ return r.klients || 'Nezināms'; });
  var clientEntries = Object.entries(byClient).sort(function(a,b){ return b[1] - a[1]; });
  if (clientEntries.length) {
    var maxClient = clientEntries[0][1];
    var topClients = clientEntries.filter(function(e){ return e[1] === maxClient; });
    var pct = Math.round((maxClient / total) * 100);
    if (topClients.length === 1) {
      insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Aktīvākais klients:</strong> <strong>' + esc(topClients[0][0]) + '</strong> veido <strong>' + fmtPct(pct) + '</strong> no visiem ierakstiem (' + fmtNum(maxClient) + ' nodarbības).</div></div>');
    } else {
      var names = topClients.map(function(e){ return esc(e[0]); });
      var list = names.slice(0, -1).join(', ') + ' un ' + names[names.length - 1];
      insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Vienlīdz aktīvie klienti:</strong> <strong>' + list + '</strong> — katram <strong>' + fmtNum(maxClient) + ' nodarbības</strong> (' + fmtPct(pct) + ' no visiem ierakstiem).</div></div>');
    }
  }

  var byWorker = groupBy(nb, function(r){ return r.darbinieks || 'Nezināms'; });
  var workerEntries = Object.entries(byWorker).sort(function(a,b){ return b[1] - a[1]; });
  if (workerEntries.length) {
    var maxWorker = workerEntries[0][1];
    var topWorkers = workerEntries.filter(function(e){ return e[1] === maxWorker; });
    var pct = Math.round((maxWorker / total) * 100);
    if (topWorkers.length === 1) {
      insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Visaktivākais darbinieks:</strong> <strong>' + esc(topWorkers[0][0]) + '</strong> ir reģistrējis <strong>' + fmtPct(pct) + '</strong> no visiem ierakstiem (' + fmtNum(maxWorker) + ').</div></div>');
    } else {
      var names = topWorkers.map(function(e){ return esc(e[0]); });
      var list = names.slice(0, -1).join(', ') + ' un ' + names[names.length - 1];
      insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Vienlīdz visaktīvākie darbinieki:</strong> <strong>' + list + '</strong> — katrs reģistrējis <strong>' + fmtNum(maxWorker) + ' ierakstu</strong> (' + fmtPct(pct) + ' no visiem ierakstiem).</div></div>');
    }
  }

  var allActive = ST.klienti.filter(function(k){ return String(k.statuss || '').toLowerCase().indexOf('akt') === 0; });
  var activeNames = new Set(allActive.map(function(k){ return k.vards || k.id || ''; }));
  var withActivity = new Set();
  nb.forEach(function(r){ if(r.klients && r.klients !== 'Nezināms') withActivity.add(r.klients); });
  var activeWithActivity = 0;
  allActive.forEach(function(k){ var name = k.vards || k.id || ''; if(withActivity.has(name)) activeWithActivity++; });
  var activeWithoutActivity = allActive.length - activeWithActivity;
  var clientActivityPct = allActive.length > 0 ? Math.round((activeWithActivity / allActive.length) * 100) : 0;
  insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Klientu aktivitāte:</strong> <strong>' + fmtPct(clientActivityPct) + '</strong> no aktīviem klientiem (' + fmtNum(activeWithActivity) + ' no ' + fmtNum(allActive.length) + ') ir reģistrēts vismaz viens ieraksts filtrētajā periodā. Bez aktivitātes: ' + fmtNum(activeWithoutActivity) + ' klients(-i).</div></div>');

  var ratings = nb.map(function(r){ return parseFloat(String(r.vertejums||'').replace(',','.')); }).filter(function(v){ return !isNaN(v) && v > 0; });
  if (ratings.length > 0) {
    var avg = Math.min(5, Math.max(1, ratings.reduce(function(a,b){ return a + b; }, 0) / ratings.length));
    var ratingText = avg >= 4.5 ? 'Izcili' : avg >= 3.5 ? 'Labi' : avg >= 2.5 ? 'Vidēji' : 'Vajag uzlabojumu';
    var pctOfMax = Math.round((avg / 5) * 100);
    insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Vidējais vērtējums:</strong> <strong>' + avg.toFixed(1).replace('.', ',') + '/5</strong> (' + fmtNum(ratings.length) + ' ieraksti, ' + fmtPct(pctOfMax) + ' no maksimālajiem 5). ' + ratingText + ' — ' + ratingLabel(avg) + '.</div></div>');
  }

  var today = countToday(nb);
  insights.push('<div class="insight-item"><span class="insight-dot"></span><div><strong>Šodienas aktivitāte:</strong> <strong>' + fmtNum(today) + '</strong> nodarbība(-es) reģistrētas šodien.</div></div>');

  container.innerHTML = insights.join('');
}

function setupDragAndFullscreen(){
  var sections = document.querySelectorAll('.chart-card');
  sections.forEach(function(el){
    var fsBtn = el.querySelector('.container-fullscreen-btn, .btn-fullscreen');
    if (!fsBtn) {
      fsBtn = document.createElement('button');
      fsBtn.className = 'container-fullscreen-btn';
      fsBtn.innerHTML = '<i class="fas fa-expand"></i>';
      fsBtn.setAttribute('title', 'Pilnekrāns');
      el.appendChild(fsBtn);
    }
    // attach handler (avoid duplicate) – [] atver pilnekrāna modāli, identiski visām diagrammām
    if (!fsBtn._handlerAttached) {
      fsBtn._handlerAttached = true;
      fsBtn.addEventListener('click', function(e){
        e.stopPropagation();
        var canvasId = fsBtn.getAttribute('data-fs') || (el.id === 'yearlySection' ? 'chartYearly' : null);
        var chart = canvasId ? ST.charts.find(function(c){ return c.canvas && c.canvas.id === canvasId; }) : null;
        var titleEl = el.querySelector('.chart-title');
        var title = titleEl ? titleEl.textContent : 'Diagramma';
        if (chart) openModal(chart, title);
      });
    }
  });
}

function toggleContainerFullscreen(el, fsBtn){
  var isFs = el.classList.contains('container-fullscreen');
  // close any existing fullscreen
  document.querySelectorAll('.container-fullscreen').forEach(function(c){
    c.classList.remove('container-fullscreen');
    var b = c.querySelector('.container-fullscreen-btn, .btn-fullscreen');
    if (b) b.innerHTML = '<i class="fas fa-expand"></i>';
  });
  document.querySelectorAll('.container-fullscreen-overlay').forEach(function(o){ o.remove(); });
  document.querySelectorAll('.container-close-btn').forEach(function(b){ b.remove(); });

  if (!isFs) {
    el.classList.add('container-fullscreen');
    fsBtn.innerHTML = '<i class="fas fa-compress"></i>';

    var closeBtn = document.createElement('button');
    closeBtn.className = 'container-close-btn';
    closeBtn.innerHTML = '<i class="fas fa-times"></i>';
    closeBtn.style.cssText = 'position:fixed;top:24px;right:24px;width:40px;height:40px;border-radius:12px;border:2px solid rgba(239,68,68,0.5);background:rgba(239,68,68,0.3);color:#fca5a5;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;z-index:10001;transition:all 0.2s;backdrop-filter:blur(10px);';
    closeBtn.addEventListener('click', function(e){
      e.stopPropagation();
      toggleContainerFullscreen(el, fsBtn);
    });
    closeBtn.addEventListener('mouseenter', function(){ closeBtn.style.background = 'rgba(239,68,68,0.7)'; closeBtn.style.color = '#fff'; closeBtn.style.transform = 'scale(1.1)'; });
    closeBtn.addEventListener('mouseleave', function(){ closeBtn.style.background = 'rgba(239,68,68,0.3)'; closeBtn.style.color = '#fca5a5'; closeBtn.style.transform = 'scale(1)'; });
    document.body.appendChild(closeBtn);

    var escHandler = function(e){
      if (e.key === 'Escape') {
        toggleContainerFullscreen(el, fsBtn);
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  } else {
    el.classList.remove('container-fullscreen');
    fsBtn.innerHTML = '<i class="fas fa-expand"></i>';
    var closeBtn = document.querySelector('.container-close-btn');
    if (closeBtn) closeBtn.remove();
  }
  setTimeout(function(){
    ST.charts.forEach(function(c){ try{ c.resize(); }catch(e){} });
  }, 100);
}
function initExport(){
  var btn = byId('btnExportStats');
  if (!btn) return;
  btn.addEventListener('click', function(){
    var nb = getFiltered();
    if (!nb.length) { alert('Nav datu eksportam.'); return; }
    var headers = ['ID','Klients','Datums','Nodarbība','Mērķis','Problēma','Uzdevums','Darbinieks','Vērtējums','Pildīts','Komentārs'];
    var rows = nb.map(function(r){
      var cfg = ST.iestatijumi || {};
      return [
        r.id || '', r.klients || '', r.datums || '', r.nodarbiba_nosaukums || '',
        r.merkis || '', r.problema || '', r.uzdevums || '', r.darbinieks || '',
        cfgLabel(cfg, 'cfg_vertejums', r.vertejums) || r.vertejums || '',
        cfgLabel(cfg, 'cfg_pildits', r.pildits) || r.pildits || '',
        r.komentars || ''
      ];
    });
    var csv = [headers.join(';')].concat(rows.map(function(row){
      return row.map(function(cell){ return '"' + String(cell || '').replace(/"/g, '""') + '"'; }).join(';');
    })).join('\n');
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'statistika_' + new Date().toISOString().slice(0,10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    var msg = byId('statMsg');
    if (msg) {
      msg.textContent = 'Dati eksportēti CSV failā.';
      setTimeout(function(){ msg.textContent = ''; }, 2500);
    }
  });

  // Copy for presentation button
  var btnCopy = byId('btnCopyPresentation');
  if (btnCopy) {
    btnCopy.addEventListener('click', function(){
      var nb = getFiltered();
      var u = requireUser();
      var s = ST.sakums || {};
      var total = nb.length;
      var today = countToday(nb);
      var allActive = ST.klienti.filter(function(k){ return String(k.statuss || '').toLowerCase().indexOf('akt') === 0; });
      var activeClients = allActive.length;
      var clientsInRecords = new Set();
      nb.forEach(function(r){ if(r.klients && r.klients !== 'Nezināms') clientsInRecords.add(r.klients); });
      var activeWithActivity = 0;
      allActive.forEach(function(k){ var name = k.vards || k.id || ''; if(clientsInRecords.has(name)) activeWithActivity++; });
      var clientActivityPct = activeClients > 0 ? Math.round((activeWithActivity / activeClients) * 100) : 0;
      var ratings = nb.map(function(r){ return parseFloat(String(r.vertejums||'').replace(',','.')); }).filter(function(v){ return !isNaN(v) && v > 0; });
      var avgRating = ratings.length > 0 ? Math.min(5, Math.max(1, (ratings.reduce(function(a,b){ return a + b; }, 0) / ratings.length))).toFixed(1) : '-';
      var period = ST.filters.year + (ST.filters.month ? '-' + ST.filters.month : '');
      var text = '=== STATISTIKAS PĀRSKATS ===\n';
      text += 'Periods: ' + period + '\n';
      text += 'Kopējais nodarbību skaits: ' + fmtNum(total) + '\n';
      text += 'Šodienas nodarbības: ' + fmtNum(today) + '\n';
      text += 'Aktīvie klienti: ' + fmtNum(activeClients) + '\n';
      text += 'Klientu aktivitāte: ' + fmtPct(clientActivityPct) + ' (' + fmtNum(activeWithActivity) + '/' + fmtNum(activeClients) + ')\n';
      text += 'Vidējais vērtējums: ' + avgRating.replace('.', ',') + '/5\n';
      text += 'Mani ieraksti: ' + fmtNum(nb.filter(function(r){ return String(r.employee_id || r.darbinieks_id || '') === String(u.id || ''); }).length) + '\n';
      text += '\n--- Darbinieku darba apjoms ---\n';
      var byWorker = {};
      nb.forEach(function(r){ var w = r.darbinieks || 'Nezināms'; byWorker[w] = (byWorker[w] || 0) + 1; });
      Object.keys(byWorker).sort(function(a,b){ return byWorker[b]-byWorker[a]; }).forEach(function(w){
        text += w + ': ' + fmtNum(byWorker[w]) + ' (' + fmtPct(Math.round(byWorker[w]*100/total), 0) + ')\n';
      });
      text += '\n--- Nodarbību veidu sadalījums ---\n';
      var byType = {};
      nb.forEach(function(r){ var t = r.nodarbiba_nosaukums || 'Nezināms'; byType[t] = (byType[t] || 0) + 1; });
      Object.keys(byType).sort(function(a,b){ return byType[b]-byType[a]; }).forEach(function(t){
        text += t + ': ' + fmtNum(byType[t]) + ' (' + fmtPct(Math.round(byType[t]*100/total), 0) + ')\n';
      });
      text += '\nĢenerēts: ' + new Date().toLocaleString('lv-LV');
      navigator.clipboard.writeText(text).then(function(){
        btnCopy.innerHTML = '<i class="fas fa-check"></i> Nokopēts!';
        setTimeout(function(){ btnCopy.innerHTML = '<i class="fas fa-copy"></i> Kopēt prezentācijai'; }, 2000);
      }).catch(function(){
        alert(text);
      });
    });
  }
}

function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

function ratingLabel(value){
  var v = Math.round(value);
  if (v < 1) v = 1; if (v > 5) v = 5;
  var s = ST.iestatijumi || {};
  var raw = s.cfg_vertejums;
  var items = [];
  if(raw){
    try{ items = JSON.parse(raw); }catch(e){ items = []; }
  }
  if(!items.length) items = ST.ratingLabels.map(function(l,i){ return {id:String(i+1), label:l, value:String(i+1)}; });
  var match = items.find(function(it){ return String(it.value || it.id) === String(v); });
  if(match && match.label) return match.label;
  return ST.ratingLabels[v - 1];
}
document.addEventListener('DOMContentLoaded', function(){
  if (byId('chartClients')) initStatistika();
});
