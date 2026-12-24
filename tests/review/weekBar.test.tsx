// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import WeekBar from "@/component/Review/WeekBar";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const weeks = [
  { key: "a", label: "Week A", posts: [], waiting: 0 },
  { key: "b", label: "Week B", posts: [], waiting: 3 },
];

let root: HTMLElement;
let view: Root;
const pick = vi.fn();
const show = (current: string) =>
  act(() =>
    view.render(<WeekBar weeks={weeks} current={current} onPick={pick} />),
  );
const arrow = (label: string) =>
  root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);

beforeEach(() => {
  root = document.createElement("div");
  document.body.append(root);
  view = createRoot(root);
  pick.mockReset();
});
afterEach(() => {
  act(() => view.unmount());
  root.remove();
});

it("goes one week on or back, and stops at both ends", () => {
  show("a");
  expect(arrow("Week before")?.disabled).toBe(true);
  act(() => arrow("Week after")?.click());
  expect(pick).toHaveBeenLastCalledWith("b");

  show("b");
  expect(arrow("Week after")?.disabled).toBe(true);
  act(() => arrow("Week before")?.click());
  expect(pick).toHaveBeenLastCalledWith("a");
});

it("shows how many posts wait, or that a week is done", () => {
  show("a");
  expect(root.querySelector('[aria-pressed="true"]')?.textContent).toBe(
    "Week A",
  );
  expect(root.querySelector('[aria-label="all checked"]')).not.toBeNull();
  expect(root.textContent).toContain("Week B3");
});
