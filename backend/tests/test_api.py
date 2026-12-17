from pathlib import Path

from fastapi.testclient import TestClient

from astrolabe_api.cli import export_artifacts
from astrolabe_api.config import Settings
from astrolabe_api.main import create_app


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def test_real_repository_topology_and_docs_are_valid() -> None:
    client = TestClient(create_app(Settings(repo_root=_repo_root(), live_probes=False)))

    health = client.get("/healthz")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    topo = client.get("/api/topology")
    assert topo.status_code == 200
    body = topo.json()
    assert body["meta"]["title"] == "ASTROLABE // DEVSECOPS & AIOPS"

    statuses = {node["status"] for node in body["nodes"]}
    assert statuses == {"healthy", "building", "error"}
    assert all("probe_url" not in node for node in body["nodes"])


def test_schema_endpoint_exposes_valid_json_schema() -> None:
    client = TestClient(create_app(Settings(repo_root=_repo_root(), live_probes=False)))

    resp = client.get("/api/schema")
    assert resp.status_code == 200
    schema = resp.json()
    assert schema["title"] == "TopologySnapshot"
    assert "nodes" in schema["properties"]
    assert "edges" in schema["properties"]


def test_doc_endpoint_reads_markdown_and_blocks_invalid_slugs() -> None:
    client = TestClient(create_app(Settings(repo_root=_repo_root(), live_probes=False)))

    ok_resp = client.get("/api/docs/vanguard-api")
    assert ok_resp.status_code == 200
    assert "# vanguard-api" in ok_resp.json()["content"]

    bad_resp = client.get("/api/docs/..secret")
    assert bad_resp.status_code == 400

    missing_resp = client.get("/api/docs/nao-existe")
    assert missing_resp.status_code == 404


def test_export_artifacts_generates_sanitized_snapshot(tmp_path: Path) -> None:
    src_root = _repo_root()
    (tmp_path / "topology").mkdir()
    (tmp_path / "docs").mkdir()
    (tmp_path / "topology" / "services.yaml").write_text(
        (src_root / "topology" / "services.yaml").read_text(encoding="utf-8"),
        encoding="utf-8",
    )
    for md in (src_root / "docs").glob("*.md"):
        (tmp_path / "docs" / md.name).write_text(md.read_text(encoding="utf-8"), encoding="utf-8")

    snapshot_path, schema_path, copied = export_artifacts(tmp_path)

    assert snapshot_path.is_file()
    assert schema_path.is_file()
    assert copied == 9
    assert "probe_url" not in snapshot_path.read_text(encoding="utf-8")
