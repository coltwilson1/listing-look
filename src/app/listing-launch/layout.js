import { redirect } from "next/navigation";
import { LISTING_ORDERS_OPEN } from "@/app/lib/features";

export default function ListingLaunchLayout({ children }) {
  if (!LISTING_ORDERS_OPEN) redirect("/#services");
  return children;
}
