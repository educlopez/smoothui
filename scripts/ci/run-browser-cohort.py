import collections
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile


PLAYWRIGHT = ["pnpm", "exec", "playwright", "test", "--workers=1"]


def inventory(arguments, env):
    report = json.loads(subprocess.check_output(
        [*PLAYWRIGHT, *arguments, "--list", "--reporter=json"],
        env=env,
        timeout=45,
    ))
    cases = collections.Counter()

    def collect(suite, parents=()):
        for spec in suite.get("specs", []):
            for case in spec["tests"]:
                cases[(spec["file"], parents, spec["title"], case["projectName"])] += 1
        for child in suite.get("suites", []):
            collect(child, (*parents, child["title"]))

    for suite in report["suites"]:
        collect(suite)
    return cases


def main(lane):
    if lane not in ("1/2", "2/2", "--verify-only"):
        raise ValueError(f"Unknown Chromium cohort lane: {lane}")
    cohort = json.loads(Path("tests/component-browser/cohort.json").read_text())
    env = {**os.environ, "SMOOTHUI_FIXTURE_COHORT": "1"}
    vite = ["--config=playwright.fixtures.config.ts", "--reporter=github"]
    with tempfile.TemporaryDirectory(prefix="smoothui-browser-cohort-") as directory:
        exclusions = Path(directory) / "vite-specs.txt"
        exclusions.write_text("\n".join(cohort) + "\n")
        next_e2e = ["--test-list-invert", str(exclusions)]
        all_cases = inventory([], env)
        next_cases = inventory(next_e2e, env)
        vite_cases = inventory(vite, env)
        if not (next_cases and vite_cases and not (next_cases & vite_cases)
                and next_cases + vite_cases == all_cases
                and {key[0] for key in vite_cases} == set(cohort)):
            raise RuntimeError("The split must cover the original Playwright inventory exactly once")
        print(f"Inventory verified: {next_cases.total()} Next.js + {vite_cases.total()} Vite = {all_cases.total()} cases", flush=True)
        if lane == "--verify-only":
            return
        args = next_e2e if lane == "1/2" else vite
        runner = subprocess.Popen([*PLAYWRIGHT, *args], env=env, start_new_session=True)
        try:
            return runner.wait(timeout=820)
        finally:
            if runner.poll() is None:
                os.killpg(runner.pid, signal.SIGKILL)
                runner.wait()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
