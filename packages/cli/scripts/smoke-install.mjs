// Runs an installed smoothui-cli against a local registry and checks that the
// component and its npm dependency both reach a clean project.
// Usage: node smoke-install.mjs <directory where the CLI is installed>
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const TIMEOUT_MS = 90_000;
const item = {
  // The range has a ^, which cmd.exe drops when it is not quoted.
  dependencies: ["clsx@^2.1.0"],
  files: [
    {
      content: 'export { clsx } from "clsx";\n',
      path: "smoothui/smoke-item/index.tsx",
      type: "registry:ui",
    },
  ],
  name: "smoke-item",
  type: "registry:ui",
};
const routes = {
  "/r/registry.json": { items: [item], name: "smoke" },
  "/r/smoke-item.json": item,
};

const [installDirectory] = process.argv.slice(2);
assert.ok(installDirectory, "Pass the directory where the CLI is installed");
const entry = resolve(
  installDirectory,
  "node_modules/smoothui-cli/dist/index.js",
);

const project = mkdtempSync(join(tmpdir(), "smoothui-smoke-"));
mkdirSync(join(project, "components"));
writeFileSync(
  join(project, "package.json"),
  JSON.stringify({ name: "smoke-project", private: true }),
);

const server = createServer((request, response) => {
  const body = routes[request.url];
  response.writeHead(body ? 200 : 404, { "content-type": "application/json" });
  response.end(JSON.stringify(body ?? {}));
});
await new Promise((done) => {
  server.listen(0, "127.0.0.1", done);
});

try {
  const status = await new Promise((done, fail) => {
    const cli = spawn(process.execPath, [entry, "add", "smoke-item", "--yes"], {
      cwd: project,
      env: {
        ...process.env,
        SMOOTHUI_REGISTRY_URL: `http://127.0.0.1:${server.address().port}`,
      },
      stdio: ["ignore", "inherit", "inherit"],
      timeout: TIMEOUT_MS,
    });
    cli.on("error", fail);
    cli.on("close", done);
  });

  assert.equal(status, 0, "The CLI did not finish the install");
  assert.ok(
    existsSync(join(project, "components/smoothui/smoke-item/index.tsx")),
    "The component was not written",
  );
  assert.ok(
    existsSync(join(project, "node_modules/clsx/package.json")),
    "The dependency was not installed",
  );
  const { dependencies } = JSON.parse(
    readFileSync(join(project, "package.json"), "utf8"),
  );
  assert.ok(dependencies?.clsx, "The dependency was not saved");
  // npm saves a caret by itself, so only the installed version shows a lost ^:
  // the range resolves to a newer release than its lower bound.
  const { version } = JSON.parse(
    readFileSync(join(project, "node_modules/clsx/package.json"), "utf8"),
  );
  assert.notEqual(version, "2.1.0", "The ^ in the version range was lost");
} finally {
  server.close();
  rmSync(project, { force: true, maxRetries: 3, recursive: true });
}
