// Autentifikācija ar PIN

let selectedEmployeeId = "";
let _employees = [];

function updatePinGreeting(emp) {
    if (!emp) return;
    var full = String(emp.employee_name || '');
    var parts = full.trim().split(/\s+/).filter(Boolean);
    var first = parts.length ? parts[0] : '';
    var initials = parts.slice(0, 2).map(function(p) { return p.charAt(0).toUpperCase(); }).join('') || '?';
    var helloEl = document.getElementById('pinHello');
    var nameEl = document.getElementById('pinEmpName');
    var avEl = document.getElementById('pinAvatar');
    if (helloEl) helloEl.textContent = '🔐 Sveicināts' + (first ? ', ' + first : '') + '!';
    if (nameEl) nameEl.textContent = full || emp.employee_id;
    if (avEl) avEl.textContent = initials;
}

function rememberAccess() {
    try { localStorage.setItem(ACCESS_REMEMBER_KEY, String(Date.now())); } catch (e) {}
}
function isAccessRemembered() {
    try {
        var t = localStorage.getItem(ACCESS_REMEMBER_KEY);
        if (!t) return false;
        return (Date.now() - Number(t)) < ACCESS_REMEMBER_MS;
    } catch (e) { return false; }
}
function clearAccessRemember() {
    try { localStorage.removeItem(ACCESS_REMEMBER_KEY); } catch (e) {}
}

async function loadEmployees() {
    try {
        if (typeof window.showLoader === 'function') window.showLoader('Ielādē datus...');
        const body = new URLSearchParams({ data: JSON.stringify({ action: 'getEmployees' }) });
        const response = await fetch(WEBAPP_URL, { method: 'POST', body: body });
        const result = await response.json();
        if (result.ok) _employees = result.employees || [];
        else _employees = [];
    } catch (e) { _employees = []; }
    finally { if (typeof window.hideLoader === 'function') window.hideLoader(); }
}

