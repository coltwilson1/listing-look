import { notFound } from "next/navigation";
import { serviceClient } from "@/app/lib/accounts";
import { readDiscoveryKey } from "@/app/lib/adminAuth";
import { knownAnswers } from "@/app/lib/clientDiscovery";
import BrandDiscoveryForm from "../BrandDiscoveryForm";

// Private, invite-only page: only reachable with the secret link from the admin
// dashboard, never linked from the site, and hidden from search engines.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Brand Discovery | Elevate Marketing Co.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export default async function BrandDiscoveryPage({ params }) {
  const { key } = await params;
  const invite = readDiscoveryKey(key);
  if (!invite) notFound();
  if (!invite.clientId) return <BrandDiscoveryForm inviteKey={key} />;

  const sb = serviceClient();
  const { data: { user }, error } = await sb.auth.admin.getUserById(invite.clientId);
  if (error && error.status !== 404) throw error;
  if (!user) notFound();
  return <BrandDiscoveryForm inviteKey={key} clientId={user.id} known={await knownAnswers(sb, user)} />;
}
