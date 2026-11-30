"""Compose province comparison and nursing plans before building the static site."""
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
    text = text.replace(marker, marker + '\n' + (path.parent/'province-comparison.html').read_text(encoding='utf-8'))
if 'id="care-references"' not in text:
    marker = '<div id="brief-content"></div>'
    if text.count(marker) != 1:
        raise ValueError('Cannot find nursing panel')
    text = text.replace(marker, marker + '<p class="muted" id="care-references">교육 참고: <a href="https://cdc.gov/high-blood-pressure/measure/">CDC 가정혈압 측정</a> · <a href="https://www.cdc.gov/diabetes-toolkit/php/become-provider/dsmes-national-standards.html">CDC 당뇨병 자기관리 교육</a> · <a href="https://diabetesjournals.org/care/article/49/Supplement_1/S261/163919/12-Retinopathy-Neuropathy-and-Foot-Care-Standards">미국당뇨병학회 발 관리</a></p>')
path.write_text(text, encoding='utf-8')
app = ROOT/'assets/app.js'
js = app.read_text(encoding='utf-8')
start = re.search(r'(?m)^(?:const (?:limitations|contextNote)=|// Inserted by scripts/compose.py)', js)
end = js.find("if (typeof module !== 'undefined') module.exports=")
if not start or end <= start.start():
    raise ValueError('Cannot find original nursing brief boundaries')
app.write_text(js[:start.start()] + (app.parent/'nursing.js').read_text(encoding='utf-8') + '\n' + js[end:], encoding='utf-8')
