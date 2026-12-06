import argparse,csv,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
YEARS=list(range(2019,2024))
SEX=['계','남자','여자']
AGES=['계']+[f'{a}-{a+4}' for a in range(0,85,5)]+['85+','연령미상']
def parse(path, original=False):
    with path.open(encoding='cp949' if original else 'utf-8-sig',newline='') as f: rows=list(csv.reader(f))
    if original:
        assert rows[0][3:]==[str(y) for y in YEARS for _ in range(2)]
        assert all('발생자수' in a and '조발생률' in b for a,b in zip(rows[1][3::2],rows[1][4::2]))
        assert all(row[0]=='폐(C33-C34)' for row in rows[2:])
        rows=[[r[1],r[2].replace('85세이상','85+').removesuffix('세'),*r[3:]] for r in rows[2:]]
    else:
        assert rows[0]==['sex','age']+[f'{y}_{k}' for y in YEARS for k in ('cases','rate')]
        rows=rows[1:]
    assert len(rows)==60 and all(len(r)==12 for r in rows)
    assert {tuple(r[:2]) for r in rows}=={(s,a) for s in SEX for a in AGES}
    by={(s,a):[[int(n.replace(',','')),None if p=='-' else float(p)] for n,p in zip(v[::2],v[1::2])] for s,a,*v in rows}
    assert all(n>=0 and (p is None or 0<=p<=100000) for r in by.values() for n,p in r)
    for j in range(len(YEARS)):
        for s in SEX:
            assert by[s,'계'][j][0]==sum(by[s,a][j][0] for a in AGES[1:])
        for a in AGES:
            assert by['계',a][j][0]==sum(by[s,a][j][0] for s in SEX[1:])
    assert [by[s,'계'][-1] for s in SEX]==[[32953,64.4],[21846,85.8],[11107,43.3]]
    ref={(s,a):v[YEARS.index(2023)] for (s,a),v in by.items()}
    for s,a,rate in [('계','80-84',335.0),('남자','80-84',606.2),('여자','85+',165.5)]:
        assert ref[s,a][1]==rate==max(ref[s,g][1] for g in AGES[1:-1] if ref[s,g][1] is not None)
    assert ref['계','65-69'][0]==5695==max(ref['계',g][0] for g in AGES[1:-1])
    assert ref['계','60-64'][1]==104.5 and ref['계','70-74'][1]==253.4
    return {'years':YEARS,'series':{s:[[a,*by[s,a]] for a in AGES] for s in SEX}}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--original',type=Path);args=p.parse_args()
    src=ROOT/'data/lung-source.csv'; data=parse(src)
    if args.original: assert parse(args.original,True)==data
    out=ROOT/'_site';(out/'data').mkdir(parents=True,exist_ok=True)
    j=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    (out/'data/lung-source.csv').write_bytes(src.read_bytes())
    (out/'data/lung_cancer_age_sex.json').write_text(j+'\n',encoding='utf-8')
    template=(ROOT/'index.html').read_text(encoding='utf-8')
    assert template.count('__LUNG_DATA__')==1 and template.count('</style>')==1
    layout=(ROOT/'assets/lung-chart-layout.css').read_text(encoding='utf-8')
    evidence=(ROOT/'templates/lung-evidence.html').read_text(encoding='utf-8').strip()
    template,n=re.subn(r'<section id="evidence">.*?</section>',lambda _:evidence,template,flags=re.S)
    assert n==1, 'Expected exactly one evidence section in index.html'
    html=template.replace('</style>',layout+'\n</style>',1).replace('__LUNG_DATA__',j)
    (out/'index.html').write_text(html,encoding='utf-8')
    print('Verified 300 records and age/sex highlights used in the evidence section.')
