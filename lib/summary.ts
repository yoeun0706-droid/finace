import Anthropic from "@anthropic-ai/sdk";
import { requireEnv } from "./env";
import type { NewsItem } from "./news";

// "판단한다" 기능: 이 앱에서 AI를 호출하는 유일한 곳
const MODEL = "claude-opus-5-5";

const SCHEMA = {
  type: "object",
  properties: {
    lines: { type: "array", items: { type: "string" }, description: "요약 3줄" },
  },
  required: ["lines"],
  additionalProperties: false,
} as const;

export async function summarizeIssues(regionName: string, news: NewsItem[]): Promise<string[]> {
  const client = new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY"), timeout: 60_000 });
  const articles = news
    .map((n, i) => `${i + 1}. [${n.date}] ${n.title}\n   ${n.description}`)
    .join("\n");

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system:
      "당신은 집을 구하는 사람을 돕는 부동산 뉴스 요약가입니다. 주어진 기사 제목과 요약문만 근거로, 해당 지역의 요즘 부동산 이슈를 한국어 3줄로 정리합니다. " +
      "각 줄은 한 문장, 60자 안팎으로 씁니다. 기사에 없는 내용, 투자 권유, 가격 전망은 쓰지 않습니다. 같은 이슈는 한 줄로 합칩니다.",
    messages: [{ role: "user", content: `지역: ${regionName}\n\n최근 기사:\n${articles}` }],
  });

  if (response.stop_reason === "refusal") throw new Error("AI가 요약을 거절했습니다.");
  const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const parsed = JSON.parse(text) as { lines?: unknown };
  const lines = Array.isArray(parsed.lines) ? parsed.lines.map(String).filter(Boolean).slice(0, 3) : [];
  if (!lines.length) throw new Error("요약 결과가 비어 있습니다.");
  return lines;
}
