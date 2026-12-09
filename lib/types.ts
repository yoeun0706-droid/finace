export type HouseType = "아파트" | "오피스텔";
export type DealKind = "매매" | "전세";

/** 화면에 보여줄 거래 1건 */
export type Trade = {
  regionCode: string;
  name: string; // 단지명
  dong: string; // 법정동
  type: HouseType;
  kind: DealKind;
  areaM2: number; // 전용면적
  pyeong: number; // 평수
  price: number; // 매매가 또는 전세 보증금 (만원)
  date: string; // YYYY-MM-DD
};

export type SearchQuery = {
  sale: number | null; // 매매 예산 (만원)
  jeonse: number | null; // 전세 예산 (만원)
  pyeongMin: number;
  pyeongMax: number;
  types: HouseType[];
  regions: string[]; // 지역코드
};

export type TradesResponse = {
  trades: Trade[];
  failedRegions: string[]; // 일부 지역 조회 실패 시 지역코드
  demo?: boolean; // API 키가 없어 예시 데이터를 보여주는 중
};

export type Article = { title: string; link: string; source: string; date: string };

export type IssuesResponse = {
  region: string;
  summary: string[] | null; // 3줄 요약. 뉴스가 없거나 요약 실패면 null
  summaryError: boolean;
  articles: Article[];
  demo?: boolean; // API 키가 없어 예시 데이터를 보여주는 중
};
