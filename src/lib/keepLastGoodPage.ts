import { PHASE_PRODUCTION_BUILD } from "next/constants";

/**
 * Call when the data of a statically cached page could not be loaded.
 *
 * On the live site this rethrows: Next.js then keeps serving the last good page
 * and tries again on a later visit. During a build there is no earlier page, so
 * it returns and the page shows its "unavailable" state instead of failing the
 * deployment.
 */
export function keepLastGoodPage(error: unknown): void {
  if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error;
}
