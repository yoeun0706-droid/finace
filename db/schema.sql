-- 캐시 테이블. 앱이 처음 DB를 쓸 때 자동으로 만들지만, 직접 실행해도 됩니다.
CREATE TABLE IF NOT EXISTS trade_cache (
  cache_key  TEXT PRIMARY KEY,           -- 예: apt_trade:11440:202611
  data       JSONB NOT NULL,             -- 정리된 거래 목록
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS issue_cache (
  region     TEXT PRIMARY KEY,           -- 예: 서울특별시 마포구
  data       JSONB NOT NULL,             -- 3줄 요약 + 원문 기사
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
