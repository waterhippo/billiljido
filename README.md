# 빌릴지도

**AI는 뭐라고 답했을까요?** GenRank.com이 매주 AI에게 물어 모은 답을 뉴스 피드로 보여 주고, 글을 누르면 그 물건을 살 때와 동네 공공기관에서 빌릴 때를 지도와 함께 견줍니다. 맨 아래에서 "사지 않은 영수증"과 릴스 영상, 게시물 그림을 만듭니다. https://billiljido.vercel.app

| 1. 피드 | 2. 상세: AI 답 | 2. 상세: 지도와 빌릴 곳 | 3. 만들기: 영수증 | 3. 만들기: 릴스·그림 |
| --- | --- | --- | --- | --- |
| ![GenRank.com 질문과 AI 답이 썸네일인 뉴스 피드](assets/readme/home.png) | ![GenRank.com 대화방과 사면·빌리면](assets/readme/plan.png) | ![고른 준비물을 빌려주는 지역 지도](assets/readme/map.png) | ![근거가 적힌 사지 않은 영수증](assets/readme/receipt.png) | ![릴스 영상과 게시물 그림](assets/readme/share.png) |

## 쓰는 방법

1. **피드** (`/`): 가져온 질문 24개가 모두 글로 나옵니다(상황을 여는 질문 6개, 물건 질문 18개). 처음에는 상황별로 묶여 AI가 많이 말한 상황부터 나옵니다. 오른쪽 아래 동그란 필터로 상황과 순서(많이 말한 순, 많이 아끼는 순, 빌리는 값 싼 순, 최근 측정순)를 고르고, 지금 조건은 위 막대 아래에 적힙니다. 읽어 내려가면 위 막대와 필터가 물러나고, 올리면 다시 나옵니다. 카드는 개요만 보여 줍니다: 썸네일에 GenRank.com 배지(누르면 그 질문의 원문), 실제 질문, AI 답 한 줄이 있고, 아래에 답 하나가 점 하나인 그림과 사면·빌리면 한 줄이 있습니다. 글 어디를 눌러도 상세로 갑니다.
2. **상세** (`/plan/상황`, `/item/물건`, 질문마다 `/q/질문`): 위에서 아래로 GenRank 대화방 → 사면·빌리면 → 지도와 빌릴 곳 → 물건마다 정하기 순서입니다. 물건마다 "빌릴래요, 살래요, 필요 없어요"를 한 번만 고르고, 필요 없는 물건을 빼면 금액과 지도가 바로 바뀝니다. AI가 추천한 제품과 이유는 물건마다 펼쳐 봅니다.
3. **만들기** (`…/make`): 상세 맨 아래 "사지 않은 영수증 만들기"로 들어갑니다. 영수증에는 근거(질문과 측정 주, 대여 목록의 공공데이터포털 파일 번호와 기준일)가 적히고, 같은 내용이 릴스 영상(9:16, 9초)과 게시물 그림(4:5)으로 만들어집니다. 기기 안에서만 만듭니다. 빌리러 갈 날을 고르면 대여처 주소와 전화번호, 빌릴 물건이 든 달력 파일(.ics)을 받아 휴대폰 달력에 넣을 수 있습니다.

화면은 휴대폰 너비 한 줄이고 PC에서는 양옆을 비웁니다. 위 막대는 로고와 안내(출처와 기준) 아이콘뿐입니다. 밝기는 기기 설정을 따릅니다.

## 맞대고 셈하는 규칙

- **이름**: 이름이 같음, 다른 버전, 브랜드가 같음, 고르는 기준에 맞음, 쓰임새가 같음을 나눠 적습니다(`lib/match.mjs`). 두 글자 이름은 전체가 같을 때만 인정합니다.
- **빌릴 곳**: 한 곳에서 해결하는 물건 수 순서입니다. 두 곳은 더 많이 해결할 때만 권합니다(`lib/combo.mjs`).
- **금액**: 모르는 요금을 0원으로 보지 않습니다. 예상 지출 차이는 사는 가격과 한 번 요금을 모두 아는 물건만 견줍니다(`lib/receipt.mjs`).
- 준비물 묶음은 빌릴지도가 골랐습니다. AI가 묶음 전체를 추천한 것이 아니라고 화면에도 적습니다.
- 정한 내용은 브라우저에만 저장합니다. 생성형 AI를 따로 부르지 않습니다.

