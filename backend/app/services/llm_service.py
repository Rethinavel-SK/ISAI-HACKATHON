import logging
from typing import Dict, Optional
from app.config import Settings, get_settings
from app.schemas.llm_schema import GenerateResponse
from app.services.gemini_service import GeminiService, LLMProviderError
from app.services.openai_service import OpenAIService

logger = logging.getLogger("agentops.llm.service")


class LLMService:
    """Centralized Multi-LLM service with configurable priority and automatic fallback."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.gemini = GeminiService(self.settings)
        self.openai = OpenAIService(self.settings)
        self._providers: Dict[str, GeminiService | OpenAIService] = {
            "gemini": self.gemini,
            "openai": self.openai,
        }

    def get_provider_order(self) -> list[str]:
        primary = self.settings.primary_llm_provider.lower().strip()
        if primary == "openai":
            return ["openai", "gemini"]
        return ["gemini", "openai"]

    def availability(self) -> Dict[str, Dict[str, object]]:
        return {
            "gemini": {
                "configured": self.gemini.is_configured,
                "model": self.gemini.model,
            },
            "openai": {
                "configured": self.openai.is_configured,
                "model": self.openai.model,
            },
        }

    def generate(
        self,
        prompt: str,
        provider: str = "auto",
        system_prompt: Optional[str] = None,
    ) -> GenerateResponse:
        requested = provider.lower().strip()

        if requested in ("gemini", "openai"):
            svc = self._providers[requested]
            text = svc.generate(prompt=prompt, system_prompt=system_prompt)
            return GenerateResponse(
                success=True,
                provider=svc.provider_name,
                model=svc.model,
                fallback_used=False,
                response=text,
            )

        if requested != "auto":
            raise LLMProviderError(
                provider=requested,
                message=f"Unsupported provider '{provider}'. Use 'auto', 'gemini', or 'openai'.",
                retryable=False,
                status_code=400,
            )

        order = self.get_provider_order()
        primary_name, secondary_name = order[0], order[1]
        primary_svc = self._providers[primary_name]
        secondary_svc = self._providers[secondary_name]

        # If neither provider has credentials configured, fail clearly without fabricating
        if not primary_svc.is_configured and not secondary_svc.is_configured:
            raise LLMProviderError(
                provider="auto",
                message="No LLM API keys are configured for Gemini or OpenAI.",
                retryable=False,
                status_code=401,
            )

        # If primary is not configured at all, use secondary if configured
        if not primary_svc.is_configured and secondary_svc.is_configured:
            text = secondary_svc.generate(prompt=prompt, system_prompt=system_prompt)
            return GenerateResponse(
                success=True,
                provider=secondary_svc.provider_name,
                model=secondary_svc.model,
                fallback_used=True,
                response=text,
            )

        try:
            text = primary_svc.generate(prompt=prompt, system_prompt=system_prompt)
            return GenerateResponse(
                success=True,
                provider=primary_svc.provider_name,
                model=primary_svc.model,
                fallback_used=False,
                response=text,
            )
        except LLMProviderError as primary_err:
            # Do NOT switch providers on non-retryable auth/billing/malformed errors
            if not primary_err.retryable:
                raise primary_err

            if not secondary_svc.is_configured:
                raise LLMProviderError(
                    provider=primary_name,
                    message=(
                        f"{primary_err.message} Secondary provider '{secondary_name}' "
                        f"is not configured for fallback."
                    ),
                    retryable=False,
                    status_code=primary_err.status_code,
                ) from primary_err

            logger.info(
                "Primary provider '%s' failed with retryable error (%s); falling back to '%s'",
                primary_name,
                primary_err.status_code,
                secondary_name,
            )
            try:
                text = secondary_svc.generate(prompt=prompt, system_prompt=system_prompt)
                return GenerateResponse(
                    success=True,
                    provider=secondary_svc.provider_name,
                    model=secondary_svc.model,
                    fallback_used=True,
                    response=text,
                )
            except LLMProviderError as secondary_err:
                raise LLMProviderError(
                    provider="auto",
                    message=(
                        f"Both providers failed. Primary ({primary_name}): {primary_err.message} | "
                        f"Secondary ({secondary_name}): {secondary_err.message}"
                    ),
                    retryable=False,
                    status_code=503,
                ) from secondary_err


def get_llm_service() -> LLMService:
    return LLMService()
