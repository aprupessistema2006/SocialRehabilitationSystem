(function(){
  var TRACKER_URL = (typeof window.TRACKER_URL !== 'undefined') ? window.TRACKER_URL : 'https://script.google.com/macros/s/AKfycbyqv-pNFmB3cCRIw9tpzoT-tFEHcBYGRcoM8qMhjtdv8XLcxdc1qDPJTfk_fvAxcKMrMA/exec';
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
      navigator.sendBeacon(TRACKER_URL + '?' + body, blob);
      return;
    }
    try { fetch(TRACKER_URL + '?' + body, {method:'GET', keepalive:true}); } catch(e){}
  }
  function start(){
    var u = currentUser();
    if(!TRACKER_URL || !u.id) return;
    // Reuse existing session if present (avoid duplicates per page load)
    var existing = localStorage.getItem('srs_session_id');
    if(existing){
      sessionId = existing;
      console.log('[activity] reuse session', sessionId);
      if(heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
      return;
    }
    // Generate session_id synchronously to avoid duplicates
    var newId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('S' + Date.now() + Math.random().toString(36).slice(2));
    localStorage.setItem('srs_session_id', newId);
    sessionId = newId;
    console.log('[activity] start', u.id, newId);
    fetch(TRACKER_URL + '?' + new URLSearchParams({data: JSON.stringify({action:'startSession', session_id: newId, employee_id: u.id, employee_name: u.name})}))
      .then(function(res){ return res.json(); })
      .then(function(j){ console.log('[activity] startSession response', j); })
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
    var body = new URLSearchParams({data: JSON.stringify({action:'endSession', session_id: sessionId, status: status||'COMPLETED'})}).toString();
    try { new Image().src = TRACKER_URL + '?' + body; } catch(e){}
    if(heartbeatTimer){ clearInterval(heartbeatTimer); heartbeatTimer=null; }
    localStorage.removeItem('srs_session_id');
    sessionId = null;
  };

  // Auto-start on load if logged in
  if(localStorage.getItem('srs_access_token')) {
    setTimeout(start, 500);
  }
})();
