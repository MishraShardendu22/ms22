interface SaveStatusProps {
  waiting: number;
  stuck: boolean;
  retry: () => void;
  notice: string;
  setNotice: (text: string) => void;
}

const answers = (count: number) =>
  count === 1 ? "1 answer" : `${count} answers`;

/** Says when an answer is not on the server yet, and what the owner should know about it. */
export default function SaveStatus({
  waiting,
  stuck,
  retry,
  notice,
  setNotice,
}: SaveStatusProps) {
  const trouble = stuck && waiting > 0;
  return (
    <div className="pointer-events-none fixed inset-x-4 top-16 z-50 mx-auto flex max-w-md flex-col items-center gap-2">
      {waiting > 0 && !stuck && (
        <p
          role="status"
          className="rounded-full border border-border-strong bg-bg-300 px-3 py-1 text-xs"
        >
          Saving {answers(waiting)}…
        </p>
      )}
      {(trouble || notice) && (
        <div
          role="alert"
          className="pointer-events-auto flex w-full items-center gap-3 rounded-lg border border-error bg-bg-300 p-3 text-sm shadow-lg"
        >
          <span className="min-w-0 flex-1 break-words">
            {trouble
              ? `${answers(waiting)} not saved yet. They are kept on this device.`
              : notice}
          </span>
          <button
            type="button"
            onClick={() => (trouble ? retry() : setNotice(""))}
            className="h-11 shrink-0 px-3 font-semibold text-accent"
          >
            {trouble ? "Save again" : "Close"}
          </button>
        </div>
      )}
    </div>
  );
}
