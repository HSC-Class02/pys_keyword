'use strict';
// Local-only CSV upload for deployments without a committed dataset.
function csvRows(text) {
  const rows=[]; let row=[], value='', quoted=false, closed=false;
  function cell(){row.push(value);value='';closed=false;}
  function line(){cell();if(row.some(s=>s.trim()))rows.push(row);row=[];}
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;}
    else if(c===',')cell();
    else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();}
    else if(closed)throw Error('따옴표 뒤에 구분자가 필요합니다.');
    else if(c==='"'){if(value)throw Error('CSV 따옴표 위치를 확인하세요.');quoted=true;}
    else value+=c;
  }
  if(quoted)throw Error('닫히지 않은 CSV 따옴표');
  line();return rows;
}
function parseUpload(buffer){
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(buffer);}catch{ text=new TextDecoder('euc-kr',{fatal:true}).decode(buffer); }
  const rows=csvRows(text), trim=s=>s.replace(/\s/g,'').replace(/[∼～]/g,'~');
  if(rows.length<4||rows.some(r=>r.length!==rows[0].length)||rows.slice(0,3).some(r=>trim(r[0])!=='시군구별(1)'||trim(r[1])!=='시군구별(2)')) throw Error('시군구별 3단 헤더와 행 길이를 확인하세요.');
  const metrics=['진료실인원수(명)','입내원일수(일)','요양급여일수(일)','진료비(천원)','급여비(천원)'];
  const codes={'고혈압(I10~I15)':'h','당뇨(E10~E14)':'d','당뇨병(E10~E14)':'d'};
  const columns=new Map(), ys=new Set();
  for(let i=2;i<rows[0].length;i++){
    const y=trim(rows[0][i]), d=codes[trim(rows[1][i])], m=metrics.indexOf(trim(rows[2][i])), k=`${y}:${d}:${m}`;
    if(!/^20[0-9]{2}$/.test(y)||!['h','d'].includes(d)||m<0||columns.has(k))throw Error(`${i+1}열의 연도·질환·지표를 확인하세요.`);
    columns.set(k,i);ys.add(Number(y));
  }
  const allYears=[...ys].sort((a,b)=>a-b), years=allYears.slice(-5);
  if(years.length!==5||allYears.some((y,i)=>i&&y!==allYears[i-1]+1)||columns.size!==allYears.length*10)throw Error('두 질환과 5개 지표를 모두 포함한 5개 이상 연속 연도가 필요합니다.');
  const scope=new Set(['서울','인천','경기','강원']), seen=new Set();
  const regions=rows.slice(3).map((r,i)=>{
    const [province,district]=r.slice(0,2).map(s=>s.trim()), id=province+'\u0000'+district;
    if(!scope.has(province)||!district||seen.has(id)) throw Error(`${i+4}행의 지역을 확인하세요.`);seen.add(id);
    const nums=r.slice(2).map(s=>{s=s.trim();if(!s||s==='-')return null;if(!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(s))throw Error(`${i+4}행의 수치가 유효하지 않습니다.`);const n=Number(s.replaceAll(',',''));if(!Number.isSafeInteger(n))throw Error('안전한 정수 범위를 초과합니다.');return n;});
    const data={};for(const d of ['h','d'])data[d]=years.map(y=>metrics.map((_,m)=>nums[columns.get(`${y}:${d}:${m}`)-2]));
    return {province,district,subtotal:district==='소계',data};
  });
  if(new Set(regions.filter(r=>!r.subtotal).map(r=>r.province)).size!==scope.size)throw Error('4개 시·도의 지역 자료가 필요합니다.');
  return {years,allYears,metrics,regions};
}
if(typeof module!=='undefined')module.exports={parseUpload};
if(typeof document!=='undefined'){
  const status=document.getElementById('status'), box=document.createElement('div');
  box.className='card';const label=document.createElement('label'), input=document.createElement('input');
  label.textContent='원본 CSV 선택 (이 브라우저에서만 처리)';input.type='file';input.accept='.csv,text/csv';input.style.display='block';input.style.maxWidth='100%';label.append(input);box.append(label);status.after(box);
  status.textContent='배포본에 기본 데이터가 없습니다. 프로젝트에서 제공한 원본 CSV를 선택하면 분석을 시작합니다.';
  input.addEventListener('change',async()=>{
    const file=input.files[0];if(!file)return;
    try{
      if(file.size>5_000_000)throw Error('5 MB 이하의 CSV를 사용하세요.');
      const data=parseUpload(await file.arrayBuffer());
      document.getElementById('dataset').textContent=JSON.stringify(data);
      const script=document.createElement('script');script.src='./assets/app.js';
      script.onerror=()=>{status.textContent='대시보드 스크립트를 불러오지 못했습니다.';input.disabled=false;};
      script.onload=()=>{box.hidden=true;};input.disabled=true;document.body.append(script);
    }catch(e){status.textContent=`CSV를 읽지 못했습니다: ${e.message}`;input.value='';}
  });
}
