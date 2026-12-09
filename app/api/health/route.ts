import { NextResponse } from "next/server";
import { dbStatus } from "@/lib/db";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

// 배포 후 설정 점검용: /api/health 에서 DB 연결과 키 등록 여부(값은 노출하지 않음)를 확인한다.
export async function GET() {
  return NextResponse.json({
    db: await dbStatus(),
    keys: {
      MOLIT_SERVICE_KEY: !!getEnv("MOLIT_SERVICE_KEY"),
      NAVER_CLIENT_ID: !!getEnv("NAVER_CLIENT_ID"),
      NAVER_CLIENT_SECRET: !!getEnv("NAVER_CLIENT_SECRET"),
      ANTHROPIC_API_KEY: !!getEnv("ANTHROPIC_API_KEY"),
    },
  });
}
