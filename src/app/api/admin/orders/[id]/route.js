import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { flattenUpdates } from "@/app/lib/orderUtils";

import { isAdmin } from "@/app/lib/adminAuth";

function serviceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function PATCH(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const updates = await req.json();
  const dbUpdates = flattenUpdates(updates);

  if (Object.keys(dbUpdates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await serviceClient()
    .from("orders")
    .update(dbUpdates)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// Removes an order for good, with the bell notices that point to it.
export async function DELETE(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const sb = serviceClient();
  const { data, error } = await sb.from("orders").delete().eq("id", id).select("id");
  if (error) {
    console.error("Deleting order failed:", error);
    return NextResponse.json({ error: "Couldn't delete the order. Please try again." }, { status: 500 });
  }
  if (!data?.length) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const notices = await sb.from("admin_notifications").delete().eq("order_id", id);
  if (notices.error) console.error("Deleting the order's notices failed:", notices.error);
  return NextResponse.json({ ok: true });
}
