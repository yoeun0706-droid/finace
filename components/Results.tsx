"use client";

import { useCallback, useEffect, useState } from "react";
import { DEMO_NOTICE } from "@/lib/demo";
import { won } from "@/lib/format";
import { REGION_BY_CODE } from "@/lib/regions";
import type { DealKind, SearchQuery, TradesResponse } from "@/lib/types";
import MarketIssueTab from "./MarketIssueTab";
import { Empty, ErrorBox, Loading } from "./States";
import TradesTab from "./TradesTab";

const REQUEST_CONCURRENCY = 4; // 동시에 조회하는 지역 수 [가정]

type Load = { status: "loading"; done: number; total: number } | { status: "error"; message: string } | { status: "done"; data: TradesResponse };

function summary(q: SearchQuery) {
  const first = REGION_BY_CODE.get(q.regions[0])!;
  const pyeong =
    q.pyeongMin > 0 || q.pyeongMax < 999
      ? `${q.pyeongMin > 0 ? q.pyeongMin : ""}~${q.pyeongMax < 999 ? q.pyeongMax : ""}평`
      : "평수 제한 없음";
  return [
    q.sale && `매매 ${won(q.sale, "")} 이하`,
    q.jeonse && `전세 ${won(q.jeonse, "")} 이하`,
    pyeong,
    q.types.join("·"),
    first.name + (q.regions.length > 1 ? ` 외 ${q.regions.length - 1}곳` : ""),
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function Results({ query, onEdit }: { query: SearchQuery; onEdit: () => void }) {
  const [tab, setTab] = useState<1 | 2>(1);
  const [kind, setKind] = useState<DealKind>(query.sale ? "매매" : "전세");
  const [picked, setPicked] = useState(query.regions[0]);
  const [state, setState] = useState<Load>({ status: "loading", done: 0, total: query.regions.length });
  const [reload, setReload] = useState(0);

  // 지역마다 따로 요청한다: 서버 함수 1회의 실행 시간 제한을 넘지 않고, 전체 선택처럼 지역이 많아도 동작하도록
  const load = useCallback(
    async (signal: AbortSignal) => {
      const total = query.regions.length;
      let done = 0;
      setState({ status: "loading", done, total });
      const trades: TradesResponse["trades"] = [];
      const failed: string[] = [];
      let demo = false;
      let next = 0;
      async function worker() {
        while (next < total) {
          const code = query.regions[next++];
          try {
            const res = await fetch("/api/trades", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...query, regions: [code] }),
              signal,
            });
            if (!res.ok) throw new Error(String(res.status));
            const body = (await res.json()) as TradesResponse;
            trades.push(...body.trades);
            failed.push(...body.failedRegions);
            if (body.demo) demo = true;
          } catch (e) {
            if ((e as Error).name === "AbortError") throw e;
            failed.push(code);
          }
          done += 1;
          setState({ status: "loading", done, total });
        }
      }
      try {
        await Promise.all(Array.from({ length: Math.min(REQUEST_CONCURRENCY, total) }, worker));
      } catch {
        return; // 화면을 떠나 요청이 취소됨
      }
      if (failed.length === total) {
        setState({ status: "error", message: "데이터를 불러오지 못했습니다" });
        return;
      }
      trades.sort((a, b) => b.date.localeCompare(a.date));
      setState({ status: "done", data: { trades, failedRegions: failed, demo } });
    },
    [query],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load, reload]);

  const retry = () => setReload((n) => n + 1);
  const pickRegion = (code: string) => {
    setPicked(code);
    setTab(2);
  };

  let body: React.ReactNode;
  if (state.status === "loading") body = (
      <Loading text={`실거래 데이터를 불러오는 중입니다${state.total > 1 ? ` (${state.done}/${state.total} 지역)` : ""}`} />
    );
  else if (state.status === "error") body = <ErrorBox text={state.message} onRetry={retry} />;
  else if (!state.data.trades.length) body = <Empty onEdit={onEdit} />;
  else
    body = (
      <>
        {state.data.failedRegions.length > 0 && (
          <div className="warn" role="alert">
            일부 지역({state.data.failedRegions.map((c) => REGION_BY_CODE.get(c)?.name).join(", ")})의 데이터를 불러오지 못했습니다.{" "}
            <button type="button" className="rgh" onClick={retry}>다시 시도</button>
          </div>
        )}
        {tab === 1 ? (
          <TradesTab query={query} trades={state.data.trades} kind={kind} onKind={setKind} onPickRegion={pickRegion} />
        ) : (
          <MarketIssueTab query={query} trades={state.data.trades} picked={picked} onPick={setPicked} />
        )}
      </>
    );

  return (
    <section>
      <div className="sum">
        <p>{summary(query)}</p>
        <button className="ghost" type="button" onClick={onEdit}>조건 수정</button>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 1} onClick={() => setTab(1)}>매물 목록</button>
        <button role="tab" aria-selected={tab === 2} onClick={() => setTab(2)}>시세·이슈</button>
      </div>
      {state.status === "done" && state.data.demo && <div className="demo" role="note">{DEMO_NOTICE}</div>}
      {body}
      <p className="note">출처: 국토교통부 실거래가 공개시스템(최근 3개월), 네이버 뉴스. 매물 목록은 실제 거래된 기록이며 현재 매물과 다를 수 있습니다.</p>
    </section>
  );
}
