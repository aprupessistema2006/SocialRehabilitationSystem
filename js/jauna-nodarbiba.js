var SP = {
  nv: { key:'nv', level:'nv', val:'activityType', title:'Izvēlieties nodarbības veidu', eyebrow:'1. solis · Nodarbība', ph:'Izvēlieties nodarbības veidu...', searchPh:'Meklēt nodarbības veidu...', locked:null, items:[], parent:null, search:'', auto:false },
  goal: { key:'goal', level:'m', val:'goal', title:'Izvēlieties mērķi', eyebrow:'2. solis · Mērķis', ph:'Atvērt mērķu izvēli...', searchPh:'Meklēt mērķi pēc vārdiem...', locked:'Vispirms izvēlieties nodarbības nosaukumu', items:[], parent:'nv', search:'', auto:false },
  problem: { key:'problem', level:'p', val:'problem', title:'Izvēlieties klienta problēmu', eyebrow:'3. solis · Problēma', ph:'Atvērt problēmu izvēli...', searchPh:'Meklēt problēmu pēc vārdiem...', locked:'Vispirms izvēlieties mērķi', items:[], parent:'goal', search:'', auto:false },
  task: { key:'task', level:'u', val:'task', title:'Izvēlieties uzdevumu', eyebrow:'4. solis · Uzdevums', ph:'Atvērt uzdevumu izvēli...', searchPh:'Meklēt uzdevumu pēc vārdiem...', locked:'Vispirms izvēlieties klienta problēmu', items:[], parent:'problem', search:'', auto:false }
};
var SP_ORDER=['nv','goal','problem','task'];
var spState={k:null, sel:{nv:null,goal:null,problem:null,task:null}, open:null, autoTimer:null};
var spFormDirty=false;
var SP_LEAVE_MSG='Nodarbība nav saglabāta. Vai esi pārliecināts, ka vēlies aizvērt nesaglabātu? Visi dati tiks zaudēti!';
function markDirty(){ spFormDirty=true; }
function clearDirty(){ spFormDirty=false; }
function confirmLeaveNav(){ if(!spFormDirty) return true; if(confirm(SP_LEAVE_MSG)){ clearDirty(); return true; } return false; }
var REQUIRED_FIELDS=[
  {id:'client', label:'Klients'},
  {id:'activityDate', label:'Datums'},
  {id:'employee', label:'Darbinieks'},
  {id:'activityType', label:'Nodarbības nosaukums'},
  {id:'goal', label:'Mērķis'},
  {id:'problem', label:'Klienta problēma'},
  {id:'task', label:'Uzdevums'},
  {id:'reflection', label:'Refleksija'},
  {id:'motivation', label:'Klienta sadarbība un motivācija'},
  {id:'process', label:'Nodarbības gaita'},
  {id:'mood', label:'Klienta garastāvoklis'},
  {id:'evaluation', label:'Nodarbības vērtējums'}
];
var FOCUS_MAP={activityType:'spTriggerNv', goal:'spTriggerGoal', problem:'spTriggerProblem', task:'spTriggerTask'};
function fieldVal(id){ var el=byId(id); return el?String(el.value||'').trim():''; }
function getMissingRequired(){ var miss=[]; REQUIRED_FIELDS.forEach(function(f){ if(!fieldVal(f.id)) miss.push(f); }); return miss; }
function focusFirstMissing(miss){
  if(!miss||!miss.length) return;
  var id=miss[0].id; var target=byId(FOCUS_MAP[id]||id);
  if(target){ try{ target.focus(); }catch(e){} }
}
function updateSaveState(){
  var form=byId('activityForm'); if(!form) return;
  var btn=form.querySelector('button[type=submit]');
  var miss=getMissingRequired();
  if(btn) btn.disabled = miss.length>0;
  var hint=byId('formCompleteness');
  if(hint){
    if(miss.length===0){ hint.textContent='✓ Visi obligātie lauki aizpildīti — var saglabāt.'; hint.className='form-completeness is-complete'; }
    else { hint.textContent='Atlikuši obligātie lauki ('+miss.length+'): '+miss.map(function(m){return m.label;}).join(', ')+'.'; hint.className='form-completeness is-missing'; }
  }
}
var PRESET_KEY='srs_activity_presets';
var PRESET_FIELDS=['reflection','motivation','process','mood','evaluation','implementation','comment'];
var CFG_DEFAULTS_JAUNA = {
  evaluation: [{id:'1',label:'1 – ļoti slikti'},{id:'2',label:'2 – slikti'},{id:'3',label:'3 – vidēji'},{id:'4',label:'4 – labi'},{id:'5',label:'5 – izcili'}],
  mood: [{id:'m1',label:'Normāls'},{id:'m2',label:'Pieņemams'},{id:'m3',label:'Jābūt uzmanīgam'}],
  process: [{id:'g1',label:'Paceli jūtā'},{id:'g2',label:'Neutrāli'},{id:'g3',label:'Savākurbi'}],
  reflection: [{id:'r1',label:'Pozitīva'},{id:'r2',label:'Neutrāla'},{id:'r3',label:'Negatīva'}],
  motivation: [{id:'mot1',label:'Augsta'},{id:'mot2',label:'Vidēja'},{id:'mot3',label:'Zema'}],
  implementation: [{id:'yes',label:'Jā'},{id:'no',label:'Nē'}]
};
var CFG_SELECT_MAP = { evaluation:'cfg_vertejums', mood:'cfg_garastavoklis', process:'cfg_gaita', reflection:'cfg_refleksija', motivation:'cfg_motivacija', implementation:'cfg_pildits' };

