"use client";

import { useCallback, useEffect, useState } from "react";
import { DEMO_NOTICE } from "@/lib/demo";
import { won } from "@/lib/format";
import { REGION_BY_CODE } from "@/lib/regions";
import { average, countByRegion } from "@/lib/stats";
import type { IssuesResponse, SearchQuery, Trade } from "@/lib/types";
import { ErrorBox, Loading } from "./States";

type Props = { query: SearchQuery; trades: Trade[]; picked: string; onPick: (code: string) => void };

type IssueState = { status: "loading" } | { status: "error" } | { status: "done"; data: IssuesResponse };

export default function MarketIssueTab({ query, trades, picked, onPick }: Props) {
  const [issue, setIssue] = useState<IssueState>({ status: "loading" });
  const [reload, setReload] = useState(0);

  const load = useCallback(async (code: string, signal: AbortSignal) => {
    setIssue({ status: "loading" });
    try {
      const res = await fetch(`/api/issues?region=${encodeURIComponent(code)}`, { signal });
      if (!res.ok) throw new Error(String(res.status));
      setIssue({ status: "done", data: (await res.json()) as IssuesResponse });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setIssue({ status: "error" });
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    load(picked, ctrl.signal);
    return () => ctrl.abort();
  }, [picked, reload, load]);

  const region = REGION_BY_CODE.get(picked)!;
  const retry = () => setReload((n) => n + 1);

  return (
    <div>
      <h2>지역별 평균 시세</h2>
      <div className="scroll">
        <table className="stack">
          <thead>
            <tr>
              <th>지역</th>
              <th className="n">평균 매매가</th>
              <th className="n">평균 전세가</th>
              <th className="n">거래 건수</th>
            </tr>
          </thead>
          <tbody>
            {query.regions.map((code) => {
              const r = REGION_BY_CODE.get(code)!;
              const s = average(trades, code, "매매");
              const j = average(trades, code, "전세");
              return (
                <tr
                  key={code}
                  className={`click${code === picked ? " sel" : ""}`}
                  tabIndex={0}
                  aria-selected={code === picked}
                  onClick={() => onPick(code)}
                  onKeyDown={(e) => e.key === "Enter" && onPick(code)}
                >
                  <td data-l="지역">{r.sido} {r.name}</td>
                  <td className="n" data-l="평균 매매가">{s ? won(s) : "-"}</td>
                  <td className="n" data-l="평균 전세가">{j ? won(j) : "-"}</td>
                  <td className="n" data-l="거래 건수">{countByRegion(trades, code)}건</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">입력한 예산·평수·유형 조건에 맞는 최근 3개월 거래의 단순 평균입니다. 행을 누르면 아래 이슈가 그 지역으로 바뀝니다.</p>

      <div className="iss">
        <h2>{region.sido} {region.name} 요즘 이슈</h2>
        {issue.status === "loading" && <Loading text="지역 이슈를 요약하는 중입니다" />}
        {issue.status === "error" && <ErrorBox text="뉴스를 불러오지 못했습니다" onRetry={retry} />}
        {issue.status === "done" && <IssueBody data={issue.data} onRetry={retry} />}
      </div>
    </div>
  );
}

function IssueBody({ data, onRetry }: { data: IssuesResponse; onRetry: () => void }) {
  if (data.demo)
    return (
      <>
        <div className="demo" role="note">{DEMO_NOTICE}</div>
        <ol>
          {(data.summary ?? []).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </>
    );
  if (!data.articles.length) return <p className="muted">최근 이 지역 부동산 뉴스가 없습니다</p>;
  return (
    <>
      {data.summary ? (
        <ol>
          {data.summary.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      ) : (
        data.summaryError && <ErrorBox text="요약을 만들지 못했습니다" onRetry={onRetry} />
      )}
      <h3>원문 기사</h3>
      <ul className="src">
        {data.articles.map((a, i) => (
          <li key={i}>
            <a href={a.link} target="_blank" rel="noopener noreferrer">{a.title}</a>
            <span>{[a.source, a.date].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ul>
      {data.summary && <p className="note">AI가 뉴스를 요약한 내용으로, 사실과 다를 수 있습니다</p>}
    </>
  );
}
