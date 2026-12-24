import { Bookmark, Heart, MessageCircle } from "lucide-react";
import { type ComponentProps, type CSSProperties, useState } from "react";
import ReactMarkdown from "react-markdown";
import { mediaURL } from "@/lib/reviewClient";
import { type Article, parseArticle } from "@/lib/reviewPosts";
import type { ReviewMedia, ReviewPost } from "@/types/review";
import { Avatar, MediaItem, OWNER } from "./PostParts";

const markdown: ComponentProps<typeof ReactMarkdown>["components"] = {
  h1: (props) => (
    <h3 className="font-sans! mb-2 mt-7 text-xl! font-bold!">
      {props.children}
    </h3>
  ),
  h2: (props) => (
    <h3 className="font-sans! mb-2 mt-7 text-xl! font-bold!">
      {props.children}
    </h3>
  ),
  h3: (props) => (
    <h4 className="font-sans! mb-2 mt-5 text-base! font-bold!">
      {props.children}
    </h4>
  ),
  p: (props) => <p className="my-3">{props.children}</p>,
  ul: (props) => (
    <ul className="my-3 list-disc space-y-1.5 pl-5">{props.children}</ul>
  ),
  ol: (props) => (
    <ol className="my-3 list-decimal space-y-1.5 pl-5">{props.children}</ol>
  ),
  pre: (props) => (
    <pre className="my-4 overflow-x-auto rounded-md border border-border bg-bg-000 p-3 text-xs leading-relaxed [&_code]:bg-transparent [&_code]:p-0">
      {props.children}
    </pre>
  ),
  code: (props) => (
    <code className="rounded bg-bg-000 px-1 py-0.5 font-mono text-[0.85em]">
      {props.children}
    </code>
  ),
  a: (props) => (
    <a
      href={props.href}
      target="_blank"
      rel="noreferrer"
      className="text-accent underline underline-offset-2"
    >
      {props.children}
    </a>
  ),
  // The article points at /media/<hash>; the file itself lives on the API.
  img: (props) => (
    // biome-ignore lint/performance/noImgElement: a draft has a private address that the image optimizer must not cache
    <img
      src={
        typeof props.src === "string" && props.src.startsWith("/media/")
          ? mediaURL(props.src.slice(7))
          : props.src
      }
      alt={props.alt ?? ""}
      loading="lazy"
      className="my-5 w-full rounded-md"
    />
  ),
};

const SITES = ["Your blog", "dev.to", "Hashnode", "Medium"] as const;
type Site = (typeof SITES)[number];

/** The colours of each site. The article text below uses these names, so it follows by itself. */
const COLOURS: Record<Site, CSSProperties> = {
  "Your blog": {},
  "dev.to": colours(
    "#171717",
    "#ffffff",
    "#f5f5f5",
    "#e5e5e5",
    "#525252",
    "#3b49df",
  ),
  Hashnode: colours(
    "#0f172a",
    "#ffffff",
    "#f1f5f9",
    "#e2e8f0",
    "#64748b",
    "#2563eb",
  ),
  Medium: colours(
    "#242424",
    "#ffffff",
    "#f2f2f2",
    "#e5e5e5",
    "#6b6b6b",
    "#242424",
  ),
};

function colours(
  ink: string,
  page: string,
  box: string,
  line: string,
  muted: string,
  link: string,
) {
  return {
    color: ink,
    "--ink": ink,
    "--bg-100": page,
    "--bg-000": box,
    "--border": line,
    "--ink-muted": muted,
    "--accent": link,
  } as CSSProperties;
}

interface HeadProps {
  article: Article;
  title: string;
  cover?: ReviewMedia;
}

function Cover({ cover }: { cover?: ReviewMedia }) {
  return cover ? <MediaItem media={cover} className="h-auto w-full" /> : null;
}

function Tags({ tags, className }: { tags: string[]; className: string }) {
  if (!tags.length) return null;
  return (
    <p className={`mt-3 flex flex-wrap gap-2 ${className}`}>
      {tags.map((tag) => (
        <span key={tag}>{tag}</span>
      ))}
    </p>
  );
}

function BlogHead({ article, title, cover }: HeadProps) {
  return (
    <>
      <Cover cover={cover} />
      <div className="px-5 pt-4">
        <h2 className="font-sans! text-2xl! font-bold! leading-tight">
          {title}
        </h2>
        {article.subtitle && (
          <p className="mt-2 text-ink-muted">{article.subtitle}</p>
        )}
        <Tags
          tags={article.tags.map((tag) => `#${tag}`)}
          className="text-xs text-accent"
        />
      </div>
    </>
  );
}

