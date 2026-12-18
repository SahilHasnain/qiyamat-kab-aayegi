#!/usr/bin/env python3
"""Export SQLite brand books into the shared Qiyamat topic content model."""

import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

BRANDS = {
    "addawlatul-makkiyyah": {
        "db": "addawatul-makkiyyah-mobile.db",
        "edition_label": "name",
        "edition_language": "name",
        "edition_order": "sort_order",
        "section_order": "sort_order",
    },
    "ikhteyarate-mustafa": {
        "db": "ikhteyarate-mustafa-mobile.db",
        "edition_label": "display_title",
        "edition_language": "language",
        "edition_order": "edition_id",
        "section_order": "ordinal",
    },
}


def export_brand(brand_id: str, config: dict[str, str]) -> None:
    db_path = ROOT / "brands" / brand_id / "assets" / "db" / config["db"]
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row

    book = connection.execute(
        "SELECT slug, title, author FROM book ORDER BY book_id LIMIT 1"
    ).fetchone()
    if book is None:
        raise RuntimeError(f"{brand_id}: book row not found")

    editions = connection.execute(
        f"SELECT * FROM editions ORDER BY {config['edition_order']}"
    ).fetchall()
    languages = []
    for edition in editions:
        language = edition[config["edition_language"]]
        if language and language not in languages:
            languages.append(language)

    topics = []
    topic_id = 0
    for edition in editions:
        edition_label = edition[config["edition_label"]]
        sections = connection.execute(
            f"SELECT * FROM sections WHERE edition_id = ? ORDER BY {config['section_order']}",
            (edition["edition_id"],),
        ).fetchall()
        for section in sections:
            text = section["content"]
            if not isinstance(text, str) or not text.strip():
                continue
            topic_id += 1
            prefix = f"{edition_label} — " if len(editions) > 1 else ""
            title = section["title"].strip() or f"Section {section[config['section_order']]}"
            topics.append(
                {
                    "id": topic_id,
                    "title": f"{prefix}{title}",
                    "sourceSectionNos": [section["section_id"]],
                    "text": text,
                }
            )

    payload = {
        "meta": {
            "id": 1,
            "slug": book["slug"],
            "title": book["title"],
            "author": book["author"] or "",
            "language": " + ".join(languages) if languages else "Roman Urdu",
            "sourceFile": "",
        },
        "topics": topics,
    }

    output = ROOT / "brands" / brand_id / "content" / "book.ts"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        "export const bookData = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + " as const;\n",
        encoding="utf-8",
    )
    marker_count = sum(topic["text"].count("ﷺ") for topic in topics)
    print(f"{brand_id}: {len(topics)} topics, {marker_count} U+FDFA markers -> {output.relative_to(ROOT)}")
    connection.close()


def main() -> None:
    for brand_id, config in BRANDS.items():
        export_brand(brand_id, config)


if __name__ == "__main__":
    main()
