"""Export Yida 手记 or serve its private, loopback-only learning workspace."""

import argparse
import json
import os
import re
import stat
import sys
import tempfile
import threading
from datetime import date, datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlsplit
from zoneinfo import ZoneInfo

from briefs import archive
from refresh import CARD_HEADER, ROOT, Card, parse_card, read_card, render_readme


WEBSITE = ROOT / "website"
X_DIGESTS = ROOT / "briefs" / "x"


def digest_date(value: str) -> str:
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValueError("请使用 YYYY-MM-DD 格式的简报日期")
    return date.fromisoformat(value).isoformat()


def save_digest(day: str, markdown: str) -> None:
    target = X_DIGESTS / (digest_date(day) + ".md")
    if not markdown.strip():
        raise ValueError("简报正文为空")
    X_DIGESTS.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=X_DIGESTS, mode="w", encoding="utf-8", delete=False) as tmp:
        try:
            tmp.write(markdown.rstrip() + "\n")
            tmp.close()
            os.replace(tmp.name, target)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def digest_edition(requested: str | None) -> dict:
    dates = sorted((entry.stem for entry in X_DIGESTS.glob("????-??-??.md")
                    if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", entry.stem)
                    and not entry.is_symlink() and entry.is_file()), reverse=True)
    day = digest_date(requested) if requested else next(iter(dates), None)
    issue = None
    if day in dates:
        issue = {"date": day, "markdown": (X_DIGESTS / (day + ".md")).read_text(encoding="utf-8")}
    return {"dates": dates, "issue": issue}


CARD_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
MARKDOWN_LINK = re.compile(r"(?<!!)\[([^\]\r\n]+)\]\(([^)\r\n]+)\)([ \t]*·[ \t]*)?")
DETAILS = re.compile(
    r"<details(?:\s+[^>]*)?>\s*<summary>(.*?)</summary>\s*(.*?)\s*</details>",
    re.DOTALL,
)
TIME_RANGE = re.compile(r"^(\d{2}:\d{2})[–—-](\d{2}:\d{2})\s+(.+)$")
REVIEW_DATE = re.compile(r"^([ \t]*reviewed[ \t]*=[ \t]*)\d{4}-\d{2}-\d{2}", re.MULTILINE)
REVIEW_LOCK = threading.Lock()


def chapters(body: str) -> list[tuple[str, str]]:
    """Split on level two headings while preserving Markdown code blocks."""
    sections = []
    title = ""
    lines = []
    fence = ""
    for line in body.splitlines():
        marker = re.match(r"^ {0,3}(\x60{3,}|~{3,})(.*)$", line)
        if marker:
            if not fence:
                fence = marker[1]
            elif marker[1].startswith(fence) and not marker[2].strip():
                fence = ""
        if not fence and line.startswith("## "):
            sections.append((title, "\n".join(lines).strip()))
            title, lines = line[3:].strip(), []
        else:
            lines.append(line)
    sections.append((title, "\n".join(lines).strip()))
    return sections


def transcript_path(name: str) -> Path | None:
    path = ROOT / name
    if Path(name).name == name and name.endswith(".lrc") and path.is_file() and not path.is_symlink():
        return path
    return None


def filter_markdown(markdown: str, allowed: set[str], private: bool) -> str:
    """Give card links website URLs and project attachments local-only URLs."""
    def replace(match: re.Match[str]) -> str:
        label, target, separator = match.groups()
        separator = separator or ""
        if target.startswith(("https://", "http://", "#")):
            return match[0]
        path, _, fragment = target.partition("#")
        if path.startswith("./"):
            path = path[2:]
        if path.endswith(".md") and path[:-3] in allowed:
            slug = path[:-3]
            href = f"/learn/?card={slug}" if private else f"/articles/{slug}/"
            anchor = f"#{fragment}" if fragment else ""
            return f"[{label}]({href}{anchor}){separator}"
        if private and path.startswith("../") and transcript_path(path[3:]):
            href = f"/api/transcripts/{quote(path[3:], safe='')}"
            return f"[{label}]({href}){separator}"
        return ""

    without_comments = re.sub(r"<!--.*?-->", "", markdown, flags=re.DOTALL)
    return MARKDOWN_LINK.sub(replace, without_comments)


def text_only(markdown: str) -> str:
    text = MARKDOWN_LINK.sub(lambda match: match[1] + (match[3] or ""), markdown)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"[*#_\x60|]", "", text)
    return " ".join(text.split())


