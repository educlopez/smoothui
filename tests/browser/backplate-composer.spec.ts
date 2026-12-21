import { expect, test } from "@playwright/test";

test("the app label disappears before the project comes out of the same backplate", async ({
  page,
}) => {
  await page.goto("/preview/backplate-composer");
  const apps = page.getByRole("button", { name: "Connect apps" });
  const tray = page.locator("[data-composer-tray]");
  const body = page.locator("[data-composer-body]");
  const startingBody = await body.boundingBox();
  const startingTray = await tray.boundingBox();
  expect(startingBody).not.toBeNull();
  expect(startingTray).not.toBeNull();

  const handle = await page
    .locator("[data-composer-apps]")
    .evaluateHandle((button) => ({
      sampled: new Promise<Array<{ apps: number; project: number; y: number }>>(
        (resolve, reject) => {
          button.addEventListener(
            "click",
            async () => {
              try {
                const project = document.querySelector<HTMLElement>(
                  "[data-composer-project]",
                );
                const composer = document.querySelector<HTMLElement>(
                  "[data-composer-body]",
                );
                if (!(project && composer)) {
                  throw new Error("Missing composer or project label");
                }
                const result: { apps: number; project: number; y: number }[] =
                  [];
                const start = performance.now();
                while (performance.now() - start < 580) {
                  await new Promise(requestAnimationFrame);
                  result.push({
                    apps: Number(getComputedStyle(button).opacity),
                    project: Number(getComputedStyle(project).opacity),
                    y: composer.getBoundingClientRect().y,
                  });
                }
                resolve(result);
              } catch (error) {
                reject(error);
              }
            },
            { once: true },
          );
        },
      ),
    }));

  await apps.press("Enter");
  await expect(
    page.getByRole("button", { name: "Select a project" }),
  ).toBeFocused();
  const states = await handle.evaluate((holder) => holder.sampled);
  await handle.dispose();
  const leaving = states.findIndex(
    (sample) => sample.apps > 0.1 && sample.apps < 0.9 && sample.project < 0.02,
  );
  const arriving = states.findIndex(
    (sample) =>
      sample.project > 0.1 && sample.project < 0.9 && sample.apps < 0.02,
  );
  expect(leaving).toBeGreaterThanOrEqual(0);
  expect(arriving).toBeGreaterThan(leaving);
  expect(states[arriving]?.y ?? 0).toBeGreaterThan(states[leaving]?.y ?? 0);
  expect((await body.boundingBox())?.y).toBeCloseTo(
    (startingBody?.y ?? 0) + 32,
    0,
  );
  expect((await tray.boundingBox())?.y).toBeCloseTo(startingTray?.y ?? 0, 0);
});

test("approval becomes a warning in the same slot and can be reversed", async ({
  page,
}) => {
  await page.goto("/preview/backplate-composer");
  const approval = page.getByRole("button", { name: "Request approval" });
  const position = await approval.boundingBox();
  await approval.click();
  const warning = approval.getByText("Unrestricted access");
  await expect(warning).toHaveCSS("opacity", "1");
  await expect(warning).toHaveCSS("filter", "blur(0px)");
  expect((await approval.boundingBox())?.x).toBeCloseTo(position?.x ?? 0, 0);
  await approval.press("Space");
  await expect(approval.getByText("Request approval")).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(warning).toHaveCount(0);
  await expect(approval).toBeFocused();
});
