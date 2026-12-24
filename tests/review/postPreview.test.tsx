// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import PostPreview from "@/component/Review/PostPreview";
import type { ReviewMedia, ReviewPost } from "@/types/review";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const clip = (hash: string, width: number, height: number): ReviewMedia => ({
  hash,
  kind: "video",
  width,
  height,
  alt: "",
});

const video = (patch: Partial<ReviewPost>): ReviewPost => ({
  id: "GP1-YT",
  title: "Card title",
  platform: "YouTube",
  format: "Long video",
  pillar: "AI workflow",
  date: "2027-01-10",
  board_status: "Drafted",
  parts: ["I raced Claude\n\nThe game is git.gp.\n0:00 Start"],
  slides: [],
  extra: [],
  media: [clip("a", 480, 270), clip("b", 480, 270)],
  media_state: "final",
  media_note: "",
  needs: "",
  questions: [],
  chat_yes: "",
  revision: "r1",
  status: "pending",
  ...patch,
});

let root: HTMLElement;
let view: Root;
const show = (post: ReviewPost) => {
  root = document.createElement("div");
  document.body.append(root);
  view = createRoot(root);
  act(() => view.render(<PostPreview post={post} expanded />));
};
afterEach(() => {
  act(() => view.unmount());
  root.remove();
});

describe("YouTube preview", () => {
  it("uses the first line as the title and the rest as the description", () => {
    show(video({}));
    expect(root.querySelector("h3")?.textContent).toBe("I raced Claude");
    expect(root.textContent).toContain("The game is git.gp.\n0:00 Start");
    expect(root.textContent).not.toContain("Card title");
  });

  it("says that a long video comes in parts", () => {
    show(video({}));
    expect(root.querySelectorAll("video")).toHaveLength(2);
    expect(root.textContent).toContain("cut into 2 parts");
  });

  it("shows a Short upright and in one piece", () => {
    show(video({ format: "Short", media: [clip("a", 540, 960)] }));
    expect(root.querySelector<HTMLElement>("[style]")?.style.aspectRatio).toBe(
      "9 / 16",
    );
    expect(root.textContent).not.toContain("parts");
  });
});

describe("article preview", () => {
  const press = (name: string) =>
    act(() =>
      [...root.querySelectorAll("button")]
        .find((button) => button.textContent === name)
        ?.click(),
    );

  it("shows the same article as each site shows it", () => {
    show(
      video({
        platform: "Blog",
        format: "Article",
        media: [],
        article:
          "TITLE: My log\nSUBTITLE: Three mistakes\nTAGS: ai, Science, c, d, e\n\nThe text.",
      }),
    );
    expect(root.textContent).toContain("Three mistakes");
    expect(root.textContent).toContain("#e");

    press("dev.to");
    expect(root.querySelector("h2")?.textContent).toBe("My log");
    expect(root.textContent).toContain("#science");
    expect(root.textContent).not.toContain("#e");
    expect(root.textContent).not.toContain("Three mistakes");

    for (const site of ["Hashnode", "Medium"]) {
      press(site);
      expect(root.textContent).toContain("Three mistakes");
      expect(root.textContent).toContain("The text.");
      expect(root.querySelector('[aria-pressed="true"]')?.textContent).toBe(
        site,
      );
    }
  });
});
