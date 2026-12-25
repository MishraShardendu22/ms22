import {
  BarChart2,
  Bookmark,
  Globe,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Share,
  ThumbsUp,
} from "lucide-react";
import { useState } from "react";
import type { ReviewPost } from "@/types/review";
import ArticlePreview from "./ArticlePreview";
import { Avatar, Carousel, MediaItem, OWNER, RichText } from "./PostParts";

interface PreviewProps {
  post: ReviewPost;
  /** Shows the whole text at once, the way it looks after "more". */
  expanded?: boolean;
}

function InstagramPreview({ post, expanded }: PreviewProps) {
  const [open, setOpen] = useState(!!expanded);
  const caption = post.parts.join("\n\n");
  const cut = !open && caption.length > 125;
  return (
    <article className="overflow-hidden rounded-lg border border-neutral-800 bg-black text-sm text-neutral-100">
      <header className="flex items-center gap-3 px-3 py-2.5">
        <span className="rounded-full bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]">
          <Avatar className="h-8 w-8 border-2 border-black" />
        </span>
        <span className="font-semibold">{OWNER.instagram}</span>
        <MoreHorizontal className="ml-auto h-5 w-5" aria-hidden="true" />
      </header>
      <Carousel post={post} />
      <div className="flex items-center gap-4 px-3 pt-3" aria-hidden="true">
        <Heart className="h-6 w-6" />
        <MessageCircle className="h-6 w-6 -scale-x-100" />
        <Send className="h-6 w-6" />
        <Bookmark className="ml-auto h-6 w-6" />
      </div>
      <p className="px-3 pb-4 pt-2 leading-[1.4]">
        <span className="mr-1.5 font-semibold">{OWNER.instagram}</span>
        <RichText
          text={cut ? `${caption.slice(0, 125).trimEnd()}…` : caption}
          linkClass="text-[#a5c7ff]"
          tagsOnly
        />
        {cut && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="ml-1 inline min-h-0! p-0! text-[length:inherit]! text-neutral-400"
          >
            more
          </button>
        )}
      </p>
    </article>
  );
}

/** The first line of a YouTube post is the title, the rest is the description. */
function YouTubePreview({ post, expanded }: PreviewProps) {
  const [open, setOpen] = useState(!!expanded);
  const [title, ...rest] = post.parts.join("\n\n").split("\n");
  const description = rest.join("\n").trim();
  const cut = !open && description.length > 160;
  return (
    <article className="overflow-hidden rounded-lg border border-neutral-800 bg-[#0f0f0f] text-sm text-[#f1f1f1]">
      <Carousel post={post} />
      <div className="px-4 pb-4 pt-3">
        {/* Copies made before 25 Dec 2026 are cut in clips. */}
        {post.format !== "Short" && post.media.length > 1 && (
          <p className="pb-2 text-xs text-neutral-400">
            The video is cut into {post.media.length} parts here. On YouTube it
            is one video.
          </p>
        )}
        <h3 className="font-sans! text-lg! font-semibold leading-snug">
          {title || post.title}
        </h3>
        <p className="mt-2 flex items-center gap-2">
          <Avatar className="h-8 w-8" />
          <span className="font-medium">{OWNER.name}</span>
        </p>
        {description && (
          <p className="mt-3 rounded-lg bg-white/10 px-3 py-2.5 leading-[1.45]">
            <RichText
              text={
                cut ? `${description.slice(0, 160).trimEnd()}…` : description
              }
              linkClass="text-[#3ea6ff]"
            />
            {cut && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="ml-1 inline min-h-0! p-0! text-[length:inherit]! font-semibold"
              >
                more
              </button>
            )}
          </p>
        )}
      </div>
    </article>
  );
}

