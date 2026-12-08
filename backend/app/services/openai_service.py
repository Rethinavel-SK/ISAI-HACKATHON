import logging
from typing import Optional
from app.config import Settings
from app.services.gemini_service import LLMProviderError

logger = logging.getLogger("agentops.llm.openai")


class OpenAIService:
    """Wrapper around OpenAI API with structured error classification."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.provider_name = "openai"

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.resolved_openai_key)

    @property
    def model(self) -> str:
        return self.settings.openai_model

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        api_key = self.settings.resolved_openai_key
        if not api_key:
            raise LLMProviderError(
                provider=self.provider_name,
                message="OpenAI API key is not configured.",
                retryable=False,
                status_code=401,
            )

        try:
            from openai import OpenAI

            client = OpenAI(
                api_key=api_key,
                timeout=self.settings.llm_timeout_seconds,
                max_retries=0,  # Avoid hidden retry loops; fallback handles failover cleanly
            )
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            response = client.chat.completions.create(
                model=self.model,
                temperature=0.2,
                messages=messages,
            )
            text = (response.choices[0].message.content or "").strip()
            if not text:
                raise LLMProviderError(
                    provider=self.provider_name,
                    message="OpenAI returned an empty response.",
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
        exc_type = type(exc).__name__.lower()

        # Non-retryable authentication / invalid key / billing / malformed request
        if (
            "authentication" in exc_type
            or "permission" in exc_type
            or any(
                tok in lower
                for tok in (
                    "invalid_api_key",
                    "incorrect api key",
                    "invalid api key",
                    "401",
                    "403",
                )
            )
        ):
            logger.warning("OpenAI authentication/permission error")
            return LLMProviderError(
                provider=self.provider_name,
                message=f"OpenAI authentication failed: {msg}",
                retryable=False,
                status_code=401,
            )

        if any(tok in lower for tok in ("insufficient_quota", "billing", "account_deactivated")):
            return LLMProviderError(
                provider=self.provider_name,
                message=f"OpenAI billing/account restriction: {msg}",
                retryable=False,
                status_code=402,
            )

        if "badrequest" in exc_type or "400" in lower:
            return LLMProviderError(
                provider=self.provider_name,
                message=f"OpenAI malformed request: {msg}",
                retryable=False,
                status_code=400,
            )

        # Retryable rate-limit, timeout, connection, or 5xx server errors
        if (
            "ratelimit" in exc_type
            or "timeout" in exc_type
            or "connection" in exc_type
            or "internalserver" in exc_type
            or any(
                tok in lower
                for tok in (
                    "429",
                    "rate limit",
                    "too many requests",
                    "500",
                    "502",
                    "503",
                    "504",
                    "timeout",
                    "timed out",
                    "connection",
                )
            )
            or isinstance(exc, (TimeoutError, ConnectionError))
        ):
            logger.warning("OpenAI transient/rate-limit error; eligible for fallback")
            status = 429 if ("429" in lower or "rate" in lower or "ratelimit" in exc_type) else 503
            return LLMProviderError(
                provider=self.provider_name,
                message=f"OpenAI temporarily unavailable: {msg}",
                retryable=True,
                status_code=status,
            )

        return LLMProviderError(
            provider=self.provider_name,
            message=f"OpenAI error: {msg}",
            retryable=False,
            status_code=500,
        )
