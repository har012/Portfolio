import { test, expect } from "@playwright/test";
import sharp from "sharp";

test("stationary particle cells cover every pixel exactly once", async ({ page, hasTouch }) => {
  test.skip(!(await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"))), "Requires WebGL 2");
  // At this size some cell edges run exactly through pixel centers.
  await page.setViewportSize({ width: 1400, height: 896 });
  const gray = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 3;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#777";
    ctx.fillRect(0, 0, 2, 3);
    return canvas.toDataURL().split(",")[1];
  });
  await page.route(/\/Portrait_hrn_nobg\.[^/]+\.(avif|webp|png)$/, route =>
    route.fulfill({ contentType: "image/png", body: Buffer.from(gray, "base64") }));
  await page.goto("/");
  await page.locator("#poster").evaluate(el => (el as HTMLImageElement).decode());
  await expect(page.locator("#portrait-intro")).toHaveAttribute("data-opening", /flow|settled/, { timeout: 8000 });
  const frame = page.locator("#portrait-frame");
  const box = (await frame.boundingBox())!;
  const clip = { x: Math.ceil(box.x + 50), y: Math.ceil(box.y + 1), width: Math.floor(box.width - 52), height: 460 };
  const portraitSample = { clip, style: ".intro-foreground { visibility: hidden }" };
  const print = await page.screenshot(portraitSample);
  // Start the renderer outside the sample so these cells stay at rest.
  if (hasTouch) await page.touchscreen.tap(box.x + 5, 780);
  else await page.mouse.move(box.x + 5, 780);
  await expect(frame).toHaveAttribute("data-live", "true");
  const live = await page.screenshot(portraitSample);
  expect((await sharp(live).raw().toBuffer()).equals(await sharp(print).raw().toBuffer())).toBe(true);
});

