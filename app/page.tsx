"use client";

import { useState } from "react";
import Results from "@/components/Results";
import SearchForm, { EMPTY_FORM, type FormValues } from "@/components/SearchForm";
import type { SearchQuery } from "@/lib/types";

// 화면 1(조건 입력)과 화면 2(결과)를 한 페이지에서 전환한다
export default function Home() {
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [query, setQuery] = useState<SearchQuery | null>(null);
  const [runId, setRunId] = useState(0);

  return (
    <>
      <header className="top">
        <div className="brand">예산 맞춤 집 찾기</div>
      </header>
      <main className="wrap">
        {query ? (
          <Results key={runId} query={query} onEdit={() => setQuery(null)} />
        ) : (
          <SearchForm
            initial={form}
            onSearch={(v, q) => {
              setForm(v);
              setQuery(q);
              setRunId((n) => n + 1);
            }}
          />
        )}
      </main>
    </>
  );
}
