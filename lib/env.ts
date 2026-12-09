// 환경변수 읽기. .env 파일이 BOM(﻿)으로 시작하면 첫 변수 이름 앞에 BOM이 붙으므로 함께 찾는다.
const BOM = "﻿";

export function getEnv(name: string): string | undefined {
  const raw = process.env[name] ?? process.env[BOM + name];
  const value = raw?.replace(/^﻿/, "").trim();
  return value ? value : undefined;
}

export class MissingEnvError extends Error {
  constructor(name: string) {
    super(`환경변수 ${name} 가 설정되지 않았습니다.`);
  }
}

export function requireEnv(name: string): string {
  const v = getEnv(name);
  if (!v) throw new MissingEnvError(name);
  return v;
}
