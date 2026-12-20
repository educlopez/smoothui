import { writeFileSync } from "node:fs";
import { relative } from "node:path";
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";

interface FileTiming {
  durationMs: number;
  retries: number;
  runs: number;
}

export default class PlaywrightTimings implements Reporter {
  private readonly files = new Map<string, FileTiming>();

  onTestEnd(test: TestCase, result: TestResult) {
    if (result.status === "skipped" || result.status === "interrupted") {
      return;
    }
    const path = relative(process.cwd(), test.location.file);
    const prior = this.files.get(path) ?? {
      durationMs: 0,
      retries: 0,
      runs: 0,
    };
    this.files.set(path, {
      durationMs: prior.durationMs + result.duration,
      retries: prior.retries + Number(result.retry > 0),
      runs: prior.runs + 1,
    });
  }

  onEnd() {
    try {
      writeFileSync(
        "chromium-timings.json",
        `${JSON.stringify(Object.fromEntries(this.files), null, 2)}\n`,
      );
    } catch {
      process.stderr.write("Unable to record Chromium timing data.\n");
    }
  }
}
