# 빌릴지도

살래 말래 하다가, 동네에서 빌릴지도..? 몇 번 안 쓸 물건을 사기 직전인 사람에게 가까운 공공 대여처, 요금, 전화번호를 지도에서 보여 주는 웹서비스입니다.

1. 종류와 물건을 고릅니다. 지역, 무료만, 내 위치로 좁힙니다. 바꾸면 바로 반영됩니다.
2. 지도에서 동네를 누르면 대여처, 실제 물품명, 수량, 요금, 자료 기준일이 나옵니다.
3. "빌리면 얼마, 사면 얼마"를 보고 바로 전화하거나 길을 찾습니다.
4. 사는 편이 나으면 "사면"을 눌러 AI가 말한 가격대, 이번 주 추천한 브랜드·제품, 고르는 기준을 봅니다.
5. 지도 아래에서 질문 하나에 AI 6곳이 각각 무엇을 추천했는지 대화로 보고, 빌릴 때와 살 때를 숫자로 비교합니다.

"추천" 순서는 아끼는 돈(AI 답에 적힌 가격의 가운데값 - 가장 낮은 한 번 요금)과 빌릴 곳의 수로 정합니다(`lib/recommend.mjs`). 누른 기록은 모으지 않습니다.

- 물건 12종: 캠핑 텐트, 캠핑 의자, 캠핑 난로, 화로대·그릴, 전동드릴, 공구 세트, 빔프로젝터, 캐리어, 유모차, 보드게임, 블루투스 스피커, 장난감
- 대여처 189곳, 36개 시군구
- 출처: [GenRank.com](https://www.genrank.com/ko-kr) (AI 답변), [공공데이터포털](https://www.data.go.kr) (대여 목록)

## 실행

Node.js 24 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY를 넣습니다. 없어도 저장된 수치로 열립니다.
npm run dev                  # http://localhost:3000
npm test                     # 규칙과 자료 검사
npm run build
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run places` | `data/rental/raw`의 CSV로 `data/app/places.json`을 만듭니다 |
| `npm run sync` | 가장 최근 주의 GenRank 수치를 `data/app/genrank.json`에 저장합니다 |
| `npm run map -- <ADM2> <ADM1>` | 받아 둔 경계 파일로 `lib/korea.mjs`를 만듭니다 |
| `npm run tokens` | `design/tokens.json`으로 `app/tokens.css`를 만듭니다 |

## 쓴 GenRank API

| 경로 | 쓰는 곳 |
| --- | --- |
| `GET /api/v2/runs` | 측정이 끝난 가장 최근 주 확인 (6시간마다) |
| `GET /api/v2/questions/results` | 물건별 추천 질문의 AI 답 원문. (1) 대여를 말한 답, (2) 적힌 가격의 가운데값과 범위("사면"), (3) 추천한 브랜드·제품의 4주 횟수, 추천한 AI 서비스 수, 오름세(`cells_4w`), (4) 추천 이유와 고르는 기준 한 줄을 뽑습니다 (주 1회 묶음 1건) |

새 주가 나오면 서버가 한 번 받아 저장하고, 실패하면 저장된 주를 보여 주며 "저장본"이라고 적습니다. 그 주에 재지 않은 질문은 세지 않습니다. 답 원문 전체는 저장하지 않습니다. 키는 서버에서만 씁니다.

## 대여 목록

2026-12-26에 공공데이터포털에서 파일을 직접 내려받았습니다. 파일별 번호, 수정일, 이용 조건은 `data/rental/README.md`와 `/about` 화면에 있습니다. 보유 목록이라 실시간 재고가 아닙니다. 2025년 자료에는 "방문 전 전화 확인"을 붙입니다.

## 만든 방법

- 코드, 문구, 자료 정리에 Claude Code(Anthropic)를 썼습니다.
- 색, 간격, 버튼은 만든 사람의 jsvely Design System을 씁니다(`design/`).
- 시군구 경계는 [geoBoundaries](https://www.geoboundaries.org)와 [citypopulation.de](https://www.citypopulation.de)의 자료([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))를 줄여서 씁니다. 시도 구분은 Natural Earth(퍼블릭 도메인)입니다.
- 글꼴은 Pretendard입니다(SIL Open Font License, `assets/Pretendard-LICENSE.txt`).
