const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {delta,scan,briefFor}=require('../assets/app.js');
const json=fs.readFileSync('data/district-data.json','utf8').trim();
const {years,regions}=JSON.parse(json);
const html=fs.readFileSync('_site/index.html','utf8');
const people=(r,k)=>r.data[k].map(v=>v[0]);

test('증감률: 첫해, 전년 0, 결측, 증가/감소를 구분',()=>{
  assert.equal(delta([9],0).text,'비교 기준 없음');
  assert.equal(delta([0,9],1).text,'산출 불가 (전년 0명)');
  assert.equal(delta([9,null],1).text,'자료 없음');
  assert.equal(delta([9,null,12],2).rate,null);
  assert.equal(delta([9,0],1).rate,-100);
  assert.equal(delta([200,210],1).rate,5);
  assert.equal(delta([11,11],1).rate,0);
  assert.equal(scan([11,null,30]).peak,null);
});
test('HTML 내장 JSON과 데이터셋 일치, 모든 지역·질환에서 브리핑 생성',()=>{
  assert.equal(html.match(/<script type="application\/json" id="dataset">([^<]+)<\/script>/)?.[1],json.replaceAll('<','\\u003c'));
  assert.equal(years.length,5);
  for(const r of regions.filter(r=>!r.subtotal)) for(const k of ['h','d']){
    const s=people(r,k);
    assert.equal(s.length,5);
    assert.match(briefFor(r,k,years).blocks.flat(2).join(' '),/유병률이 아닙니다/);
    for(let i=1;i<s.length;i++) if(s[i-1]>0&&s[i]!==null) assert.equal(delta(s,i).rate,(s[i]-s[i-1])/s[i-1]*100);
  }
});
test('첨부 기준본의 표본·결측·지역 범위 확인',()=>{
  if(years.join(',')!=='2020,2021,2022,2023,2024')return;
  if(JSON.parse(json).sourceSha256!=='90e217f9d342891aa3be73c84e1db016b26380bc5bf4ebe400c6a381ea1c238d')return;
  const find=(p,n)=>regions.find(r=>r.province===p&&r.district===n);
  assert.equal(regions.filter(r=>!r.subtotal).length,98);
  assert.equal(regions.filter(r=>r.subtotal).length,4);
  assert.equal(people(find('서울','종로구'),'h')[0],18936);
  assert.equal(people(find('경기','부천시'),'h').at(-1),null);
  assert.deepEqual(people(find('경기','부천시 원미구'),'h'),[null,null,null,null,60894]);
});
