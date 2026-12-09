import { NextResponse } from "next/server";
import { demoMonth } from "@/lib/demo";
import { MissingEnvError, getEnv } from "@/lib/env";
import { recentMonths } from "@/lib/format";
import { fetchMonth } from "@/lib/molit";
import { MAX_REGIONS, REGION_BY_CODE } from "@/lib/regions";
import type { HouseType, SearchQuery, Trade, TradesResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MONTHS = 3; // 최근 3개월 [가정]
const CONCURRENCY = 6;

function parseQuery(body: unknown): SearchQuery | string {
  const b = (body ?? {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === "number" && v > 0 ? Math.floor(v) : null);
  const sale = n(b.sale);
  const jeonse = n(b.jeonse);
  const pyeongMin = typeof b.pyeongMin === "number" && b.pyeongMin >= 0 ? b.pyeongMin : 0;
  const pyeongMax = typeof b.pyeongMax === "number" && b.pyeongMax > 0 ? b.pyeongMax : 999;
  const types = (Array.isArray(b.types) ? b.types : []).filter((t): t is HouseType => t === "아파트" || t === "오피스텔");
  const regions = (Array.isArray(b.regions) ? b.regions : []).filter((c): c is string => typeof c === "string" && REGION_BY_CODE.has(c));
  if (!sale && !jeonse) return "매매 또는 전세 예산 중 하나는 입력해 주세요";
  if (pyeongMin > pyeongMax) return "평수 범위를 확인해 주세요";
  if (!types.length) return "주택 유형을 하나 이상 선택해 주세요";
  if (!regions.length) return "지역을 하나 이상 선택해 주세요";
  if (regions.length > MAX_REGIONS) return `지역은 최대 ${MAX_REGIONS}곳까지 선택할 수 있습니다`;
  return { sale, jeonse, pyeongMin, pyeongMax, types, regions };
}

async function runLimited<T>(jobs: (() => Promise<T>)[], limit: number): Promise<PromiseSettledResult<T>[]> {
  const results: PromiseSettledResult<T>[] = new Array(jobs.length);
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      try {
        results[i] = { status: "fulfilled", value: await jobs[i]() };
      } catch (reason) {
        results[i] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  return results;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청입니다" }, { status: 400 });
  }
  const q = parseQuery(body);
  if (typeof q === "string") return NextResponse.json({ error: q }, { status: 400 });

  const modes: ("trade" | "rent")[] = [];
  if (q.sale) modes.push("trade");
  if (q.jeonse) modes.push("rent");

  const months = recentMonths(MONTHS);
  // 국토부 키가 없으면 예시 데이터로 화면 흐름을 보여준다 (PRD 4장 예시 데이터 모드)
  const demo = !getEnv("MOLIT_SERVICE_KEY");
  const fetcher = demo ? async (...a: Parameters<typeof demoMonth>) => demoMonth(...a) : fetchMonth;
  const jobs: { region: string; run: () => Promise<Trade[]> }[] = [];
  for (const region of q.regions)
    for (const type of q.types)
      for (const mode of modes)
        for (const ymd of months) jobs.push({ region, run: () => fetcher(region, type, mode, ymd) });

  const settled = await runLimited(jobs.map((j) => j.run), CONCURRENCY);

  const failed = new Set<string>();
  const all: Trade[] = [];
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") all.push(...r.value);
    else {
      failed.add(jobs[i].region);
      if (r.reason instanceof MissingEnvError) console.error("[trades]", r.reason.message);
      else console.error("[trades] 조회 실패", jobs[i].region, r.reason);
    }
  });

  // 모든 조회가 실패하면 오류로 응답 → 화면에서 "다시 시도"
  if (failed.size === q.regions.length) {
    return NextResponse.json({ error: "데이터를 불러오지 못했습니다" }, { status: 502 });
  }

  const trades = all
    .filter((t) => t.pyeong >= q.pyeongMin && t.pyeong <= q.pyeongMax)
    .filter((t) => (t.kind === "매매" ? q.sale !== null && t.price <= q.sale : q.jeonse !== null && t.price <= q.jeonse))
    .sort((a, b) => b.date.localeCompare(a.date));

  const res: TradesResponse = { trades, failedRegions: [...failed], ...(demo && { demo: true }) };
  return NextResponse.json(res);
}
