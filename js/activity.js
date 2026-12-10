(function(){
  var TRACKER_URL = (typeof window.TRACKER_URL !== 'undefined') ? window.TRACKER_URL : 'https://script.google.com/macros/s/AKfycbx_PI3TIe-E0jV92p0BG7A5P_wJ3eFOSp_tVkAndnE2RMoQ4ThfGU65hLrMfdpGIBVYlA/exec';
  var sessionId = null;
  var heartbeatTimer = null;
  var lastActivitySent = 0;

  function currentUser(){
    try { return JSON.parse(localStorage.getItem('currentUser')||'{}'); } catch(e){ return {}; }
  }

  function send(action, payload, useBeacon){
    if(!TRACKER_URL) return;
    payload = payload || {};
    payload.action = action;
    var body = new URLSearchParams({data: JSON.stringify(payload)}).toString();
    if(useBeacon && navigator.sendBeacon){
      var blob = new Blob([body], {type:'application/x-www-form-urlencoded'});
      navigator.sendBeacon(TRACKER_URL, blob);
      return;
    }
    try { fetch(TRACKER_URL, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: body, keepalive:true}); } catch(e){}
  }
  }

  function start(){
    var u = currentUser();
    if(!TRACKER_URL || !u.id) return;
    console.log('[activity] start', u.id);
    fetch(TRACKER_URL, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: new URLSearchParams({data: JSON.stringify({action:'startSession', employee_id: u.id, employee_name: u.name})})})
      .then(function(res){ return res.json(); })
      .then(function(j){ console.log('[activity] startSession response', j); if(j && j.session_id) sessionId = j.session_id; })
      .catch(function(e){ console.error('[activity] startSession error', e); });
    if(heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
  }

  window.activityStart = start;
  window.activityStartSync = function(){ start(); };

  function onActivity(){
    var now = Date.now();
    if(now - lastActivitySent < 30000) return;
    lastActivitySent = now;
    send('activity', {session_id: sessionId});
  }
  ['click','keydown','scroll','mousemove'].forEach(function(ev){
    document.addEventListener(ev, onActivity, {passive:true});
  });

  window.activityEnd = function(status){
    send('endSession', {session_id: sessionId, status: status||'COMPLETED' }, true);
    if(heartbeatTimer){ clearInterval(heartbeatTimer); heartbeatTimer=null; }
  };

  window.addEventListener('pagehide', function(){ window.activityEnd('COMPLETED'); });
  window.addEventListener('beforeunload', function(){ window.activityEnd('COMPLETED'); });
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState === 'hidden') window.activityEnd('INTERRUPTED');
  });

  // Auto-start on load if logged in
  if(localStorage.getItem('srs_access_token')) {
    setTimeout(start, 500);
  }
})();
