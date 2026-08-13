"""
Similarity Detector - Detects duplicate/similar documents using text similarity.
Uses TF-IDF cosine similarity.
"""
import re
import math
import hashlib
from typing import Optional, List, Dict, Tuple
from collections import Counter


def _tokenize(text: str) -> List[str]:
    """Tokenize text into lowercase words."""
    return re.findall(r'\b[a-z0-9]+\b', text.lower())


def _tfidf_vector(text: str, corpus: List[str]) -> Dict[str, float]:
    """Compute TF-IDF vector for text given corpus."""
    all_docs = corpus + [text]
    tokens = _tokenize(text)
    tf = Counter(tokens)
    total = len(tokens) or 1

    # Compute TF
    tf_scores = {word: count / total for word, count in tf.items()}

    # Compute IDF
    idf_scores = {}
    num_docs = len(all_docs)
    for word in tf_scores:
        doc_count = sum(1 for doc in all_docs if word in _tokenize(doc))
        idf_scores[word] = math.log(num_docs / (1 + doc_count))

    return {word: tf_scores[word] * idf_scores.get(word, 1.0) for word in tf_scores}


def _cosine_similarity(vec_a: Dict[str, float], vec_b: Dict[str, float]) -> float:
    """Compute cosine similarity between two TF-IDF vectors."""
    if not vec_a or not vec_b:
        return 0.0
    common = set(vec_a.keys()) & set(vec_b.keys())
    dot = sum(vec_a[k] * vec_b[k] for k in common)
    mag_a = math.sqrt(sum(v ** 2 for v in vec_a.values()))
    mag_b = math.sqrt(sum(v ** 2 for v in vec_b.values()))
    if mag_a == 0 or mag_b == 0:
        return 0.0
    return dot / (mag_a * mag_b)


class SimilarityDetector:
    """Detects similar/duplicate documents."""

    SIMILARITY_THRESHOLD = 0.75

    def compute_hash(self, text: str) -> str:
        """Compute SHA-256 hash of document content."""
        return hashlib.sha256(text.encode('utf-8', errors='ignore')).hexdigest()

    def compute_similarity(self, text_a: str, text_b: str) -> float:
        """
        Compute text similarity between two documents.
        Returns a value between 0.0 (completely different) and 1.0 (identical).
        """
        if not text_a or not text_b:
            return 0.0

        # Exact hash match = 1.0
        if self.compute_hash(text_a) == self.compute_hash(text_b):
            return 1.0

        # Shorten for performance
        text_a_short = text_a[:5000]
        text_b_short = text_b[:5000]

        vec_a = _tfidf_vector(text_a_short, [text_b_short])
        vec_b = _tfidf_vector(text_b_short, [text_a_short])
        return round(_cosine_similarity(vec_a, vec_b), 3)

    def is_duplicate(self, text_a: str, text_b: str) -> Tuple[bool, float]:
        """
        Check if two documents are likely duplicates.
        Returns (is_duplicate, similarity_score).
        """
        score = self.compute_similarity(text_a, text_b)
        return score >= self.SIMILARITY_THRESHOLD, score

    def find_similar(
        self,
        target_text: str,
        candidates: List[Dict],
        threshold: float = 0.6
    ) -> List[Dict]:
        """
        Find similar documents from a list.
        candidates: [{'id': int, 'text': str, 'filename': str}]
        Returns sorted list of similar docs with similarity scores.
        """
        results = []
        for candidate in candidates:
            score = self.compute_similarity(target_text, candidate.get('text', ''))
            if score >= threshold:
                results.append({
                    'id': candidate['id'],
                    'filename': candidate.get('filename', ''),
                    'similarity': score,
                    'similarity_percent': round(score * 100, 1)
                })

        return sorted(results, key=lambda x: x['similarity'], reverse=True)
