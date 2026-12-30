import { askingMonth } from "@/app/lib/clientPlan";
import { PLANS } from "@/app/lib/plans";
import Checkout from "./Checkout";

export const metadata = { title: "Get Started | Elevate Marketing Co." };

export default async function CheckoutPage({ searchParams }) {
  const { plan } = await searchParams;
  return <Checkout month={askingMonth()} initialPlan={PLANS.some((p) => p.name === plan) ? plan : ""} />;
}
