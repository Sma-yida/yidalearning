"""Refresh the reading index in README.md using Python 3.11+."""

import re
import tomllib
from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
START = "<!-- index:start -->"
END = "<!-- index:end -->"
CARD_HEADER = re.compile(r"# ([^\r\n]+)\r?\n\s*<!--\r?\n(.*?)\r?\n-->", re.DOTALL)


@dataclass
class Card:
    path: Path
    title: str
    topic: str
    created: date
    updated: date
    reviewed: date | None
    links: list[tuple[str, str]]
    body: str

    def link(self) -> str:
        return f"[{self.title}](cards/{self.path.name})"


def read_card(path: Path) -> Card:
    return parse_card(path, path.read_text(encoding="utf-8"))


def parse_card(path: Path, source: str) -> Card:
    header = CARD_HEADER.match(source)
    if not header or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*\.md", path.name):
        raise ValueError(f"{path.name} 请核对文件名、标题和元数据格式")
    meta = tomllib.loads(header[2])
    if not isinstance(meta.get("topic"), str) or not meta["topic"].strip():
        raise ValueError(f"{path.name} 缺少主题")
    for key in ("created", "updated", "reviewed"):
        if key == "reviewed" and key not in meta:
            continue
        if type(meta.get(key)) is not date:
            raise ValueError(f"{path.name} 的 {key} 应为不加引号的 YYYY-MM-DD")
    if meta["updated"] < meta["created"] or meta.get("reviewed", meta["created"]) < meta["created"]:
        raise ValueError(f"{path.name} 的更新或复习日期早于创建日期")

    body = source[header.end():].strip()
    links = []
    section = re.search(r"^## 接着读[ \t]*\r?\n(.*?)(?=^## |\Z)", body, re.MULTILINE | re.DOTALL)
    if section:
        for line in section[1].strip().splitlines():
            if not line.strip():
                continue
            match = re.fullmatch(r"- \[[^\]]+\]\(([^)]+)\)\s+(.+)", line.strip())
            if not match:
                raise ValueError(f"{path.name} 的「接着读」需要卡片链接和关系说明")
            links.append((match[1], match[2]))
    return Card(path, header[1].strip(), meta["topic"].strip(), meta["created"],
                meta["updated"], meta.get("reviewed"), links, body)


def render(cards: list[Card]) -> str:
    by_name = {card.path.name: card for card in cards}
    topics = defaultdict(list)
    relations = []
    for card in cards:
        topics[card.topic].append(card)
        for name, reason in card.links:
            if name not in by_name:
                raise ValueError(f"{card.path.name} 引用了不存在的卡片 {name}")
            relations.append(f"- {card.link()} → {by_name[name].link()}　{reason}")

    recent = sorted(cards, key=lambda c: c.updated, reverse=True)
    fresh = [c for c in recent if c.reviewed is None]
    reviewed = sorted((c for c in cards if c.reviewed is not None), key=lambda c: c.reviewed)
    lines = [
        f"**{len(cards)} 张知识卡 · {len(topics)} 个主题 · {len(relations)} 条阅读关联**",
        "", "## 按主题读",
    ]
    for topic, group in sorted(topics.items()):
        lines += ["", f"### {topic}（{len(group)}）", ""]
        lines.extend(f"- {c.link()}" for c in group)
    if not cards:
        lines += ["", "第一张知识卡会出现在这里。"]

    if relations:
        lines += ["", "## 串起来读", "", *relations]
    if recent:
        lines += ["", "## 最近更新", ""]
        lines.extend(f"- {c.updated}　{c.link()}" for c in recent[:5])
    lines += ["", "## 温故知新", ""]
    if fresh:
        lines += [f"**初次自测**　{len(fresh)} 张待复习，先列出最近更新的五张以内。", ""]
        lines.extend(f"- {c.link()}" for c in fresh[:5])
    if reviewed:
        lines += ["", "**再次回顾**　上次复习较早的排在前面，最多五张。", ""]
        lines.extend(f"- {c.reviewed} 复习过　{c.link()}" for c in reviewed[:5])
    if not cards:
        lines.append("有了知识卡，就可以从这里开始自测。")
    return "\n".join(lines)


def render_readme(cards: list[Card], original: str) -> str:
    before, start, rest = original.partition(START)
    _, end, after = rest.partition(END)
    if not start or not end or original.count(START) != 1 or original.count(END) != 1:
        raise ValueError("README.md 需要一对有序的 index 标记")
    return f"{before}{START}\n\n{render(cards)}\n\n{END}{after}"


def main() -> None:
    cards = [read_card(path) for path in sorted((ROOT / "cards").glob("*.md"))]
    readme = ROOT / "README.md"
    original = readme.read_text(encoding="utf-8")
    result = render_readme(cards, original)
    if result != original:
        readme.write_text(result, encoding="utf-8")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error))
