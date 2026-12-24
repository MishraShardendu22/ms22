import { Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { ReviewError, signIn } from "@/lib/reviewClient";

const FIELDS = [
  ["email", "Email", "email", "username"],
  ["password", "Password", "password", "current-password"],
  ["admin", "Admin password", "password", "off"],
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
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-bg-100 p-6"
      >
        <div>
          <Lock className="h-6 w-6 text-accent" aria-hidden="true" />
          <h1 className="font-sans! mt-3 text-2xl font-semibold! tracking-normal!">
            Review
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {again
              ? "You are signed out. Your answers are kept."
              : "This page is private. Use your admin login."}
          </p>
        </div>
        {FIELDS.map(([name, label, type, autoComplete]) => (
          <label key={name} className="block text-sm font-medium">
            {label}
            <input
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              className="mt-1.5 h-12 w-full rounded-md border border-border-strong bg-bg-000 px-3 text-base outline-none focus:border-accent"
            />
          </label>
        ))}
        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-lg bg-accent font-bold text-ink-inverse hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "Signing in. This can take a minute" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
