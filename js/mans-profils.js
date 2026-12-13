function initMansProfils(){ requireUser(); byId('pinSaveBtn').addEventListener('click', changeMyPinUI); }
async function changeMyPinUI(){
  var eso=byId('curPin').value.trim(), jauns=byId('newPin').value.trim(), jauns2=byId('newPin2').value.trim();
  if(!eso){ setMsg('pinMsg','Ievadiet esošo PIN.','alert-error'); return; }
  if(!/^\d{4,20}$/.test(jauns)){ setMsg('pinMsg','Jaunajam PIN jābūt 4–20 cipariem.','alert-error'); return; }
  if(jauns!==jauns2){ setMsg('pinMsg','Jaunie PIN nesakrīt.','alert-error'); return; }
  if(jauns===eso){ setMsg('pinMsg','Jaunais PIN nedrīkst sakrist ar esošo.','alert-error'); return; }
  var btn=byId('pinSaveBtn'); if(btn) btn.disabled=true;
  try{
    var res=await api('changeMyPin',{current_pin:eso,new_pin:jauns});
    if(res&&res.ok){
      setMsg('pinMsg','PIN nomainīts. Piesakieties no jauna ar jauno PIN...','');
      setTimeout(function(){ try{sessionStorage.removeItem('srs_access_token');sessionStorage.removeItem('currentUser');sessionStorage.removeItem('srs_tracking_token');sessionStorage.removeItem('srs_session_id');localStorage.removeItem('srs_access_token');localStorage.removeItem('currentUser');localStorage.removeItem('srs_tracking_token');localStorage.removeItem('srs_session_id');localStorage.removeItem('srs_session_deadline');}catch(e){} window.location.href='../index.html'; },1400);
    } else {
      var r=res&&res.reason;
      var msg = r==='maina_nav_atlauta' ? 'Jums nav atļauts pašam mainīt PIN. Sazinieties ar administratoru.' :
                r==='nepareizs_pin' ? 'Esošais PIN ir nepareizs.' :
                r==='konts_bloķēts' ? 'Konts ir bloķēts pēc vairākiem neveiksmīgiem mēģinājumiem. Administrators var to atbloķēt Lietotāji lapā.' :
                'Neizdevās nomainīt PIN: '+esc((res&&(res.reason||res.err))||'nezināma kļūda');
      setMsg('pinMsg',msg,'alert-error');
    }
  }catch(e){ setMsg('pinMsg','Servera kļūda vai versijas kešs. Pārlādē lapu (Ctrl+F5).','alert-error'); }
  finally{ if(btn) btn.disabled=false; }
}
document.addEventListener('DOMContentLoaded', function(){ if(byId('pinSaveBtn')) initMansProfils(); });
