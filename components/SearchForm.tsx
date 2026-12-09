"use client";

import { useState } from "react";
import { won } from "@/lib/format";
import { REGIONS, REGION_BY_CODE } from "@/lib/regions";
import type { HouseType, SearchQuery } from "@/lib/types";

export type FormValues = {
  sale: string;
  jeonse: string;
  pyeongMin: string;
  pyeongMax: string;
  types: HouseType[];
  regions: string[];
};

export const EMPTY_FORM: FormValues = { sale: "", jeonse: "", pyeongMin: "", pyeongMax: "", types: ["아파트", "오피스텔"], regions: [] };

type Errors = Partial<Record<"budget" | "pyeong" | "types" | "regions", string>>;

const toNum = (s: string) => {
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

export default function SearchForm({ initial, onSearch }: { initial: FormValues; onSearch: (v: FormValues, q: SearchQuery) => void }) {
  const [v, setV] = useState<FormValues>(initial);
  const [sido, setSido] = useState<"서울" | "경기">("서울");
  const [errors, setErrors] = useState<Errors>({});

  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const toggleType = (t: HouseType) => set("types", v.types.includes(t) ? v.types.filter((x) => x !== t) : [...v.types, t]);
  const toggleRegion = (code: string) =>
    set("regions", v.regions.includes(code) ? v.regions.filter((c) => c !== code) : [...v.regions, code]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const sale = toNum(v.sale);
    const jeonse = toNum(v.jeonse);
    const pMin = toNum(v.pyeongMin) ?? 0;
    const pMax = toNum(v.pyeongMax) ?? 999;
    const err: Errors = {};
    if (!sale && !jeonse) err.budget = "매매 또는 전세 예산 중 하나는 입력해 주세요";
    if (pMin > pMax) err.pyeong = "평수 범위를 확인해 주세요";
    if (!v.types.length) err.types = "주택 유형을 하나 이상 선택해 주세요";
    if (!v.regions.length) err.regions = "지역을 하나 이상 선택해 주세요";
    setErrors(err);
    if (Object.keys(err).length) return;
    onSearch(v, { sale, jeonse, pyeongMin: pMin, pyeongMax: pMax, types: v.types, regions: v.regions });
  }

  const list = REGIONS.filter((r) => r.sido === sido);
  const allOn = list.every((r) => v.regions.includes(r.code));
  // 현재 시·도의 시군구 전체 선택 / 해제 (다른 시·도 선택은 유지)
  const toggleAll = () => {
    const codes = list.map((r) => r.code);
    set("regions", allOn ? v.regions.filter((c) => !codes.includes(c)) : [...v.regions, ...codes.filter((c) => !v.regions.includes(c))]);
  };

  return (
    <section>
      <h1>예산에 맞는 집과 지역 이슈를 한 번에</h1>
      <p className="sub">예산과 조건을 입력하면 최근 3개월 실거래, 지역별 시세, 지역 이슈 요약을 보여드립니다.</p>
      <form className="form" onSubmit={submit} noValidate>
        <div className="f">
          <label className="lb" htmlFor="sale">매매 예산</label>
          <div className="money">
            <input className="num" id="sale" type="number" inputMode="numeric" min={0} step={1000} placeholder="예: 60000" value={v.sale} onChange={(e) => set("sale", e.target.value)} />
            <span className="unit">만원 이하</span>
          </div>
          <div className="read">{won(toNum(v.sale))}</div>
        </div>
        <div className="f">
          <label className="lb" htmlFor="jeonse">전세 예산</label>
          <div className="money">
            <input className="num" id="jeonse" type="number" inputMode="numeric" min={0} step={1000} placeholder="예: 30000" value={v.jeonse} onChange={(e) => set("jeonse", e.target.value)} />
            <span className="unit">만원 이하</span>
          </div>
          <div className="read">{won(toNum(v.jeonse))}</div>
          {errors.budget && <div className="msg">{errors.budget}</div>}
        </div>
        <div className="f">
          <span className="lb">평수 (전용면적 기준)</span>
          <div className="pair">
            <input className="num" id="pyeongMin" type="number" inputMode="decimal" aria-label="최소 평" placeholder="최소" value={v.pyeongMin} onChange={(e) => set("pyeongMin", e.target.value)} />
            <span className="unit">평 부터</span>
            <input className="num" id="pyeongMax" type="number" inputMode="decimal" aria-label="최대 평" placeholder="최대" value={v.pyeongMax} onChange={(e) => set("pyeongMax", e.target.value)} />
            <span className="unit">평 까지</span>
          </div>
          <div className="hint">비워 두면 평수 제한 없이 찾습니다.</div>
          {errors.pyeong && <div className="msg">{errors.pyeong}</div>}
        </div>
        <div className="f">
          <span className="lb">주택 유형</span>
          <div className="chk">
            {(["아파트", "오피스텔"] as HouseType[]).map((t) => (
              <label key={t}>
                <input type="checkbox" id={`type-${t}`} checked={v.types.includes(t)} onChange={() => toggleType(t)} />
                {t}
              </label>
            ))}
          </div>
          {errors.types && <div className="msg">{errors.types}</div>}
        </div>
        <div className="f">
          <span className="lb">지역</span>
          <div className="seg" role="group" aria-label="시·도">
            {(["서울", "경기"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={sido === s} onClick={() => setSido(s)}>
                {s}
              </button>
            ))}
          </div>
          <div className="chk all">
            <label>
              <input type="checkbox" id={`rg-all-${sido}`} checked={allOn} onChange={toggleAll} />
              {sido} 전체 선택 ({list.length}곳)
            </label>
          </div>
          <div className="gu chk">
            {list.map((r) => (
              <label key={r.code}>
                <input type="checkbox" id={`rg-${r.code}`} checked={v.regions.includes(r.code)} onChange={() => toggleRegion(r.code)} />
                {r.name}
              </label>
            ))}
          </div>
          {v.regions.length > 0 && (
            <div className="chips">
              <button type="button" className="chip clear" onClick={() => set("regions", [])}>
                선택 모두 지우기 ({v.regions.length}곳)
              </button>
              {v.regions.map((c) => {
                const r = REGION_BY_CODE.get(c)!;
                return (
                  <button key={c} type="button" className="chip" aria-label={`${r.name} 제거`} onClick={() => toggleRegion(c)}>
                    {r.sido} {r.name} ✕
                  </button>
                );
              })}
            </div>
          )}
          <div className="hint">지역을 많이 고를수록 불러오는 시간이 길어집니다.</div>
          {errors.regions && <div className="msg">{errors.regions}</div>}
        </div>
        <button className="primary" type="submit">검색</button>
      </form>
    </section>
  );
}
