const screens = {
  catalogue: {
    alt: "SmoothUI Animated Tags documentation and interactive preview",
    dark: "/examples/product-captures/catalogue-dark.webp",
    light: "/examples/product-captures/catalogue-light.webp",
  },
  dashboard: {
    alt: "SmoothUI dashboard with revenue and customer metrics",
    dark: "/examples/product-captures/dashboard-dark.webp",
    light: "/examples/product-captures/dashboard-light.webp",
  },
};

interface ProductPreviewProps {
  alt?: string;
  screen: keyof typeof screens;
  src?: string;
}

// Follow the enclosing theme, including manual switches that differ from the OS.
export function ProductPreview({ alt, screen, src }: ProductPreviewProps) {
  const preview = screens[screen];
  const description = alt ?? preview.alt;
  const properties = {
    draggable: false,
    height: 920,
    width: 1440,
  };
  if (src) {
    return (
      <img
        {...properties}
        alt={description}
        className="block h-auto w-full"
        src={src}
      />
    );
  }
  return (
    <>
      <img
        {...properties}
        alt={description}
        className="block h-auto w-full dark:hidden"
        src={preview.light}
      />
      <img
        {...properties}
        alt={description}
        className="hidden h-auto w-full dark:block"
        src={preview.dark}
      />
    </>
  );
}
