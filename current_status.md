# current_status.md — 진행 상황

이 파일은 개발이 어디까지 왔는지 기록합니다. 개발을 다시 시작할 때 가장 먼저 읽고, 작업이 바뀔 때마다 갱신합니다.
이 기록이 이미 한 일을 다시 하거나, 되는 기능을 깨지 않게 이어 줍니다.

## 완료
- 2026-12-09 (0) 개발 문서 읽기 — PRD.md, CLAUDE.md, readme.md, current_status.md
- 2026-12-09 (1) 프로젝트 뼈대 + DB 연결
  - Next.js 15 (App Router) + TypeScript + Tailwind CSS 4
  - `.gitignore`(.env 계열 제외), `.env.example`(키 이름만)
  - `lib/env.ts`: .env 첫 줄 BOM 무시하고 읽기 (확인 완료)
  - `lib/db.ts`: Neon Postgres 캐시(trade_cache 12시간, issue_cache 24시간). DATABASE_URL 없으면 캐시 없이 동작. 테이블은 자동 생성(`db/schema.sql` 참고)
  - `/api/health`: DB 연결·키 등록 여부 확인 (값은 노출 안 함)
- 2026-12-09 (2) 기본 화면 — 화면 1 조건 입력, 화면 2 결과(탭: 매물 목록 / 시세·이슈)
- 2026-12-09 (3) 핵심 기능
  - `/api/trades`: 국토부 실거래가(아파트·오피스텔 매매/전월세) 최근 3개월 조회 → 예산·평수·유형 필터 → 최신순
  - 지역별 평균 시세: `lib/stats.ts` (규칙 기반 계산)
  - `/api/issues`: 네이버 뉴스 10건 → Claude(claude-opus-5-5) 3줄 요약, 원문 링크. 거절 시 서버측 fallback 사용
- 2026-12-09 (4) 다듬기 — 600px 이하에서 표를 세로 카드로, 로딩·빈 결과·일부 지역 실패·전체 실패·뉴스 없음·요약 실패 화면, 입력 검사
- `npm run build` 통과, 키 없이 실행 시 오류 화면·입력 검사 응답 확인

- 2026-12-09 지역 "전체 선택" 추가 (사용자 요청)
  - 조건 입력 화면: 현재 시·도(서울 25곳 / 경기 42곳) 전체 선택·해제 체크박스, "선택 모두 지우기" 버튼
  - 지역 수 10곳 제한 삭제. 대신 결과 화면이 지역마다 /api/trades를 따로 호출(동시 4개)하고 진행률(3/25 지역) 표시 → Vercel 함수 실행 시간 제한을 넘지 않음

- 2026-12-09 GitHub 업로드 + Vercel 연결
  - 저장소: github.com/yoeun0706-droid/finace (main). git 저장소는 myapp 폴더 안에 따로 있음
  - Vercel 프로젝트 finace-aeqe (팀 YONA, Hobby) — main 푸시 시 자동 배포
  - 운영 주소 https://finace-aeqe.vercel.app — 첫 배포 성공, `/` 200, `/api/health` 200 (키·DB 미등록 상태)
  - Neon DB(neon-champagne-kite, Free, iad1) 생성·프로젝트 연결 → DATABASE_URL 자동 등록 (재배포 후 적용)
  - "검색이 안 됨" 원인: Vercel에 MOLIT_SERVICE_KEY 등 API 키 미등록 → /api/trades 502. 코드 문제 아님
- 2026-12-09 예시 데이터 모드 (사용자 요청, PRD 4장에 추가)
  - `lib/demo.ts`: MOLIT 키 없으면 규칙 기반 예시 거래("예시단지 …", 날짜는 오늘까지), 네이버 키 없으면 이슈 자리에 키 등록 안내 3줄
  - 결과 화면·이슈 영역에 "예시 데이터" 안내 문구 표시. 키 등록 후 재배포하면 자동으로 실제 데이터 사용
  - 운영 사이트에서 마포구·성동구 검색 → 매물 목록·시세·이슈 탭 표시 확인

## 진행 중
- 없음

## 다음 할 것
1. (완료) GitHub 저장소에 업로드 → Vercel Import
2. Vercel 환경변수 등록: MOLIT_SERVICE_KEY, NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, ANTHROPIC_API_KEY, (선택) DATABASE_URL — Vercel Storage에서 Neon 연결 시 자동 등록
3. 배포 주소의 `/api/health`에서 모든 값이 true / db가 ok인지 확인
4. 실제 검색 1회로 아래 "미해결 이슈" 확인

## 미해결 이슈
- [확인 필요] 개발 환경에서 국토부·네이버 서버 접속이 막혀 있어 실제 응답으로 테스트하지 못함. 실거래가 응답 필드명(aptNm, offiNm, excluUseAr, dealAmount, deposit, monthlyRent, dealYear/Month/Day, umdNm, cdealType)이 실제와 맞는지 배포 후 확인
- [확인 필요] 공공데이터포털에서 4개 API(아파트 매매·전월세, 오피스텔 매매·전월세) 각각 활용신청 필요
- [확인 필요] 지역코드: 행정구역 개편 지역(부천시 41190, 화성시 41590)은 최신 법정동코드와 대조
- [확인 필요] 네이버 부동산 바로가기 URL 형식(m.land.naver.com/search/result/검색어)이 원하는 단지로 잘 연결되는지
- 경기 전체 선택 시 첫 조회는 국토부 API를 많이 호출해 1~2분 걸릴 수 있음. 공공데이터포털 개발계정 일일 호출 한도(API별 보통 10,000건)에 유의. DB(Neon)를 연결하면 같은 조회는 12시간 동안 캐시됨
- PRD 7장: "7단계"라고 되어 있으나 나열된 단계는 (0)~(4) 5개

## 변경 기록
- 2026-12-09 AI 요약 모델을 claude-haiku-5-5 → claude-opus-5-5로 변경 (사용자 확인)
- 2026-12-09 지역 선택 최대 10곳 제한 추가 [가정] → 같은 날 전체 선택 추가하며 삭제