def section_id(title: str, timestamp: re.Match[str] | None) -> str:
    if timestamp:
        return "t-" + timestamp[1].replace(":", "-")
    return re.sub(r"[^\w]+", "-", title.lower()).strip("-") or "section"


def review_content(markdown: str) -> dict | None:
    answers = list(DETAILS.finditer(markdown))
    if not answers:
        return None
    question = DETAILS.sub("", markdown).strip()
    if not question:
        return None
    return {
        "question": question,
        "answers": [{"label": item[1].strip(), "markdown": item[2].strip()} for item in answers],
    }


def article_for(card: Card, allowed: set[str], private: bool) -> dict:
    intro = ""
    sections = []
    review = None
    ids = {"introduction"}
    for title, markdown in chapters(card.body):
        if title == "接着读":
            continue
        markdown = filter_markdown(markdown, allowed, private)
        if not title:
            intro = markdown
            continue
        if title == "自测":
            review = review_content(markdown)
        timestamp = TIME_RANGE.match(title)
        base_id = section_id(title, timestamp)
        anchor = base_id
        sequence = 2
        while anchor in ids:
            anchor = f"{base_id}-{sequence}"
            sequence += 1
        ids.add(anchor)
        sections.append({
            "id": anchor,
            "title": timestamp[3] if timestamp else title,
            "time": f"{timestamp[1]}–{timestamp[2]}" if timestamp else None,
            "markdown": review["question"] if title == "自测" and review else markdown,
        })
    article = {
        "id": card.path.stem,
        "title": card.title,
        "topic": card.topic,
        "updated": card.updated.isoformat(),
        "summary": text_only(intro.split("\n\n", 1)[0]),
        "intro": intro,
        "sections": sections,
        "review": review,
        "related": [
            {"id": name[:-3], "reason": text_only(filter_markdown(reason, allowed, private))}
            for name, reason in card.links if name.endswith(".md") and name[:-3] in allowed
        ],
    }
    if private:
        article["reviewed"] = card.reviewed.isoformat() if card.reviewed else None
    return article


def load_library(mode: str) -> dict:
    config = json.loads((WEBSITE / "publication.json").read_text(encoding="utf-8"))
    paths = {
        path.stem: path for path in sorted((ROOT / "cards").glob("*.md"))
        if not path.is_symlink()
    }
    private = mode == "private"
    ids = list(paths) if private else config["preview" if mode == "preview" else "released"]
    unknown = set(ids) - paths.keys()
    if unknown:
        raise ValueError(f"发布清单包含未知卡片 {', '.join(sorted(unknown))}")
    if len(ids) != len(set(ids)):
        raise ValueError("发布清单包含重复卡片")
    allowed = set(ids)
    cards = [read_card(paths[slug]) for slug in ids]
    cards.sort(key=lambda card: card.updated, reverse=True)
    articles = [article_for(card, allowed, private) for card in cards]
    lookup = {article["id"]: article for article in articles}
    collections = []
    for collection in config["collections"]:
        steps = collection["steps"]
        if not steps or any(step["id"] not in lookup for step in steps):
            continue
        route = []
        for index, step in enumerate(steps):
            previous = lookup[steps[index - 1]["id"]] if index else None
            incoming = previous["related"] if previous else []
            reason = next((edge["reason"] for edge in incoming if edge["id"] == step["id"]), "")
            route.append({**step, "reason": reason})
        collections.append({**collection, "steps": route})
    return {"articles": articles, "collections": collections}


def replace_text(path: Path, before: str, after: str) -> None:
    """Replace atomically, checking the expected content before committing."""
    if before == after:
        return
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".yida-", delete=False) as file:
            temporary = Path(file.name)
            file.write(after.encode("utf-8"))
            os.fchmod(file.fileno(), stat.S_IMODE(path.stat().st_mode))
        if path.read_bytes() != before.encode("utf-8"):
            raise ValueError(f"{path.name} 刚被修改，请重试")
        temporary.replace(path)
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)


