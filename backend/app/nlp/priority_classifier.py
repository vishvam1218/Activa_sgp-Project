"""
Priority Classifier - Classifies action item priority using rule-based signals.
"""
import re
from typing import Literal

PriorityLevel = Literal['low', 'medium', 'high']

# High priority signals
HIGH_PRIORITY_SIGNALS = [
    r'\b(must|shall|mandatory|required|compulsory|obligatory)\b',
    r'\b(immediately|urgent|urgently|critical|asap|as\s+soon\s+as\s+possible)\b',
    r'\b(deadline|last\s+date|final\s+date|due\s+date|no\s+later\s+than)\b',
    r'\b(failure\s+to|penalty|penali[sz]|marks\s+will\s+be\s+deducted|disqualified)\b',
    r'\b(will\s+not\s+be\s+permitted|will\s+not\s+be\s+allowed|will\s+be\s+cancelled)\b',
    r'\b(result\s+in|consequences?|disciplinary)\b',
    r'\b(exam(?:ination)?|final|submission)\b.{0,20}\b(mandatory|required|compulsory)\b',
]

# Medium priority signals
MEDIUM_PRIORITY_SIGNALS = [
    r'\b(should|important|recommended|expected|required\s+to|are\s+to)\b',
    r'\b(please|kindly|you\s+are\s+requested)\b',
    r'\b(ensure|ensure\s+that|make\s+sure)\b',
    r'\b(complete|submit|upload|register|attend)\b',
    r'\b(by|before|within)\s+\d',
]

# Low priority signals
LOW_PRIORITY_SIGNALS = [
    r'\b(optional|optionally|encouraged|suggested|may\s+(?:also|wish|want|choose)|if\s+possible)\b',
    r'\b(advisable|preferably|ideally|consider)\b',
    r'\b(for\s+(?:additional|extra|bonus)\s+marks?)\b',
]


class PriorityClassifier:
    """Classifies priority level of action items."""

    def __init__(self):
        self._high = [re.compile(p, re.IGNORECASE) for p in HIGH_PRIORITY_SIGNALS]
        self._medium = [re.compile(p, re.IGNORECASE) for p in MEDIUM_PRIORITY_SIGNALS]
        self._low = [re.compile(p, re.IGNORECASE) for p in LOW_PRIORITY_SIGNALS]

    def classify(self, text: str, has_deadline: bool = False, has_warning: bool = False) -> PriorityLevel:
        """
        Classify the priority of an action based on text signals.
        Returns 'low', 'medium', or 'high'.
        """
        high_score = sum(1 for p in self._high if p.search(text))
        medium_score = sum(1 for p in self._medium if p.search(text))
        low_score = sum(1 for p in self._low if p.search(text))

        if has_deadline:
            high_score += 1
        if has_warning:
            high_score += 2

        if high_score >= 1:
            return 'high'
        if low_score >= 1 and high_score == 0:
            return 'low'
        if medium_score >= 1:
            return 'medium'

        return 'medium'

    def get_score_breakdown(self, text: str) -> dict:
        """Returns score breakdown for debugging."""
        return {
            'high_matches': [p.pattern for p in self._high if p.search(text)],
            'medium_matches': [p.pattern for p in self._medium if p.search(text)],
            'low_matches': [p.pattern for p in self._low if p.search(text)],
        }
