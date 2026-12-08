import json
import re
from typing import Any, Dict, Optional
from app.config import get_settings
from app.services.llm_service import get_llm_service


class LLMProvider:
    """Adapter connecting AgentOps AI agents to centralized Multi-LLM Service + Demo Mode."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self.llm_service = get_llm_service()
        self.last_provider_used: str = self.mode

    @property
    def mode(self) -> str:
        return self.settings.effective_llm_mode

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        fallback_data: Dict[str, Any],
    ) -> Dict[str, Any]:
        if self.mode == "demo":
            self.last_provider_used = "demo"
            return fallback_data

        try:
            provider_arg = self.settings.llm_provider.lower().strip()
            if provider_arg not in ("auto", "gemini", "openai"):
                provider_arg = "auto"

            res = self.llm_service.generate(
                prompt=user_prompt,
                provider=provider_arg,
                system_prompt=system_prompt,
            )
            self.last_provider_used = res.provider
            parsed = self._extract_json(res.response or "")
            if isinstance(parsed, dict):
                return parsed
        except Exception as exc:
            fallback_copy = dict(fallback_data)
            fallback_copy["_provider_fallback_reason"] = str(exc)
            return fallback_copy

        return fallback_data

    def generate_text(
        self,
        system_prompt: str,
        user_prompt: str,
        fallback_text: str,
    ) -> str:
        if self.mode == "demo":
            self.last_provider_used = "demo"
            return fallback_text

        try:
            provider_arg = self.settings.llm_provider.lower().strip()
            if provider_arg not in ("auto", "gemini", "openai"):
                provider_arg = "auto"

            res = self.llm_service.generate(
                prompt=user_prompt,
                provider=provider_arg,
                system_prompt=system_prompt,
            )
            self.last_provider_used = res.provider
            return (res.response or "").strip() or fallback_text
        except Exception:
            return fallback_text

    @staticmethod
    def _extract_json(text: str) -> Optional[Dict[str, Any]]:
        if not text:
            return None
        cleaned = text.strip()
        fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
        if fenced:
            cleaned = fenced.group(1)
        else:
            start = cleaned.find("{")
            end = cleaned.rfind("}")
            if start != -1 and end != -1 and end > start:
                cleaned = cleaned[start : end + 1]
        return json.loads(cleaned)


def get_llm_provider() -> LLMProvider:
    return LLMProvider()
