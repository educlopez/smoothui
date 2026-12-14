import FolderCascade from "@repo/smoothui/components/folder-cascade";
import Image from "next/image";

const folder = {
  children: [
    { files: ["Notes.pdf"], name: "Archive" },
    {
      children: [
        { files: ["Summary.pdf"], name: "2025" },
        {
          children: [
            { files: ["Spring.pdf"], name: "Briefs" },
            { files: ["October.pdf", "November.pdf"], name: "Invoices" },
            { files: ["Review.pdf"], name: "Notes" },
          ],
          name: "2026",
        },
      ],
      name: "Studio",
    },
    { files: ["Checklist.pdf"], name: "Shared" },
  ],
  name: "Projects",
};
export default function FolderCascadeDemo() {
  return (
    <FolderCascade
      file="December.pdf"
      folder={folder}
      wallpaper={
        <Image
          alt=""
          fill
          sizes="640px"
          src="/examples/gallery-art/alpine-dawn.webp"
          unoptimized
        />
      }
    />
  );
}
