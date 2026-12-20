import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../../", import.meta.url));
const docs = join(root, "apps/docs");
const components = join(root, "packages/smoothui");
const workspaceImport = /^@repo\/smoothui\//;

const server = await createServer({
  configFile: false,
  css: { postcss: docs },
  esbuild: { jsx: "automatic" },
  publicDir: false,
  resolve: {
    alias: [
      { find: workspaceImport, replacement: `${components}/` },
      {
        find: "@repo/smoothui-utils",
        replacement: join(root, "packages/smoothui-utils"),
      },
      { find: "react", replacement: join(docs, "node_modules/react") },
      { find: "react-dom", replacement: join(docs, "node_modules/react-dom") },
    ],
  },
  root: join(root, "tests/component-browser"),
  server: {
    fs: { allow: [root] },
    host: "127.0.0.1",
    port: 4178,
    strictPort: true,
  },
});

await server.listen();
