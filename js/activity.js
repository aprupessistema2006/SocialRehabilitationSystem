(function(){
  var TRACKER_URL = (typeof window.TRACKER_URL !== 'undefined') ? window.TRACKER_URL : 'https://script.google.com/macros/s/AKfycbzkdmfTUXY-MRfJsEz_oO4bjJbOLR6rA_ayXoPhB17GQWNJIuOQpufS9fCgHIwjsyPFeg/exec';
  var sessionId = null;
  var trackingAssertion = null;
  var heartbeatTimer = null;
  var lastActivitySent = 0;

  function currentUser(){
    try { return JSON.parse(sessionStorage.getItem('currentUser')||'{}'); } catch(e){ return {}; }
  }

  function getAssertion(){
    if(trackingAssertion) return trackingAssertion;
    try { return sessionStorage.getItem('srs_tracking_token'); } catch(e){ return null; }
  }
  function send(action, payload, useBeacon){
    if(!TRACKER_URL) return;
    payload = payload || {};
    payload.action = action;
    var _a = getAssertion(); if(_a) payload.assertion = _a;
    var body = new URLSearchParams({data: JSON.stringify(payload)}).toString();
    if(useBeacon && navigator.sendBeacon){
      var blob = new Blob([body], {type:'application/x-www-form-urlencoded'});
      navigator.sendBeacon(TRACKER_URL + '?' + body, blob);
      return;
    }
    try { fetch(TRACKER_URL + '?' + body, {method:'GET', keepalive:true}); } catch(e){}
  }
  function start(assertion){
    if(assertion) trackingAssertion = String(assertion);
    var u = currentUser();
    if(!TRACKER_URL || !u.id) return;
    // Reuse existing session if present (avoid duplicates per page load)
    var existing = sessionStorage.getItem('srs_session_id');
    if(existing){
      sessionId = existing;
      console.log('[activity] reuse session', sessionId);
      if(heartbeatTimer) clearInterval(heartbeatTimer);
      heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
      return;
    }
    // Generate session_id synchronously to avoid duplicates
    var newId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('S' + Date.now() + Math.random().toString(36).slice(2));
    sessionStorage.setItem('srs_session_id', newId);
    sessionId = newId;
    console.log('[activity] start', u.id, newId);
    fetch(TRACKER_URL + '?' + new URLSearchParams({data: JSON.stringify({action:'startSession', session_id: newId, assertion: getAssertion() || ''})}))
      .then(function(res){ return res.json(); })
      .then(function(j){ console.log('[activity] startSession response', j); })
      .catch(function(e){ console.error('[activity] startSession error', e); });
    if(heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
  }

  window.activityStart = function(t){ start(t); };
  window.activityStartSync = function(t){ start(t); };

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
    var body = new URLSearchParams({data: JSON.stringify({action:'endSession', session_id: sessionId, status: status||'COMPLETED', assertion: getAssertion() || ''})}).toString();
    try { new Image().src = TRACKER_URL + '?' + body; } catch(e){}
    if(heartbeatTimer){ clearInterval(heartbeatTimer); heartbeatTimer=null; }
    sessionStorage.removeItem('srs_session_id');
    sessionId = null;
  };

  // Auto-start on load if logged in
  if(sessionStorage.getItem('srs_access_token')) {
    setTimeout(start, 500);
  }
})();