/** dev.to shows the cover first, no subtitle, and at most four tags. */
function DevToHead({ article, title, cover }: HeadProps) {
  return (
    <>
      <Cover cover={cover} />
      <div className="px-5 pt-5">
        <p className="flex items-center gap-2.5 leading-tight">
          <Avatar className="h-10 w-10" />
          <span>
            <span className="block text-sm font-bold">{OWNER.name}</span>
            <span className="text-xs text-ink-muted">Posted today</span>
          </span>
        </p>
        <h2 className="font-sans! mt-4 text-[1.75rem]! font-extrabold! leading-tight">
          {title}
        </h2>
        <Tags
          tags={article.tags.slice(0, 4).map((tag) => `#${tag.toLowerCase()}`)}
          className="text-sm text-ink-muted"
        />
      </div>
    </>
  );
}

function HashnodeHead({ article, title, cover }: HeadProps) {
  return (
    <>
      <div className="px-5 pb-5 pt-7 text-center">
        <h2 className="font-sans! text-[1.75rem]! font-extrabold! leading-tight">
          {title}
        </h2>
        {article.subtitle && (
          <p className="mt-3 text-lg leading-snug text-ink-muted">
            {article.subtitle}
          </p>
        )}
        <p className="mt-4 flex items-center justify-center gap-2.5 text-sm">
          <Avatar className="h-9 w-9" />
          <span className="font-semibold">{OWNER.name}</span>
          <span className="text-ink-muted">· Today</span>
        </p>
      </div>
      <Cover cover={cover} />
    </>
  );
}

function MediumHead({ article, title, cover }: HeadProps) {
  return (
    <>
      <div className="px-5 pb-5 pt-7">
        <h2 className="font-sans! text-[1.9rem]! font-bold! leading-tight">
          {title}
        </h2>
        {article.subtitle && (
          <p className="mt-2 text-lg leading-snug text-ink-muted">
            {article.subtitle}
          </p>
        )}
        <p className="mt-5 flex items-center gap-3 text-sm">
          <Avatar className="h-9 w-9" />
          <span>{OWNER.name}</span>
          <span className="text-ink-muted">· Just now</span>
        </p>
        <div
          className="mt-5 flex items-center gap-6 border-y border-border py-2.5 text-ink-muted"
          aria-hidden="true"
        >
          <Heart className="h-5 w-5" />
          <MessageCircle className="h-5 w-5" />
          <Bookmark className="ml-auto h-5 w-5" />
        </div>
      </div>
      <Cover cover={cover} />
    </>
  );
}

const HEADS = {
  "Your blog": BlogHead,
  "dev.to": DevToHead,
  Hashnode: HashnodeHead,
  Medium: MediumHead,
};

interface ArticlePreviewProps {
  post: ReviewPost;
  /** Shows the whole text at once. */
  expanded?: boolean;
}

/** One article, as it looks on the blog and on each site that gets a copy. */
export default function ArticlePreview({
  post,
  expanded,
}: ArticlePreviewProps) {
  const [open, setOpen] = useState(!!expanded);
  const [site, setSite] = useState<Site>("Your blog");
  const article = parseArticle(post.article ?? post.parts.join("\n\n"));
  const [cover, ...rest] = post.media;
  const loose = rest.filter((media) => !article.body.includes(media.hash));
  const Head = HEADS[site];
  return (
    <div>
      <fieldset className="mb-2 flex flex-wrap gap-1.5">
        <legend className="mb-1.5 text-xs text-ink-muted">
          See the same article on each site
        </legend>
        {SITES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={site === name}
            onClick={() => setSite(name)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              site === name
                ? "border-accent bg-accent-subtle text-accent"
                : "border-border text-ink-secondary"
            }`}
          >
            {name}
          </button>
        ))}
      </fieldset>
      <article
        style={COLOURS[site]}
        className="overflow-hidden rounded-lg border border-border bg-bg-100 text-[15px] leading-relaxed"
      >
        <Head
          article={article}
          title={article.title || post.title}
          cover={cover}
        />
        <div className="px-5 pb-5">
          <div
            className={`relative mt-3 ${open ? "" : "max-h-80 overflow-hidden"} ${
              site === "Medium"
                ? "[&_li]:font-[Georgia,serif] [&_li]:text-[17px] [&_p]:font-[Georgia,serif]! [&_p]:text-[17px]"
                : ""
            }`}
          >
            <ReactMarkdown components={markdown}>{article.body}</ReactMarkdown>
            {loose.map((media) => (
              <MediaItem
                key={media.hash}
                media={media}
                className="my-5 h-auto w-full rounded-md"
              />
            ))}
            {!open && (
              <div className="absolute inset-x-0 bottom-0 flex h-32 items-end justify-center bg-gradient-to-t from-bg-100 to-transparent">
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="rounded-full border border-border bg-bg-000 px-4 py-2 text-sm font-semibold text-accent"
                >
                  Read the whole article
                </button>
              </div>
            )}
          </div>
          {site === "Medium" && open && (
            <Tags
              tags={article.tags.slice(0, 5)}
              className="text-sm [&>span]:rounded-full [&>span]:bg-bg-000 [&>span]:px-3 [&>span]:py-1.5"
            />
          )}
        </div>
      </article>
    </div>
  );
}
