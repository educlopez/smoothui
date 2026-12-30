import { confirm, isCancel, select, spinner } from "@clack/prompts";
import { CATEGORIES } from "../constants.js";
import { searchMultiselect } from "../prompts/search-multiselect.js";
import type { ProjectConfig, RegistryItem } from "../types.js";
import { active, bar, done, header, success } from "../utils/colors.js";
import { detectConfig } from "../utils/detect.js";
import {
  buildInstallCommand,
  installDependencies,
  writeComponent,
} from "../utils/install.js";
import { getAvailableComponents } from "../utils/registry.js";
import {
  collectNpmDeps,
  flattenTree,
  printTree,
  resolveTree,
} from "../utils/tree.js";

interface AddOptions {
  force?: boolean;
  path?: string;
  yes?: boolean;
}

/**
 * A prompt nobody can answer ends the process with exit code 0 and nothing
 * installed, so CI jobs and agents have to fail before the first one.
 */
const assertCanRun = (componentNames: string[], yes: boolean) => {
  if (process.stdin.isTTY) {
    return;
  }
  if (componentNames.length === 0) {
    throw new Error(
      "No terminal to pick components in. Name them: add <component> --yes",
    );
  }
  if (!yes) {
    throw new Error(
      "No terminal to confirm in. Run the command again with --yes to install without asking.",
    );
  }
};

const installPackages = (
  { dependencies, devDependencies }: ReturnType<typeof collectNpmDeps>,
  packageManager: ProjectConfig["packageManager"],
) => {
  const allDeps = [...dependencies, ...devDependencies];
  if (dependencies.length > 0 || devDependencies.length > 0) {
    const loadingSpinner = spinner();
    loadingSpinner.start(`Installing ${allDeps.join(", ")}`);

    const installed = installDependencies(
      dependencies,
      devDependencies,
      packageManager,
    );

    if (installed) {
      loadingSpinner.stop(`Installed: ${allDeps.join(", ")}`);
    } else {
      loadingSpinner.stop("Failed to install dependencies");
      if (dependencies.length > 0) {
        bar(
          `Run manually: ${buildInstallCommand(dependencies, packageManager).join(" ")}`,
        );
      }
      if (devDependencies.length > 0) {
        bar(
          `Run manually: ${buildInstallCommand(devDependencies, packageManager, true).join(" ")}`,
        );
      }
      throw new Error(
        "Component files written, but dependency installation failed.",
      );
    }
  }
};

export async function add(
  componentNames: string[],
  options: AddOptions,
): Promise<void> {
  header();

  const yes = options.yes ?? false;
  assertCanRun(componentNames, yes);

  // Detect project configuration
  const config = detectConfig();

  if (options.path) {
    config.componentPath = options.path;
  }

  done(`Detected: ${config.componentPath}/ (${config.packageManager})`);
  console.log();

  // If no components specified, show interactive picker
  let selectedComponents = componentNames;

  if (selectedComponents.length === 0) {
    const availableComponents = await getAvailableComponents();

    // Build items with categories
    const items = availableComponents.map((name) => {
      let category = "Other";
      for (const [cat, components] of Object.entries(CATEGORIES)) {
        if (components.includes(name)) {
          category = cat;
          break;
        }
      }
      return { category, label: name, value: name };
    });

    const selected = await searchMultiselect({
      items,
      message: "Select components to install:",
    });

    if (!selected || selected.length === 0) {
      console.log();
      done("No components selected.");
      return;
    }

    selectedComponents = selected;
    done(`Selected: ${selectedComponents.join(", ")}`);
    console.log();
  }

  // Resolve dependency trees
  active("Resolving dependencies...");
  bar();

  const allComponents: RegistryItem[] = [];
  const seen = new Set<string>();

  for (const name of selectedComponents) {
    // Skip if already processed from a previous component's dependencies
    if (seen.has(name)) {
      continue;
    }

    try {
      const tree = await resolveTree(name);
      const flat = flattenTree(tree);

      for (const item of flat) {
        if (!seen.has(item.name)) {
          seen.add(item.name);
          allComponents.push(item);
        }
      }

      printTree(tree);
    } catch (err) {
      throw new Error(`Failed to resolve ${name}: ${(err as Error).message}`, {
        cause: err,
      });
    }
  }

  bar();

  // Collect npm dependencies
  const packages = collectNpmDeps(allComponents);

  // Confirm installation
  const totalComponents = allComponents.length;
  const totalDeps =
    packages.dependencies.length + packages.devDependencies.length;

  const confirmMessage =
    totalDeps > 0
      ? `Install ${totalComponents} component${totalComponents > 1 ? "s" : ""} + ${totalDeps} npm package${totalDeps > 1 ? "s" : ""}?`
      : `Install ${totalComponents} component${totalComponents > 1 ? "s" : ""}?`;

  const confirmed = yes || (await confirm({ message: confirmMessage }));

  if (isCancel(confirmed) || !confirmed) {
    done("Installation cancelled.");
    return;
  }

  console.log();

  // Write components
  let overwriteAll = options.force ?? false;

  for (const item of allComponents) {
    const { written, skipped } = await writeComponent(
      item,
      config,
      overwriteAll,
      async (filename) => {
        if (yes) {
          return "skip";
        }

        const action = await select({
          message: `File exists: ${filename}`,
          options: [
            { label: "Overwrite", value: "overwrite" },
            { label: "Skip", value: "skip" },
            { label: "Overwrite all", value: "all" },
          ],
        });

        if (isCancel(action)) {
          return "skip";
        }

        if (action === "all") {
          overwriteAll = true;
        }

        return action as "overwrite" | "skip" | "all";
      },
    );

    for (const file of written) {
      done(`Written: ${config.componentPath}/${file}`);
    }

    for (const file of skipped) {
      done(
        yes
          ? `Skipped: ${file} (already exists, use --force to overwrite)`
          : `Skipped: ${file}`,
      );
    }
    if (item.type === "registry:theme") {
      for (const file of [...written, ...skipped]) {
        bar(
          `Import ${config.componentPath}/${file} once in your Tailwind stylesheet.`,
        );
      }
    }
    if (item.css?.['@import "@ui-sdk/core/layer.css"']) {
      bar('Add @import "@ui-sdk/core/layer.css"; to your Tailwind stylesheet.');
    }
  }

  installPackages(packages, config.packageManager);

  console.log();
  success(
    `Done! ${totalComponents} component${totalComponents > 1 ? "s" : ""} installed.`,
  );
}
