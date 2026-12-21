import ContactProof from "@repo/smoothui/components/contact-proof";

const samples = [
  { caption: "Tidal cove", src: "/examples/gallery-art/tidal-cove.webp" },
  {
    caption: "Dunes at dusk",
    src: "/examples/gallery-art/terracotta-dunes.webp",
  },
  {
    caption: "Emerald forest",
    src: "/examples/gallery-art/emerald-forest.webp",
  },
  {
    caption: "Glacial lagoon",
    src: "/examples/gallery-art/glacial-lagoon.webp",
  },
];

export default function ContactProofDemo() {
  return <ContactProof samples={samples} />;
}