async function populateCfgSelects(settings){
  Object.keys(CFG_SELECT_MAP).forEach(function(selectId){
    var key = CFG_SELECT_MAP[selectId];
    var raw = settings[key];
    var items = CFG_DEFAULTS_JAUNA[selectId] || [];
    if(raw){
      try{ items = JSON.parse(raw); }catch(e){ items = CFG_DEFAULTS_JAUNA[selectId] || []; }
    }
    if(!items || !items.length) items = CFG_DEFAULTS_JAUNA[selectId] || [];
    var sel = byId(selectId);
    if(!sel) return;
    sel.innerHTML = '<option value="">Izvēlieties...</option>';
    items.forEach(function(it){
      var opt = document.createElement('option');
      opt.value = it.value !== undefined ? it.value : (it.label || '');
      opt.textContent = it.label || '';
      sel.appendChild(opt);
    });
  });
}

async function initJauna(){
  var u=requireUser();
  if(window.srsRole&&['KONTROLE','VADĪTĀJS'].indexOf(window.srsRole())>=0){ window.srsReadonlyNotice('Jums ir skatīšanās piekļuve. Jaunas nodarbības veidošana nav pieejama.'); var mb=document.querySelector('.main-body'); if(mb){ mb.querySelectorAll('input,select,textarea,button').forEach(function(el){ el.disabled=true; }); } }
  var emp=byId('employee'); if(emp) emp.value=u.name||'';
  var date=byId('activityDate'); if(date && !date.value){ var d=new Date(); var dd=String(d.getDate()).padStart(2,'0'), mm=String(d.getMonth()+1).padStart(2,'0'); date.value=d.getFullYear()+'-'+mm+'-'+dd; }
  byId('clearForm').addEventListener('click', function(){ if(confirm('Notīrīt formu?')){ clearDirty(); location.reload(); } });
  try{
    var res=await Promise.all([api('getKlienti'), api('getKaskade'), api('getIestatijumi')]);
    var kRes=res[0], cRes=res[1], sRes=res[2];
    if(kRes.ok){ var sel=byId('client'); (kRes.klienti||[]).filter(function(k){return String(k.statuss).toLowerCase().indexOf('akt')===0;}).forEach(function(k){ var o=document.createElement('option'); o.value=k.vards; o.textContent=k.vards; sel.appendChild(o); }); }
    if(cRes.ok) spState.k=cRes;
    if(sRes.ok && sRes.iestatijumi) populateCfgSelects(sRes.iestatijumi);
  }catch(e){ setMsg('formAlert','Neizdevās ielādēt datus.','alert-error'); }
  initCascadePickers();
  initPresets();
  initUnsavedGuard();
  updateSaveState();
  byId('activityForm').addEventListener('submit', async function(e){ e.preventDefault(); await saveJauna(u); });
}

