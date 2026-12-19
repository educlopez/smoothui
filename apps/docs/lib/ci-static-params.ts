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

export const sampleStaticParams = <T>(
  params: T[],
  key: (entry: T) => string | string[],
  env: NodeJS.ProcessEnv = process.env
): T[] => {
  if (
    env.GITHUB_ACTIONS !== "true" ||
    env.GITHUB_EVENT_NAME !== "pull_request" ||
    env.GITHUB_BASE_REF !== "develop" ||
    env.SMOOTHUI_CI_PRERENDER !== "sample" ||
    env.VERCEL
  ) {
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
