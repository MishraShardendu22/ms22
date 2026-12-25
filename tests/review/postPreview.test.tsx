// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VideoNote } from "@/component/Review/PostParts";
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

  it("still shows an old copy that is cut in clips", () => {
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

describe("video note", () => {
  const note = (media: ReviewMedia[]) => {
    root = document.createElement("div");
    document.body.append(root);
    view = createRoot(root);
    act(() => view.render(<VideoNote post={video({ media })} />));
    return root.textContent;
  };

  it("gives the full length and says that the copy is smaller", () => {
    expect(
      note([
        {
          ...clip("a", 1920, 1080),
          seconds: 291.8,
          original: "3840 × 2160, 60 pictures per second, 1.5 GB",
        },
      ]),
    ).toBe(
      "Length 4:52. This is a smaller copy to look at, 1920 × 1080. The real file is 3840 × 2160, 60 pictures per second, 1.5 GB. Use full screen to read small text.",
    );
  });

  it("says nothing about an old copy or a picture", () => {
    expect(
      note([
        clip("a", 480, 270),
        { ...clip("b", 1, 1), kind: "image", seconds: 5 },
      ]),
    ).toBe("");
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