function initUnsavedGuard(){
  var form=byId('activityForm');
  if(form){
    form.addEventListener('input', function(){ markDirty(); updateSaveState(); });
    form.addEventListener('change', function(){ markDirty(); updateSaveState(); });
  }
  // Sidebar nav + logout + Atcelt link: confirm before leaving if unsaved changes exist.
  var links=document.querySelectorAll('.sidebar-nav a, .sidebar-footer a, .form-actions a');
  Array.prototype.forEach.call(links, function(a){
    a.addEventListener('click', function(e){
      if(!confirmLeaveNav()){ e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  });
  // Tab close / refresh / back navigation.
  window.addEventListener('beforeunload', function(e){
    if(spFormDirty){ e.preventDefault(); e.returnValue=''; return ''; }
  });
}

function initCascadePickers(){
  SP.nv.items = spState.k ? (spState.k.nodarbibu_veidi||[]).filter(function(x){return x.aktivs!==false;}) : [];
  SP_ORDER.forEach(function(k){ bindPicker(k); });
  var lomaSel = byId('taskLoma');
  if (lomaSel) {
    lomaSel.addEventListener('change', function(){
      var loma = String(this.value || '').trim().toUpperCase();
      var selTask = spState.sel.task;
      if (selTask && loma && String(selTask.loma || '').trim().toUpperCase() !== loma) {
        spState.sel.task = null;
        var hv = byId('task'); if (hv) hv.value = '';
        setNote('task', 'Uzdevums ir atcelts, jo nav atbilstoši izvēlētajai lomai. Nospiediet „Uzdevums”, lai izvēltu jaunu.');
      }
      if (spState.open === 'task') renderList('task');
      updateSummary(); updateStepper(); updateSaveState();
    });
  }
  var modalBackdrop=byId('spModalBackdrop');
  var modalDialog=byId('spModalDialog');
  if(modalDialog){ modalDialog.addEventListener('click', function(e){ if(e.target && e.target.getAttribute('data-modal-close')) requestClose(); }); }
  var ms=byId('spModalSearch'); if(ms){ ms.addEventListener('input', function(){ if(spState.open){ SP[spState.open].search=ms.value||''; renderList(spState.open); } }); }
  var mc=byId('spModalClear'); if(mc){ mc.addEventListener('click', function(){ if(spState.open){ SP[spState.open].search=''; if(ms){ms.value=''; ms.focus();} renderList(spState.open); } }); }
  ['spModalClose','spModalCancel'].forEach(function(id){ var b=byId(id); if(b) b.addEventListener('click', function(){ requestClose(); }); });
  document.addEventListener('keydown', function(e){ if(!spState.open) return; if(e.key==='Escape'){ e.preventDefault(); requestClose(); } if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); moveFocus(spState.open, e.key==='ArrowDown'?1:-1); } if(e.key==='Enter' && document.activeElement && document.activeElement.classList.contains('sp-option')){ e.preventDefault(); document.activeElement.click(); } });
  var rs=byId('resetCascade'); if(rs) rs.addEventListener('click', function(){ clearFrom('nv', true); openPicker('nv'); });
  document.querySelectorAll('[data-open]').forEach(function(b){ b.addEventListener('click', function(){ var k=b.getAttribute('data-open'); if(!byId(triggerId(k)).classList.contains('is-locked')) openPicker(k); else{ var p=SP[k].parent; if(p) openPicker(p); } }); });
  document.querySelectorAll('.step-chip').forEach(function(b){ b.addEventListener('click', function(){ if(b.classList.contains('is-locked')) return; var k=SP_ORDER[parseInt(b.getAttribute('data-step'),10)-1]; if(k) openPicker(k); }); });
  initModalDragResize();
  renderAllPickers();
}

var spModalState = {
  isDragging: false,
  isResizing: false,
  dragStartX: 0,
  dragStartY: 0,
  dialogStartX: 0,
  dialogStartY: 0,
  dialogStartW: 0,
  dialogStartH: 0,
  resizeDir: null,
  activePointerId: null,
  isFullscreen: false,
  prevGeometry: null
};

function initModalDragResize(){
  var dialog = document.querySelector('.sp-modal-dialog');
  var header = document.querySelector('.sp-modal-head');
  if(!dialog || !header) return;

  var resizeHandles = dialog.querySelectorAll('.sp-modal-resize');
  
  function getClientCoords(e){
    if(e.touches && e.touches.length){
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    if(e.changedTouches && e.changedTouches.length){
      return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  }

  function clampPosition(x, y, w, h){
    var vpW = window.innerWidth;
    var vpH = window.innerHeight;
    var padding = 12;
    var maxX = vpW - w - padding;
    var maxY = vpH - h - padding;
    var minX = padding;
    var minY = padding;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y))
    };
  }

  function clampSize(w, h){
    var vpW = window.innerWidth;
    var vpH = window.innerHeight;
    var padding = 24;
    var minW = 480;
    var minH = 360;
    var maxW = Math.min(980, vpW - padding);
    var maxH = Math.min(920, vpH - padding);
    return {
      w: Math.max(minW, Math.min(maxW, w)),
      h: Math.max(minH, Math.min(maxH, h))
    };
  }

  function applyDialogGeometry(x, y, w, h){
    dialog.style.left = Math.round(x) + 'px';
    dialog.style.top = Math.round(y) + 'px';
    dialog.style.width = Math.round(w) + 'px';
    dialog.style.height = Math.round(h) + 'px';
    dialog.style.maxWidth = 'none';
    dialog.style.maxHeight = 'none';
    dialog.style.margin = '0';
    dialog.style.transform = 'none';
  }

  // Global centering function for use by openPicker
  window.centerModalDialog = function centerDialog(){
    var d = document.querySelector('.sp-modal-dialog');
    if(!d) return;
    var vpW = window.innerWidth;
    var vpH = window.innerHeight;
    var rect = d.getBoundingClientRect();
    var w = rect.width;
    var h = rect.height;
    if(!w || !h) return;
    var x = (vpW - w) / 2;
    var y = (vpH - h) / 2;
    console.log('[centerModalDialog] vp:', vpW, 'x', vpH, 'modal:', w, 'x', h, '-> x:', x, 'y:', y);
    d.style.left = Math.round(x) + 'px';
    d.style.top = Math.round(y) + 'px';
    d.style.width = Math.round(w) + 'px';
    d.style.height = Math.round(h) + 'px';
    d.style.maxWidth = 'none';
    d.style.maxHeight = 'none';
    d.style.margin = '0';
    d.style.transform = 'none';
  };

  function centerDialog(){
    window.centerModalDialog();
  }

  function onDragStart(e){
    var target = e.target;
    if(target.closest('.sp-modal-close') || target.closest('.sp-search') || target.closest('.sp-clear') || target.closest('.sp-link') || target.closest('button')) return;
    
    var coords = getClientCoords(e);
    spModalState.isDragging = true;
    spModalState.activePointerId = e.pointerId;
    spModalState.dragStartX = coords.x;
    spModalState.dragStartY = coords.y;
    var rect = dialog.getBoundingClientRect();
    spModalState.dialogStartX = rect.left;
    spModalState.dialogStartY = rect.top;
    header.classList.add('dragging');
    document.body.style.userSelect = 'none';
    try { header.setPointerCapture(e.pointerId); } catch(err) {}
    e.preventDefault();
  }

  function onDragMove(e){
    if(!spModalState.isDragging || e.pointerId !== spModalState.activePointerId) return;
    var coords = getClientCoords(e);
    var dx = coords.x - spModalState.dragStartX;
    var dy = coords.y - spModalState.dragStartY;
    var newX = spModalState.dialogStartX + dx;
    var newY = spModalState.dialogStartY + dy;
    var rect = dialog.getBoundingClientRect();
    var clamped = clampPosition(newX, newY, rect.width, rect.height);
    applyDialogGeometry(clamped.x, clamped.y, rect.width, rect.height);
    e.preventDefault();
  }

  function onDragEnd(e){
    if(!spModalState.isDragging || e.pointerId !== spModalState.activePointerId) return;
    spModalState.isDragging = false;
    spModalState.activePointerId = null;
    header.classList.remove('dragging');
    document.body.style.userSelect = '';
    try { header.releasePointerCapture(e.pointerId); } catch(err) {}
  }

  function onResizeStart(e, dir){
    var coords = getClientCoords(e);
    spModalState.isResizing = true;
    spModalState.activePointerId = e.pointerId;
    spModalState.resizeDir = dir;
    spModalState.dragStartX = coords.x;
    spModalState.dragStartY = coords.y;
    var rect = dialog.getBoundingClientRect();
    spModalState.dialogStartX = rect.left;
    spModalState.dialogStartY = rect.top;
    spModalState.dialogStartW = rect.width;
    spModalState.dialogStartH = rect.height;
    document.body.style.userSelect = 'none';
    e.target.classList.add('active');
    try { e.target.setPointerCapture(e.pointerId); } catch(err) {}
    e.preventDefault();
    e.stopPropagation();
  }

  function onResizeMove(e){
    if(!spModalState.isResizing || e.pointerId !== spModalState.activePointerId) return;
    var coords = getClientCoords(e);
    var dx = coords.x - spModalState.dragStartX;
    var dy = coords.y - spModalState.dragStartY;
    var dir = spModalState.resizeDir;
    var newX = spModalState.dialogStartX;
    var newY = spModalState.dialogStartY;
    var newW = spModalState.dialogStartW;
    var newH = spModalState.dialogStartH;

    if(dir === 'e' || dir === 'se' || dir === 'ne'){
      newW = spModalState.dialogStartW + dx;
    }
    if(dir === 'w' || dir === 'sw' || dir === 'nw'){
      newW = spModalState.dialogStartW - dx;
      newX = spModalState.dialogStartX + dx;
    }
    if(dir === 's' || dir === 'se' || dir === 'sw'){
      newH = spModalState.dialogStartH + dy;
    }
    if(dir === 'n' || dir === 'ne' || dir === 'nw'){
      newH = spModalState.dialogStartH - dy;
      newY = spModalState.dialogStartY + dy;
    }

    var clampedSize = clampSize(newW, newH);
    var clampedPos = clampPosition(newX, newY, clampedSize.w, clampedSize.h);
    applyDialogGeometry(clampedPos.x, clampedPos.y, clampedSize.w, clampedSize.h);
    e.preventDefault();
  }

  function onResizeEnd(e){
    if(!spModalState.isResizing || e.pointerId !== spModalState.activePointerId) return;
    spModalState.isResizing = false;
    spModalState.resizeDir = null;
    spModalState.activePointerId = null;
    document.body.style.userSelect = '';
    var handles = dialog.querySelectorAll('.sp-modal-resize');
    handles.forEach(function(h){ h.classList.remove('active'); });
    try { e.target.releasePointerCapture(e.pointerId); } catch(err) {}
  }

  var fsBtn = document.getElementById('spModalFullscreen');
  if(fsBtn){
    fsBtn.addEventListener('click', function(){
      if(spModalState.isFullscreen){
        if(spModalState.prevGeometry){
          var g = spModalState.prevGeometry;
          applyDialogGeometry(g.x, g.y, g.w, g.h);
        }
        spModalState.isFullscreen = false;
        fsBtn.textContent = ' ( ) ';
      } else {
        var r = dialog.getBoundingClientRect();
        spModalState.prevGeometry = { x: r.left, y: r.top, w: r.width, h: r.height };
        applyDialogGeometry(16, 16, window.innerWidth - 32, window.innerHeight - 32);
        spModalState.isFullscreen = true;
        fsBtn.textContent = ' ( ) ';
      }
    });
  }

  header.addEventListener('pointerdown', onDragStart);
  header.addEventListener('touchstart', onDragStart, { passive: false });

  resizeHandles.forEach(function(handle){
    var dir = null;
    if(handle.classList.contains('sp-resize-se')) dir = 'se';
    else if(handle.classList.contains('sp-resize-sw')) dir = 'sw';
    else if(handle.classList.contains('sp-resize-ne')) dir = 'ne';
    else if(handle.classList.contains('sp-resize-nw')) dir = 'nw';
    else if(handle.classList.contains('sp-resize-e')) dir = 'e';
    else if(handle.classList.contains('sp-resize-w')) dir = 'w';
    else if(handle.classList.contains('sp-resize-s')) dir = 's';
    else if(handle.classList.contains('sp-resize-n')) dir = 'n';
    if(dir){
      handle.addEventListener('pointerdown', function(e){ onResizeStart(e, dir); });
      handle.addEventListener('touchstart', function(e){ onResizeStart(e, dir); }, { passive: false });
    }
  });

  document.addEventListener('pointermove', onDragMove);
  document.addEventListener('pointermove', onResizeMove);
  document.addEventListener('touchmove', onDragMove, { passive: false });
  document.addEventListener('touchmove', onResizeMove, { passive: false });

  document.addEventListener('pointerup', onDragEnd);
  document.addEventListener('pointerup', onResizeEnd);
  document.addEventListener('touchend', onDragEnd);
  document.addEventListener('touchend', onResizeEnd);
  document.addEventListener('touchcancel', onDragEnd);
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape') return;
    var ms = document.getElementById('spModalSearch');
    if(ms && ms.value && ms.value.trim() !== ''){ ms.value = ''; if(typeof renderList === 'function' && spState.open){ SP[spState.open].search=''; renderList(spState.open);} return; }
    if(typeof requestClose === 'function') requestClose();
  });

  }

