import { requireEnv } from "./env";
import type { Article } from "./types";

// 네이버 뉴스 검색 API. 최근 기사 10건 [가정]
export class NewsError extends Error {}

const ENTITIES: Record<string, string> = { "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#39;": "'", "&apos;": "'" };
const clean = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&(quot|amp|lt|gt|#39|apos);/g, (m) => ENTITIES[m] ?? m).trim();

function source(link: string) {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function ymd(pubDate: string) {
  const d = new Date(pubDate);
  if (isNaN(d.getTime())) return "";
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCFullYear()}-${String(k.getUTCMonth() + 1).padStart(2, "0")}-${String(k.getUTCDate()).padStart(2, "0")}`;
}

export type NewsItem = Article & { description: string };

export async function searchNews(regionName: string): Promise<NewsItem[]> {
  const id = requireEnv("NAVER_CLIENT_ID");
  const secret = requireEnv("NAVER_CLIENT_SECRET");
  const url = new URL("https://openapi.naver.com/v1/search/news.json");
  url.searchParams.set("query", `${regionName} 부동산`);
  url.searchParams.set("display", "10");
  url.searchParams.set("sort", "date");
  const res = await fetch(url, {
    headers: { "X-Naver-Client-Id": id, "X-Naver-Client-Secret": secret },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new NewsError(`뉴스 검색 API 오류 (${res.status})`);
  const data = (await res.json()) as { items?: { title: string; originallink: string; link: string; description: string; pubDate: string }[] };
  return (data.items ?? []).map((it) => {
    const link = it.originallink || it.link;
    return { title: clean(it.title), link, source: source(link), date: ymd(it.pubDate), description: clean(it.description) };
  });
}