def complete_review(slug: str) -> str:
    if not CARD_ID.fullmatch(slug):
        raise FileNotFoundError("找不到这张知识卡")
    path = ROOT / "cards" / f"{slug}.md"
    if not path.is_file() or path.is_symlink():
        raise FileNotFoundError("找不到这张知识卡")
    with REVIEW_LOCK:
        before = path.read_bytes().decode("utf-8")
        card = parse_card(path, before)
        if not any(title == "自测" and review_content(body) for title, body in chapters(card.body)):
            raise ValueError("这张卡还没有可确认的自测题")
        today = datetime.now(ZoneInfo("Asia/Shanghai")).date()
        if today < card.created or (card.reviewed and today < card.reviewed):
            raise ValueError("本机日期早于卡片上的日期，请检查系统时间")

        header = CARD_HEADER.match(before)
        start, end = header.span(2)
        metadata = header[2]
        if card.reviewed:
            metadata = REVIEW_DATE.sub(lambda match: f"{match[1]}{today}", metadata, count=1)
        else:
            newline = "\r\n" if "\r\n" in header[0] else "\n"
            metadata += f"{newline}reviewed = {today}"
        after = before[:start] + metadata + before[end:]
        updated = parse_card(path, after)
        if updated.reviewed != today:
            raise ValueError("请按项目模板填写 reviewed 日期")
        cards = [
            updated if candidate == path else read_card(candidate)
            for candidate in sorted(path.parent.glob("*.md")) if not candidate.is_symlink()
        ]
        readme = ROOT / "README.md"
        original_index = readme.read_bytes().decode("utf-8")
        index = render_readme(cards, original_index)
        replace_text(path, before, after)
        try:
            replace_text(readme, original_index, index)
        except (OSError, ValueError):
            replace_text(path, after, before)
            raise
    return today.isoformat()


class SiteHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEBSITE / ".preview"), **kwargs)

    def authorized_host(self) -> bool:
        port = self.server.server_port
        return self.headers.get("Host") in {f"127.0.0.1:{port}", f"localhost:{port}"}

    def json(self, status: HTTPStatus, payload: dict) -> None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def do_HEAD(self):
        if self.authorized_host():
            super().do_HEAD()
        else:
            self.send_error(HTTPStatus.FORBIDDEN)

    def do_GET(self):
        if not self.authorized_host():
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        route = urlsplit(self.path).path
        if route == "/api/briefs":
            try:
                self.json(HTTPStatus.OK, archive(local=True))
            except (ValueError, OSError):
                self.json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "暂时无法读取简报"})
        elif route == "/api/x-digests":
            try:
                day = parse_qs(urlsplit(self.path).query).get("date", [None])[0]
                self.json(HTTPStatus.OK, digest_edition(day))
            except ValueError as error:
                self.json(HTTPStatus.BAD_REQUEST, {"error": str(error)})
            except OSError:
                self.json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "暂时无法读取简报"})
        elif route == "/api/library":
            try:
                self.json(HTTPStatus.OK, load_library("private"))
            except (OSError, ValueError) as error:
                self.json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(error)})
        elif route.startswith("/api/transcripts/"):
            name = unquote(route.removeprefix("/api/transcripts/"))
            path = transcript_path(name)
            if not path:
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            data = path.read_bytes()
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()

    def do_POST(self):
        origin = f'http://{self.headers.get("Host")}'
        if not self.authorized_host() or self.headers.get("Origin") != origin:
            self.json(HTTPStatus.FORBIDDEN, {"error": "请从本机的学习页发起复习"})
            return
        if urlsplit(self.path).path != "/api/reviews":
            self.json(HTTPStatus.NOT_FOUND, {"error": "找不到复习入口"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 512 or self.headers.get_content_type() != "application/json":
                raise ValueError("复习请求格式有误")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict) or not isinstance(payload.get("id"), str):
                raise ValueError("缺少知识卡 ID")
            self.json(HTTPStatus.OK, {"reviewed": complete_review(payload["id"])})
        except FileNotFoundError as error:
            self.json(HTTPStatus.NOT_FOUND, {"error": str(error)})
        except (OSError, ValueError) as error:
            self.json(HTTPStatus.BAD_REQUEST, {"error": str(error)})


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    export = commands.add_parser("export")
    export.add_argument("mode", choices=["preview", "public"])
    digest = commands.add_parser("save-digest", help="从标准输入保存一份每日 X 热点 Markdown")
    digest.add_argument("date")
    serve = commands.add_parser("serve")
    serve.add_argument("--port", type=int, default=4321)
    args = parser.parse_args()
    if args.command == "save-digest":
        try:
            save_digest(args.date, sys.stdin.read())
        except (OSError, ValueError) as error:
            parser.exit(1, str(error) + "\n")
        return
    if args.command == "export":
        print(json.dumps(load_library(args.mode), ensure_ascii=False))
        return
    if not (WEBSITE / ".preview" / "index.html").is_file():
        raise SystemExit("请先在 website 目录运行 npm run dev 构建预览")
    with ThreadingHTTPServer(("127.0.0.1", args.port), SiteHandler) as server:
        print(f"Yida 手记  http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
