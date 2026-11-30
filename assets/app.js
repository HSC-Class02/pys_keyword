'use strict';
const disease = {h:{name:'고혈압',code:'I10–I15',color:'#1751D0'}, d:{name:'당뇨병',code:'E10–E14',color:'#E2661E'}};
const nf = new Intl.NumberFormat('ko-KR');
const valid = Number.isFinite;
const fmt = v => valid(v) ? nf.format(v) : '자료 없음';
const pct = v => (v>0?'+':'') + v.toFixed(2) + '%';
const signed = v => (v>0?'+':'') + nf.format(v);
const label = r => `${r.province} ${r.district}`;
function delta(series,i) {
  if (i===0) return {rate:null, text:'비교 기준 없음'};
  const a=series[i-1], b=series[i];
  if (!valid(a)||!valid(b)) return {rate:null, text:'자료 없음'};
  if (a===0) return {rate:null, text:'산출 불가 (전년 0명)'};
  const rate=(b-a)/a*100;
  return {rate, text:pct(rate)};
}
function scan(series) {
  const observed=series.map((v,i)=>valid(v)?i:-1).filter(i=>i!==-1);
  const changes=series.map((_,i)=>({...delta(series,i),i})).filter(x=>x.rate!==null);
  const peak=changes.reduce((best,x)=>!best||Math.abs(x.rate)>Math.abs(best.rate)?x:best,null);
  return {observed,first:observed[0],last:observed.at(-1),peak, gaps:series.length-observed.length};
}
const limitations='진료 인원은 유병률이 아닙니다. 인구 규모, 고령화, 의료 접근성 및 의료 이용 행태의 영향을 받을 수 있습니다. 전국 평균은 제공하지 않으며, 집계 자료로 개인의 위험도·진단·치료를 판단하지 않습니다.';
function briefFor(region,key,years) {
  const s=region.data[key].map(row=>row[0]);
  const {first,last,peak,gaps,observed}=scan(s);
  const latest=years.length-1, change=delta(s,latest);
  const trend=observed.length ? [`최근 확인 가능한 ${years[last]}년 진료 인원: ${fmt(s[last])}명.`] : ['해당 지역의 진료 인원 자료가 없습니다.'];
  if (observed.length>1) trend.push(`${years[first]}~${years[last]}년 관측값: ${fmt(s[first])}명 → ${fmt(s[last])}명 (${signed(s[last]-s[first])}명).`);
  if (change.rate!==null) trend.push(`${years[latest]}년 전년 대비 ${change.text}.`);
  if (peak) trend.push(`절대 증감률이 가장 큰 해는 ${years[peak.i]}년(${peak.text})입니다.`);
  if (gaps) trend.push(`${years.filter((_,i)=>!valid(s[i])).join('·')}년은 자료 없음입니다. 다른 행으로 대체하거나 결측을 0으로 해석하지 않습니다.`);
  const priority=change.rate===null ? '최근 두 해 비교가 어려워 자료 범위와 행정구역 기준 확인을 우선합니다. 기존 교육은 유지합니다.' : change.rate>0 ? '최근 진료 인원이 늘었습니다. 교육 대기·이용과 재방문 현황을 확인한 뒤 교육 회차 또는 접근 경로 확대를 검토합니다.' : '최근 진료 인원은 늘지 않았습니다. 이를 질환 감소로 해석하지 말고, 기존 교육을 유지하며 검진·교육 접근 장벽을 점검합니다.';
  const edu=key==='h' ? ['정기적인 혈압 측정, 가정 혈압 측정 자세 및 기록법 교육.', '저염 식생활과 꾸준한 신체활동 교육.', '처방약 복용을 지속하고 정기 검진 및 합병증 예방 상담을 받도록 지원.'] : ['의료진과 상의한 혈당 자가 측정·기록, 식사 및 운동 관리 교육.', '저혈당 증상 인지와 의료진과 미리 정한 대처 계획 안내.', '발 관찰·관리와 정기적인 안과·신장 검사 상담 안내.'];
  const program=key==='h' ? '보건소·복지관의 혈압 측정 실습과 저염 식생활 교실을 연계합니다. 교육 참여 수, 측정법 숙지 및 상담 연계율을 추적합니다.' : '보건소 혈당 기록·식사 교육과 발 관리 실습을 운영합니다. 참여 수, 저혈당 대처 이해도 및 합병증 검진 상담 연계율을 추적합니다.';
  return {title:`${label(region)} · ${disease[key].name} 간호 중재 브리핑`, blocks:[['진료 지표 해석',trend],['사업 우선순위',[priority]],['예방 교육 및 관리',edu],['주민 프로그램 제안',[program]],['해석 시 유의사항',[limitations]]]};
}
if (typeof module !== 'undefined') module.exports={delta,scan,briefFor};
if (typeof document !== 'undefined') {
  const $=id=>document.getElementById(id);
  const el=(tag,text,cls)=>{const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n;};
  function option(text,value){const n=el('option',text); n.value=value; return n;}
  function row(year,values){const tr=el('tr'); const th=el('th',String(year)); th.scope='row'; tr.append(th,...values.map(v=>el('td',v))); return tr;}
  function card(name,value){const n=el('div',undefined,'card kpi'); n.append(el('span',name),el('strong',value)); return n;}
  const charts={};
  const series=(name,values,color,i)=>({label:name,data:values,borderColor:color,backgroundColor:color,borderWidth:2,borderDash:i?[5,3]:[],pointStyle:i?'rectRot':'circle',pointRadius:3,pointHitRadius:10,spanGaps:false});
  const crosshair={id:'crosshair',afterDatasetsDraw(chart){const active=chart.tooltip?.getActiveElements();if(!active?.length)return;const x=active[0].element.x, {ctx,chartArea:{top,bottom}}=chart;ctx.save();ctx.strokeStyle='#CDD3E0';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.restore();}};
  function chart(id,years,datasets,unit) {
    if(typeof Chart==='undefined') return;
    if(charts[id]){charts[id].data={labels:years,datasets};charts[id].update();return;}
    charts[id]=new Chart($(id),{type:'line',data:{labels:years,datasets},plugins:[crosshair],options:{responsive:true,maintainAspectRatio:false,animation:false,interaction:{mode:'index',intersect:false},plugins:{legend:{labels:{color:'#1E2433',usePointStyle:true,boxWidth:8}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${fmt(c.parsed.y)} ${unit}`}}},scales:{y:{beginAtZero:true,title:{display:true,text:unit,color:'#505A74'},grid:{color:'#E2E6F0'},ticks:{maxTicksLimit:6,color:'#505A74',callback:v=>nf.format(v)}},x:{grid:{display:false},ticks:{color:'#505A74'}}}}});
  }
  function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function init() {
    const raw=$('dataset').textContent;
    const {years,regions,allYears}=JSON.parse(raw);
    const districts=regions.filter(r=>!r.subtotal);
    const provinces=[...new Set(districts.map(r=>r.province))];
    const byIndex=new Map(districts.map((r,i)=>[String(i),r]));
    const province=$('province'), district=$('district'), peer=$('peer'), choice=$('disease');
    const period=`${years[0]}–${years.at(-1)}년`;
    $('period').textContent=`${period} · ${years.length}개년`;
    $('coverage').textContent=`원자료 ${allYears[0]}–${allYears.at(-1)}년, 분석 ${period}. ${districts.length}개 시·군·구 명칭 행(연도별 집계 단위가 다른 행 포함). 시·도 소계 ${regions.length-districts.length}개는 JSON에 보존하고 시·군·구 비교에서 제외했습니다.`;
    provinces.forEach(p=>province.append(option(p,p)));
    let currentBrief;
    function districtOptions(){district.replaceChildren(...[...byIndex].filter(([,r])=>r.province===province.value).map(([i,r])=>option(r.district,i)));}
    function peerOptions(){
      const old=peer.value; peer.replaceChildren(option('비교 지역 없음',''));
      for(const p of provinces){const g=el('optgroup');g.label=p; for(const [i,r] of byIndex) if(r.province===p&&i!==district.value)g.append(option(r.district,i));peer.append(g);}
      peer.value=old!==district.value&&byIndex.has(old)?old:'';
    }
    function render() {
      const r=byIndex.get(district.value), key=choice.value, d=disease[key], data=r.data[key];
      const people=data.map(v=>v[0]), n=years.length-1, {first,last,observed}=scan(people);
      $('trendtitle').textContent=`${label(r)} · ${d.name}`;
      $('selection-note').textContent=`${period} · 진료 인원은 유병률이 아닙니다. 자료 없는 ${years.length-observed.length}개 연도는 보간하지 않습니다.`;
      $('kpis').replaceChildren(card(`${years[n]}년 진료 인원`,valid(people[n])?`${fmt(people[n])}명`:'자료 없음'),card(`${years[n]}년 전년 대비`,delta(people,n).text),card(observed.length>1?`${years[first]}→${years[last]}년 관측값 차이`:'관측값 차이',observed.length>1?`${signed(people[last]-people[first])}명`:'비교 기준 없음'));
      $('table-caption').textContent=`${label(r)} ${d.name} 연도별 진료 통계`;
      $('annual-rows').replaceChildren(...years.map((y,i)=>row(y,[fmt(people[i]),delta(people,i).text,...data[i].slice(1).map(fmt)])));
      $('chart-status').hidden=typeof Chart!=='undefined';
      for(const box of document.querySelectorAll('.chart-box')) box.hidden=typeof Chart==='undefined';
      chart('patients',years,['h','d'].map((k,i)=>series(disease[k].name,r.data[k].map(v=>v[0]),disease[k].color,i)),'명');
      chart('costs',years,[series('진료비',data.map(v=>v[3]),'#1751D0',0),series('급여비',data.map(v=>v[4]),'#E2661E',1)],'천 원');
      const b=byIndex.get(peer.value); $('peer-content').hidden=!b;
      if(b){
        const other=b.data[key].map(v=>v[0]), common=years.filter((_,i)=>valid(people[i])&&valid(other[i]));
        $('compare-note').textContent=`${d.name} · 공통 관측 연도: ${common.length?common.join('·')+'년':'없음'}. 인구를 보정하지 않은 절대 진료 인원이며 지역별 위험도를 뜻하지 않습니다.`;
        for(const [id,text] of [['region-a',`${label(r)} (명)`],['region-b',`${label(b)} (명)`],['rate-a',`${label(r)} 전년 대비`],['rate-b',`${label(b)} 전년 대비`]]) $(id).textContent=text;
        $('peer-rows').replaceChildren(...years.map((y,i)=>row(y,[fmt(people[i]),fmt(other[i]),delta(people,i).text,delta(other,i).text])));
        chart('regions',years,[series(label(r),people,'#1751D0',0),series(label(b),other,'#E2661E',1)],'명');
      }else{$('compare-note').textContent='위에서 비교 지역을 선택하면 같은 질환의 연도별 인원과 증감률을 비교합니다.';}
      currentBrief=briefFor(r,key,years);
      $('brief-title').textContent=currentBrief.title;
      $('brief-content').replaceChildren(...currentBrief.blocks.flatMap(([title,items])=>{const body=el(items.length===1?'p':'ul',items.length===1?items[0]:undefined); if(items.length>1)body.append(...items.map(s=>el('li',s))); return [el('h4',title),body];}));
    }
    province.addEventListener('change',()=>{districtOptions();peerOptions();render();});
    district.addEventListener('change',()=>{peerOptions();render();});
    for(const select of [peer,choice])select.addEventListener('change',render);
    $('save').addEventListener('click',()=>download(`${currentBrief.title}\n기간: ${period}\n\n`+currentBrief.blocks.map(([t,v])=>`${t}\n${v.map(x=>'- '+x).join('\n')}`).join('\n\n')+'\n','지역건강-간호브리핑.txt','text/plain;charset=utf-8'));
    $('print').addEventListener('click',()=>window.print());
    $('data-download').addEventListener('click',event=>{event.preventDefault();download(raw,'district-data.json','application/json;charset=utf-8');});
    districtOptions();peerOptions();$('dashboard').hidden=false;render();$('status').hidden=true;
  }
  try{init();}catch(e){$('dashboard').hidden=true;$('status').textContent='대시보드를 시작하지 못했습니다. 배포 파일에 분석 JSON이 포함되어 있는지 확인해 주세요.';console.error(e);}
}
