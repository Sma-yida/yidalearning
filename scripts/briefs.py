"""Build the local and published AI digests from the same dated editions."""
import argparse
from contextlib import contextmanager
from datetime import date, timedelta
import fcntl
import json
import os
from pathlib import Path
import re
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1] / "briefs"
PENDING = ROOT / ".pending"
WEEKS = ROOT / "weeks"
LEGACY = ROOT / "x"
KINDS = ("daily", "concept", "weekly", "monthly")
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
SOURCE = re.compile(r"\[[^\]]+\]\(https?://[^)\s]+\)")


def parse_day(value: str) -> date:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("日期请使用 YYYY-MM-DD")
    return date.fromisoformat(value)


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, mode="w", encoding="utf-8", delete=False) as temp:
        try:
            json.dump(data, temp, ensure_ascii=False, indent=2)
            temp.write("\n")
            temp.close()
            os.replace(temp.name, path)
        finally:
            Path(temp.name).unlink(missing_ok=True)


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


@contextmanager
def edit_drafts():
    """Keep a correction from racing the cleanup of a published draft."""
    PENDING.mkdir(parents=True, exist_ok=True)
    with (PENDING / ".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def validate(issue: dict) -> None:
    if not isinstance(issue, dict) or set(issue) != {"date", "kind", "items"}:
        raise ValueError("每期只含 date、kind 和 items")
    day = parse_day(issue["date"])
    kind = issue["kind"]
    if not isinstance(kind, str) or kind not in KINDS:
        raise ValueError("未知简报类型")
    if kind == "monthly":
        if (day + timedelta(days=1)).month == day.month:
            raise ValueError("月度精选使用该月最后一天的日期")
    elif (kind == "weekly") != (day.weekday() == 6):
        raise ValueError("周日只生成周报，周一至周六生成日报或概念")
    items = issue["items"]
    if not isinstance(items, list) or not items or (kind == "concept" and len(items) != 1):
        raise ValueError("简报必须有内容，概念日只讲一项")
    seen = set()
    for item in items:
        if not isinstance(item, dict) or set(item) - {"id", "title", "summary", "detail", "label", "related"}:
            raise ValueError("简报条目字段不正确")
        key = item.get("id")
        if not isinstance(key, str) or not SLUG.fullmatch(key) or key in seen:
            raise ValueError(f"事件 ID 缺失、重复或不符合英文短横线格式：{key}")
        seen.add(key)
        for field in ("title", "summary", "detail"):
            if not isinstance(item.get(field), str) or not item[field].strip():
                raise ValueError(f"{key} 缺少 {field}")
        if not isinstance(item.get("label", ""), str) or not SOURCE.search(item["detail"]):
            raise ValueError(f"{key} 请检查标签并附上可核对的 Markdown 来源链接")
        related = item.get("related", [])
        if not isinstance(related, list) or any(not isinstance(k, str) or not SLUG.fullmatch(k) for k in related):
            raise ValueError(f"{key} 的 related 需要事件 ID 数组")


def day_slot(issue: dict) -> str:
    return "daily" if issue["kind"] == "concept" else issue["kind"]


def draft_path(issue: dict) -> Path:
    return PENDING / f"{issue['date']}-{day_slot(issue)}.json"


def legacy_issue(path: Path, guide: dict) -> dict:
    day = path.stem
    markdown = path.read_text(encoding="utf-8")
    entries = re.findall(r"^\d+\. +\*\*(.+?)\*\*\s*(.*?)(?=^\d+\. +\*\*|\Z)", markdown, re.M | re.S)
    keys = guide.get("events", {}).get(day, [])
    picks = guide.get("picks", {}).get(day, [])
    items = []
    for index, (title, detail) in enumerate(entries):
        key = keys[index] if index < len(keys) else f"issue-{day}-{index + 1}"
        headline = re.sub(r"^(有更新|持续关注)｜", "", title).rstrip("。")
        summary = SOURCE.sub("", detail).replace("**", "").strip(" \n·")
        item = {"id": key, "title": headline, "detail": detail.strip(),
                "summary": re.split(r"(?<=[。！？])", summary)[0]}
        if title.startswith("持续关注｜") or key in guide.get("repeats", {}).get(day, []):
            item["repeat"] = True
        if index + 1 in picks:
            item["pick"] = picks.index(index + 1) + 1
        items.append(item)
    return {"kind": "daily", "date": day, "items": items, "legacy": True}


def week_dates(sunday: date) -> list[str]:
    if sunday.weekday() != 6:
        raise ValueError("请使用本周周日的日期")
    return [(sunday - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]


def published() -> list[dict]:
    issues = []
    for path in sorted(WEEKS.glob("????-??-??.json")):
        days = week_dates(parse_day(path.stem))
        bundle = read_json(path)
        slots = set()
        for issue in bundle:
            validate(issue)
            if issue["date"] not in days:
                raise ValueError(f"{path.name} 里有跨周稿件")
            key = (issue["date"], day_slot(issue))
            if key in slots:
                raise ValueError(f"{path.name} 里有重复期号")
            slots.add(key)
            issues.append(issue)
        if (path.stem, "weekly") not in slots:
            raise ValueError(f"{path.name} 里缺少周报")
    return issues


def editions_by_date(local: bool) -> dict:
    editions = {(i["date"], day_slot(i)): i for i in published()}
    if local:
        for path in PENDING.glob("????-??-??-*.json"):
            issue = read_json(path)
            validate(issue)
            if path != draft_path(issue):
                raise ValueError(f"待发布文件与期号不一致：{path.name}")
            editions[(issue["date"], day_slot(issue))] = issue
    return editions


def archive(local: bool) -> list[dict]:
    editions = editions_by_date(local)
    through = max((day for day, kind in editions if kind == "weekly"), default="")
    guide = read_json(ROOT / "legacy.json")
    for path in sorted(LEGACY.glob("????-??-??.md")):
        if path.is_symlink() or not path.is_file() or (not local and path.stem > through):
            continue
        parse_day(path.stem)
        legacy = legacy_issue(path, guide)
        key = (path.stem, "daily")
        # A curated replacement still leaves the original issue and all its stories accessible.
        if key in editions:
            selected = editions[key]["items"]
            ids = {item["id"] for item in selected}
            extras = [item for item in legacy["items"] if item["id"] not in ids]
            for item in extras:
                item.pop("pick", None)
            legacy["items"] = [dict(item, pick=i+1) for i, item in enumerate(selected)] + extras
        editions[key] = legacy
    return sorted(editions.values(), key=lambda i: (i["date"], i["kind"] == "weekly"), reverse=True)


def prepare(sunday: date) -> None:
    """One atomic release per calendar week, including a month end when applicable."""
    days = week_dates(sunday)
    bundle = [i for (day, _), i in sorted(editions_by_date(True).items()) if day in days]
    if not any(i["kind"] == "weekly" for i in bundle):
        raise ValueError("先保存本期周报")
    for day in days:
        if (parse_day(day) + timedelta(days=1)).month != parse_day(day).month:
            if not any(i["kind"] == "monthly" and i["date"] == day for i in bundle):
                raise ValueError(f"本周跨月，请先保存 {day} 月度精华")
    file = WEEKS / f"{sunday}.json"
    write_json(file, bundle)
    print(file.relative_to(ROOT.parent))
    for day in days:
        old = LEGACY / f"{day}.md"
        if old.is_file():
            print(old.relative_to(ROOT.parent))


def finish(sunday: date, live: list[dict]) -> None:
    """Check the actual public content before retiring drafts and claiming one reminder."""
    days = week_dates(sunday)
    file = WEEKS / f"{sunday}.json"
    if not isinstance(live, list) or not all(isinstance(i, dict) for i in live):
        raise ValueError("需要线上 data/briefs.json")
    expected = [i for i in archive(False) if i["date"] in days]
    if not expected or [i for i in live if i.get("date") in days] != expected:
        raise ValueError("线上内容尚未匹配本周稿件，保留待发稿")
    for issue in read_json(file):
        path = draft_path(issue)
        if path.exists() and read_json(path) == issue:
            path.unlink()
    receipts = ROOT / ".receipts"
    receipts.mkdir(exist_ok=True)
    try:
        (receipts / str(sunday)).touch(exist_ok=False)
    except FileExistsError:
        print("already-notified")
    else:
        print(f"notify https://sma-yida.github.io/yidalearning/#feed/daily/weekly/{sunday}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("save", help="从标准输入保存本机简报 JSON")
    export = commands.add_parser("export", help="读取已发布的简报，--local 包括本机待发稿")
    export.add_argument("--local", action="store_true")
    for command in ("prepare", "finish"):
        commands.add_parser(command).add_argument("sunday", type=parse_day)
    args = parser.parse_args()
    try:
        if args.action == "save":
            issue = json.load(sys.stdin)
            validate(issue)
            with edit_drafts():
                write_json(draft_path(issue), issue)
            print(draft_path(issue))
        elif args.action == "export":
            print(json.dumps(archive(args.local), ensure_ascii=False))
        elif args.action == "prepare":
            with edit_drafts():
                prepare(args.sunday)
        else:
            live = json.load(sys.stdin)
            with edit_drafts():
                finish(args.sunday, live)
    except (OSError, ValueError) as exc:
        parser.exit(1, str(exc) + "\n")


if __name__ == "__main__":
    main()
