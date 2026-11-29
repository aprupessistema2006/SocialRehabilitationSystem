/* ============================================================
   Tēmu pārslēgšana — tumšais / gaišais režīms.
   Izvēle saglabāta localStorage (srs_theme). Tumšais = noklusējums.
   ============================================================ */
(function(){
  var KEY='srs_theme';
  function get(){ try{ var t=localStorage.getItem(KEY); return t==='light'?'light':'dark'; }catch(e){ return 'dark'; } }
  function apply(t){ try{ document.documentElement.setAttribute('data-theme', t==='light'?'light':'dark'); }catch(e){} }
  function set(t){ try{ localStorage.setItem(KEY, t); }catch(e){} apply(t); updateBtn(); }
  function toggle(){ set(get()==='light'?'dark':'light'); }

  function updateBtn(){
    var b=document.getElementById('themeToggle'); if(!b) return;
    var light=get()==='light';
    b.textContent = light ? '\u263E' : '\u2600'; /* ☾ / ☀ */
    b.title = light ? 'Iesl\u0113gt tum\u0161o re\u017e\u012bmu' : 'Iesl\u0113gt gai\u0161o re\u017e\u012bmu';
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', light ? 'true' : 'false');
  }

  // Pi\u0113m\u0113ro uzreiz (no- flash)
  apply(get());

  document.addEventListener('DOMContentLoaded', function(){
    if(!document.getElementById('themeToggle')){
      var b=document.createElement('button');
      b.id='themeToggle';
      b.type='button';
      b.className='theme-toggle';
      b.addEventListener('click', toggle);
      document.body.appendChild(b);
    }
    updateBtn();
  });
})();