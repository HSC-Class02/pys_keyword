const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseUpload}=require('../assets/upload.js');
test('CSV 형식·헤더 검사',()=>{
  assert.throws(()=>parseUpload(Buffer.from('bad,header\n')),/3단 헤더/);
  assert.throws(()=>parseUpload(Buffer.from('"bad,header\n')),/따옴표/);
});
test('업로드와 빌드의 파싱 일치', {skip: !fs.existsSync('data/source.csv')}, ()=>{
  const {sourceSha256,...built}=JSON.parse(fs.readFileSync('data/district-data.json','utf8'));
  assert.deepEqual(parseUpload(fs.readFileSync('data/source.csv')),built);
});