function triggerId(k){ return 'spTrigger'+cap(k); }
function cap(k){ return k==='nv'?'Nv':k.charAt(0).toUpperCase()+k.slice(1); }
function bindPicker(k){
  var trig=byId(triggerId(k)); if(!trig) return;
  trig.addEventListener('click', function(e){ console.log('CLICK:', k, 'target:', e.target.className, 'currentTarget:', e.currentTarget.id); if(trig.classList.contains('is-locked')){ if(SP[k].parent) focusOrOpen(SP[k].parent); return; } openPicker(k); });
}
function focusOrOpen(k){ if(byId(triggerId(k)).classList.contains('is-locked')) return; openPicker(k); }
function openPicker(k){
  if(!k) return; var trig=byId(triggerId(k)); if(!trig || trig.classList.contains('is-locked')) return;
  console.log('openPicker called for:', k, 'trigger locked:', trig.classList.contains('is-locked'), 'spState.open before:', spState.open);
  spState.open=k; SP[k].search='';
  var modalWrapper=byId('spModal'); if(!modalWrapper) return;
  var modal=byId('spModalDialog');
  var backdrop=byId('spModalBackdrop');
  byId('spModalEyebrow').textContent=SP[k].eyebrow||'Kaskādes izvēle';
  byId('spModalTitle').textContent=SP[k].title||'Izvēle';
  var bc=byId('spModalBc'); bc.innerHTML=renderBreadcrumbHtml(k); bc.style.display=bc.innerHTML?'':'none';
  var ms=byId('spModalSearch'); if(ms){ ms.value=''; ms.placeholder=SP[k].searchPh||'Meklēt...'; }
  renderModalList(k);
  modalWrapper.hidden=false; modalWrapper.setAttribute('aria-hidden','false');
  modal.hidden=false; modal.removeAttribute('hidden'); modal.setAttribute('aria-hidden','false');
  if(backdrop){ backdrop.hidden=false; backdrop.removeAttribute('hidden'); backdrop.setAttribute('aria-hidden','false'); }
  document.body.classList.add('sp-modal-open');
  // Flexbox handles centering automatically - no manual positioning needed
  setTimeout(function(){ if(ms) ms.focus(); console.log('openPicker done, spState.open after:', spState.open); }, 40);
}
function requestClose(k){
  if(!spState.open) return;
  if(!confirm('Vai tiešām vēlies aizvērt? Visi dati nesaglabāsies!')) return;
  closePicker(k);
}
function closePicker(k){
  console.log('closePicker called, spState.open:', spState.open, 'k:', k);
  // Use current open state if not provided
  var ok = k || spState.open;
  if(!ok) return; 
  spState.open=null;
  var modalWrapper=byId('spModal');
  var modal=byId('spModalDialog');
  var backdrop=byId('spModalBackdrop');
  if(modalWrapper){ modalWrapper.hidden=true; modalWrapper.setAttribute('aria-hidden','true'); }
  if(modal){ modal.hidden=true; modal.setAttribute('aria-hidden','true'); }
  if(backdrop){ backdrop.hidden=true; backdrop.setAttribute('aria-hidden','true'); }
  document.body.classList.remove('sp-modal-open');
  var dialog = document.querySelector('.sp-modal-dialog');
  if(dialog){
    dialog.style.left = '';
    dialog.style.top = '';
    dialog.style.width = '';
    dialog.style.height = '';
    dialog.style.maxWidth = '';
    dialog.style.maxHeight = '';
    dialog.style.margin = '';
    dialog.style.transform = '';
  }
  renderAllPickers(); updateSummary(); updateStepper();
  if(ok){ var t=byId(triggerId(ok)); if(t) t.focus(); }
}

