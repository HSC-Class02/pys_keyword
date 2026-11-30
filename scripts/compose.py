"""Compose the shared dashboard template before building either Pages edition."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
path = ROOT / 'templates/index.html'
text = path.read_text(encoding='utf-8')
if 'id="province-comparison"' not in text:
    text = text.replace('<a href="#trends">진료 추이</a>', '<a href="#province-comparison">시·도 비교</a><a href="#trends">시·군·구 상세</a>')
    text = text.replace('시·군·구의 진료 인원과 비용 추이를 확인하고, 지역사회 예방 교육의 우선순위를 살펴보세요.', '서울·경기·강원의 진료 추이를 비교하고, 시·군·구별 진료 현황과 간호 중재를 살펴보세요.')
    text = text.replace('서울 · 인천 · 경기 · 강원</li><li>전국 비교 미제공', '서울 · 경기 · 강원 비교')
    text = text.replace('자료 및 한계', '데이터 출처').replace('자료와 해석의 한계', '데이터 출처')
    text = re.sub(r'<dt>(계산|지역 비교|간호 중재)</dt><dd>[^<]*</dd>\n?', '', text)
    for old, new in [('01 / 진료 추이','02 / 시·군·구 상세'),('02 / 간호 중재','03 / 간호 중재'),('03 / 데이터 안내','04 / 데이터 안내')]:
        text = text.replace(old,new)
    marker = '<div id="dashboard" hidden>'
    if text.count(marker) != 1:
        raise ValueError('Cannot find unique dashboard container')
    section = (path.parent / 'province-comparison.html').read_text(encoding='utf-8')
    text = text.replace(marker, marker + '\n' + section)
    path.write_text(text, encoding='utf-8')
