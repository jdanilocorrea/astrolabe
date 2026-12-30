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


def test_accepts_slo_and_runbook_while_excluding_probe_url() -> None:
    payload = _base_payload()
    payload["nodes"][0]["slo"] = {
        "availability_target": 99.9,
        "latency_p95_target_ms": 50.0,
        "error_budget_remaining_pct": 94.5,
        "window": "30d",
    }
    payload["nodes"][0]["runbook"] = {
        "title": "Triagem de Latencia",
        "severity": "sev1",
        "steps": ["Verificar /readyz", "Checar p95 no VictoriaMetrics"],
    }

    snapshot = TopologySnapshot.model_validate(payload)
    dumped = snapshot.model_dump(mode="json")

    assert dumped["nodes"][0]["slo"]["availability_target"] == 99.9
    assert dumped["nodes"][0]["runbook"]["severity"] == "sev1"
    assert "probe_url" not in dumped["nodes"][0]


def test_rejects_invalid_slo_error_budget_and_empty_runbook() -> None:
    payload_bad_slo = _base_payload()
    payload_bad_slo["nodes"][0]["slo"] = {
        "availability_target": 99.9,
        "latency_p95_target_ms": 50.0,
        "error_budget_remaining_pct": 120.0,
    }
    with pytest.raises(ValidationError):
        TopologySnapshot.model_validate(payload_bad_slo)

    payload_bad_runbook = _base_payload()
    payload_bad_runbook["nodes"][0]["runbook"] = {
        "title": "Vazio",
        "severity": "sev2",
        "steps": [],
    }
    with pytest.raises(ValidationError):
        TopologySnapshot.model_validate(payload_bad_runbook)


def test_accepts_resources_footprint_and_rejects_invalid_values() -> None:
    payload = _base_payload()
    payload["nodes"][0]["resources"] = {
        "memory_max_mb": 256,
        "cpu_quota_pct": 100,
        "monthly_edge_usd": 1.8,
        "monthly_cloud_equiv_usd": 22.0,
        "cloud_equiv_label": "AWS ECS Fargate",
    }

    snapshot = TopologySnapshot.model_validate(payload)
    dumped = snapshot.model_dump(mode="json")

    assert dumped["nodes"][0]["resources"]["memory_max_mb"] == 256
    assert dumped["nodes"][0]["resources"]["monthly_cloud_equiv_usd"] == 22.0
    assert "probe_url" not in dumped["nodes"][0]

    bad_payload = _base_payload()
    bad_payload["nodes"][0]["resources"] = {
        "memory_max_mb": 0,
        "cpu_quota_pct": 100,
        "monthly_edge_usd": -1.0,
        "monthly_cloud_equiv_usd": 10.0,
    }
    with pytest.raises(ValidationError):
        TopologySnapshot.model_validate(bad_payload)
