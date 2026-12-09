"use client";

import { naverLandUrl, won } from "@/lib/format";
import { REGION_BY_CODE } from "@/lib/regions";
import type { DealKind, SearchQuery, Trade } from "@/lib/types";

type Props = {
  query: SearchQuery;
  trades: Trade[];
  kind: DealKind;
  onKind: (k: DealKind) => void;
  onPickRegion: (code: string) => void;
};

export default function TradesTab({ query, trades, kind, onKind, onPickRegion }: Props) {
  const priceLabel = kind === "매매" ? "거래가" : "보증금";
  return (
    <div>
      <div className="seg" role="group" aria-label="거래 구분">
        {(["매매", "전세"] as DealKind[]).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} disabled={!(k === "매매" ? query.sale : query.jeonse)} onClick={() => onKind(k)}>
            {k}
          </button>
        ))}
      </div>
      {query.regions.map((code) => {
        const region = REGION_BY_CODE.get(code)!;
        const rows = trades.filter((t) => t.regionCode === code && t.kind === kind);
        return (
          <div className="rg" key={code}>
            <h2>
              <button type="button" className="rgh" onClick={() => onPickRegion(code)} title="시세·이슈 보기">
                {region.sido} {region.name}
              </button>
              <span className="cnt">{rows.length}건</span>
            </h2>
            {rows.length === 0 ? (
              <p className="muted">이 지역은 조건에 맞는 거래가 없습니다</p>
            ) : (
              <div className="scroll">
                <table className="stack">
                  <thead>
                    <tr>
                      <th>단지명</th>
                      <th>유형</th>
                      <th className="n">평수</th>
                      <th className="n">{priceLabel}</th>
                      <th className="n">거래일</th>
                      <th>네이버 부동산</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t, i) => (
                      <tr key={`${t.name}-${t.date}-${t.price}-${i}`}>
                        <td data-l="단지명">
                          {t.name}
                          {t.dong && <span className="cnt">{t.dong}</span>}
                        </td>
                        <td data-l="유형">{t.type}</td>
                        <td className="n" data-l="평수">{t.pyeong}평</td>
                        <td className="n" data-l={priceLabel}>{won(t.price)}</td>
                        <td className="n" data-l="거래일">{t.date}</td>
                        <td data-l="네이버 부동산">
                          <a href={naverLandUrl(`${region.name} ${t.dong}`, t.name)} target="_blank" rel="noopener noreferrer">
                            바로가기 ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