test("portrait, reversible opening, direct flight replay and keyboard scrub", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.locator("#portrait-intro");
  await expect(intro).toHaveAttribute("open", "");
  await expect(intro.locator("#poster")).toHaveCount(1);
  await expect(page.locator("#portrait #poster")).toHaveCount(0);
  const count = page.locator("#intro-count");
  const enter = page.getByRole("button", { name: "Scroll", exact: true });
  await expect(count).toHaveText(/^\d+%$/);
  const slot = await page.locator(".intro-slot").boundingBox();
  await page.keyboard.press("PageDown");
  await expect(intro).toHaveAttribute("data-phase", "hold");
  if (info.project.name === "chromium-desktop") {
    await expect(intro).toHaveAttribute("data-opening", /characters|flow|settled/, { timeout: 8000 });
    const frame = page.locator("#portrait-frame");
    const box = (await frame.boundingBox())!;
    const x = box.x + box.width * 0.52,
      y = box.y + box.height * 0.56;
    await page.mouse.move(x, y);
    await expect(frame).toHaveAttribute("data-live", "true");
    await page.waitForTimeout(1800);
    const clip = {
      x: Math.round(x - 85),
      y: Math.round(y - 85),
      width: 170,
      height: 170,
    };
    const portraitSample = { clip, style: ".intro-foreground { visibility: hidden }" };
    const rest = await page.screenshot(portraitSample);
    await page.mouse.move(x + 15, y - 10);
    await page.waitForTimeout(100);
    expect((await page.screenshot(portraitSample)).equals(rest)).toBe(false);
    await page.waitForTimeout(1800);
    expect((await page.screenshot(portraitSample)).equals(rest)).toBe(true);
  }
  await expect(count).toHaveText("100%", { timeout: 15000 });
  await expect(enter).toBeVisible();
  await page.waitForTimeout(850);
  await expect(intro).toHaveAttribute("data-phase", "ready");
  expect(await page.locator(".intro-slot").boundingBox()).toEqual(slot);
  if (info.project.name.endsWith("touch")) {
    await intro.evaluate((el) => {
      for (const [type, y] of [
        ["touchstart", 500],
        ["touchend", 380],
      ] as const) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, {
          touches: type === "touchstart" ? [{ clientX: 100, clientY: y }] : [],
          changedTouches: [{ clientX: 100, clientY: y }],
        });
        el.dispatchEvent(event);
      }
    });
  } else if (info.project.name.startsWith("chromium")) {
    await page.mouse.wheel(0, 160);
  } else {
    await page.keyboard.press("ArrowDown");
  }
  await expect(intro).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("#name")).toBeVisible();
  await expect(page.locator(".primary")).toBeInViewport();
  await page.getByRole("button", { name: "load again? Replay the portrait" }).click();
  await expect(intro).toBeVisible();
  await expect(count).toHaveText(/^[1-9]%$/);
  await page.keyboard.press("Escape");
  await expect(intro).toBeHidden();
  await expect(
    page.getByRole("button", { name: "load again? Replay the portrait" }),
  ).toBeFocused();
  await page.evaluate(() => scrollTo(0, innerHeight * 0.24));
  await expect(page.locator("html")).toHaveClass(/motion-name/);
  await page.evaluate(() => scrollTo(0, innerHeight * 0.67));
  await page.setViewportSize(
    info.project.name.endsWith("touch")
      ? { width: 400, height: 844 }
      : { width: 1260, height: 800 },
  );
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator("#name")).toBeInViewport();
  await page.evaluate(() => scrollTo(0, innerHeight * 0.27));
  await page.locator(".primary").click();
  await expect(page).toHaveURL(/#flight$/);
  await expect(page.locator("#chapter-number")).toHaveText("03");
  await expect(page.locator("#name")).toBeInViewport();
  const replay = page.getByRole("button", { name: "Replay the flight" });
  await replay.focus();
  await page.keyboard.press("Enter");
  const slider = page.getByRole("slider");
  await expect(slider).toBeVisible();
  await slider.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#flight output")).toHaveText(/00:01/);
  await expect(page.locator("#flight").getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", /linkedin\.com\/in\//);
  await expect(page.locator("#flight").getByRole("link", { name: "Markdown" })).toHaveAttribute("href", "/projects/aquaairx.md");
  await page.goto("/projects/aquaairx/");
  await expect(page.locator("h1")).toHaveText("AquaAirX Autonomous Systems");
  const flightIsland = page.locator('astro-island[component-url*="Flight."]');
  await replay.scrollIntoViewIfNeeded();
  await expect(flightIsland).not.toHaveAttribute("ssr", "");
  await replay.click();
  await expect(slider).toBeVisible();
  await page.goBack();
  await expect(page.locator("#chapter-number")).toHaveText("03");
  await expect(flightIsland).not.toHaveAttribute("ssr", "");
  await page.goForward();
  await expect(page.locator("h1")).toHaveText("AquaAirX Autonomous Systems");
  expect(errors).toEqual([]);
});

test("public projects rotate, preview and link to their repositories", async ({ page, context, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#sentinel");
  await expect(page.locator("#chapter-number")).toHaveText("04");
  const gallery = page.locator("#sentinel");
  const cards = gallery.locator(".project-card");
  await expect(cards).toHaveCount(13);
  for (const card of await cards.all()) {
    await expect(card).toHaveAttribute("href", /^https:\/\/github\.com\/har012\/[^/]+$/);
    await expect(card).toHaveAttribute("target", "_blank");
  }
  await gallery.getByRole("button", { name: "Previous project" }).click();
  await expect(gallery.locator("output")).toHaveText("13 / 13");
  await expect(gallery.getByRole("button", { name: "Preview", exact: true })).toHaveCount(0);
  const href = await cards.last().getAttribute("href");
  await context.route(href!, route => route.fulfill({ body: "Repository" }));
  if (!hasTouch) {
    await cards.last().hover();
    const preview = gallery.locator("#project-preview");
    await expect(preview).toContainText("donation service exercise");
    await expect(preview).toHaveAttribute("href", href!);
  }
  const opened = page.waitForEvent("popup");
  if (hasTouch) await cards.last().tap();
  else await gallery.locator("#project-preview").click();
  await expect(await opened).toHaveURL(href!);
  await expect(page).toHaveURL(/#sentinel$/);
  await page.locator("#chapters-menu summary").click();
  await page.locator('#chapters-menu a[href="#contact"]').click();
  await expect(page.locator("#chapter-number")).toHaveText("06");
  await expect(page.locator('a[href^="mailto:"]')).toBeVisible();
});

test("delayed evidence and the legal merge in the project case studies", async ({ page }) => {
  await page.goto("/projects/ml-sentinel/");
  const chart = page.locator(".histogram"),
    before = await chart.innerHTML();
  const reveal = page.getByRole("button", { name: "Reveal outcomes" });
  await reveal.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".outcome")).toContainText("5 observed failures");
  expect(await chart.innerHTML()).toBe(before);
  await page.locator(".batch select").selectOption("0");
  await expect(page.locator(".outcome")).toHaveCount(0);
  await reveal.click();
  await expect(page.locator(".outcome")).toContainText("1 observed failures");
  await page.goto("/projects/react-2048/");
  const entry = page.locator(".mini");
  await entry.getByRole("button", { name: "Slide left" }).click();
  await expect(entry.locator(".tiles")).toHaveAttribute(
    "aria-label",
    "4, 4, empty, empty",
  );
  await entry.getByRole("button", { name: "Reset tiles" }).click();
  await expect(entry.locator(".tiles")).toHaveAttribute(
    "aria-label",
    "2, 2, 2, 2",
  );
});

