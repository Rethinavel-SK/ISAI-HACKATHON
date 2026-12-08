from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.llm_routes import llm_router
from app.api.routes import router as api_router
from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.services.seed import seed_initial_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("agentops")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Initializing AgentOps AI database and RAG knowledge base...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield
    logger.info("Shutting down AgentOps AI...")


settings = get_settings()

app = FastAPI(
    title="AgentOps AI API",
    description="Autonomous IT Operations Engineer — Multi-Agent Investigation, RAG & Controlled Recovery",
    version=settings.app_version,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
app.include_router(llm_router)
