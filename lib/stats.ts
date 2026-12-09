import type { DealKind, Trade } from "./types";

/** 지역별 평균 가격 (단순 산술 평균 [가정]), 만원 단위 반올림. 거래가 없으면 null */
export function average(trades: Trade[], regionCode: string, kind: DealKind): number | null {
  const v = trades.filter((t) => t.regionCode === regionCode && t.kind === kind).map((t) => t.price);
  if (!v.length) return null;
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}

export function countByRegion(trades: Trade[], regionCode: string): number {
  return trades.filter((t) => t.regionCode === regionCode).length;
}
