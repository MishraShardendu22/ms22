"use client";

import { useCallback, useState } from "react";
import ReviewDesk from "./ReviewDesk";
import ReviewLogin from "./ReviewLogin";

export function Review({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(signedIn);
  const [before, setBefore] = useState(false);
  // A stable function: the desk reloads its posts when it changes.
  const signedOut = useCallback(() => {
    setBefore(true);
    setOpen(false);
  }, []);
  return open ? (
    <ReviewDesk onSignedOut={signedOut} />
  ) : (
    <ReviewLogin again={before} onSignedIn={() => setOpen(true)} />
  );
}
