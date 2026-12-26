import { NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import library from "../../../../../promo-library/library.json";

export async function GET(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ campaigns: library });
}
