import { NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/db";
import { demoSummary } from "@/lib/demo";
import { getEnv } from "@/lib/env";
import { searchNews } from "@/lib/news";
import { REGION_BY_CODE, fullName } from "@/lib/regions";
import { summarizeIssues } from "@/lib/summary";
import type { IssuesResponse } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CACHE_HOURS = 24; // 같은 지역 요약은 하루 재사용 [가정]

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("region") ?? "";
  const region = REGION_BY_CODE.get(code);
  if (!region) return NextResponse.json({ error: "지역을 확인해 주세요" }, { status: 400 });
  const name = fullName(region);

  // 네이버 뉴스 키가 없으면 예시 안내 3줄 (PRD 4장 예시 데이터 모드)
  if (!getEnv("NAVER_CLIENT_ID") || !getEnv("NAVER_CLIENT_SECRET")) {
    return NextResponse.json({ region: name, summary: demoSummary(name), summaryError: false, articles: [], demo: true } satisfies IssuesResponse);
  }

  const cached = await cacheGet<IssuesResponse>("issue_cache", name, CACHE_HOURS);
  if (cached) return NextResponse.json(cached);

  let news;
  try {
    news = await searchNews(name);
  } catch (e) {
    console.error("[issues] 뉴스 검색 실패", e);
    return NextResponse.json({ error: "뉴스를 불러오지 못했습니다" }, { status: 502 });
  }

  const articles = news.map(({ title, link, source, date }) => ({ title, link, source, date }));
  if (!news.length) {
    return NextResponse.json({ region: name, summary: null, summaryError: false, articles } satisfies IssuesResponse);
  }

  try {
    const summary = await summarizeIssues(name, news);
    const res: IssuesResponse = { region: name, summary, summaryError: false, articles };
    await cacheSet("issue_cache", name, res);
    return NextResponse.json(res);
  } catch (e) {
    console.error("[issues] 요약 실패", e);
    // 요약만 실패: 원문 기사 목록은 그대로 보여준다 (캐시하지 않음)
    return NextResponse.json({ region: name, summary: null, summaryError: true, articles } satisfies IssuesResponse);
  }
}
