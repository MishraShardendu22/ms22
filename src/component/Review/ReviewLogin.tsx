import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Kicker } from "@/component/Section";
import { ReviewError, signIn } from "@/lib/reviewClient";

const FIELDS = [
  ["email", "Email", "email", "username", Mail],
  ["password", "Password", "password", "current-password", KeyRound],
  ["admin", "Admin password", "password", "off", ShieldCheck],
] as const;

export default function ReviewLogin({
  again,
  onSignedIn,
}: {
  /** The owner was signed in a moment ago. */
  again: boolean;
  onSignedIn: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "");
    setBusy(true);
    setError("");
    try {
      await signIn(value("email").trim(), value("password"), value("admin"));
      onSignedIn();
    } catch (problem) {
      const known = problem instanceof ReviewError && problem.status < 500;
      setError(
        (known && problem.message) ||
          "The server did not answer. Try again in a minute.",
      );
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100svh-8rem)] md:min-h-[calc(100svh-4rem)] items-center justify-center">
      {/* In a small window the card covers the swastik, so it lets it show through. */}
      <form
        onSubmit={submit}
        className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-bg-100/60 p-6 shadow-2xl sm:p-8 [@media(min-width:48rem)_and_(min-height:47rem)]:bg-bg-100"
      >
        <div>
          <Kicker className="mb-1">Content plan</Kicker>
          <h1 className="page-title m-0 text-3xl sm:text-4xl">Review</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            {again
              ? "You are signed out. Your answers are kept."
              : "This page is private. Use your admin login."}
          </p>
        </div>
        {FIELDS.map(([name, label, type, autoComplete, Icon]) => (
          <label key={name} className="block text-sm font-semibold">
            <span className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
              {label}
            </span>
            <input
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              className="mt-2.5 h-12 max-md:h-[48px] w-full rounded-xl border border-border bg-bg-100 px-4 text-base font-normal outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
        ))}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/50 bg-red-900/20 p-4 text-sm font-medium text-red-400"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent font-bold text-ink-inverse transition-all duration-300 hover:bg-accent-hover hover:shadow-[0_4px_20px_rgba(217,165,91,0.25)] disabled:cursor-not-allowed disabled:bg-border disabled:text-ink-muted disabled:shadow-none"
        >
          {busy && (
            <span
              className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
          )}
          {busy ? "Signing in. This can take a minute" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
