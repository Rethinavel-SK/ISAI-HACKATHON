from typing import Literal, Optional
from pydantic import BaseModel, Field


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=16000)
    provider: Literal["auto", "gemini", "openai"] = "auto"
    system_prompt: Optional[str] = Field(default=None, max_length=4000)


class GenerateResponse(BaseModel):
    success: bool
    provider: str
    model: str
    fallback_used: bool = False
    response: Optional[str] = None
    error: Optional[str] = None


class ProviderAvailability(BaseModel):
    configured: bool
    model: str


class MultiLLMHealthResponse(BaseModel):
    status: str
    service: str
    version: str
    primary_provider: str
    effective_mode: str
    providers: dict[str, ProviderAvailability]
