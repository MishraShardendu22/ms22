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
    // A plain background: the moving dots of the site make long texts hard to read.
    <main className="min-h-screen bg-bg-000">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Review signedIn={signedIn} />
      </div>
    </main>
  );
}
