import { XMLParser } from "fast-xml-parser";
import { cacheGet, cacheSet } from "./db";
import { requireEnv } from "./env";
import { toPyeong } from "./format";
import type { DealKind, HouseType, Trade } from "./types";

// 국토교통부 실거래가 공개 API (공공데이터포털)
// [확인 필요] 응답 필드 이름은 2024년 개편된 API 기준. 배포 후 실제 응답으로 한 번 확인할 것.
const BASE = "https://apis.data.go.kr/1613000";
const ENDPOINTS: Record<HouseType, Record<"trade" | "rent", string>> = {
  아파트: {
    trade: `${BASE}/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade`,
    rent: `${BASE}/RTMSDataSvcAptRent/getRTMSDataSvcAptRent`,
  },
  오피스텔: {
    trade: `${BASE}/RTMSDataSvcOffiTrade/getRTMSDataSvcOffiTrade`,
    rent: `${BASE}/RTMSDataSvcOffiRent/getRTMSDataSvcOffiRent`,
  },
};

const CACHE_HOURS = 12; // [가정] 실거래 데이터는 하루 몇 번만 갱신되면 충분
const parser = new XMLParser({ ignoreAttributes: true, parseTagValue: false, trimValues: true });

export class MolitError extends Error {}

type RawItem = Record<string, string | number | undefined>;

const num = (v: unknown) => Number(String(v ?? "").replace(/,/g, "").trim()) || 0;
const str = (v: unknown) => String(v ?? "").trim();

function toTrade(item: RawItem, regionCode: string, type: HouseType, mode: "trade" | "rent"): Trade | null {
  // 해제(취소)된 매매 거래는 제외
  if (mode === "trade" && str(item.cdealType) === "O") return null;
  const name = str(item.aptNm ?? item.offiNm);
  const areaM2 = num(item.excluUseAr);
  const y = str(item.dealYear);
  const m = str(item.dealMonth).padStart(2, "0");
  const d = str(item.dealDay).padStart(2, "0");
  let kind: DealKind;
  let price: number;
  if (mode === "trade") {
    kind = "매매";
    price = num(item.dealAmount);
  } else {
    // 전세 = 월세가 0인 전월세 거래 [가정]
    if (num(item.monthlyRent) !== 0) return null;
    kind = "전세";
    price = num(item.deposit);
  }
  if (!name || !areaM2 || !price || !y) return null;
  return { regionCode, name, dong: str(item.umdNm), type, kind, areaM2, pyeong: toPyeong(areaM2), price, date: `${y}-${m}-${d}` };
}

/** 지역 1곳 × 유형 1개 × 매매/전월세 × 한 달 치 거래를 가져온다 (캐시 우선) */
export async function fetchMonth(regionCode: string, type: HouseType, mode: "trade" | "rent", ymd: string): Promise<Trade[]> {
  const key = `${type}:${mode}:${regionCode}:${ymd}`;
  const cached = await cacheGet<Trade[]>("trade_cache", key, CACHE_HOURS);
  if (cached) return cached;

  const serviceKey = requireEnv("MOLIT_SERVICE_KEY");
  const out: Trade[] = [];
  const rows = 1000;
  for (let page = 1; page <= 10; page++) {
    const url = new URL(ENDPOINTS[type][mode]);
    url.searchParams.set("serviceKey", serviceKey);
    url.searchParams.set("LAWD_CD", regionCode);
    url.searchParams.set("DEAL_YMD", ymd);
    url.searchParams.set("pageNo", String(page));
    url.searchParams.set("numOfRows", String(rows));

    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new MolitError(`실거래가 API 응답 오류 (${res.status})`);
    const doc = parser.parse(await res.text());
    const header = doc?.response?.header ?? doc?.OpenAPI_ServiceResponse?.cmmMsgHeader;
    const code = str(header?.resultCode ?? header?.returnReasonCode);
    if (code && code !== "00" && code !== "000") {
      throw new MolitError(`실거래가 API 오류: ${str(header?.resultMsg ?? header?.returnAuthMsg)} (${code})`);
    }
    const body = doc?.response?.body;
    const raw = body?.items?.item;
    const items: RawItem[] = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
    for (const it of items) {
      const t = toTrade(it, regionCode, type, mode);
      if (t) out.push(t);
    }
    const total = num(body?.totalCount);
    if (page * rows >= total || items.length < rows) break;
  }

  await cacheSet("trade_cache", key, out);
  return out;
}
