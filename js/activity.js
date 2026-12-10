(function(){
  var TRACKER_URL = (typeof window.TRACKER_URL !== 'undefined') ? window.TRACKER_URL : 'https://script.google.com/macros/s/AKfycbwwCrxYYQFKY3CUaG5Q8Zz8tE2a7zMgdyZlN0xpKYfhA22HHoIddOVHvUBB6cVMyfm_ww/exec';
  var sessionId = null;
  var trackingToken = null;
  var heartbeatTimer = null;
  var lastActivitySent = 0;

  function send(action, payload, useBeacon){
    if(!TRACKER_URL) return;
    payload = payload || {};
    payload.action = action;
    if(trackingToken) payload.assertion = trackingToken;
    var body = new URLSearchParams({data: JSON.stringify(payload)}).toString();
    if(useBeacon && navigator.sendBeacon){
      var blob = new Blob([body], {type:'application/x-www-form-urlencoded'});
      navigator.sendBeacon(TRACKER_URL, blob);
      return;
    }
    try { fetch(TRACKER_URL, {method:'POST', body: body, keepalive:true}); } catch(e){}
  }

  window.activityStart = function(token){
    trackingToken = token || null;
    if(!TRACKER_URL || !trackingToken) return;
    send('startSession', {}, false);
    // server atgriež session_id; vienkāršības labad paļaujamies uz nākamo heartbeat atbildi — šeit nebloķējam
    if(heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
  };

  // Piesaista session_id, kad serveris atbild (simplified: saglabā no startSession atbildes nav async — izmanto sync fetch)
  window.activityStartSync = function(token){
    trackingToken = token || null;
    console.log('[activity] start, token=', !!token, 'TRACKER_URL=', TRACKER_URL);
    if(!TRACKER_URL || !trackingToken) return;
    try {
      var r = fetch(TRACKER_URL, {method:'POST', body: new URLSearchParams({data: JSON.stringify({action:'startSession', assertion: trackingToken})})});
      r.then(function(res){ return res.json(); }).then(function(j){ console.log('[activity] startSession response', j); if(j && j.session_id) sessionId = j.session_id; }).catch(function(e){ console.error('[activity] startSession error', e); });
    } catch(e){ console.error('[activity] fetch error', e); }
    if(heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(function(){ send('heartbeat', {session_id: sessionId}); }, 60000);
  };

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
  // Auto-start if tracking token present (e.g., after page navigation)
  try {
    var stored = localStorage.getItem('srs_tracking_token');
    if (stored && !sessionId) window.activityStartSync(stored);
  } catch(e){}
})();