test("static and reduced-motion access, direct URLs, reflow", async ({
  page,
  browser,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#flight");
  const pos = await page.locator("#flight output").innerText();
  await page.waitForTimeout(850);
  await expect(page.locator("#flight output")).toHaveText(pos);
  await page.getByRole("button", { name: "Replay the flight" }).click();
  await expect(page.getByRole("slider")).toBeVisible();
  await expect(page.locator("#portrait-intro")).toBeHidden();
  await expect(page.locator("#portrait-frame canvas")).toHaveCount(0);
  await expect(page.locator("#flight .work-ascii")).toBeVisible();
  await expect(page.locator("#flight .work-cells")).toBeHidden();
  await page.setViewportSize({ width: 320, height: 700 });
  // WebKit dispatches the resize before the next media-query layout pass.
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await context.newPage();
  await staticPage.goto(process.env.TEST_URL || "http://localhost:4321");
  await staticPage.getByRole("link", { name: "Explore my work" }).click();
  await expect(staticPage.locator("#flight h2")).toHaveText("AquaAirX Autonomous System");
  await expect(staticPage.locator('#flight a[href="/projects/aquaairx.md"]')).toBeVisible();
  await context.close();
  for (const path of ["/llms.txt", "/about.md", "/projects/ml-sentinel.md"]) {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toContain(
      path.endsWith(".md") ? "text/markdown" : "text/plain",
    );
    expect((await response.text()).startsWith("# ")).toBeTruthy();
  }
  expect((await request.get("/missing-case/")).status()).toBe(404);
});

test("WebGL fallback and accessible navigation", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#portrait-intro")).toBeFocused();
  await expect(page.locator("#poster")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  await page.locator(".primary").click();
  await expect(page.locator("#flight h2")).toBeInViewport();
});

test("walker articulates, reverses and plants its feet", async ({ page }) => {
  await page.goto("/#flight");
  const walker = page.locator("#walker");
  await expect(walker).toHaveAttribute("src", /idle.*\.png/);
  const poses = new Set<string>();
  // Move two rail pixels per sample across different chapter heights and viewports.
  const step = await walker.evaluate(el =>
    2 * (document.documentElement.scrollHeight - innerHeight) / el.parentElement!.clientWidth);
  for (let i = 0; i < 14; i++) {
    await page.evaluate(distance => scrollBy(0, distance), step);
    await page.waitForTimeout(50);
    const frame = await walker.getAttribute("src");
    if (frame?.includes("step-")) poses.add(frame);
  }
  expect(poses.size).toBeGreaterThan(3);
  await page.evaluate(() => scrollBy(0, -170));
  await expect(walker).toHaveAttribute("data-facing", "left");
  await expect(walker).toHaveAttribute("src", /idle.*\.png/);
  await page.waitForTimeout(160);
  await expect(walker).toHaveAttribute("src", /idle.*\.png/);
  expect(
    await walker.evaluate((el) => (el as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0);
});