function normTxt(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[ā]/g,'a').replace(/[č]/g,'c').replace(/[ē]/g,'e').replace(/[ģ]/g,'g').replace(/[ī]/g,'i').replace(/[ķ]/g,'k').replace(/[ļ]/g,'l').replace(/[ņ]/g,'n').replace(/[š]/g,'s').replace(/[ū]/g,'u').replace(/[ž]/g,'z').replace(/\s+/g,' ').trim(); }
function matchItem(item, q){ if(!q) return true; var hay=normTxt(item.nosaukums); var words=normTxt(q).split(' ').filter(Boolean); for(var i=0;i<words.length;i++){ if(hay.indexOf(words[i])===-1) return false; } return true; }

function childrenOf(k, parentId, lomaFilter){
  if(!spState.k) return [];
  if(k==='goal') return (spState.k.merki||[]).filter(function(x){return x.aktivs!==false && String(x.nv_id)===String(parentId);});
  if(k==='problem') return (spState.k.problemas||[]).filter(function(x){return x.aktivs!==false && String(x.merkis_id)===String(parentId);});
  if(k==='task') {
    var f = (lomaFilter === undefined) ? '' : String(lomaFilter || '').trim().toUpperCase();
    return (spState.k.uzdevumi||[]).filter(function(x){
      if (x.aktivs === false) return false;
      if (String(x.problema_id) !== String(parentId)) return false;
      if (f && String(x.loma || '').trim().toUpperCase() !== f) return false;
      return true;
    });
  }
  return [];
}

