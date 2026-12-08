from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.services.gemini_service import LLMProviderError
from app.services.llm_service import LLMService


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _make_settings(
    primary: str = "gemini",
    gemini_key: str = "test-gemini-key",
    openai_key: str = "test-openai-key",
) -> Settings:
    return Settings(
        _env_file=None,
        llm_provider="auto",
        primary_llm_provider=primary,
        gemini_api_key_1=gemini_key,
        openai_api_key_1=openai_key,
        gemini_model="gemini-2.5-flash",
        openai_model="gpt-4.1-mini",
    )


def test_1_gemini_works_successfully(client: TestClient):
    svc = LLMService(_make_settings(primary="gemini"))
    with patch.object(svc.gemini, "generate", return_value="AI is intelligence demonstrated by machines."):
        with patch("app.api.llm_routes.get_llm_service", return_value=svc):
            res = client.post("/generate", json={"prompt": "Explain AI", "provider": "gemini"})
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["provider"] == "gemini"
    assert body["model"] == "gemini-2.5-flash"
    assert body["fallback_used"] is False
    assert "AI is intelligence" in body["response"]


def test_2_openai_works_successfully(client: TestClient):
    svc = LLMService(_make_settings(primary="openai"))
    with patch.object(svc.openai, "generate", return_value="OpenAI generated response."):
        with patch("app.api.llm_routes.get_llm_service", return_value=svc):
            res = client.post("/generate", json={"prompt": "Explain AI", "provider": "openai"})
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["provider"] == "openai"
    assert body["model"] == "gpt-4.1-mini"
    assert body["fallback_used"] is False
    assert body["response"] == "OpenAI generated response."


def test_3_gemini_rate_limit_falls_back_to_openai(client: TestClient):
    svc = LLMService(_make_settings(primary="gemini"))
    rate_limit_err = LLMProviderError("gemini", "429 RESOURCE_EXHAUSTED", retryable=True, status_code=429)
    with patch.object(svc.gemini, "generate", side_effect=rate_limit_err):
        with patch.object(svc.openai, "generate", return_value="Fallback from OpenAI"):
            with patch("app.api.llm_routes.get_llm_service", return_value=svc):
                res = client.post("/generate", json={"prompt": "Explain AI", "provider": "auto"})
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["provider"] == "openai"
    assert body["model"] == "gpt-4.1-mini"
    assert body["fallback_used"] is True
    assert body["response"] == "Fallback from OpenAI"


def test_4_openai_rate_limit_falls_back_to_gemini(client: TestClient):
    svc = LLMService(_make_settings(primary="openai"))
    rate_limit_err = LLMProviderError("openai", "429 Rate limit reached", retryable=True, status_code=429)
    with patch.object(svc.openai, "generate", side_effect=rate_limit_err):
        with patch.object(svc.gemini, "generate", return_value="Fallback from Gemini"):
            with patch("app.api.llm_routes.get_llm_service", return_value=svc):
                res = client.post("/generate", json={"prompt": "Explain AI", "provider": "auto"})
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["provider"] == "gemini"
    assert body["model"] == "gemini-2.5-flash"
    assert body["fallback_used"] is True
    assert body["response"] == "Fallback from Gemini"


def test_5_both_providers_fail(client: TestClient):
    svc = LLMService(_make_settings(primary="gemini"))
    err_g = LLMProviderError("gemini", "429 rate limit", retryable=True, status_code=429)
    err_o = LLMProviderError("openai", "503 service unavailable", retryable=True, status_code=503)
    with patch.object(svc.gemini, "generate", side_effect=err_g):
        with patch.object(svc.openai, "generate", side_effect=err_o):
            with patch("app.api.llm_routes.get_llm_service", return_value=svc):
                res = client.post("/generate", json={"prompt": "Explain AI", "provider": "auto"})
    assert res.status_code == 503
    detail = res.json()["detail"]
    assert detail["success"] is False
    assert "Both providers failed" in detail["error"]


def test_6_invalid_api_key_does_not_silently_fallback(client: TestClient):
    svc = LLMService(_make_settings(primary="gemini"))
    auth_err = LLMProviderError("gemini", "Gemini authentication failed: API_KEY_INVALID", retryable=False, status_code=401)
    with patch.object(svc.gemini, "generate", side_effect=auth_err):
        with patch.object(svc.openai, "generate", return_value="Should not be called") as mock_openai:
            with patch("app.api.llm_routes.get_llm_service", return_value=svc):
                res = client.post("/generate", json={"prompt": "Explain AI", "provider": "auto"})
    assert res.status_code == 401
    mock_openai.assert_not_called()
    assert "authentication failed" in res.json()["detail"]["error"].lower()


def test_7_missing_api_key_handling(client: TestClient):
    svc = LLMService(_make_settings(primary="gemini", gemini_key="", openai_key=""))
    with patch("app.api.llm_routes.get_llm_service", return_value=svc):
        res = client.post("/generate", json={"prompt": "Explain AI", "provider": "auto"})
    assert res.status_code == 401
    assert "No LLM API keys are configured" in res.json()["detail"]["error"]


def test_8_health_endpoint_no_secrets_exposed(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "operational"
    assert "providers" in body
    assert "gemini" in body["providers"]
    assert "openai" in body["providers"]
    raw_text = res.text
    assert "sk-proj-" not in raw_text
    assert "AQ." not in raw_text