function renderEmployeeSelect() {
    const sel = document.getElementById('employeeSelect');
    if (!sel) return;
    sel.innerHTML = '';
    const def = document.createElement('option');
    def.value = ''; def.textContent = 'Izvēlieties...';
    sel.appendChild(def);
    (_employees || []).forEach(function (e) {
        const o = document.createElement('option');
        o.value = e.employee_id;
        o.textContent = e.employee_name + ' (' + e.employee_id + ') · ' + e.role;
        sel.appendChild(o);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const accessBtn = document.getElementById('accessBtn');
    const accessPasswordInput = document.getElementById('accessPassword');
    const accessGate = document.getElementById('accessGate');
    const employeeGate = document.getElementById('employeeGate');
    const employeeNextBtn = document.getElementById('employeeNextBtn');
    const employeeError = document.getElementById('employeeError');
    const employeeSelect = document.getElementById('employeeSelect');
    const pinGate = document.getElementById('pinGate');
    const accessError = document.getElementById('accessError');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    async function gotoEmployeeStep() {
        await loadEmployees();
        if ((_employees || []).length === 0) {
            if (employeeError) { employeeError.textContent = 'Nav pieejamu darbinieku. Sazinieties ar administratoru.'; employeeError.style.display = 'block'; }
            return;
        }
        renderEmployeeSelect();
        if (accessGate) accessGate.style.display = 'none';
        if (employeeError) employeeError.style.display = 'none';
        if (employeeGate) employeeGate.style.display = 'block';
    }

    // Pieteikšanās: darbinieka izvēle un PIN (bez kopējas paroles).
    gotoEmployeeStep();

    if (employeeNextBtn) {
        employeeNextBtn.addEventListener('click', function() {
            if (employeeError) employeeError.style.display = 'none';
            if (!employeeSelect || !employeeSelect.value) {
                if (employeeError) { employeeError.textContent = 'Lūdzu izvēlieties darbinieku.'; employeeError.style.display = 'block'; }
                return;
            }
            selectedEmployeeId = employeeSelect.value;
            updatePinGreeting((_employees || []).find(function(e) { return String(e.employee_id) === String(selectedEmployeeId); }));
            if (employeeGate) employeeGate.style.display = 'none';
            if (pinGate) { pinGate.style.display = 'block'; if (document.getElementById('pin')) document.getElementById('pin').focus(); }
        });
    }
    if (employeeSelect) employeeSelect.addEventListener('change', function(){ if (employeeError) employeeError.style.display = 'none'; });

    function togglePwd(inputId, btnId){
        var inp = document.getElementById(inputId);
        var btn = document.getElementById(btnId);
        if(!inp || !btn) return;
        btn.addEventListener('click', function(){
            if(inp.type === 'password'){
                inp.type = 'text';
                btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
                btn.setAttribute('aria-label','Slēpt paroli');
            } else {
                inp.type = 'password';
                btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
                btn.setAttribute('aria-label','Rādīt paroli');
            }
        });
    }
    togglePwd('accessPassword','toggleAccessPwd');
    togglePwd('pin','togglePin');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault(); loginError.style.display = 'none';
            const pin = document.getElementById('pin').value.trim();
            if (!pin) { loginError.style.display = 'block'; return; }
            try {
                const body = new URLSearchParams(); body.append('data', JSON.stringify({ action:'login', employee_id:selectedEmployeeId, pin:pin }));
                const response = await fetch(WEBAPP_URL, { method:'POST', body: body });
                const result = await response.json();
                if (result.ok) {
                    try { localStorage.clear(); sessionStorage.clear(); } catch(e) {}
                    rememberAccess();
                    if (result.token) { try { sessionStorage.setItem('srs_access_token', String(result.token)); } catch(e) {} }
                    if (result.tracking_token) { try { sessionStorage.setItem('srs_tracking_token', String(result.tracking_token)); } catch(e) {} }
                    try { sessionStorage.removeItem('srs_session_id'); } catch(e) {}
                    sessionStorage.setItem('currentUser', JSON.stringify({ id:result.employee_id, name:result.employee_name, role:result.role }));
                    try { var _expSec = result.expires_in ? Number(result.expires_in) : 0; var _expMs = _expSec > 0 ? _expSec * 1000 : (typeof ACCESS_REMEMBER_MS !== 'undefined' ? ACCESS_REMEMBER_MS : 28800000); localStorage.setItem('srs_session_deadline', String(Date.now() + _expMs)); } catch(e) {}
                    try { if (typeof window.activityStartSync === 'function') window.activityStartSync(result.tracking_token); } catch(e) {}
                    try { if (result.app_version) localStorage.setItem('srs_app_version', String(result.app_version)); else if (typeof APP_VERSION !== "undefined") localStorage.setItem('srs_app_version', APP_VERSION); } catch(e) {}
                    window.location.href = 'pages/sakums.html';
                } else {
                    if (typeof window.hideLoader === 'function') window.hideLoader();
                    loginError.textContent = (result && result.reason === 'konts_bloķēts') ? 'Konts ir bloķēts pēc vairākiem neveiksmīgiem mēģinājumiem. Sazinieties ar administratoru.' : 'Nepareizs PIN kods vai konts nav aktīvs';
                    loginError.style.display = 'block';
                    try { loginError.scrollIntoView({behavior:'smooth', block:'nearest'}); } catch(e) {}
                    var pinInput = document.getElementById('pin');
                    if (pinInput) { pinInput.value = ''; pinInput.focus(); }
                }
            } catch(err) {
                if (typeof window.hideLoader === 'function') window.hideLoader();
                loginError.style.display = 'block';
                var pinInput2 = document.getElementById('pin');
                if (pinInput2) { pinInput2.value = ''; pinInput2.focus(); }
            }
        });
    }
});

document.addEventListener('DOMContentLoaded', function(){
    try{
        var _reason = new URLSearchParams(window.location.search).get('reason');
        if(_reason === 'sesija_beigusies'){
            var _el = document.getElementById('loginError');
            if(_el){ _el.textContent = 'Jūsu 8 stundu darba sesija ir beigusies. Lai turpinātu darbu, lūdzu, pieslēdzieties vēlreiz.'; _el.style.display = 'block'; }
        }
    }catch(e){}
});