function clearFrom(k, includeSelf){
  var idx=SP_ORDER.indexOf(k); if(idx<0) return;
  for(var i=includeSelf?idx:idx+1;i<SP_ORDER.length;i++){
    var kk=SP_ORDER[i]; spState.sel[kk]=null; SP[kk].items=[]; SP[kk].search=''; SP[kk].auto=false;
    var hv=byId(SP[kk].val); if(hv) hv.value='';
  }
  renderAllPickers(); updateSummary(); updateStepper(); updateSaveState();
}

function onSelect(k, item, isAuto){
  console.log('onSelect:', k, item.id, 'isAuto:', isAuto, 'spState.open before:', spState.open);
  markDirty();
  updateSaveState();
  spState.sel[k]={id:item.id, text:item.nosaukums, loma:item.loma || ''};
  var hv=byId(SP[k].val); if(hv) hv.value=item.nosaukums;
  SP[k].auto=!!isAuto;
  var justOpen=spState.open;
  // Don't clear spState.open here - let openPicker overwrite it
  clearFrom(k, false);
  var idx=SP_ORDER.indexOf(k);
    if(idx < SP_ORDER.length-1){
      var nk=SP_ORDER[idx+1];
      SP[nk].items=childrenOf(nk, item.id);
      renderAllPickers(); updateSummary(); updateStepper();
      if(k==='nv'){ try{ localStorage.setItem('srs_last_nv', item.id); }catch(e){} }
      if(SP[nk].items.length===0){
        setNote(nk, 'Šim izvēlētajam solim nav pieejamu nākamo opciju.');
      } else if(SP[nk].items.length===1){
        // Smart auto: if only 1 option, auto-select but show briefly so user sees it
        if(spState.autoTimer) clearTimeout(spState.autoTimer);
        spState.autoTimer=setTimeout(function(){ onSelect(nk, SP[nk].items[0], true); }, 180);
      } else {
        setTimeout(function(){ openPicker(nk); }, 80);
      }
    } else {
    renderAllPickers(); updateSummary(); updateStepper();
    // Last step - close modal completely (including wrapper)
    spState.open=null;
    var modalWrapper=byId('spModal');
    var modal=byId('spModalDialog');
    var backdrop=byId('spModalBackdrop');
    if(modalWrapper){ modalWrapper.hidden=true; modalWrapper.setAttribute('aria-hidden','true'); }
    if(modal){ modal.hidden=true; modal.setAttribute('aria-hidden','true'); }
    if(backdrop){ backdrop.hidden=true; backdrop.setAttribute('aria-hidden','true'); }
    document.body.classList.remove('sp-modal-open');
  }
  if(justOpen){ var t=byId(triggerId(justOpen)); if(t) t.focus(); }
}

function renderAllPickers(){ SP_ORDER.forEach(function(k){ renderField(k); }); }
function renderField(k){
  var def=SP[k], sel=spState.sel[k], parentOk=!def.parent || !!spState.sel[def.parent];
  var trig=byId(triggerId(k)), txt=byId('spText'+cap(k)), prev=byId('spPreview'+cap(k)), pill=byId('spPill'+cap(k)), note=byId('spNote'+cap(k));
  if(!trig) return;
  trig.classList.toggle('is-locked', !parentOk);
  trig.classList.toggle('has-value', !!sel);
  trig.setAttribute('aria-expanded','false');
  if(!parentOk){ txt.textContent=def.locked||def.ph; txt.classList.add('is-placeholder'); if(prev){prev.hidden=true;prev.textContent='';} if(pill) pill.textContent=''; if(note){note.hidden=true;note.textContent='';} }
  else if(sel){ txt.textContent=sel.text; txt.classList.remove('is-placeholder'); if(prev){ prev.hidden=false; prev.innerHTML='<div class="sp-preview-label">Pilns teksts</div><div class="sp-preview-text"></div><button type="button" class="sp-link sp-change" data-openx="'+k+'">Mainīt izvēli</button>'; prev.querySelector('.sp-preview-text').textContent=sel.text; prev.querySelector('.sp-change').addEventListener('click', function(){ openPicker(k); }); }
    if(pill) pill.textContent = k==='task' && sel.loma ? ('Izvēlēts · ' + sel.loma) : (def.auto && k!=='nv' ? 'Auto · 1 opcija' : 'Izvēlēts'); if(note){note.hidden=true;note.textContent='';}
  } else { txt.textContent=def.ph; txt.classList.add('is-placeholder'); if(prev){prev.hidden=true;prev.textContent='';} if(pill) pill.textContent = def.items.length? (def.items.length+' opcijas') : 'Atvērt'; if(note){note.hidden=true;note.textContent='';} }
}
function setNote(k,msg){ var n=byId('spNote'+cap(k)); if(!n) return; n.textContent=msg||''; n.hidden=!msg; }
function renderBreadcrumbHtml(k){
  var parts=[];
  if(k==='goal' && spState.sel.nv) parts.push(spState.sel.nv.text);
  if(k==='problem'){ if(spState.sel.nv) parts.push(spState.sel.nv.text); if(spState.sel.goal) parts.push(short(spState.sel.goal.text,90)); }
  if(k==='task'){ if(spState.sel.nv) parts.push(spState.sel.nv.text); if(spState.sel.goal) parts.push(short(spState.sel.goal.text,70)); if(spState.sel.problem) parts.push(short(spState.sel.problem.text,80)); }
  return parts.length ? parts.map(esc).join(' <span class="sp-bc-sep">›</span> ') : '';
}
function renderBreadcrumb(k){ return renderBreadcrumbHtml(k); }
function short(s,n){ s=String(s||''); return s.length>n? s.slice(0,n-1)+'…' : s; }

