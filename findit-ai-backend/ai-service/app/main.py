"""FindIt AI inference service entry point."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.responses import ORJSONResponse

from . import __version__
from .core.config import get_settings
from .core.logging import configure_logging
from .routers import embed, extract, health, rerank


@asynccontextmanager
async def lifespan(_app: FastAPI):  # noqa: D401
    configure_logging()
    # Model registry is lazy; no eager loading here.
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="FindIt AI – Inference Service",
        version=__version__,
        description=(
            "Internal service. Must only be reachable from the NestJS backend. "
            "All AI endpoints require the X-Internal-Token header."
        ),
        default_response_class=ORJSONResponse,
        lifespan=lifespan,
    )

    # Public
    app.include_router(health.router)

    # Internal (token-authenticated)
    app.include_router(extract.router)
    app.include_router(embed.router)
    app.include_router(rerank.router)

    # Attach settings reference for visibility
    app.state.settings = settings
    return app


app = create_app()
