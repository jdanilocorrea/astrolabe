import re
from pathlib import Path

import yaml

from astrolabe_api.schemas import TopologySnapshot

DOC_SLUG_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]*$")


def load_topology(topology_file: Path, docs_dir: Path) -> TopologySnapshot:
    """Load YAML topology and guarantee every referenced docs/*.md exists safely."""
    raw_content = topology_file.read_text(encoding="utf-8")
    parsed = yaml.safe_load(raw_content)
    snapshot = TopologySnapshot.model_validate(parsed)

    resolved_docs_dir = docs_dir.resolve()
    missing_docs: list[str] = []

    for node in snapshot.nodes:
        slug = Path(node.doc_path).stem
        candidate = (resolved_docs_dir / f"{slug}.md").resolve()
        if not candidate.is_relative_to(resolved_docs_dir) or not candidate.is_file():
            missing_docs.append(node.doc_path)
            continue
        if not candidate.read_text(encoding="utf-8").strip():
            missing_docs.append(f"{node.doc_path} (empty)")

    if missing_docs:
        missing_list = ", ".join(missing_docs)
        msg = f"Missing or empty documentation files referenced in topology: {missing_list}"
        raise FileNotFoundError(msg)

    return snapshot


def read_doc_by_slug(docs_dir: Path, slug: str) -> tuple[str, str]:
    """Safely read a Markdown document from docs/ without allowing path traversal."""
    if not DOC_SLUG_PATTERN.fullmatch(slug):
        msg = f"Invalid document slug: {slug}"
        raise ValueError(msg)

    resolved_docs_dir = docs_dir.resolve()
    candidate = (resolved_docs_dir / f"{slug}.md").resolve()

    if not candidate.is_relative_to(resolved_docs_dir):
        msg = f"Document path escapes docs directory: {slug}"
        raise ValueError(msg)
    if not candidate.is_file():
        msg = f"Document not found: docs/{slug}.md"
        raise FileNotFoundError(msg)

    return f"docs/{slug}.md", candidate.read_text(encoding="utf-8")
