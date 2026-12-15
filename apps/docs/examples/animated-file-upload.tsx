"use client";

import AnimatedFileUpload from "@repo/smoothui/components/animated-file-upload";
import { useState } from "react";

export default function AnimatedFileUploadDemo() {
  const [count, setCount] = useState(0);

  return (
    <div className="grid w-full max-w-sm gap-2">
      <AnimatedFileUpload
        accept="image/*,.pdf"
        maxSize={10 * 1024 * 1024}
        onFilesSelected={(files) => setCount(files.length)}
      />
      <p className="sr-only" role="status">
        {count === 1 ? "1 file selected" : `${count} files selected`}
      </p>
    </div>
  );
}
