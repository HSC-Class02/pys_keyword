"""Validate the exported multi-header CSV and write dashboard JSON."""
import argparse
import csv
import json
import re
from pathlib import Path

REGION = ('시군구별(1)', '시군구별(2)')
DISEASES = ('고혈압(I10~I15)', '당뇨(E10~E14)')
METRICS = ('진료실인원수(명)', '입내원일수(일)', '요양급여일수(일)', '진료비(천원)', '급여비(천원)')

def convert(path):
    original = path.read_bytes()
    try:
        lines = original.decode('utf-8-sig').splitlines()
    except UnicodeDecodeError:
        lines = original.decode('cp949').splitlines()
    raw = [[s.strip() for s in row] for row in csv.reader(lines, strict=True) if row]
    if len(raw) < 4 or any(len(r) != len(raw[0]) for r in raw):
        raise ValueError('잘못된 행 길이 또는 누락된 자료')
    if any(tuple(r[:2]) != REGION for r in raw[:3]):
        raise ValueError('시군구/연도·질환·지표 헤더를 확인하세요.')
    columns = {}
    for i in range(2, len(raw[0])):
        year, disease, metric = [r[i] for r in raw[:3]]
        key = (int(year), disease, ''.join(metric.split()))
        if not re.fullmatch(r'20[0-9]{2}', year) or key in columns:
            raise ValueError(f'잘못되거나 중복된 헤더: {key}')
        columns[key] = i
    years = sorted({key[0] for key in columns})
    order = [(y,d,m) for y in years for d in DISEASES for m in METRICS]
    if not years or set(columns) != set(order):
        raise ValueError('연도별 두 질환/다섯 지표가 하나씩 있어야 합니다.')
    regions, seen = [], set()
    for row in raw[3:]:
        region = tuple(row[:2])
        if not all(region) or region in seen:
            raise ValueError(f'지역명 누락 또는 중복: {region}')
        seen.add(region)
        values = []
        for key in order:
            token = row[columns[key]]
            if token in ('', '-'):
                values.append(None)
            elif re.fullmatch(r'[0-9]+|[0-9]{1,3}(,[0-9]{3})+', token):
                value = int(token.replace(',', ''))
                if value > 9007199254740991:
                    raise ValueError(f'수치 범위 초과: {region} {key}')
                values.append(value)
            else:
                raise ValueError(f'예상하지 않은 값: {region} {key} {token!r}')
        regions.append([*region, values])
    return {'version': 1, 'years': years, 'regions': regions}

if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src', type=Path)
    cli.add_argument('dest', type=Path)
    args = cli.parse_args()
    data = convert(args.src)
    args.dest.parent.mkdir(parents=True, exist_ok=True)
    args.dest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"Validated {len(data['regions'])} region rows and years {data['years']}")
