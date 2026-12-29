import asyncio
from pathlib import Path

import httpx
from fastapi import FastAPI

from astrolabe_api.cli import export_artifacts
from astrolabe_api.config import Settings
from astrolabe_api.main import create_app


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def _get(app: FastAPI, path: str) -> httpx.Response:
    async def _request() -> httpx.Response:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            return await client.get(path)

    return asyncio.run(_request())


def test_real_repository_topology_and_docs_are_valid() -> None:
    app = create_app(Settings(repo_root=_repo_root(), live_probes=False))

    health = _get(app, "/healthz")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    topo = _get(app, "/api/topology")
    assert topo.status_code == 200
    body = topo.json()
    assert body["meta"]["title"] == "ASTROLABE // DEVSECOPS & AIOPS"

    statuses = {node["status"] for node in body["nodes"]}
    assert statuses == {"healthy", "building", "error"}
    assert all("probe_url" not in node for node in body["nodes"])


def test_schema_endpoint_exposes_valid_json_schema() -> None:
    app = create_app(Settings(repo_root=_repo_root(), live_probes=False))

    resp = _get(app, "/api/schema")
    assert resp.status_code == 200
    schema = resp.json()
    assert schema["title"] == "TopologySnapshot"
    assert "nodes" in schema["properties"]
    assert "edges" in schema["properties"]


def test_doc_endpoint_reads_markdown_and_blocks_invalid_slugs() -> None:
    app = create_app(Settings(repo_root=_repo_root(), live_probes=False))

    ok_resp = _get(app, "/api/docs/vanguard-api")
    assert ok_resp.status_code == 200
    assert "# vanguard-api" in ok_resp.json()["content"]

    bad_resp = _get(app, "/api/docs/..secret")
    assert bad_resp.status_code == 400

    missing_resp = _get(app, "/api/docs/nao-existe")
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
