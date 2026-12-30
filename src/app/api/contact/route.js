import { NextResponse } from "next/server";
import { serviceClient } from "@/app/lib/accounts";
import { sendFormEmail } from "@/app/lib/mailer";

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

// Someone asked for a free consultation on the home page. It goes to the
// admin's bell as well as their email, so it isn't lost if one of them fails.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const brokerage = clean(body.brokerage, 160);
  const plan = clean(body.plan, 80);
  const times = clean(body.times, 200);
  const notes = clean(body.notes, 2000);
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Please enter your name and a valid email." }, { status: 400 });
  }

  const saveNotice = async () => {
    const { error } = await serviceClient().from("admin_notifications").insert({
      id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      type: "consultation",
      order_id: "consultation",
      client_name: name,
      text: [`Consultation request: ${name}`, phone, email, times && `best time: ${times}`].filter(Boolean).join(" · "),
      timestamp: new Date().toISOString(),
      read: false,
    });
    if (error) throw error;
  };
  const results = await Promise.allSettled([
    sendFormEmail({
      subject: `Consultation request: ${name}`,
      heading: "New consultation request",
      replyName: name,
      replyEmail: email,
      fields: [
        ["Name", name],
        ["Email", email],
        ["Phone", phone],
        ["Business / Brokerage", brokerage],
        ["Interested In", plan],
        ["Best Days and Times", times],
        ["Notes", notes],
      ],
    }),
    saveNotice(),
  ]);
  for (const r of results) if (r.status === "rejected") console.error("Consultation request error:", r.reason);
  if (results.every((r) => r.status === "rejected")) {
    return NextResponse.json(
      { error: "Sorry, your request couldn't be sent. Please email colt@elevateyourmarketing.org directly." },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true });
}
