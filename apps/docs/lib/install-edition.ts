const SDK_REACT = /^@ui-sdk\/react(?:@|$)/;

export const requiresUiSdkInstaller = (
  dependencies: readonly string[] | undefined,
): boolean => dependencies?.some((dep) => SDK_REACT.test(dep)) ?? false;
