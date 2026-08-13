"""
Summary Generator - Creates extractive summaries of documents.
Uses sentence scoring based on word frequency and position.
"""
import re
import math
from typing import List, Optional
from collections import Counter


# Common stopwords to exclude from frequency analysis
STOPWORDS = {
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
    'could', 'may', 'might', 'shall', 'can', 'this', 'that', 'these', 'those',
    'it', 'its', 'as', 'if', 'than', 'then', 'so', 'also', 'all', 'any',
    'each', 'both', 'few', 'more', 'most', 'other', 'such', 'no', 'nor',
    'not', 'only', 'own', 'same', 'too', 'very', 'just', 'because', 'which',
    'who', 'whom', 'what', 'when', 'where', 'how', 'why', 'i', 'you', 'he',
    'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'their', 'your',
    'our', 'my', 'his'
}

# Importance-boosting keywords
IMPORTANT_WORDS = {
    'submit', 'deadline', 'mandatory', 'required', 'must', 'penalty',
    'examination', 'assignment', 'project', 'report', 'fee', 'date',
    'register', 'upload', 'attend', 'seminar', 'internship', 'presentation',
    'failure', 'marks', 'deducted', 'cancellation', 'final'
}


class SummaryGenerator:
    """Generates extractive summaries of document text."""

    def generate(self, text: str, num_sentences: int = 5) -> List[str]:
        """
        Generate an extractive summary as a list of key sentences.
        Returns up to num_sentences bullet points.
        """
        if not text or len(text.strip()) < 50:
            return ['Document content is too short to summarize.']

        sentences = self._split_sentences(text)
        if len(sentences) <= num_sentences:
            return [s.strip() for s in sentences if s.strip()]

        # Score sentences
        word_freq = self._word_frequency(text)
        scores = self._score_sentences(sentences, word_freq)

        # Pick top sentences preserving order
        top_indices = sorted(
            sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:num_sentences]
        )

        selected = [sentences[i].strip() for i in top_indices if sentences[i].strip()]

        # Shorten if needed
        return [self._shorten_sentence(s) for s in selected]

    def generate_bullets(self, text: str, num_points: int = 5) -> str:
        """Generate summary as a bullet-point string."""
        sentences = self.generate(text, num_points)
        return '\n'.join(f'• {s}' for s in sentences)

    def _split_sentences(self, text: str) -> List[str]:
        """Split text into sentences."""
        text = re.sub(r'\n+', ' ', text)
        sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z])', text)
        result = []
        for s in sentences:
            s = s.strip()
            if len(s) > 20:
                result.append(s)
        return result

    def _word_frequency(self, text: str) -> Counter:
        """Compute word frequencies excluding stopwords."""
        words = re.findall(r'\b[a-zA-Z]+\b', text.lower())
        filtered = [w for w in words if w not in STOPWORDS and len(w) > 2]
        freq = Counter(filtered)

        # Boost important words
        for word in IMPORTANT_WORDS:
            if word in freq:
                freq[word] *= 2

        # Normalize
        max_freq = max(freq.values()) if freq else 1
        return Counter({k: v / max_freq for k, v in freq.items()})

    def _score_sentences(self, sentences: List[str], word_freq: Counter) -> List[float]:
        """Score each sentence based on word importance and position."""
        scores = []
        total = len(sentences)

        for i, sentence in enumerate(sentences):
            words = re.findall(r'\b[a-zA-Z]+\b', sentence.lower())
            if not words:
                scores.append(0.0)
                continue

            # Word frequency score
            freq_score = sum(word_freq.get(w, 0) for w in words) / len(words)

            # Position boost: first and last sentences are often important
            position_boost = 0.0
            if i < total * 0.2:  # First 20%
                position_boost = 0.15
            elif i > total * 0.8:  # Last 20%
                position_boost = 0.05

            # Length preference: medium-length sentences
            length = len(words)
            length_score = 1.0 if 10 <= length <= 30 else 0.7

            # Important words boost
            important_count = sum(1 for w in words if w in IMPORTANT_WORDS)
            important_boost = min(important_count * 0.1, 0.3)

            score = (freq_score * 0.5) + position_boost + (length_score * 0.2) + important_boost
            scores.append(score)

        return scores

    def _shorten_sentence(self, sentence: str, max_length: int = 150) -> str:
        """Shorten sentence if too long."""
        if len(sentence) <= max_length:
            return sentence
        # Cut at last word boundary before max_length
        truncated = sentence[:max_length]
        last_space = truncated.rfind(' ')
        if last_space > max_length * 0.7:
            truncated = truncated[:last_space]
        return truncated + '...'
