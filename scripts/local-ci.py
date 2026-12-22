"""Run only reviewed source checks with act; never execute publication jobs."""
import hashlib
import os
import shlex
from pathlib import Path
import subprocess as sp
import tempfile
import yaml


def output(*args):
    return sp.check_output(args, text=True).strip()


root = Path.cwd()
source = Path(".github/workflows/overlay.yml").read_bytes()
if hashlib.sha256(source).hexdigest() != "51d062f586afad5efe05b6a4c49f3863d0ab83056a09d5b0c5b52a4d348c6ff5":
    raise SystemExit("Workflow changed: review the local mapping before running host commands")
if output("git", "status", "--porcelain"):
    raise SystemExit("Review and commit changes before host execution")
job = yaml.safe_load(source)["jobs"]["patch-verify"]
os.umask(0o077)
Path(".work").mkdir(exist_ok=True)
area = Path(tempfile.mkdtemp(dir=root / ".work", prefix="act-"))
checkout = area / "source"
sp.run(["git", "clone", "-q", "--local", "--no-hardlinks", str(root), str(checkout)], check=True)
if output("git", "-C", checkout, "rev-parse", "HEAD") != output("git", "rev-parse", "HEAD"):
    raise SystemExit("Checkout mismatch")
print("Scope: patch-verify only; no release or upload.", area, flush=True)
steps = []
for step in job["steps"]:
    if "uses" in step:
        if step["uses"] not in ['actions/checkout@v5']:
            raise SystemExit("Unreviewed action: " + step["uses"])
        continue
    work = checkout / step.pop("working-directory", ".")
    step["run"] = (f"export GITHUB_WORKSPACE={shlex.quote(str(checkout))}\n"
                   f"cd {shlex.quote(str(work))}\n" + step["run"])
    steps.append(step)
job["steps"] = steps
job["runs-on"] = "local-host"
workflow = area / "local.yml"
if os.environ.get("KESTRA_UPSTREAM_REPO"):
    steps[-1]["env"] = {"KESTRA_UPSTREAM_REPO": os.environ["KESTRA_UPSTREAM_REPO"]}
steps[-1].setdefault("env", {})["WORK"] = str(area / "upstream")
workflow.write_text(yaml.safe_dump({"name": "local", "on": "push", "jobs": {"patch-verify": job}}, sort_keys=False))
sp.run(["act", "push", "-W", workflow, "-P", "local-host=-self-hosted", "--no-cache-server",
        "--secret-file", os.devnull, "--env-file", os.devnull, "--var-file", os.devnull, "--rm"],
       cwd=checkout, check=True, env={k: os.environ[k] for k in ("HOME", "LANG", "PATH") if k in os.environ})
