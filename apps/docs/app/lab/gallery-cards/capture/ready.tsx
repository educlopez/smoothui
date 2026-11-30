"use client";

import { useEffect, useState } from "react";

export function CaptureReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <span data-capture-ready="" hidden /> : null;
}
