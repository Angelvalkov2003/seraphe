import type { NextRequest } from "next/server";
import { econtErrorResponse } from "@/lib/econt/http";
import { searchCities } from "@/lib/econt/nomenclatures";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.slice(0, 60) ?? "";
  try {
    return Response.json({ cities: await searchCities(q) });
  } catch (error) {
    return econtErrorResponse(error);
  }
}
