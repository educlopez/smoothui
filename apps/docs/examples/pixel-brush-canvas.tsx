"use client";

import type { PixelBrushCanvasHandle } from "@repo/smoothui/components/pixel-brush-canvas";
import PixelBrushCanvas from "@repo/smoothui/components/pixel-brush-canvas";
import SmoothButton from "@repo/smoothui/components/smooth-button";
import { useRef } from "react";

export default function PixelBrushCanvasDemo() {
  const canvasRef = useRef<PixelBrushCanvasHandle>(null);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4 p-4">
      <PixelBrushCanvas
        grid
        height={16}
        pixelSize={20}
        ref={canvasRef}
        width={16}
      />
      <div className="flex gap-2">
        <SmoothButton
          variant="outline"
          onClick={() => canvasRef.current?.undo()}
          type="button"
        >
          Undo
        </SmoothButton>
        <SmoothButton
          variant="outline"
          onClick={() => canvasRef.current?.clear()}
          type="button"
        >
          Clear
        </SmoothButton>
      </div>
    </div>
  );
}
