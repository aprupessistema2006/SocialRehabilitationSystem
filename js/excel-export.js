/* Eksports uz Excel (.xlsx).
   Primāri: 1:1 veidne (fillVeidneMany) — tāds pats izskats kā jauna-nodarbiba.html.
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

async function exportNodarbibasToExcel(nodarbibas, filename){
  if(!nodarbibas || !nodarbibas.length){
    var el=byId('pageMsg'); if(el){ el.textContent='Nav datu eksportam.'; el.style.display='block'; }
    return;
  }

  // 1) 1:1 veidne caur serveri (viens lapas eksemplārs uz katru ierakstu)
  try{
    var res = await api('fillVeidneMany', { records: nodarbibas });
    if(res && res.ok && res.fileBase64){
      __srsDownloadB64(res.fileBase64, res.fileName || filename || ('nodarbibas_'+new Date().toISOString().slice(0,10)+'.xlsx'), res.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      return;
    }
    var why = res ? (res.reason || res.exportWarning || res.err || 'nav 1:1 faila') : 'nav servera atbildes';
    try{ alert('1:1 veidnes eksports neizdevās ('+why+'). Tiek lejupielādēts vienkāršs variants.\n\nJa iemesls ir "nepareizs_pieprasījums", tad deployment vēl nesatur fillVeidneMany — izdari Deploy → New version.'); }catch(eAlert){}
    console.warn('[SRS][export] fillVeidneMany neizdevās:', why, res);
  }catch(e){
    try{ alert('1:1 eksporta kļūda: '+(e&&(e.reason||e.message||e))+'\nTiek lejupielādēts vienkāršs variants.'); }catch(eAlert){}
    console.warn('[SRS][export] fillVeidneMany kļūda, mēģinu rezerves variantu:', e);
  }

  // 2) Rezerves variants: klientpusē ģenerēts vienkāršs XLSX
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