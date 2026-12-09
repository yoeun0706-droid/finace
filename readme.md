# 예산 맞춤 집 찾기

## 무엇을 하나요
매매·전세 예산, 평수, 주택 유형(아파트/오피스텔), 지역(서울·경기)을 입력하면
- 조건에 맞는 최근 3개월 실거래를 지역별로 모아 보여주고
- 지역별 평균 매매가·전세가를 비교하며
- 그 지역의 요즘 부동산 이슈를 AI가 3줄로 요약해 줍니다.

## 목적
여러 사이트(네이버 부동산, 국토부 실거래가, 뉴스)를 오가며 1~2시간 걸리던 집 찾기를 10~15분 안에 끝내는 것.

## 사용하는 데이터
- 국토교통부 실거래가 공개 API (공공데이터포털)
- 네이버 뉴스 검색 API
- Claude API (이슈 요약)
- 네이버 부동산은 링크로만 연결

## 필요한 키
| 이름 | 어디서 받나 |
|---|---|
| MOLIT_SERVICE_KEY | data.go.kr 에서 "국토교통부 아파트 매매 실거래가", "아파트 전월세", "오피스텔 매매", "오피스텔 전월세" 4개 활용신청 → 일반 인증키(Decoding) |
| NAVER_CLIENT_ID / NAVER_CLIENT_SECRET | developers.naver.com 에서 애플리케이션 등록, "검색" API 선택 |
| ANTHROPIC_API_KEY | platform.claude.com 의 API Keys |
| DATABASE_URL (선택) | Vercel 프로젝트 > Storage > Neon(Postgres) 연결 시 자동 등록. 없으면 캐시 없이 동작 |

## 실행 방법 (내 컴퓨터)
1. Node.js 20 이상 설치
2. `npm install`
3. `.env.example`을 복사해 `.env.local`을 만들고 키를 채웁니다.
4. `npm run dev` 실행 후 브라우저에서 http://localhost:3000 접속
5. 설정 확인: http://localhost:3000/api/health

## 배포
1. GitHub 저장소에 이 폴더를 올립니다 (`node_modules`, `.next`, `.env.local`은 올리지 않음).
2. vercel.com/new 에서 저장소를 Import → Environment Variables에 위 키를 등록 → Deploy
3. 배포 주소 뒤에 `/api/health`를 붙여 열고 키가 모두 true인지 확인합니다.

## 폴더 구조
- `app/` 화면(page.tsx)과 서버 API(`api/trades`, `api/issues`, `api/health`)
- `components/` 조건 입력, 결과, 탭 화면
- `lib/` 실거래가·뉴스·AI 요약·DB 캐시·지역코드
- `db/schema.sql` 캐시 테이블

## 문서
- PRD.md — 제품 요구사항 명세서
- CLAUDE.md — 개발 원칙
- current_status.md — 진행 상황
