import json
import shutil
from pathlib import Path

from astrolabe_api.config import Settings
from astrolabe_api.loader import load_topology
from astrolabe_api.schemas import TopologySnapshot


def export_artifacts(repo_root: Path) -> tuple[Path, Path, int]:
    """Validate topology + docs and export sanitized JSON snapshot + schema for the frontend."""
    cfg = Settings(repo_root=repo_root)
    snapshot = load_topology(cfg.topology_file, cfg.docs_dir)

    schema_path = repo_root / "topology" / "topology.schema.json"
    schema_path.write_text(
        json.dumps(TopologySnapshot.model_json_schema(), indent=2) + "\n",
        encoding="utf-8",
    )

    public_data_dir = repo_root / "frontend" / "public" / "data"
    public_data_dir.mkdir(parents=True, exist_ok=True)
    snapshot_path = public_data_dir / "topology.json"
    snapshot_path.write_text(
        snapshot.model_dump_json(indent=2) + "\n",
        encoding="utf-8",
    )

    public_docs_dir = repo_root / "frontend" / "public" / "docs"
    public_docs_dir.mkdir(parents=True, exist_ok=True)
    for existing in public_docs_dir.glob("*.md"):
        existing.unlink()

    copied_docs = 0
    for node in snapshot.nodes:
        slug = Path(node.doc_path).stem
        src = cfg.docs_dir / f"{slug}.md"
        dst = public_docs_dir / f"{slug}.md"
        shutil.copy2(src, dst)
        copied_docs += 1

    return snapshot_path, schema_path, copied_docs


def main() -> None:
    """CLI entrypoint invoked via `just validate`."""
    cfg = Settings()
    snapshot_path, schema_path, copied_docs = export_artifacts(cfg.repo_root)
    print(f"OK: schema exportado em {schema_path}")
    print(f"OK: snapshot sanitizado exportado em {snapshot_path}")
    print(f"OK: {copied_docs} arquivos docs/*.md validados e sincronizados")
