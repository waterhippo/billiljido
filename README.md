# 빌릴지도

살래 말래 하다가, 동네에서 빌릴지도..? 몇 번 안 쓸 물건을 사기 직전인 사람에게 가까운 공공 대여처, 요금, 전화번호를 지도에서 보여 주는 웹서비스입니다.

1. 종류와 물건을 고릅니다. 지역, 무료만, 내 주변으로 좁힙니다. 바꾸면 바로 반영됩니다.
2. 지도에서 동네를 누르면 대여처, 실제 물품명, 수량, 요금, 자료 기준일이 나옵니다.
3. 대여처를 펼쳐 바로 전화하거나 길을 찾습니다. 신청은 기관이 직접 받습니다. 온라인 예약 페이지가 있는 곳은 그 링크도 보여 줍니다.
4. "사면"을 누르면 AI가 말한 가격대, AI가 알려 준 고르는 기준(대화), 살펴볼 제품이 같은 패널에 나옵니다. PC에서는 화면을 옮기지 않고 오른쪽 패널에서 모두 봅니다.

"추천"은 고른 지역(처음에는 서울)에서 빌릴 수 있는 물건이고, 순서는 아끼는 돈(AI 답에 적힌 가격의 가운데값 - 가장 낮은 한 번 요금)과 빌릴 곳의 수로 정합니다(`lib/recommend.mjs`). 누른 기록은 모으지 않습니다.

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
| `GET /api/v2/questions/results` | 물건별 추천 질문의 AI 답 원문. (1) 대여를 말한 답, (2) 적힌 가격의 가운데값과 범위("사면"), (3) 최근 4주에 자주 나온 브랜드·제품(`cells_4w`), (4) 추천 이유와 고르는 기준 한 줄을 뽑습니다 (주 1회 묶음 1건) |

새 주가 나오면 서버가 한 번 받아 저장하고, 실패하면 저장된 주를 보여 주며 "새 자료를 받지 못해 지난번에 저장한 자료를 보여 드려요"라고 적습니다. 그 주에 재지 않은 질문은 세지 않습니다. 답 원문 전체는 저장하지 않습니다. 키는 서버에서만 씁니다.

## 대여 목록

2026-12-26에 공공데이터포털에서 파일을 직접 내려받았습니다. 파일별 번호, 수정일, 이용 조건은 `data/rental/README.md`와 `/about` 화면에 있습니다. 보유 목록이라 실시간 재고가 아닙니다. 2025년 자료에는 "바뀌었을 수 있으니 전화로 확인하세요"를 붙입니다.

## 만든 방법

- 코드, 문구, 자료 정리에 Claude Code(Anthropic)를 썼습니다.
- 색, 간격, 버튼은 만든 사람의 jsvely Design System을 씁니다(`design/`).
- 시군구 경계는 [geoBoundaries](https://www.geoboundaries.org)와 [citypopulation.de](https://www.citypopulation.de)의 자료([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))를 줄여서 씁니다. 시도 구분은 Natural Earth(퍼블릭 도메인)입니다.
- AI 서비스 로고(`public/ai-logos`)는 [Lobe Icons](https://github.com/lobehub/lobe-icons)(MIT)와 [Simple Icons](https://simpleicons.org)(CC0)의 파일에 배경을 더했습니다. 네이버 AI 브리핑 아이콘은 [네이버 보도자료](https://www.navercorp.com/media/pressReleasesDetail?seq=33232)의 화면 예시를 보고 다시 그렸습니다. 로고는 각 회사의 상표이며, 어느 AI의 답인지 알리는 데만 씁니다. 제휴나 보증 관계는 없습니다.
- 글꼴은 Pretendard입니다(SIL Open Font License, `assets/Pretendard-LICENSE.txt`).
