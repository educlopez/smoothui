import json
import os
from pathlib import Path
import re
import signal
import statistics
import subprocess
import tempfile
import time


CASES = (
    "AI Orb Face renders eyes on the shared CSS material without WebGL",
    "an agent turn advances through its first three poses and stops",
)
BASE = ["pnpm", "exec", "playwright", "test", "--workers=1", "--retries=0", "--reporter=json"]
COMMANDS = {
    "Next.js": [
        *BASE,
        "tests/browser/portfolio-inspired-components.spec.ts",
        "--grep",
        "|".join(f"{re.escape(title)}$" for title in CASES),
    ],
    "Vite fixture": [
        *BASE,
        "--config=playwright.fixtures.config.ts",
        "tests/component-browser/ai-orb-face.spec.ts",
    ],
}


def titles_in(suites):
    for suite in suites:
        for spec in suite.get("specs", []):
            for case in spec["tests"]:
                if case["status"] != "expected" or case["expectedStatus"] != "passed":
                    raise RuntimeError(f"Unexpected result for {spec['title']}")
                yield spec["title"]
        yield from titles_in(suite.get("suites", []))


def measure(label, directory):
    report_path = directory / "report.json"
    report_path.unlink(missing_ok=True)
    env = {
        **os.environ,
        "CI": "true",
        "PLAYWRIGHT_JSON_OUTPUT_FILE": str(report_path),
    }
    started = time.monotonic()
    with (directory / "playwright.log").open("w+") as log:
        runner = subprocess.Popen(
            COMMANDS[label],
            env=env,
            stdout=log,
            stderr=subprocess.STDOUT,
            start_new_session=True,
        )
        try:
            result = runner.wait(timeout=150)
            if result != 0:
                log.seek(0)
                print(log.read()[-10_000:])
                if report_path.exists():
                    print(report_path.read_text()[-10_000:])
                raise RuntimeError(f"{label} exited with status {result}")
        finally:
            if runner.poll() is None:
                os.killpg(runner.pid, signal.SIGKILL)
                runner.wait()
    elapsed = time.monotonic() - started
    data = json.loads(report_path.read_text())
    if sorted(titles_in(data["suites"])) != sorted(CASES):
        raise RuntimeError(f"{label} did not run exactly the two shared cases")
    return elapsed


def main():
    timings = {name: [] for name in COMMANDS}
    with tempfile.TemporaryDirectory(prefix="smoothui-fixture-benchmark-") as directory:
        for order in (("Next.js", "Vite fixture"), ("Vite fixture", "Next.js"), ("Next.js", "Vite fixture")):
            for name in order:
                elapsed = measure(name, Path(directory))
                timings[name].append(elapsed)
                print(f"{name}: both cases passed in {elapsed:.2f} s", flush=True)

    next_median = statistics.median(timings["Next.js"])
    fixture_median = statistics.median(timings["Vite fixture"])
    table = [
        "### AI Orb Face Chromium benchmark",
        "",
        "Same runner and assertions, one worker, no retries. Wall times include server startup, not CI setup.",
        "",
        "| Server | Run 1 | Run 2 | Run 3 | Median |",
        "| --- | ---: | ---: | ---: | ---: |",
        *[
            f"| {name} | " + " | ".join(f"{time:.2f} s" for time in (*values, statistics.median(values))) + " |"
            for name, values in timings.items()
        ],
        "",
        f"Median difference (Next.js minus Vite): {next_median - fixture_median:.2f} s.",
        "",
    ]
    summary = "\n".join(table)
    print(summary)
    if path := os.environ.get("GITHUB_STEP_SUMMARY"):
        with Path(path).open("a") as out:
            out.write(summary)


if __name__ == "__main__":
    main()
