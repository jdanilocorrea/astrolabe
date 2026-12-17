from typing import Any

import pytest
from pydantic import ValidationError

from astrolabe_api.schemas import TopologySnapshot


def _base_payload() -> dict[str, Any]:
    return {
        "meta": {"title": "ASTROLABE // DEVSECOPS & AIOPS", "mode": "snapshot"},
        "nodes": [
            {
                "id": "svc-a",
                "name": "svc-a",
                "host": "jdctux-fedora",
                "cloud": "Fedora 45",
                "namespace": "vanguard-net",
                "status": "healthy",
                "doc_path": "docs/svc-a.md",
                "position": [0.0, 0.0, 0.0],
                "probe_url": "http://internal-secret:8080/healthz",
            },
            {
                "id": "svc-b",
                "name": "svc-b",
                "host": "jdctux-fedora",
                "cloud": "Fedora 45",
                "namespace": "vanguard-net",
                "status": "building",
                "doc_path": "docs/svc-b.md",
                "position": [3.0, 0.0, 0.0],
            },
        ],
        "edges": [
            {
                "id": "a-to-b",
                "source": "svc-a",
                "target": "svc-b",
                "protocol": "HTTP/2",
            }
        ],
    }


def test_probe_url_is_excluded_from_public_json() -> None:
    snapshot = TopologySnapshot.model_validate(_base_payload())
    dumped = snapshot.model_dump(mode="json")

    assert "probe_url" not in dumped["nodes"][0]
    assert "internal-secret" not in snapshot.model_dump_json()


def test_rejects_dangling_edge_target() -> None:
    payload = _base_payload()
    payload["edges"] = [
        {"id": "broken", "source": "svc-a", "target": "ghost-svc", "protocol": "TCP"}
    ]

    with pytest.raises(ValidationError, match="unknown target node"):
        TopologySnapshot.model_validate(payload)


def test_rejects_path_traversal_in_doc_path() -> None:
    payload = _base_payload()
    payload["nodes"][0]["doc_path"] = "docs/../../etc/passwd"

    with pytest.raises(ValidationError):
        TopologySnapshot.model_validate(payload)
