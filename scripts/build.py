"""Validate the supplied three-row CSV and build a standalone dashboard."""
import argparse
import csv
import hashlib
import io
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DISEASE = {'고혈압(I10~I15)': 'h', '당뇨(E10~E14)': 'd', '당뇨병(E10~E14)': 'd'}
METRIC = ['진료실인원수(명)', '입내원일수(일)', '요양급여일수(일)', '진료비(천원)', '급여비(천원)']
PROVINCE = {'서울', '인천', '경기', '강원'}


def compact(s):
    return ''.join(s.split()).replace('∼', '~').replace('～', '~')


def load_source(explicit):
    p = explicit or ROOT / 'data/source.csv'
    if not p.is_file():
        raise ValueError('data/source.csv에 원본 CSV를 넣거나 --source로 지정하세요.')
    return p.read_bytes()


def parse(raw):
    for enc in ('utf-8-sig', 'cp949'):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError('CSV 인코딩은 UTF-8 또는 CP949여야 합니다.')
    rows = [r for r in csv.reader(io.StringIO(text, newline=''), strict=True) if any(x.strip() for x in r)]
    if len(rows) < 4 or any(len(r) != len(rows[0]) for r in rows):
        raise ValueError('CSV 행 길이가 다르거나 헤더/본문이 없습니다.')
    if any(tuple(map(compact, r[:2])) != ('시군구별(1)', '시군구별(2)') for r in rows[:3]):
        raise ValueError('시군구 코드 열 또는 3단 헤더 구조를 확인하세요.')
    columns = {}
    for i, (y, d, m) in enumerate(zip(*[r[2:] for r in rows[:3]]), 2):
        y, d, m = map(compact, (y, d, m))
        if not re.fullmatch(r'20[0-9]{2}', y) or d not in DISEASE or m not in METRIC:
            raise ValueError(f'{i+1}열: 알 수 없는 헤더 {(y, d, m)}')
        k = (int(y), DISEASE[d], METRIC.index(m))
        if k in columns:
            raise ValueError(f'중복 연도·질환·지표: {k}')
        columns[k] = i
    years = sorted({y for y, _, _ in columns})
    if len(years) < 5 or years != list(range(years[0], years[-1]+1)):
        raise ValueError('최소 5개 연속 연도의 완전한 헤더가 필요합니다.')
    view = years[-5:]
    if len(columns) != len(years)*2*5:
        raise ValueError('연도별 두 질환의 5개 지표가 모두 필요합니다.')
    regions, seen = [], set()
    for line, row in enumerate(rows[3:], 4):
        prov, name = (x.strip() for x in row[:2])
        if prov not in PROVINCE or not name or (prov, name) in seen:
            raise ValueError(f'{line}행: 예상 범위 밖, 공란 또는 중복 지역 {(prov, name)}')
        seen.add((prov, name))
        def value(i):
            s = row[i].strip()
            if s in ('', '-'):
                return None
            if not re.fullmatch(r'(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)', s):
                raise ValueError(f'{line}행 {i+1}열: 잘못된 값 {s!r}')
            return int(s.replace(',', ''))
        parsed = {k: value(i) for k, i in columns.items()}
        regions.append(dict(province=prov, district=name, subtotal=name=='소계', data={d: [[parsed[y,d,m] for m in range(5)] for y in view] for d in ('h','d')}))
    if {p for p, n in seen if n != '소계'} != PROVINCE:
        raise ValueError('4개 시·도에 시·군·구 데이터가 모두 있어야 합니다.')
    return dict(years=view, allYears=years, metrics=METRIC, regions=regions, sourceSha256=hashlib.sha256(raw).hexdigest())


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source', type=Path, help='CSV를 지정하면 기본 원본 대신 분석합니다.')
    args = p.parse_args()
    data = parse(load_source(args.source))
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    root_data = ROOT / 'data'
    root_data.mkdir(exist_ok=True)
    (root_data / 'district-data.json').write_text(encoded+'\n', encoding='utf-8')
    html = (ROOT / 'templates/index.html').read_text(encoding='utf-8')
    for old, new in [
        ('<!-- INLINE_STYLE -->', '<style>'+ (ROOT/'assets/style.css').read_text(encoding='utf-8') +'</style>'),
        ('__DISTRICT_DATA__', encoded.replace('<', r'\u003c')),
        ('<!-- INLINE_APP -->', '<script>'+ (ROOT/'assets/app.js').read_text(encoding='utf-8') +'</script>'),
    ]:
        if html.count(old) != 1:
            raise ValueError(f'HTML에 빌드 표식이 정확히 한 번 필요합니다: {old}')
        html = html.replace(old, new)
    site = ROOT / '_site'
    site.mkdir(exist_ok=True)
    (site / 'index.html').write_text(html, encoding='utf-8')
    (site / 'district-data.json').write_text(encoded+'\n', encoding='utf-8')
    print(f"{data['years'][0]}–{data['years'][-1]}: {sum(not r['subtotal'] for r in data['regions'])} district rows; {len(data['regions'])} including subtotals")


if __name__ == '__main__':
    main()
