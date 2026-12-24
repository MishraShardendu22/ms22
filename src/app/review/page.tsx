import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Review } from "@/component/Review";
import { REVIEW_COOKIE } from "@/lib/reviewSession";

export const metadata: Metadata = {
  title: "Review",
  description: "Private page. Sign in to see it.",
  robots: { index: false, follow: false },
};

/** The page itself holds no drafts: they load after the API accepts the login. */
export default async function ReviewPage() {
  const signedIn = (await cookies()).has(REVIEW_COOKIE);
  return (
    <main className="flex-1 min-h-screen bg-transparent relative">
      <div className="container mx-auto px-4 py-6 relative z-10 max-w-7xl">
        <Review signedIn={signedIn} />
      </div>
    </main>
  );
}
