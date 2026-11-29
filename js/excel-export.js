/* Eksports uz Excel (.xlsx).
   Primāri: 1:1 veidne (fillVeidne) — katram ierakstam ATSEVIŠĶS fails,
   nosaukts ar klienta vārdu un datumu (tāds pats izskats kā jauna-nodarbiba.html).
   Rezerves variants: klientpusē ģenerēts vienkāršs XLSX, ja serveris neizdodas. */
function __srsDownloadB64(b64, filename, mime){
  try{
    var byteChars = atob(b64);
    var byteNums = new Array(byteChars.length);
    for(var i=0;i<byteChars.length;i++) byteNums[i]=byteChars.charCodeAt(i);
    var blob = new Blob([new Uint8Array(byteNums)], {type: mime || 'application/octet-stream'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename || 'veidne.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }catch(e){ console.error('__srsDownloadB64 failed', e); }
}
function __srsFmtDate(v){
  var s=String(v==null?'':v).trim(); if(!s) return '';
  if(/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)){ var p=s.split('-'); return p[2]+'.'+p[1]+'.'+p[0]; }
  var m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[3]+'.'+m[2]+'.'+m[1];
  var d=new Date(s); if(!isNaN(d)){ var dd=('0'+d.getDate()).slice(-2), mm=('0'+(d.getMonth()+1)).slice(-2); return dd+'.'+mm+'.'+d.getFullYear(); }
  return s;
}
function __srsVeidneFileName(rec){
  var name=String((rec&&rec.klients)||'Klients').replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_').replace(/_+/g,'_').replace(/^_+|_+$/g,'') || 'Klients';
  var d=__srsFmtDate((rec&&rec.datums)||''); if(!d){ var dt=new Date(); d=('0'+dt.getDate()).slice(-2)+'.'+('0'+(dt.getMonth()+1)).slice(-2)+'.'+dt.getFullYear(); }
  return name+'_Nodarbibas_veidne_'+d+'.xlsx';
}

async function exportNodarbibasToExcel(nodarbibas, filename){
  if(!nodarbibas || !nodarbibas.length){
    var el=byId('pageMsg'); if(el){ el.textContent='Nav datu eksportam.'; el.style.display='block'; }
    return;
  }

  // 1) 1:1 veidne: katram ierakstam ATSEVIŠĶS fails (klienta vārds + datums)
  var anyOk=false, firstErr=null;
  for(var i=0;i<nodarbibas.length;i++){
    var rec=nodarbibas[i];
    try{
      var res=await api('fillVeidne', rec);
      if(res && res.ok && res.fileBase64){
        __srsDownloadB64(res.fileBase64, res.fileName || __srsVeidneFileName(rec), res.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        anyOk=true;
      }else if(!firstErr){
        firstErr = res ? (res.reason||res.exportWarning||res.err||'nav 1:1 faila') : 'nav servera atbildes';
      }
    }catch(e){
      if(!firstErr) firstErr = (e && (e.reason||e.message)) || String(e) || 'klaida';
    }
    // neliela pauze starp lejupielādēm, lai pārlūks nebloķē masveida lejupielādi
    if(i < nodarbibas.length-1){ try{ await new Promise(function(r){ setTimeout(r, 500); }); }catch(eP){} }
  }

  if(anyOk){
    if(firstErr){ try{ alert('Daļa ierakstu neizdevās eksportēt ('+firstErr+'). Pārējie lejupielādēti.'); }catch(eA){} }
    return;
  }

  // 2) Neizdevās neviens 1:1 fails -> paziņojums + vienkāršs rezerves variants
  try{ alert('1:1 veidnes eksports neizdevās ('+(firstErr||'nezināms')+'). Tiek lejupielādēts vienkāršs variants.'); }catch(eA){}

  // 3) Rezerves variants: klientpusē ģenerēts vienkāršs XLSX
  var cfg = await getCfg();
  function lab(key, value){ return cfgLabel(cfg, key, value) || value || ''; }
  var headers=[
    'Klienta vārds/uzvārds','Datums','Nodarbība','Mērķis','Problēma','Uzdevums','Refleksija','Motivācija','Gaita','Garastāvoklis','Vērtējums','Pildīts','Komentārs','Darbinieks','Darbinieks ID'
  ];
  var wsData=[headers];
  nodarbibas.forEach(function(r){
    wsData.push([
      r.klients||'', r.datums||'', r.nodarbiba_nosaukums||'', r.merkis||'', r.problema||'', r.uzdevums||'',
      lab('cfg_refleksija', r.refleksija), lab('cfg_motivacija', r.motivacija), lab('cfg_gaita', r.gaita),
      lab('cfg_garastavoklis', r.garastavoklis), lab('cfg_vertejums', r.vertejums), lab('cfg_pildits', r.pildits),
      r.komentars||'', r.darbinieks||'', r.employee_id||''
    ]);
  });
  var ws=XLSX.utils.aoa_to_sheet(wsData);

  var maxCols=headers.length;
  var colWidths=[];
  for(var c=0;c<maxCols;c++){ colWidths[c]=10; }
  var rowHeights=[];
  rowHeights.push(30);
  for(var r=1;r<wsData.length;r++){
    var needHeight=16;
    for(var c2=0;c2<maxCols;c2++){
      var cell=String(wsData[r][c2]||'');
      if(cell.length>colWidths[c2]) colWidths[c2]=Math.min(cell.length, 60);
      var lines=Math.ceil(cell.length / Math.max(colWidths[c2], 8));
      if(lines>1 && needHeight < lines*14+6) needHeight=lines*14+6;
    }
    rowHeights.push(Math.max(needHeight, 16));
  }

  var cellStyle={ alignment:{ wrapText:true, vertical:'bottom', horizontal:'left' } };
  var range=XLSX.utils.decode_range(ws['!ref']||'A1');
  for(var R=range.s.r;R<=range.e.r;R++){
    for(var C=range.s.c;C<=range.e.c;C++){
      var cellRef=XLSX.utils.encode_cell({r:R,c:C});
      var cell=ws[cellRef];
      if(!cell) continue;
      cell.s=cell.s||{};
      cell.s.alignment=cellStyle.alignment;
    }
  }

  ws['!cols']=colWidths.map(function(w){ return {wch:w}; });
  ws['!rows']=rowHeights.map(function(h){ return {h:h}; });

  var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Nodarbības');
  XLSX.writeFile(wb, filename||'nodarbibas_'+new Date().toISOString().slice(0,10)+'.xlsx');
}