import type { NextRequest } from "next/server";
import { econtErrorResponse } from "@/lib/econt/http";
import { getOfficesInCity } from "@/lib/econt/nomenclatures";

export async function GET(request: NextRequest) {
  const cityId = Number(request.nextUrl.searchParams.get("cityId"));
  if (!Number.isInteger(cityId) || cityId <= 0) return Response.json({ offices: [] });
  try {
    return Response.json({ offices: await getOfficesInCity(cityId) });
  } catch (error) {
    return econtErrorResponse(error);
  }
}
