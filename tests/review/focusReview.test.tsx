// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FocusReview from "@/component/Review/FocusReview";
import type { ReviewPost, ReviewStatus } from "@/types/review";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const post = (id: string): ReviewPost => ({
  id,
  title: `Title ${id}`,
  platform: "X",
  format: "Post",
  pillar: "Gym",
  date: "2027-01-04",
  board_status: "Drafted",
  parts: [`Text of ${id}`],
  slides: [],
  extra: [],
  media: [],
  media_state: "none",
  media_note: "",
  needs: "",
  questions: [],
  chat_yes: "",
  revision: "r1",
  status: "pending",
});

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
Element.prototype.scrollTo = () => {};

let now = 0;
vi.spyOn(performance, "now").mockImplementation(() => now);

const saved = vi.fn();
const close = vi.fn();

function Desk({ first = {} }: { first?: Partial<ReviewPost> }) {
  const [posts, setPosts] = useState([
    { ...post("one"), ...first },
    post("two"),
    post("three"),
  ]);
  return (
    <FocusReview
      posts={posts}
      onClose={close}
      waiting={0}
      onDecide={(target: ReviewPost, status: ReviewStatus, comment: string) => {
        saved(target.id, status, comment);
        setPosts((all) =>
          all.map((item) =>
            item.id === target.id ? { ...item, status } : item,
          ),
        );
      }}
    />
  );
}

const button = (name: string) => {
  const found = [...document.querySelectorAll("button")].find(
    (item) =>
      (item.getAttribute("aria-label") ?? item.textContent ?? "").trim() ===
      name,
  );
  if (!found) throw new Error(`no button called ${name}`);
  return found;
};
/** `pause` is the time since the last tap: a double tap has almost none. */
const click = (name: string, pause = 1000) => {
  now += pause;
  act(() => button(name).click());
};
const press = (key: string, target: EventTarget = window, pause = 1000) => {
  now += pause;
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
};
const see = (text: string) => expect(document.body.textContent).toContain(text);

describe("checking posts one by one", () => {
  let root: Root;
  beforeEach(() => {
    saved.mockClear();
    close.mockClear();
    const box = document.body.appendChild(document.createElement("div"));
    root = createRoot(box);
    act(() => root.render(<Desk />));
  });
  afterEach(() => {
    act(() => root.unmount());
    document.body.replaceChildren();
  });

  it("moves on after every answer and counts what was skipped", () => {
    see("Text of one");
    click("Approve");
    expect(saved).toHaveBeenLastCalledWith("one", "approved", "");

    see("Text of two");
    click("Change");
    expect(button("Send this change").disabled).toBe(true); // a change needs words
    click("Make it shorter");
    click("Send this change");
    expect(saved).toHaveBeenLastCalledWith("two", "changes", "Make it shorter");

    see("Text of three");
    click("Next post");
    see("2 checked, 1 skipped");
  });

  it("leaves the arrow keys to a video that has the focus", () => {
    const player = document.createElement("video");
    document.querySelector("dialog")?.append(player);
    press("ArrowRight", player);
    see("Text of one");
    press("ArrowRight");
    see("Text of two");
  });

  it("answers with the keyboard, but not while a note is being typed", async () => {
    press("a");
    expect(saved).toHaveBeenLastCalledWith("one", "approved", "");
    press("d");
    see("Why not?");
    press("a", document.querySelector("textarea") as HTMLTextAreaElement);
    press("a");
    expect(saved).toHaveBeenCalledTimes(1);
    click("Refuse this post");
    expect(saved).toHaveBeenLastCalledWith("two", "denied", "");

    press("ArrowLeft");
    see("Refused. It will not be posted");
    press("a"); // already answered
    expect(saved).toHaveBeenCalledTimes(2);
    click("Undo");
    expect(saved).toHaveBeenLastCalledWith("two", "pending", "");
    see("Text of two");
    // Escape reaches a modal dialog as "cancel".
    document
      .querySelector("dialog")
      ?.dispatchEvent(new Event("cancel", { cancelable: true }));
    await vi.waitFor(() => expect(close).toHaveBeenCalled());
  });

  it("takes an answer with the approval when the post asks something", () => {
    act(() =>
      root.render(
        <Desk key="asking" first={{ questions: ["Is this true?"] }} />,
      ),
    );
    press("a");
    see("Your answer to the question");
    expect(saved).not.toHaveBeenCalled();
    click("Yes");
    click("Approve this post");
    expect(saved).toHaveBeenLastCalledWith("one", "approved", "Yes");
    see("Text of two");
  });

  it("does not approve the next post with the second tap of a double tap", () => {
    click("Approve");
    click("Approve", 200);
    press("a", window, 100);
    expect(saved).toHaveBeenCalledTimes(1);
    see("Text of two");
  });

  it("closes with the Back button of the browser and keeps a half-written note", async () => {
    click("Change");
    const box = document.querySelector("textarea");
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )?.set?.call(box, "half a note");
      box?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    click("Cancel");
    click("Change");
    expect(document.querySelector("textarea")?.value).toBe("half a note");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(close).toHaveBeenCalledTimes(1);
  });
});
