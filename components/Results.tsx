"use client";

import { useCallback, useEffect, useState } from "react";
import { won } from "@/lib/format";
import { REGION_BY_CODE } from "@/lib/regions";
import type { DealKind, SearchQuery, TradesResponse } from "@/lib/types";
import MarketIssueTab from "./MarketIssueTab";
import { Empty, ErrorBox, Loading } from "./States";
import TradesTab from "./TradesTab";

type Load = { status: "loading" } | { status: "error"; message: string } | { status: "done"; data: TradesResponse };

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
  const [state, setState] = useState<Load>({ status: "loading" });
  const [reload, setReload] = useState(0);

  const load = useCallback(
    async (signal: AbortSignal) => {
      setState({ status: "loading" });
      try {
        const res = await fetch("/api/trades", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(query),
          signal,
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.error ?? "데이터를 불러오지 못했습니다");
        setState({ status: "done", data: body as TradesResponse });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setState({ status: "error", message: "데이터를 불러오지 못했습니다" });
      }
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
  if (state.status === "loading") body = <Loading text="실거래 데이터를 불러오는 중입니다" />;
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
      {body}
      <p className="note">출처: 국토교통부 실거래가 공개시스템(최근 3개월), 네이버 뉴스. 매물 목록은 실제 거래된 기록이며 현재 매물과 다를 수 있습니다.</p>
    </section>
  );
}
