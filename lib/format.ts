/** 만원 단위 정수를 "6억 2,000만 원"처럼 바꾼다 */
export function won(man: number | null | undefined, suffix = " 원"): string {
  if (!man || man <= 0) return "";
  const eok = Math.floor(man / 10000);
  const rest = man % 10000;
  const parts: string[] = [];
  if (eok) parts.push(`${eok}억`);
  if (rest) parts.push(`${rest.toLocaleString("ko-KR")}만`);
  return parts.join(" ") + suffix;
}

/** 전용면적(㎡) → 평, 소수점 첫째 자리 반올림 */
export function toPyeong(m2: number): number {
  return Math.round((m2 / 3.3058) * 10) / 10;
}

/** 오늘 기준 최근 n개월의 YYYYMM 목록 (이번 달 포함, 한국 시간 기준) */
export function recentMonths(n: number, now = new Date()): string[] {
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  let y = kst.getUTCFullYear();
  let m = kst.getUTCMonth() + 1;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(`${y}${String(m).padStart(2, "0")}`);
    m -= 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
  }
  return out;
}

/** 네이버 부동산 바로가기 [가정: 검색 결과 페이지 형식] */
export function naverLandUrl(regionName: string, complex: string): string {
  return `https://m.land.naver.com/search/result/${encodeURIComponent(`${regionName} ${complex}`)}`;
}
