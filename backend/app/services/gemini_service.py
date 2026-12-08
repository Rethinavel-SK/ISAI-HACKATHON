import logging
from typing import Optional
from app.config import Settings

logger = logging.getLogger("agentops.llm.gemini")


class LLMProviderError(Exception):
    """Standardized error raised by LLM provider services."""

    def __init__(
        self,
        provider: str,
        message: str,
        retryable: bool = False,
        status_code: int = 500,
    ) -> None:
        super().__init__(message)
        self.provider = provider
        self.message = message
        self.retryable = retryable
        self.status_code = status_code


class GeminiService:
    """Wrapper around Google Gemini API with structured error classification."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.provider_name = "gemini"

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.resolved_gemini_key)

    @property
    def model(self) -> str:
        return self.settings.gemini_model

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        api_key = self.settings.resolved_gemini_key
        if not api_key:
            raise LLMProviderError(
                provider=self.provider_name,
                message="Gemini API key is not configured.",
                retryable=False,
                status_code=401,
            )

        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            config_kwargs = {"temperature": 0.2}
            if system_prompt:
                config_kwargs["system_instruction"] = system_prompt

            response = client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(**config_kwargs),
            )
            text = (response.text or "").strip()
            if not text:
                raise LLMProviderError(
                    provider=self.provider_name,
                    message="Gemini returned an empty response.",
                    retryable=True,
                    status_code=502,
                )
            return text
        except LLMProviderError:
            raise
        except Exception as exc:
            raise self._classify_exception(exc) from exc

    def _classify_exception(self, exc: Exception) -> LLMProviderError:
        msg = str(exc)
        lower = msg.lower()

        # Non-retryable authentication / invalid key / billing / malformed request errors
        if any(
            tok in lower
            for tok in (
                "api_key_invalid",
                "api key not valid",
                "invalid api key",
                "unauthenticated",
                "permission_denied",
                "401",
                "403",
            )
        ):
            logger.warning("Gemini authentication/permission error")
            return LLMProviderError(
                provider=self.provider_name,
                message=f"Gemini authentication failed: {msg}",
                retryable=False,
                status_code=401,
            )

        if any(tok in lower for tok in ("billing", "account", "invalid_argument", "400")):
            return LLMProviderError(
                provider=self.provider_name,
                message=f"Gemini request/account error: {msg}",
                retryable=False,
                status_code=400,
            )

        # Retryable rate-limit, timeout, connection, or 5xx server errors
        if any(
            tok in lower
            for tok in (
                "429",
                "rate limit",
                "resource_exhausted",
                "too many requests",
                "500",
                "502",
                "503",
                "504",
                "timeout",
                "timed out",
                "connection",
                "unavailable",
            )
        ) or isinstance(exc, (TimeoutError, ConnectionError)):
            logger.warning("Gemini transient/rate-limit error; eligible for fallback")
            status = 429 if ("429" in lower or "rate" in lower or "exhausted" in lower) else 503
            return LLMProviderError(
                provider=self.provider_name,
                message=f"Gemini temporarily unavailable: {msg}",
                retryable=True,
                status_code=status,
            )

        return LLMProviderError(
            provider=self.provider_name,
            message=f"Gemini error: {msg}",
            retryable=False,
            status_code=500,
        )
