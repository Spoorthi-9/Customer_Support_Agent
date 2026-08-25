import os
import chromadb
from rank_bm25 import BM25Okapi
from sentence_transformers import SentenceTransformer
from app.core.config import settings

class HybridRAGEngine:
    def __init__(self):
        self.chroma_client = chromadb.PersistentClient(path=settings.VECTOR_DB_PATH)
        self.collection = self.chroma_client.get_or_create_collection(
            name="electronics_kb",
            metadata={"hnsw:space": "cosine"}
        )
        self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
        self.bm25 = None
        self.corpus_chunks = []
        self._rebuild_bm25_index()

    def _rebuild_bm25_index(self):
        records = self.collection.get()
        if records and records["documents"]:
            self.corpus_chunks = [
                {"id": doc_id, "text": text, "metadata": meta}
                for doc_id, text, meta in zip(records["ids"], records["documents"], records["metadatas"])
            ]
            tokenized_corpus = [doc["text"].lower().split() for doc in self.corpus_chunks]
            self.bm25 = BM25Okapi(tokenized_corpus)
        else:
            self.corpus_chunks = []
            self.bm25 = None

    def index_document(self, doc_id: str, content: str, metadata: dict):
        embedding = self.embedder.encode(content).tolist()
        self.collection.upsert(
            ids=[doc_id],
            documents=[content],
            embeddings=[embedding],
            metadatas=[metadata]
        )
        self._rebuild_bm25_index()

    def search(self, query: str, filters: dict = None, top_k: int = 4) -> list:
        results_map = {}
        query_emb = self.embedder.encode(query).tolist()
        
        where_filter = {}
        if filters:
            conditions = []
            for k, v in filters.items():
                if v:
                    conditions.append({k: {"$eq": v}})
            if len(conditions) == 1:
                where_filter = conditions[0]
            elif len(conditions) > 1:
                where_filter = {"$and": conditions}

        dense_res = self.collection.query(
            query_embeddings=[query_emb],
            n_results=top_k,
            where=where_filter if where_filter else None
        )

        if dense_res and dense_res["documents"] and dense_res["documents"][0]:
            for doc, meta, distance in zip(dense_res["documents"][0], dense_res["metadatas"][0], dense_res["distances"][0]):
                dense_sim = 1.0 - max(0.0, distance)
                results_map[doc] = {
                    "text": doc,
                    "metadata": meta,
                    "dense_score": dense_sim,
                    "sparse_score": 0.0,
                    "combined_score": dense_sim * 0.7
                }

        # Sparse keyword fallback / boost (Exact codes/terms)
        if self.bm25:
            tokens = query.lower().split()
            bm25_scores = self.bm25.get_scores(tokens)
            max_bm25 = max(bm25_scores) if len(bm25_scores) > 0 and max(bm25_scores) > 0 else 1.0
            
            for idx, score in enumerate(bm25_scores):
                if score > 0:
                    norm_score = score / max_bm25
                    item = self.corpus_chunks[idx]
                    doc_text = item["text"]
                    
                    # Apply manual metadata filtering for sparse
                    match = True
                    if filters:
                        for fk, fv in filters.items():
                            if fv and item["metadata"].get(fk) != fv:
                                match = False
                                break
                    if not match:
                        continue

                    if doc_text in results_map:
                        results_map[doc_text]["sparse_score"] = norm_score
                        results_map[doc_text]["combined_score"] += norm_score * 0.3
                    else:
                        results_map[doc_text] = {
                            "text": doc_text,
                            "metadata": item["metadata"],
                            "dense_score": 0.0,
                            "sparse_score": norm_score,
                            "combined_score": norm_score * 0.3
                        }

        ranked = sorted(results_map.values(), key=lambda x: x["combined_score"], reverse=True)
        return ranked[:top_k]

rag_engine = HybridRAGEngine()