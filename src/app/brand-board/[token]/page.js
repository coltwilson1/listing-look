import { notFound } from "next/navigation";
import { boardIdFrom, readAnswers, readBoard } from "@/app/lib/brandBoardStore";
import BrandBoard from "../BrandBoard";

// A client's private brand directions. Only the admin can share it, it's never
// linked from the site, and it's hidden from search engines.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Your Brand Directions | Elevate Marketing Co.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
};

export default async function BrandBoardPage({ params }) {
  const { token } = await params;
  const id = boardIdFrom(token);
  if (!id) notFound();
  const [{ board, choice }, answers] = await Promise.all([readBoard(id), readAnswers(id)]);
  if (!board?.shared) notFound();
  return <BrandBoard token={token} name={answers.name || ""} board={board} choice={choice} />;
}
