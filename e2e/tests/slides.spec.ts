import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { createDrawing, deleteDrawing } from "./helpers/api";

const base = {
  angle: 0,
  strokeColor: "#1e1e1e",
  backgroundColor: "transparent",
  fillStyle: "solid",
  strokeWidth: 2,
  strokeStyle: "solid",
  roughness: 1,
  opacity: 100,
  groupIds: [],
  frameId: null,
  roundness: null,
  boundElements: null,
  seed: 1,
  version: 2,
  versionNonce: 2,
  isDeleted: false,
  updated: 1792713600000,
  link: null,
  locked: false,
};
const frame = (id: string, x: number, index: string) => ({
  ...base,
  id,
  type: "frame",
  name: id,
  x,
  y: 0,
  width: 640,
  height: 360,
  index,
});
const note = {
  ...base,
  id: "note",
  type: "stickynote",
  frameId: "One",
  x: 100,
  y: 50,
  width: 250,
  height: 250,
  baseHeight: 250,
  created: 1792713600000,
  backgroundColor: "#ffec99",
  index: "a0",
  boundElements: [{ id: "label", type: "text" }],
};
const label = {
  ...base,
  id: "label",
  type: "text",
  frameId: "One",
  x: 110,
  y: 150,
  width: 230,
  height: 25,
  index: "a1",
  containerId: "note",
  text: "Sticky",
  originalText: "Sticky",
  fontSize: 20,
  baseFontSize: 20,
  fontFamily: 5,
  textAlign: "center",
  verticalAlign: "middle",
  autoResize: true,
  lineHeight: 1.25,
};
const box = {
  ...base,
  id: "box",
  type: "rectangle",
  frameId: "Two",
  x: 800,
  y: 60,
  width: 200,
  height: 120,
  backgroundColor: "#a5d8ff",
  index: "a3",
};

test("slides with sticky notes present and export to PDF and PowerPoint", async ({
  page,
  request,
}) => {
  const drawing = await createDrawing(request, {
    name: `Slides_${Date.now()}`,
    elements: [
      note,
      label,
      frame("One", 0, "a2"),
      box,
      frame("Two", 700, "a4"),
    ],
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(`/editor/${drawing.id}`);
    await expect(
      page.locator("canvas.excalidraw__canvas.interactive"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Slides" }).first().click();
    const list = page.getByTestId("slides-list");
    await expect(list.locator(":scope > li")).toHaveCount(2);

    await page.getByRole("button", { name: "Present", exact: true }).click();
    const presenter = page.getByTestId("slides-presenter");
    const slide = presenter.locator(".excalidash-presenter-slide svg");
    await expect(slide).toContainText("Sticky");
    expect(await slide.innerHTML()).toContain("#ffec99");
    await page.keyboard.press("ArrowRight");
    await expect(slide).not.toContainText("Sticky");
    expect(await slide.innerHTML()).toContain("#a5d8ff");
    await page.keyboard.press("Escape");
    await expect(presenter).toBeHidden();

    for (const [item, magic] of [
      ["Export PDF", "%PDF"],
      ["Export PowerPoint", "PK"],
    ]) {
      await page.getByRole("button", { name: "Export", exact: true }).click();
      const download = page.waitForEvent("download");
      await page.getByText(item, { exact: true }).click();
      const file = fs.readFileSync(await (await download).path());
      expect(file.subarray(0, magic.length).toString()).toBe(magic);
      expect(file.length).toBeGreaterThan(5000);
      if (process.env.SLIDES_OUT)
        fs.writeFileSync(
          `${process.env.SLIDES_OUT}/deck.${magic === "PK" ? "pptx" : "pdf"}`,
          file,
        );
    }
    expect(errors).toEqual([]);
  } finally {
    await deleteDrawing(request, drawing.id);
  }
});
