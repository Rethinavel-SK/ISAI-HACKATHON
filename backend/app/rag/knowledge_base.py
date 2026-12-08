import hashlib
import math
import re
from pathlib import Path
from typing import Any, Dict, List
import chromadb
from chromadb.api.types import Documents, EmbeddingFunction, Embeddings
from chromadb.config import Settings as ChromaSettings
from sqlalchemy.orm import Session
from app.config import get_settings
from app.models.entities import Runbook


class DeterministicLocalEmbeddingFunction(EmbeddingFunction[Documents]):
    """Lightweight offline 384-dim semantic-token + char-trigram embedding for ChromaDB."""

    def __init__(self, dim: int = 384) -> None:
        self.dim = dim

    def _embed_text(self, text: str) -> List[float]:
        vec = [0.0] * self.dim
        tokens = re.findall(r"[a-z0-9_]+", text.lower())
        for tok in tokens:
            h = int(hashlib.sha256(tok.encode("utf-8")).hexdigest(), 16)
            idx = h % self.dim
            sign = 1.0 if (h >> 8) % 2 == 0 else -1.0
            vec[idx] += sign * 2.0
            if len(tok) >= 4:
                for i in range(len(tok) - 2):
                    tri = tok[i : i + 3]
                    th = int(hashlib.md5(tri.encode("utf-8")).hexdigest(), 16)
                    vec[th % self.dim] += 0.5
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    def __call__(self, input: Documents) -> Embeddings:
        return [self._embed_text(doc) for doc in input]


class RunbookKnowledgeBase:
    """ChromaDB-backed RAG knowledge base for operational runbooks."""

    def __init__(self) -> None:
        settings = get_settings()
        persist_dir = Path(settings.chroma_persist_directory)
        persist_dir.mkdir(parents=True, exist_ok=True)
        self.client = chromadb.PersistentClient(
            path=str(persist_dir),
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self.embedding_fn = DeterministicLocalEmbeddingFunction()
        self.collection = self.client.get_or_create_collection(
            name="agentops_runbooks",
            embedding_function=self.embedding_fn,
            metadata={"hnsw:space": "cosine"},
        )

    @staticmethod
    def chunk_markdown(content: str, max_chars: int = 650) -> List[str]:
        sections = re.split(r"\n(?=## )", content.strip())
        chunks: List[str] = []
        for sec in sections:
            sec = sec.strip()
            if not sec:
                continue
            if len(sec) <= max_chars:
                chunks.append(sec)
            else:
                paragraphs = sec.split("\n\n")
                buf = ""
                for para in paragraphs:
                    if len(buf) + len(para) + 2 <= max_chars:
                        buf = f"{buf}\n\n{para}".strip()
                    else:
                        if buf:
                            chunks.append(buf)
                        buf = para
                if buf:
                    chunks.append(buf)
        return chunks or [content[:max_chars]]

    def sync_from_directory(self, db: Session, runbooks_dir: Path) -> int:
        if not runbooks_dir.exists():
            return 0
        md_files = sorted(runbooks_dir.glob("*.md"))
        indexed_count = 0

        for md_file in md_files:
            slug = md_file.stem
            content = md_file.read_text(encoding="utf-8")
            lines = [ln.strip() for ln in content.splitlines() if ln.strip()]
            title = slug.replace("_", " ").title()
            category = "Operations"
            severity_scope = "All"

            for i, line in enumerate(lines):
                if line.startswith("# "):
                    title = line.lstrip("# ").strip().replace("Runbook: ", "")
                elif line == "## Category" and i + 1 < len(lines):
                    category = lines[i + 1]
                elif line == "## Severity Scope" and i + 1 < len(lines):
                    severity_scope = lines[i + 1]

            chunks = self.chunk_markdown(content)

            existing = db.query(Runbook).filter(Runbook.slug == slug).first()
            if existing:
                existing.title = title
                existing.category = category
                existing.severity_scope = severity_scope
                existing.content = content
                existing.chunk_count = len(chunks)
            else:
                db.add(
                    Runbook(
                        slug=slug,
                        title=title,
                        category=category,
                        severity_scope=severity_scope,
                        content=content,
                        chunk_count=len(chunks),
                    )
                )

            ids = [f"{slug}__chunk_{idx}" for idx in range(len(chunks))]
            metadatas = [
                {
                    "runbook_slug": slug,
                    "title": title,
                    "category": category,
                    "chunk_index": idx,
                }
                for idx in range(len(chunks))
            ]
            self.collection.upsert(ids=ids, documents=chunks, metadatas=metadatas)
            indexed_count += 1

        db.commit()
        return indexed_count

    def retrieve(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        count = self.collection.count()
        if count == 0:
            return []
        results = self.collection.query(
            query_texts=[query],
            n_results=min(top_k, count),
            include=["documents", "metadatas", "distances"],
        )
        matches: List[Dict[str, Any]] = []
        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        dists = results.get("distances", [[]])[0]

        seen_slugs = set()
        for doc, meta, dist in zip(docs, metas, dists):
            slug = str(meta.get("runbook_slug", "unknown"))
            similarity = max(0.0, min(1.0, round(1.0 - float(dist), 4)))
            # Keep highest-scoring chunk per runbook if duplicate, or include all if needed
            if slug in seen_slugs and len(matches) >= top_k:
                continue
            seen_slugs.add(slug)
            matches.append(
                {
                    "runbook_slug": slug,
                    "title": str(meta.get("title", slug)),
                    "category": str(meta.get("category", "Operations")),
                    "score": similarity,
                    "excerpt": doc.strip(),
                }
            )
        return matches[:top_k]


_kb_instance: RunbookKnowledgeBase | None = None


def get_knowledge_base() -> RunbookKnowledgeBase:
    global _kb_instance
    if _kb_instance is None:
        _kb_instance = RunbookKnowledgeBase()
    return _kb_instance
