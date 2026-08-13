"""
Warning Detector - Identifies penalty/consequence sentences in documents.
"""
import re
from typing import Optional, List, Dict


WARNING_PATTERNS = [
    r'\b(?:failure\s+to|failing\s+to)\s+\w+(?:\s+\w+)?\s+(?:will|may|shall|can)\s+result\s+in\b',
    r'\b(?:late\s+submission|non[\-\s]?submission|non[\-\s]?compliance)\b.{0,40}(?:result|penalty|penali)',
    r'\b(?:marks?\s+will\s+be\s+deducted|marks?\s+deduction)\b',
    r'\b(?:will\s+(?:result|lead)\s+in\s+(?:a\s+)?penalty)\b',
    r'\b(?:may\s+result\s+in\s+(?:a\s+)?penalty)\b',
    r'\b(?:disciplinary\s+action)\b',
    r'\b(?:will\s+not\s+be\s+(?:permitted|allowed|eligible|accepted))\b',
    r'\b(?:registration\s+(?:will\s+be\s+|may\s+be\s+)?cancelled)\b',
    r'\b(?:additional\s+fee|fine\s+of)\b',
    r'\b(?:zero\s+marks?|zero\s+credit|zero\s+grade)\b',
    r'\b(?:plagiarism\s+will|copied\s+work\s+will)\b',
    r'\b(?:disqualified|disqualification|expelled|cancellation\s+of\s+(?:exam|registration|admission))\b',
    r'\b(?:consequence[s]?|consequences\s+will)\b',
    r'\b(?:not\s+eligible\s+for\s+(?:degree|graduation|exam))\b',
    r'\b(?:penalty\s+of\s+(?:rs\.?|rupees?|\$|€)\s*\d+)\b',
    r'\b(\d+\s+marks?\s+per\s+day)\b',
]

# Compiled patterns
_compiled_patterns = [re.compile(p, re.IGNORECASE) for p in WARNING_PATTERNS]


class WarningDetector:
    """Detects penalty/consequence warnings in text."""

    def detect(self, sentence: str) -> Optional[str]:
        """
        Check if sentence contains a warning/penalty.
        Returns the warning text or None.
        """
        for pattern in _compiled_patterns:
            if pattern.search(sentence):
                return self._clean_warning(sentence)
        return None

    def detect_all(self, text: str) -> List[Dict]:
        """Detect all warnings in a block of text."""
        warnings = []
        sentences = re.split(r'[.!?\n]', text)
        for sentence in sentences:
            sentence = sentence.strip()
            if len(sentence) < 10:
                continue
            warning = self.detect(sentence)
            if warning:
                warnings.append({
                    'text': warning,
                    'sentence': sentence,
                })
        return warnings

    def _clean_warning(self, text: str) -> str:
        """Clean and normalize warning text."""
        text = text.strip()
        # Capitalize first letter
        if text:
            text = text[0].upper() + text[1:]
        # Ensure ends with period
        if text and text[-1] not in '.!?':
            text += '.'
        return text[:300]
