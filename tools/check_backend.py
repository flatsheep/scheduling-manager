"""Run every backend suite in a checked subprocess; optionally combine coverage."""

import argparse
import multiprocessing
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def test_ids(suite: unittest.TestSuite):
    for test in suite:
        if isinstance(test, unittest.TestSuite):
            yield from test_ids(test)
        else:
            yield test.id()


def run_selection(selection):
    """Same runner and cleanup as CI, in a fresh, single-use fork."""
    import run_suite
    sys.argv = [run_suite.__file__, *selection]
    if not run_suite.main():
        raise SystemExit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--coverage", action="store_true")
    parser.add_argument("--fork", action="store_true", help="Linux supplemental matrix: reuse imports only")
    args = parser.parse_args()
    if args.fork:
        if args.coverage or sys.platform != 'linux':
            parser.error('Use the normal CI runner for coverage and non-Linux hosts')
        sys.path.insert(0, str(ROOT / 'tests'))
        # Preload imports only. No event loop, HA instance, services or executor
        # may be running in the parent. The cold I/O audit always uses exec.
        __import__('test_lifecycle')
    suites = sorted((ROOT / "tests").glob("test_*.py"))
    if not suites:
        raise SystemExit("No backend suites found")
    with tempfile.TemporaryDirectory(prefix="hsm-check-") as temporary:
        env = {**os.environ, "COVERAGE_FILE": str(Path(temporary) / "coverage")}
        for suite in suites:
            print(f"Checking {suite.name}", flush=True)
            selections = [["--pattern", suite.name]]
            if suite.name in ("test_lifecycle.py", "test_standards.py", "test_domain_migration.py"):
                loaded = unittest.defaultTestLoader.discover(str(ROOT / "tests"), pattern=suite.name)
                selections = [["--test", identifier] for identifier in test_ids(loaded)]
                del loaded
            for selection in selections:
                if args.fork and suite.name != 'test_async_safety.py':
                    if threading.active_count() != 1:
                        raise RuntimeError('Unsafe threaded fork parent')
                    child = multiprocessing.get_context('fork').Process(target=run_selection, args=(selection,))
                    child.start()
                    child.join()
                    if child.exitcode != 0:
                        raise SystemExit(f'{selection}: child exit {child.exitcode}')
                    child.close()
                    continue
                command = [sys.executable]
                # The cold-cache test launches its own fresh interpreter; its
                # parent imports no integration code and has no coverage data.
                if args.coverage and suite.name != "test_async_safety.py":
                    command += ["-m", "coverage", "run", "--parallel-mode"]
                command += ["tools/run_suite.py", *selection]
                subprocess.run(command, cwd=ROOT, env=env, check=True)
        if args.coverage:
            for command in ("combine", "report"):
                subprocess.run([sys.executable, "-m", "coverage", command], cwd=ROOT, env=env, check=True)
    print(f"All {len(suites)} backend suites passed", flush=True)


if __name__ == "__main__":
    main()
