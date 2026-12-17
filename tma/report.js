(function(){
'use strict';
const labels={count:'Количество скважин',diameter:'Средний измеренный диаметр, мм',drilledMeters:'Длина по замерам, м',measuredVolume:'Объём по замерам, м³',length:'Длина, м',width:'Ширина основания, м',topWidth:'Ширина верха, м',height:'Высота, м',density:'Плотность, т/м³',meters:'Пройдено, пог. м',rigHours:'Станко-часы',shifts:'Смены'};
const names={check:'Быстрая проверка объёма',boreholes:'Журнал параметров скважин',fleet:'Выработка парка станков',volume:'Объём блока',productivity:'Фактическая выработка',granulometry:'Гранулометрия по замерам',measurements:'Журнал замеров ЛСПП'};
function inputRows(r){
 if(r.inputs.rigs)return [['Станок','Активен','Пог. м','Объём, м³','Часы'],...r.inputs.rigs.map(x=>[x.name,x.active?'Да':'Нет',x.meters,x.volume,x.hours]),[],['Часов за смену',r.inputs.shiftHours],['Часов за сутки',r.inputs.dayHours]];
 if(r.inputs.rows)return [['Размер, мм','Проход, %'],...r.inputs.rows.map(x=>[x.size,x.pass])];
 if(r.inputs.values)return [['№','Значение, м'],...r.inputs.values.map((v,i)=>[i+1,v])];
 return [['Параметр','Значение'],...Object.entries(r.inputs).filter(([,v])=>v!=null).map(([k,v])=>[labels[k]||k,v])];
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const enc=new TextEncoder();
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function zip(files){
 const chunks=[],central=[];let offset=0,cs=0;
 const header=n=>{const b=new Uint8Array(n);return [b,new DataView(b.buffer)]};
 for(const [name,content] of Object.entries(files)){
  const n=enc.encode(name),data=enc.encode(content),sum=crc(data),[h,v]=header(30);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);
  chunks.push(h,n,data);
  const [ch,c]=header(46);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint32(16,sum,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,n.length,true);c.setUint32(42,offset,true);
  central.push(ch,n);cs+=46+n.length;offset+=30+n.length+data.length;
 }
 const [end,e]=header(22),count=Object.keys(files).length;e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,cs,true);e.setUint32(16,offset,true);
 return new Blob([...chunks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function sheet(rows,headers=[]){
 const col=i=>String.fromCharCode(65+i);
 const cells=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
  const style=i===0?1:headers.includes(i)?2:typeof v==='number'?3:0,ref=col(j)+(i+1);
  return typeof v==='number'&&Number.isFinite(v)?'<c r="'+ref+'" s="'+style+'"><v>'+v+'</v></c>':'<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v??'')+'</t></is></c>';
 }).join('')+'</row>').join('');
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="3" width="20" customWidth="1"/></cols><sheetData>'+cells+'</sheetData></worksheet>';
}
const x='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
const styles='<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="'+x+'"><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="16"/><color rgb="FF0A1118"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF243E4C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
function workbook(r,tr=s=>s,locale='ru-RU'){
 const report=[['BlastWise · '+tr(names[r.mode])],[tr('Дата'),new Date().toLocaleDateString(locale)],[],[tr('Показатель'),tr('Значение'),tr('Единица')],...r.metrics.map(m=>[tr(m.label),m.value,tr(m.unit)]),[],...[...(r.notes||[]),r.resultText,r.ai].filter(Boolean).map(s=>[s])];
 const inputs=inputRows(r).map(row=>row.map(v=>typeof v==='string'?tr(v):v));
 return zip({
  '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+[1,2].map(n=>'<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
  '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<?xml version="1.0"?><workbook xmlns="'+x+'" xmlns:r="'+rel+'"><sheets><sheet name="Отчёт" sheetId="1" r:id="rId1"/><sheet name="Исходные данные" sheetId="2" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
  'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':sheet(report,[3]),'xl/worksheets/sheet2.xml':sheet(inputs)
 });
}
function download(r,tr=s=>s,locale='ru-RU'){const url=URL.createObjectURL(workbook(r,tr,locale)),a=document.createElement('a');a.href=url;a.download='BlastWise_'+r.mode+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function print(r,visual,tr=s=>s,locale='ru-RU'){
 let root=document.getElementById('printReport');if(root)root.remove();root=document.createElement('section');root.id='printReport';
 const add=(tag,text,parent=root)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;parent.append(n);return n};
 add('div',tr('BLASTWISE  /  ИНЖЕНЕРНЫЙ ОТЧЁТ')).className='print-brand';add('h1',tr(names[r.mode]));add('p',tr('Дата')+' · '+new Date().toLocaleDateString(locale));
 add('h2',tr('Результаты'));const t=add('table');for(const m of r.metrics){const row=add('tr',undefined,t);add('th',tr(m.label),row);add('td',m.value+' '+tr(m.unit),row)}
 for(const note of [...(r.notes||[]),r.resultText,r.ai].filter(Boolean))add('p',note);
 add('h2',tr('Визуализация'));const plot=add('div');plot.className='print-visual';if(visual){const copy=visual.cloneNode(true);copy.removeAttribute('id');copy.removeAttribute('tabindex');copy.removeAttribute('hidden');plot.append(copy)}
 add('h2',tr('Исходные данные'));const it=add('table');for(const row of inputRows(r)){const line=add('tr',undefined,it);row.forEach(v=>add('td',typeof v==='string'?tr(v):v,line))}
 add('p',tr('Визуализация условная. Результаты основаны на введённых данных.'));document.body.append(root);window.print();
}
globalThis.BWReport={workbook,download,print,inputRows};
})();
