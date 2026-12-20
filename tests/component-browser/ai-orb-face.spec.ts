import { test } from "@playwright/test";
import {
  assertAgentFace,
  assertAgentTurn,
} from "../browser-contracts/ai-orb-face";

test.use({ reducedMotion: "reduce" });

test("AI Orb Face renders eyes on the shared CSS material without WebGL", async ({
  page,
}) => {
  await page.goto("/");
  await assertAgentFace(page);
});

test("an agent turn advances through its first three poses and stops", async ({
  page,
}) => {
  await page.goto("/");
  await assertAgentTurn(page);
});
