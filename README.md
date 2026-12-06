# 연령·성별 폐암 발생률 분석

## [▶ 폐암 대시보드 열기](https://hsc-class02.github.io/pys_keyword/)

[2019~2023년 성별·연령별 비교와 발생률 차이의 이유 바로 보기](https://hsc-class02.github.io/pys_keyword/#evidence)

대한민국 국가암등록통계의 폐(C33–C34) 자료를 바탕으로, 연도·연령·성별 발생자수와 인구 10만 명당 발생률을 비교합니다. 대시보드에서는 연도별 최고 발생률이 나타난 연령, 남녀 발생률 차이와 흡연 노출에 관한 해설, 예방·조기 발견 간호 브리핑을 함께 볼 수 있습니다.

## 실행·배포

`python3 scripts/build_lung.py` 실행 후 `_site/index.html`을 브라우저에서 엽니다. 차트는 외부 라이브러리 없이 표시됩니다. `main`에 푸시하면 GitHub Actions가 `_site`를 Pages로 배포합니다. Pages의 Source는 GitHub Actions입니다. 검증용 원본이 있으면 `python3 scripts/build_lung.py --original 원본.csv`로 대조합니다.

## 데이터와 방법

KOSIS 국가암등록통계의 5세 연령 자료를 정리했습니다. 60행(계·남자·여자 각 20행)에서 5개 연도별 발생자수와 공표 발생률을 사용합니다. 원자료에서 발생률이 표시되지 않은 값은 0으로 바꾸지 않습니다. 10세 구간·80세 이상은 해당 인구 분모를 확인하지 못해 발생자수만 합산합니다. 2023년 전 연령 표준화발생률은 [공식 참고자료](https://www.cancer.go.kr/download.do?uuid=cfcd35c3-391f-4060-9688-641db3d86cbd.pdf)에서 가져왔습니다(2020년 주민등록연앙인구 표준).

이전 만성질환 프로젝트는 저장소의 커밋 기록과 기존 소스에 보존되어 있습니다.
