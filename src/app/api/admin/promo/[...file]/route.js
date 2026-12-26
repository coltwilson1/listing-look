import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import library from "../../../../../../promo-library/library.json";

// Serves graphics from promo-library/ to signed-in admins only.
// Only files listed in library.json can be requested.
export async function GET(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [campaignId, file, ...rest] = (await params).file;
  const campaign = library.find((c) => c.id === campaignId);
  const post = campaign?.posts.find((p) => p.file === file);
  if (!post || rest.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const image = await readFile(path.join(process.cwd(), "promo-library", campaign.id, post.file));
    return new NextResponse(image, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="${post.file}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("Promo graphic failed:", err);
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