function renderModalList(k){ console.log('renderModalList for:', k, 'items:', SP[k].items); renderList(k); }
function renderList(k){
  var list=byId(spState.open===k?'spModalList':('spList'+cap(k))), count=byId(spState.open===k?'spModalCount':('spCount'+cap(k))); if(!list) return;
  var def=SP[k], items=def.items||[];
  if(k==='task'){
    var lomaSel=byId('taskLoma'); var lomaVal=lomaSel?String(lomaSel.value||'').trim().toUpperCase():'';
    if(lomaVal) items=items.filter(function(it){return String(it.loma||'').trim().toUpperCase()===lomaVal;});
  }
  var q=def.search||''; var filtered=items.filter(function(it){ return matchItem(it,q); });
  if(count) count.textContent = q ? ('Atrasti '+filtered.length+' no '+items.length) : (items.length+' opcijas');
  list.innerHTML='';
  if(!items.length){ list.innerHTML='<div class="sp-empty">Nav pieejamu opciju šim solim.</div>'; return; }
  if(!filtered.length){ list.innerHTML='<div class="sp-empty">Nav rezultātu meklējumam. <button type="button" class="sp-link" data-clearx="'+k+'">Notīrīt meklēšanu</button></div>'; var cx=list.querySelector('[data-clearx]'); if(cx) cx.addEventListener('click', function(){ def.search=''; var s=byId('spModalSearch'); if(s) s.value=''; renderList(k); s&&s.focus(); }); return; }
  filtered.forEach(function(it, i){
    var btn=document.createElement('button'); btn.type='button'; btn.className='sp-option'+(spState.sel[k]&&String(spState.sel[k].id)===String(it.id)?' is-selected':'');
    btn.setAttribute('role','option'); btn.setAttribute('aria-selected', spState.sel[k]&&String(spState.sel[k].id)===String(it.id)?'true':'false');
    btn.innerHTML='<span class="sp-opt-n">'+(i+1)+'</span><span class="sp-opt-body"><span class="sp-opt-text"></span></span><span class="sp-opt-check">'+(spState.sel[k]&&String(spState.sel[k].id)===String(it.id)?'✓':'')+'</span>';
    btn.querySelector('.sp-opt-text').textContent=it.nosaukums;
    btn.addEventListener('click', function(){ onSelect(k,it,false); });
    list.appendChild(btn);
  });
}
function moveFocus(k,dir){
  var list=byId('spModalList'); if(!list) return;
  var opts=Array.prototype.slice.call(list.querySelectorAll('.sp-option')); if(!opts.length) return;
  var idx=opts.indexOf(document.activeElement); idx = idx<0 ? (dir>0?0:opts.length-1) : Math.max(0,Math.min(opts.length-1, idx+dir));
  opts[idx].focus(); opts[idx].scrollIntoView({block:'nearest'});
}

function updateStepper(){
  var done=0;
  SP_ORDER.forEach(function(k,i){
    var chip=byId('stepChip'+(i+1)); if(!chip) return;
    var parentOk=!SP[k].parent || !!spState.sel[SP[k].parent];
    var d=!!spState.sel[k]; if(d) done++;
    var active=spState.open===k || (!d && parentOk);
    chip.classList.toggle('is-done', d); chip.classList.toggle('is-active', active && !d); chip.classList.toggle('is-locked', !parentOk);
  });
  var pct=Math.round((done/SP_ORDER.length)*100);
  var pt=byId('stepProgressText'); if(pt) pt.textContent='Pilnība: '+pct+'%  ('+done+' no '+SP_ORDER.length+' solī)';
  var fill=byId('stepProgressFill'); if(fill) fill.style.width=pct+'%';
}
function updateSummary(){
  var ok=spState.sel.nv&&spState.sel.goal&&spState.sel.problem&&spState.sel.task;
  var box=byId('cascadeSummary'); if(!box) return; box.hidden=!ok;
  if(!ok) return;
  [['sumNv','nv'],['sumGoal','goal'],['sumProblem','problem'],['sumTask','task']].forEach(function(p){ var el=byId(p[0]); if(el) el.textContent=(p[1]==='task' && spState.sel.task && spState.sel.task.loma) ? spState.sel.task.text + ' [' + spState.sel.task.loma + ']' : spState.sel[p[1]].text; });
}