function XPreview({ post }: PreviewProps) {
  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-800 bg-black px-4 pb-1 pt-3 text-[15px] leading-[1.35] text-[#e7e9ea]">
      {post.parts.map((text, index) => {
        const last = index === post.parts.length - 1;
        const pictures = post.media.filter(
          (media) => (media.part ?? 0) === index,
        );
        return (
          <div key={text} className="flex gap-3">
            <div className="flex flex-col items-center">
              <Avatar className="h-10 w-10" />
              {!last && <span className="my-1 w-0.5 flex-1 bg-neutral-700" />}
            </div>
            <div className="min-w-0 flex-1 pb-3">
              <p className="flex flex-wrap gap-x-1.5">
                <span className="font-bold">{OWNER.name}</span>
                <span className="text-neutral-500">{OWNER.x} · now</span>
              </p>
              <RichText text={text} linkClass="text-[#1d9bf0]" />
              {pictures.length > 0 && (
                <div
                  className={`mt-3 grid gap-0.5 overflow-hidden rounded-2xl border border-neutral-800 ${pictures.length > 1 ? "grid-cols-2" : ""}`}
                >
                  {pictures.slice(0, 4).map((media) => (
                    <MediaItem
                      key={media.hash}
                      media={media}
                      className="h-auto w-full"
                    />
                  ))}
                </div>
              )}
              <div
                className="mt-3 flex max-w-sm justify-between text-neutral-500"
                aria-hidden="true"
              >
                <MessageCircle className="h-[18px] w-[18px]" />
                <Repeat2 className="h-[18px] w-[18px]" />
                <Heart className="h-[18px] w-[18px]" />
                <BarChart2 className="h-[18px] w-[18px]" />
                <Share className="h-[18px] w-[18px]" />
              </div>
            </div>
          </div>
        );
      })}
    </article>
  );
}

function LinkedInPreview({ post, expanded }: PreviewProps) {
  const [open, setOpen] = useState(!!expanded);
  const text = post.parts.join("\n\n");
  const cut = !open && text.length > 210;
  return (
    <article className="overflow-hidden rounded-lg border border-neutral-300 bg-white text-sm text-[#1f1f1f]">
      <header className="flex items-center gap-2.5 px-4 pb-2 pt-3">
        <Avatar className="h-12 w-12" />
        <div className="leading-tight">
          <p className="font-semibold">{OWNER.name}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-neutral-500">
            Now · <Globe className="h-3 w-3" aria-hidden="true" />
          </p>
        </div>
        <MoreHorizontal
          className="ml-auto h-5 w-5 text-neutral-500"
          aria-hidden="true"
        />
      </header>
      <p className="px-4 pb-3 leading-[1.45]">
        <RichText
          text={cut ? text.slice(0, 210).trimEnd() : text}
          linkClass="font-semibold text-[#0a66c2]"
        />
        {cut && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline min-h-0! p-0! text-[length:inherit]! text-neutral-500"
          >
            … more
          </button>
        )}
      </p>
      {post.media.map((media) => (
        <MediaItem key={media.hash} media={media} className="h-auto w-full" />
      ))}
      <footer
        className="flex justify-around border-t border-neutral-200 py-2.5 text-xs font-semibold text-neutral-600"
        aria-hidden="true"
      >
        <span className="flex items-center gap-1.5">
          <ThumbsUp className="h-4 w-4" /> Like
        </span>
        <span className="flex items-center gap-1.5">
          <MessageCircle className="h-4 w-4" /> Comment
        </span>
        <span className="flex items-center gap-1.5">
          <Repeat2 className="h-4 w-4" /> Repost
        </span>
        <span className="flex items-center gap-1.5">
          <Send className="h-4 w-4" /> Send
        </span>
      </footer>
    </article>
  );
}

const PREVIEWS = {
  Instagram: InstagramPreview,
  YouTube: YouTubePreview,
  X: XPreview,
  LinkedIn: LinkedInPreview,
  Blog: ArticlePreview,
};

export default function PostPreview(props: PreviewProps) {
  const Preview = PREVIEWS[props.post.platform] ?? LinkedInPreview;
  return <Preview {...props} />;
}
