import { test, expect } from "@playwright/test";
import {
  API_URL,
  createDrawing,
  getDrawing,
  deleteDrawing,
  getCsrfHeaders,
} from "./helpers/api";
import { owner } from "../fixtures/auth";
import { openAccountMenu } from "./helpers/sidebar";

test.beforeEach(async ({ page, request }) => {
  const r = await request.post(`${API_URL}/auth/login`, {
    headers: await getCsrfHeaders(request),
    data: { email: owner.email, password: owner.password },
  });
  expect(r.status()).toBe(200);
  await page.goto("/login");
  await page.getByLabel("Email address", { exact: true }).fill(owner.email);
  await page.getByLabel("Password", { exact: true }).fill(owner.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByPlaceholder("Search drawings...")).toBeVisible();
});

const base = {
  angle: 0,
  strokeColor: "#1e1e1e",
  fillStyle: "solid",
  strokeWidth: 2,
  strokeStyle: "solid",
  roughness: 1,
  opacity: 100,
  groupIds: [],
  frameId: null,
  roundness: null,
  seed: 1,
  version: 2,
  versionNonce: 2,
  isDeleted: false,
  updated: 1792713600000,
  link: null,
  locked: false,
};
const note = {
  ...base,
  id: "note",
  type: "stickynote",
  x: 100,
  y: 100,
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
  x: 110,
  y: 200,
  width: 100,
  height: 25,
  backgroundColor: "transparent",
  index: "a1",
  boundElements: null,
  containerId: "note",
  text: "Hi",
  originalText: "Hi",
  fontSize: 20,
  baseFontSize: 20,
  fontFamily: 5,
  textAlign: "center",
  verticalAlign: "middle",
  autoResize: true,
  lineHeight: 1.25,
};

test("permanent edit link works for a visitor after the owner signs out; sticky notes survive", async ({
  page,
  request,
  browser,
}) => {
  const drawing = await createDrawing(request, {
    name: `Fork ${Date.now()}`,
    elements: [note, label],
  });
  const errors: string[] = [];
  await page.goto(`/editor/${drawing.id}`);
  await expect(
    page.locator("canvas.excalidraw__canvas.interactive"),
  ).toBeVisible();
  await page.getByRole("button", { name: /share/i }).first().click();
  const dialog = page.getByRole("dialog", { name: "Share drawing" });
  await dialog.getByLabel("Link access").click();
  await page.getByText("Anyone with the link", { exact: true }).last().click();
  await expect(dialog.getByText("Link does not expire")).toBeVisible();
  await dialog.getByLabel("Link permission").click();
  await page.getByText("Editor", { exact: true }).last().click();
  await expect
    .poll(async () => {
      const r = await (
        await request.get(`${API_URL}/drawings/${drawing.id}/sharing`)
      ).json();
      const live = r.linkShares.filter((l: any) => !l.revokedAt);
      return (
        live.length === 1 &&
        live[0].permission === "edit" &&
        live[0].expiresAt === null
      );
    })
    .toBe(true);
  await page.goto("/");
  await openAccountMenu(page);
  await page.getByRole("button", { name: "Logout", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  const visitor = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const guest = await visitor.newPage();
  guest.on("pageerror", (e) => errors.push(e.message));
  await guest.goto(`/shared/${drawing.id}`);
  const canvas = guest.locator("canvas.excalidraw__canvas.interactive");
  await expect(canvas).toBeVisible();
  await guest.waitForTimeout(1500);
  await guest.screenshot({ path: "test-results/fork-guest.png" });
  const box = (await canvas.boundingBox())!;
  await guest.getByRole("button", { name: "Rectangle", exact: true }).click();
  await guest.mouse.move(box.x + 250, box.y + 520);
  await guest.mouse.down();
  await guest.mouse.move(box.x + 380, box.y + 600, { steps: 5 });
  await guest.mouse.up();
  await expect
    .poll(
      async () =>
        (await getDrawing(request, drawing.id)).elements!.some(
          (e: any) => e.type === "rectangle",
        ),
      { timeout: 20000 },
    )
    .toBe(true);
  const saved: any[] = (await getDrawing(request, drawing.id)).elements!;
  const n = saved.find((e) => e.id === "note"),
    t = saved.find((e) => e.id === "label");
  expect(n).toMatchObject({
    type: "stickynote",
    baseHeight: 250,
    created: 1792713600000,
    isDeleted: false,
  });
  expect(t).toMatchObject({
    containerId: "note",
    text: "Hi",
    baseFontSize: 20,
  });
  await guest.waitForTimeout(3000);
  expect(errors).toEqual([]);
  await visitor.close();
  await deleteDrawing(request, drawing.id);
});

test("saved ru-RU preference shows Russian in the app and editor", async ({
  page,
  request,
}) => {
  const drawing = await createDrawing(request, {
    name: `Ru ${Date.now()}`,
    elements: [note, label],
  });
  await page.goto("/settings");
  await page.getByLabel("Language").first().click();
  await page.getByText("Русский", { exact: true }).last().click();
  await expect(page.getByText("Оформление").first()).toBeVisible();
  await page.goto(`/editor/${drawing.id}`);
  await expect(
    page.getByRole("button", { name: "Прямоугольник", exact: true }),
  ).toBeVisible();
  // The preference is saved on the shared account; later tests expect English.
  await page.goto("/settings");
  await page.getByLabel("Язык").first().click();
  await page.getByText("English", { exact: true }).last().click();
  await expect(page.getByText("Appearance").first()).toBeVisible();
  await deleteDrawing(request, drawing.id);
});
