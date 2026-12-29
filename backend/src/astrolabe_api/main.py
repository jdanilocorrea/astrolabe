import logging
import sys
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Any

import structlog
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from astrolabe_api.collector import LiveTopologyCache
from astrolabe_api.config import Settings
from astrolabe_api.loader import load_topology, read_doc_by_slug
from astrolabe_api.schemas import DocumentResponse, TopologySnapshot

logger = structlog.get_logger(__name__)


def _configure_logging(level: str) -> None:
    log_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(format="%(message)s", stream=sys.stdout, level=log_level)
    structlog.configure(
        processors=[
            structlog.stdlib.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            structlog.processors.JSONRenderer(),
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI Control Plane instance with explicit settings."""
    cfg = settings or Settings()
    live_cache = LiveTopologyCache(ttl_seconds=cfg.live_cache_ttl_seconds)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
        _configure_logging(cfg.log_level)
        snapshot = load_topology(cfg.topology_file, cfg.docs_dir)
        logger.info(
            "astrolabe_started",
            service=cfg.service_name,
            version=cfg.version,
            node_count=len(snapshot.nodes),
            edge_count=len(snapshot.edges),
            live_probes=cfg.live_probes,
            live_cache_ttl_seconds=cfg.live_cache_ttl_seconds,
            vm_enabled=bool(cfg.vm_url),
        )
        yield
        logger.info("astrolabe_stopped", service=cfg.service_name)

    application = FastAPI(
        title=cfg.service_name,
        version=cfg.version,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["*"],
    )

    @application.get("/healthz")
    async def healthz() -> dict[str, str]:
        return {"status": "ok", "service": cfg.service_name, "version": cfg.version}

    @application.get("/api/topology", response_model=TopologySnapshot)
    async def get_topology() -> TopologySnapshot:
        if cfg.live_probes:
            return await live_cache.get_or_refresh(
                lambda: load_topology(cfg.topology_file, cfg.docs_dir),
                timeout_seconds=cfg.probe_timeout_seconds,
                vm_url=cfg.vm_url,
            )
        return load_topology(cfg.topology_file, cfg.docs_dir)

    @application.get("/api/docs/{slug}", response_model=DocumentResponse)
    async def get_doc(slug: str) -> DocumentResponse:
        try:
            doc_path, content = read_doc_by_slug(cfg.docs_dir, slug)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except FileNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

        return DocumentResponse(slug=slug, doc_path=doc_path, content=content)

    @application.get("/api/schema")
    async def get_schema() -> dict[str, Any]:
        return TopologySnapshot.model_json_schema()

    return application


app = create_app()


def run() -> None:
    """CLI entrypoint for launching the Astrolabe Control Plane."""
    cfg = Settings()
    uvicorn.run(
        "astrolabe_api.main:app",
        host=cfg.host,
        port=cfg.port,
        log_config=None,
    )
