import { toPyeong } from "./format";
import type { DealKind, HouseType, Trade } from "./types";

// 예시 데이터 모드: API 키가 없을 때 화면 흐름을 보여주기 위한 규칙 기반 가짜 데이터.
// 같은 조건이면 항상 같은 결과가 나오도록 지역코드·유형·월로 시드를 만든다.

export const DEMO_NOTICE = "API 키가 등록되지 않아 예시 데이터를 보여주고 있습니다. 실제 거래·뉴스가 아닙니다";

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// 25평 아파트 매매가 기준값 (만원) [가정: 예시용 대략치]
const PREMIUM = new Set(["11680", "11650", "11710", "11170", "41290", "41135", "41465", "41450"]);
function basePrice(regionCode: string) {
  const seoul = regionCode.startsWith("11");
  if (PREMIUM.has(regionCode)) return seoul ? 180000 : 100000;
  return seoul ? 90000 : 50000;
}

const DONGS = ["중앙동", "신촌동", "한빛동", "새솔동", "푸른동", "은하동"];
const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

/** 지역 1곳 × 유형 1개 × 매매/전월세 × 한 달 치 예시 거래 */
export function demoMonth(regionCode: string, type: HouseType, mode: "trade" | "rent", ymd: string): Trade[] {
  const rand = seeded(`${regionCode}:${type}:${mode}:${ymd}`);
  const kind: DealKind = mode === "trade" ? "매매" : "전세";
  const year = Number(ymd.slice(0, 4));
  const month = Number(ymd.slice(4, 6));
  // 이번 달이면 오늘(한국 시간)까지만 날짜를 만든다
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  const thisMonth = kst.getUTCFullYear() === year && kst.getUTCMonth() + 1 === month;
  const lastDay = thisMonth ? kst.getUTCDate() : new Date(Date.UTC(year, month, 0)).getUTCDate();
  const count = 4 + Math.floor(rand() * 5);
  const base = basePrice(regionCode) * (type === "오피스텔" ? 0.4 : 1) * (kind === "전세" ? 0.55 : 1);
  const out: Trade[] = [];
  for (let i = 0; i < count; i++) {
    const areaM2 = Math.round((type === "오피스텔" ? 20 + rand() * 45 : 39 + rand() * 96) * 100) / 100;
    const pyeong = toPyeong(areaM2);
    const price = Math.max(1000, Math.round((base * (pyeong / 25) * (0.6 + rand() * 0.8)) / 500) * 500);
    const day = 1 + Math.floor(rand() * lastDay);
    out.push({
      regionCode,
      name: `예시단지 ${LETTERS[Math.floor(rand() * LETTERS.length)]}${type === "오피스텔" ? " 오피스텔" : ""}`,
      dong: DONGS[Math.floor(rand() * DONGS.length)],
      type,
      kind,
      areaM2,
      pyeong,
      price,
      date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    });
  }
  return out;
}

/** 예시 이슈 3줄 */
export function demoSummary(regionName: string): string[] {
  return [
    `${regionName}의 실제 뉴스 요약은 네이버 뉴스 검색 API 키를 등록하면 표시됩니다.`,
    "Vercel 프로젝트 설정 > Environment Variables에 NAVER_CLIENT_ID, NAVER_CLIENT_SECRET, ANTHROPIC_API_KEY를 등록하세요.",
    "등록 후 다시 배포하면 최근 기사 10건을 AI가 3줄로 요약해 이 자리에 보여줍니다.",
  ];
}
