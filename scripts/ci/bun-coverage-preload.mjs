import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { file, plugin, write } from "bun";
import { afterAll } from "bun:test";

const directory = process.env.SMOOTHUI_COVERAGE_DIRECTORY;
const testableSource = /\.tsx?$/;
const sources = JSON.parse(await file(join(directory, "sources.json")).text());

plugin({
  name: "SmoothUI Istanbul coverage",
  setup(build) {
    build.onLoad({ filter: testableSource }, async ({ path }) => {
      const source = sources[path];
      if (!source) {
        return;
      }
      return {
        contents: await file(join(directory, source)).text(),
        loader: path.endsWith(".tsx") ? "tsx" : "ts",
      };
    });
  },
});

afterAll(async () => {
  const coverage = globalThis.__coverage__;
  if (!coverage) {
    return;
  }
  // Workers have separate globals. Use one receipt per hook invocation.
  await write(
    join(directory, `worker-${randomUUID()}.json`),
    JSON.stringify(coverage),
  );
});
