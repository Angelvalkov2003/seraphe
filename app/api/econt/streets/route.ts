import type { NextRequest } from "next/server";
import { econtErrorResponse } from "@/lib/econt/http";
import { getStreets } from "@/lib/econt/nomenclatures";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const cityId = Number(params.get("cityId"));
  const q = (params.get("q") ?? "").toLocaleLowerCase("bg-BG").trim();
  if (!Number.isInteger(cityId) || cityId <= 0 || q.length < 2) return Response.json({ streets: [] });
  try {
    const streets = (await getStreets(cityId)).filter((s) => s.name.toLocaleLowerCase("bg-BG").includes(q)).slice(0, 12);
    return Response.json({ streets });
  } catch (error) {
    return econtErrorResponse(error);
  }
}
