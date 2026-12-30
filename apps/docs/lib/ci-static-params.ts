const sentinels = new Set([
  "base-nova",
  "dialog",
  "dock",
  "installation",
  "radix-nova",
  "skill",
  "theme-default",
  "tokens",
]);

const isSampledPrBuild = (env: NodeJS.ProcessEnv) =>
  env.GITHUB_ACTIONS === "true" &&
  env.GITHUB_EVENT_NAME === "pull_request" &&
  (env.GITHUB_BASE_REF === "develop" || env.GITHUB_BASE_REF === "main") &&
  env.SMOOTHUI_CI_PRERENDER === "sample" &&
  !env.VERCEL;

export const usesSeparateCiTypecheck = (env: NodeJS.ProcessEnv = process.env) =>
  env.SMOOTHUI_CI_SEPARATE_TYPECHECK === "1" && isSampledPrBuild(env);

export const sampleStaticParams = <T>(
  params: T[],
  key: (entry: T) => string | string[],
  env: NodeJS.ProcessEnv = process.env,
): T[] => {
  if (!isSampledPrBuild(env)) {
    return params;
  }

  const selected = new Set([
    ...sentinels,
    ...(env.SMOOTHUI_CI_SLUGS ?? "").split(",").filter(Boolean),
  ]);
  return params.filter((entry, index) => {
    const value = key(entry);
    return (
      index < 3 ||
      (typeof value === "string"
        ? selected.has(value)
        : value.some((part) => selected.has(part)))
    );
  });
};
