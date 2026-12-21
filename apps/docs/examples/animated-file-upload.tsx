"use client";

import AnimatedFileUpload from "@repo/smoothui/components/animated-file-upload";
import { useInterfaceSound } from "@repo/smoothui/components/interface-sounds";
import { useState } from "react";

export default function AnimatedFileUploadDemo() {
  const play = useInterfaceSound();
  const [count, setCount] = useState(0);

  return (
    <div className="grid w-full max-w-sm gap-2">
      <AnimatedFileUpload
        accept="image/*,.pdf"
        maxSize={10 * 1024 * 1024}
        onFilesRejected={() => play("error")}
        onFilesSelected={(files) => {
          if (files.length > count) {
            play("success");
          }
          setCount(files.length);
        }}
      />
      <p className="sr-only" role="status">
        {count === 1 ? "1 file selected" : `${count} files selected`}
      </p>
    </div>
  );
}
