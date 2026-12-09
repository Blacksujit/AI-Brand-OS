"""Turns a LinkedIn export's Rich_Media.csv into eval posts, and applies your hand labels.

  python -I eval/linkedin_posts.py import   -> eval/private/posts.json (unlabelled) + eval/private/to_label.md
  python -I eval/linkedin_posts.py apply    -> reads eval/private/labels.txt, marks posts reviewed

Everything stays in eval/private/, which git ignores: it holds your own text from the export.
labels.txt, one line per post:   p01 | generic | phrase to strike ; another phrase
                                 p02 | specific |
"""
import csv, io, json, re, sys
from pathlib import Path

PRIVATE = Path(__file__).parent / "private"
MIN_CHARS, MAX_MANGLED = 200, 0.03
LABELS = {"generic", "mixed", "specific"}


def load_posts() -> list[dict]:
    rows = list(csv.reader(io.StringIO((PRIVATE / "Rich_Media.csv").read_text("utf-8"))))[1:]
    seen, posts = set(), []
    for when, text, _ in rows:
        text = text.strip().replace("\r\n", "\n")
        # The export replaced fancy characters with "?": skip posts too damaged to judge fairly.
        if len(text) < MIN_CHARS or text in seen or text.count("?") / len(text) >= MAX_MANGLED:
            continue
        seen.add(text)
        date = re.search(r"on (.+?) at", when)
        posts.append({"id": f"p{len(posts) + 1:02d}", "source": "founder", "date": date.group(1) if date else "",
                      "reviewed": False, "label": None, "struck": [], "text": text})
    return posts


def do_import() -> None:
    posts = load_posts()
    (PRIVATE / "posts.json").write_text(json.dumps(posts, ensure_ascii=False, indent=2), "utf-8")
    md = ["# Label these (do not run the tool on them first)\n",
          "Write one line per post in labels.txt:  `p01 | generic | phrase to strike ; another`\n",
          "generic = could be under anyone's name. specific = details only you know. mixed = both.\n"]
    for p in posts:
        md.append(f"\n---\n## {p['id']} ({p['date']})\n\n{p['text']}\n")
    (PRIVATE / "to_label.md").write_text("\n".join(md), "utf-8")
    print(f"{len(posts)} posts -> eval/private/posts.json and to_label.md")


def do_apply() -> None:
    posts = {p["id"]: p for p in json.loads((PRIVATE / "posts.json").read_text("utf-8"))}
    done = 0
    for n, line in enumerate((PRIVATE / "labels.txt").read_text("utf-8").splitlines(), 1):
        if not line.strip():
            continue
        parts = [x.strip() for x in line.split("|")]
        pid, label = parts[0], (parts[1].lower() if len(parts) > 1 else "")
        struck = [s.strip() for s in (parts[2] if len(parts) > 2 else "").split(";") if s.strip()]
        if pid not in posts or label not in LABELS:
            sys.exit(f"labels.txt line {n}: need `id | generic|mixed|specific | phrases`")
        missing = [s for s in struck if s not in posts[pid]["text"]]
        if missing:
            sys.exit(f"labels.txt line {n}: not found verbatim in {pid}: {missing}")
        posts[pid].update(label=label, struck=struck, reviewed=True)
        done += 1
    (PRIVATE / "posts.json").write_text(json.dumps(list(posts.values()), ensure_ascii=False, indent=2), "utf-8")
    print(f"{done} of {len(posts)} posts reviewed")


if __name__ == "__main__":
    {"import": do_import, "apply": do_apply}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: sys.exit(__doc__))()