| 주소 | 내용 |
| --- | --- |
| `/` | GenRank 질문 피드. 오른쪽 아래 필터로 상황과 순서를 고릅니다 |
| `/plan/{상황}`, `/q/{질문}` | AI 답, 사면·빌리면, 지도, 빌릴지 정하기 |
| `/item/{물건}` | 물건 하나로 보는 같은 화면 |
| `…/make` | 사지 않은 영수증, 릴스 영상, 게시물 그림 |
| `/{물건}`, `/{물건}/{지역}` | 지도에서 찾기 |
| `/about` | 출처와 기준 |

- 물건 12종, 대여처 189곳, 36개 시군구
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
| `GET /api/v2/questions/results` | 물건별 추천 질문의 AI 답 원문. (1) 대여를 말한 답, (2) 적힌 가격의 가운데값과 범위("사면"), (3) 최근 4주에 자주 나온 브랜드·제품(`cells_4w`), (4) 추천 이유와 고르는 기준 한 줄, (5) 대여 목록과 맞댈 제품·브랜드 이름과 그 답의 수를 뽑습니다 (주 1회 묶음 1건) |
| `GET /api/v2/questions/results` (같은 묶음) | 상황마다 말을 여는 질문 6개. 답의 수, 그 말을 한 답의 수, 실제 문장 둘을 뽑고 질문마다 측정 주를 따로 적습니다 |
| `GET /api/v2/categories`, `/categories/{key}/questions` | 상황에 맞는 실제 질문을 고를 때 (개발할 때만) |

새 주가 나오면 서버가 한 번 받아 저장하고, 실패하면 저장된 주를 보여 주며 "새 자료를 받지 못해 지난번에 저장한 자료를 보여 드려요"라고 적습니다. 그 주에 재지 않은 질문은 세지 않고, 답이 하나도 없는 물건이 있으면 덜 모인 주로 보고 지난주를 씁니다. 답 원문 전체는 저장하지 않습니다. 키는 서버에서만 씁니다.

## 대여 목록

2026-12-26에 공공데이터포털에서 파일을 직접 내려받았습니다. 파일별 번호, 수정일, 이용 조건은 `data/rental/README.md`와 `/about` 화면에 있습니다. 보유 목록이라 실시간 재고가 아닙니다. 2025년 자료에는 "바뀌었을 수 있으니 전화로 확인하세요"를 붙입니다.

## 만든 방법

- 코드, 문구, 자료 정리에 Claude Code(Anthropic)를 썼습니다.
- 색, 간격, 버튼은 만든 사람의 jsvely Design System을 씁니다(`design/`).
- 시군구 경계는 [geoBoundaries](https://www.geoboundaries.org)와 [citypopulation.de](https://www.citypopulation.de)의 자료([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/))를 줄여서 씁니다. 시도 구분은 Natural Earth(퍼블릭 도메인)입니다.
- AI 서비스 로고(`public/ai-logos`)는 [Lobe Icons](https://github.com/lobehub/lobe-icons)(MIT)와 [Simple Icons](https://simpleicons.org)(CC0)의 파일에 배경을 더했습니다. 네이버 AI 브리핑 아이콘은 [네이버 보도자료](https://www.navercorp.com/media/pressReleasesDetail?seq=33232)의 화면 예시를 보고 다시 그렸습니다. 로고는 각 회사의 상표이며, 어느 AI의 답인지 알리는 데만 씁니다. 제휴나 보증 관계는 없습니다.
- 글꼴은 Pretendard입니다(SIL Open Font License, `assets/Pretendard-LICENSE.txt`).
