import CiteDeck from "@repo/smoothui/components/cite-deck";

const sections = [
  {
    sources: [
      {
        excerpt:
          "Compare formats for photographic content, lossless graphics and broad compatibility.",
        highlight: "AVIF and WebP support modern compression.",
        href: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types",
        publisher: "MDN",
        title: "Image file type and format guide",
      },
      {
        excerpt:
          "Plan the bytes, dimensions and candidates an image actually needs in the browser.",
        href: "https://web.dev/learn/performance/image-performance",
        publisher: "web.dev",
        title: "Image performance",
      },
    ],
    text: "For a photo essay, keep the full-colour masters and deliver lighter formats for the page.",
  },
  {
    sources: [
      {
        excerpt:
          "The text alternative depends on the purpose and context of the image.",
        href: "https://www.w3.org/WAI/tutorials/images/",
        publisher: "W3C",
        title: "Images tutorial",
      },
    ],
    text: "Give each image a descriptive alternative and choose a size suited to the layout.",
  },
];

export default function CiteDeckDemo() {
  return <CiteDeck className="translate-y-16" sections={sections} />;
}
