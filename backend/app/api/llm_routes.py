from fastapi import APIRouter, HTTPException
from app.config import get_settings
from app.schemas.llm_schema import (
    GenerateRequest,
    GenerateResponse,
    MultiLLMHealthResponse,
    ProviderAvailability,
)
from app.services.gemini_service import LLMProviderError
from app.services.llm_service import get_llm_service

llm_router = APIRouter(tags=["Multi-LLM"])


@llm_router.post("/generate", response_model=GenerateResponse)
def generate_completion(payload: GenerateRequest):
    service = get_llm_service()
    try:
        return service.generate(
            prompt=payload.prompt,
            provider=payload.provider,
            system_prompt=payload.system_prompt,
        )
    except LLMProviderError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={
                "success": False,
                "provider": exc.provider,
                "error": exc.message,
            },
        ) from exc


@llm_router.get("/health", response_model=MultiLLMHealthResponse)
def multi_llm_health():
    settings = get_settings()
    service = get_llm_service()
    avail = service.availability()
    return MultiLLMHealthResponse(
        status="operational",
        service=settings.app_name,
        version=settings.app_version,
        primary_provider=settings.primary_llm_provider,
        effective_mode=settings.effective_llm_mode,
        providers={
            name: ProviderAvailability(
                configured=bool(info["configured"]),
                model=str(info["model"]),
            )
            for name, info in avail.items()
        },
    )