async function saveJauna(u){
  var miss=getMissingRequired();
  if(miss.length){
    setMsg('formAlert','Lūdzu aizpildiet obligātos laukus ('+miss.length+'): '+miss.map(function(m){return m.label;}).join(', ')+'.','alert-error');
    focusFirstMissing(miss);
    updateSaveState();
    return;
  }
  var clientName = String(byId('client').value||'').trim();
  var dateVal = String(byId('activityDate').value||'').trim();
  var btn=document.querySelector('#activityForm button[type=submit]'); btn.disabled=true; setMsg('formAlert','Saglabā...', '');
  try{
    var payload={klients:clientName, datums:fmtDate(dateVal), nodarbiba_nosaukums:byId('activityType').value, merkis:byId('goal').value, problema:byId('problem').value, uzdevums:byId('task').value,
      refleksija:byId('reflection').value, motivacija:byId('motivation').value, gaita:byId('process').value, garastavoklis:byId('mood').value, vertejums:byId('evaluation').value, pildits:byId('implementation').value, komentars:byId('comment').value,
      employee_id:u.id, darbinieks:u.name};
var res=await api('saveNodarbiba', payload);
    if(res.ok){
      clearDirty();
      setMsg('formAlert','Nodarbība saglabāta. Veidne tiek aizpildīta...','');
      try{
        var vres = await api('fillVeidne', payload);
        if(vres && vres.ok && vres.fileBase64){
          setMsg('formAlert','1:1 veidne lejupielādējas...','alert-success');
          downloadBase64File(vres.fileBase64, makeVeidneFileName(payload), vres.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          setTimeout(function(){ window.location.href='sakums.html'; }, 700);
        } else if(vres && vres.ok){
          setMsg('formAlert','Nodarbība saglabāta, bet 1:1 fails netika atgriezts lejupielādei.','alert-error');
        } else {
          setMsg('formAlert','Nodarbība saglabāta, bet veidni neizdevās aizpildīt: '+((vres&&(vres.reason||vres.err||vres.exportWarning))||'nezināma kļūda'),'alert-error');
        }
      }catch(e){
        setMsg('formAlert','Nodarbība saglabāta, bet veidnes aizpilde/lejupielāde neizdevās.','alert-error');
      }
    }
    else setMsg('formAlert','Neizdevās saglabāt.','alert-error');
  }catch(e){ setMsg('formAlert','Servera kļūda.','alert-error'); }
  btn.disabled=false;
}
function downloadBase64File(b64, filename, mime){
  try{
    var byteChars = atob(b64);
    var byteNums = new Array(byteChars.length);
    for(var i=0;i<byteChars.length;i++) byteNums[i]=byteChars.charCodeAt(i);
    var blob = new Blob([new Uint8Array(byteNums)], {type: mime || 'application/octet-stream'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename || 'veidne.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    console.log('[SRS] Lejupielādē fails:', a.download);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }catch(e){
    console.error('downloadBase64File failed', e);
  }
}
function makeVeidneFileName(rec){
  var name=String((rec&&rec.klients)||'Klients').replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_').replace(/_+/g,'_').replace(/^_+|_+$/g,'') || 'Klients';
  var d=fmtDate((rec&&rec.datums)||''); if(!d){ var dt=new Date(); d=('0'+dt.getDate()).slice(-2)+'.'+('0'+(dt.getMonth()+1)).slice(-2)+'.'+dt.getFullYear(); }
  return name+'_Nodarbibas_veidne_'+d+'.xlsx';
}
function fmtDate(iso){ if(!iso) return ''; var s=String(iso).trim(); if(/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s; if(/^\d{4}-\d{2}-\d{2}$/.test(s)){ var p=s.split('-'); return p[2]+'.'+p[1]+'.'+p[0]; } var d=new Date(s); if(!isNaN(d)){ var dd=String(d.getDate()).padStart(2,'0'), mm=String(d.getMonth()+1).padStart(2,'0'); return dd+'.'+mm+'.'+d.getFullYear(); } var m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[3]+'.'+m[2]+'.'+m[1]; return s; }
function loadPresets(){ try{ return JSON.parse(localStorage.getItem(PRESET_KEY)||'[]'); }catch(e){ return []; } }
function savePresets(arr){ try{ localStorage.setItem(PRESET_KEY, JSON.stringify(arr)); }catch(e){} }
function renderPresets(){
  var el=byId('activityPreset'); if(!el) return;
  var cur=el.value; var presets=loadPresets();
  el.innerHTML='<option value="">Izvēlieties saglabāto...</option>';
  presets.forEach(function(pr){ var o=document.createElement('option'); o.value=pr.name; o.textContent=pr.name; el.appendChild(o); });
  el.value=cur;
}
function fillPreset(name){
  var presets=loadPresets(); var pr=presets.find(function(p){ return p.name===name; }); if(!pr) return;
  PRESET_FIELDS.forEach(function(f){ var el=byId(f); if(el) el.value=pr[f]||''; });
  markDirty();
  updateSaveState();
  setMsg('formAlert','Predlogs „'+esc(name)+'” lietots.', '');
}
function saveCurrentAsPreset(){
  var name=prompt('Ievadiet jaunā predloga nosaukumu:'); if(!name || !String(name).trim()) return; name=String(name).trim();
  var presets=loadPresets(); var data={name:name};
  PRESET_FIELDS.forEach(function(f){ var el=byId(f); data[f]=el?String(el.value||''):''; });
  presets=presets.filter(function(p){ return p.name!==name; });
  presets.push(data); savePresets(presets); renderPresets();
  var el=byId('activityPreset'); if(el) el.value=name;
  setMsg('formAlert','Predlogs „'+esc(name)+'” saglabāts.', '');
}
function clearPresetFields(){
  PRESET_FIELDS.forEach(function(f){ var el=byId(f); if(el) el.value=''; });
  var el=byId('activityPreset'); if(el) el.value='';
  markDirty();
  updateSaveState();
  setMsg('formAlert','Lauki notīrīti.', '');
}
function initPresets(){
  renderPresets();
  var el=byId('activityPreset'); if(el) el.addEventListener('change', function(){ if(this.value) fillPreset(this.value); });
  var sb=byId('savePresetBtn'); if(sb) sb.addEventListener('click', saveCurrentAsPreset);
  var cb=byId('clearPresetBtn'); if(cb) cb.addEventListener('click', clearPresetFields);
}
document.addEventListener('DOMContentLoaded', function(){ if(byId('activityForm')) initJauna(); });
var wireCascade = initCascadePickers;