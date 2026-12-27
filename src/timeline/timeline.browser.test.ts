import { within } from "@testing-library/dom";
import { expect, test } from "vitest";
import { mount } from "../test/browser.ts";
import basic from "./fixtures/basic.rx";

type App = ReturnType<typeof mount>;
const articles = (app: App) => within(app.getByRole("feed", { name: "Updates" })).getAllByRole("article");

test("a list of events that says which one is current and stays out of the tab order", () => {
  const app = mount(basic);
  const events = within(app.getByRole("list", { name: "Order" })).getAllByRole("listitem");
  expect(events.map((event) => event.getAttribute("aria-current"))).toEqual([null, "step", null]);
  expect(events[0].hasAttribute("data-complete")).toBe(true);
  expect(events[1].hasAttribute("data-current")).toBe(true);
  expect(events[2].hasAttribute("data-upcoming")).toBe(true);
  expect(events.some((event) => event.hasAttribute("tabindex"))).toBe(false);
  expect(app.getByText("Nov 3").getAttribute("datetime")).toBe("2026-11-03");
});

test("a feed of articles, each named, described and numbered", async () => {
  const app = mount(basic);
  const [ada] = articles(app);
  expect(ada).toBe(app.getByRole("article", { name: "Ada" }));
  expect(
    ada
      .getAttribute("aria-describedby")!
      .split(" ")
      .map((id) => document.getElementById(id)!.localName),
  ).toEqual(["time", "div"]);
  const places = () =>
    articles(app).map((item) => `${item.getAttribute("aria-posinset")}/${item.getAttribute("aria-setsize")}`);
  expect(places()).toEqual(["1/2", "2/2"]);
  await app.user.click(app.getByText("Load"));
  await expect.poll(places).toEqual(["1/3", "2/3", "3/3"]);
});

test("Page Down and Page Up move between the articles, from inside one too", async () => {
  const app = mount(basic);
  const [ada, grace] = articles(app);
  ada.focus();
  await app.user.keyboard("{PageDown}");
  expect(document.activeElement).toBe(grace);
  await app.user.keyboard("{PageDown}");
  expect(document.activeElement).toBe(grace);
  app.getByText("Reply to Grace").focus();
  await app.user.keyboard("{PageUp}");
  expect(document.activeElement).toBe(ada);
});

test("a busy feed says so", async () => {
  const app = mount(basic);
  const feed = app.getByRole("feed");
  expect(feed.hasAttribute("aria-busy")).toBe(false);
  await app.user.click(app.getByText("Busy"));
  expect(feed.getAttribute("aria-busy")).toBe("true");
});
