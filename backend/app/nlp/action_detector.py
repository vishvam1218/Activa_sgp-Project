"""
Action Detector - Identifies actionable sentences from document text.
Uses a combination of rule-based patterns and linguistic analysis.
"""
import re
from typing import List, Dict, Optional


ACTION_PATTERNS = [
    r'\b(must|shall|should|will|need to|have to|required to|are required to)\b',
    r'^(submit|complete|register|upload|attend|prepare|ensure|provide|send|notify|'
     r'download|install|fill|sign|pay|collect|contact|email|review|verify|confirm|'
     r'apply|schedule|book|arrange|check|update|create|establish|maintain|keep|'
     r'bring|carry|present|deliver|return|follow|implement|develop|design)\b',
    r'\b(is required|are required|it is mandatory|mandatory|obligatory|compulsory)\b',
    r'\b(failure to|in case of non|non-submission|non-compliance)\b',
    r'\b(by|before|deadline|due date|no later than|within|last date|final date)\b',
    r'\b(please|kindly|you are requested|all students are requested)\b',
]

MODAL_VERBS = {
    'must', 'shall', 'will', 'should', 'need', 'require', 'required', 'mandatory',
    'compulsory', 'obligatory', 'necessary', 'essential'
}

ACTION_VERBS = {
    'submit', 'complete', 'register', 'upload', 'attend', 'prepare', 'ensure',
    'provide', 'send', 'notify', 'download', 'install', 'fill', 'sign', 'pay',
    'collect', 'contact', 'email', 'review', 'verify', 'confirm', 'apply',
    'schedule', 'book', 'arrange', 'check', 'update', 'create', 'establish',
    'maintain', 'keep', 'bring', 'carry', 'present', 'deliver', 'return',
    'follow', 'implement', 'develop', 'design', 'write', 'produce'
}

NON_ACTION_PHRASES = [
    r'\b(was submitted|has been submitted|had submitted|were submitted)\b',
    r'\b(was completed|has been completed|was registered)\b',
    r'\b(for example|for instance|such as|e\.g\.|i\.e\.)\b',
    r'^\s*(page \d+|section \d+|\d+\.\s*$)',
]

TITLE_PATTERNS = [
    (r'submit\s+(?:the\s+)?(.+?)(?:\s+by|\s+before|\s+to|\s*[,.]|$)', 'submit'),
    (r'upload\s+(?:the\s+)?(.+?)(?:\s+to|\s+by|\s+before|\s*[,.]|$)', 'upload'),
    (r'register\s+(?:for\s+)?(.+?)(?:\s+by|\s+before|\s+on|\s*[,.]|$)', 'register for'),
    (r'attend\s+(?:the\s+)?(.+?)(?:\s+on|\s+by|\s*[,.]|$)', 'attend'),
    (r'prepare\s+(?:a\s+|an\s+|the\s+)?(.+?)(?:\s+for|\s+by|\s*[,.]|$)', 'prepare'),
    (r'complete\s+(?:the\s+)?(.+?)(?:\s+by|\s+before|\s*[,.]|$)', 'complete'),
    (r'pay\s+(?:the\s+)?(.+?)(?:\s+by|\s+before|\s*[,.]|$)', 'pay'),
]


class ActionDetector:
    """Detects actionable sentences and extracts action titles."""

    def __init__(self):
        self._compiled_patterns = [re.compile(p, re.IGNORECASE) for p in ACTION_PATTERNS]
        self._negative_patterns = [re.compile(p, re.IGNORECASE) for p in NON_ACTION_PHRASES]

    def detect(self, text: str) -> List[Dict]:
        """Detect action items from full document text."""
        sentences = self._split_sentences(text)
        actions = []
        for sentence in sentences:
            sentence = sentence.strip()
            if len(sentence) < 15:
                continue
            score = self._score_sentence(sentence)
            if score >= 0.35:
                action = self._extract_action(sentence, score)
                if action:
                    actions.append(action)
        return self._deduplicate(actions)

    def detect_from_pages(self, pages: List[Dict]) -> List[Dict]:
        """Detect actions from page-level text."""
        all_actions = []
        for page in pages:
            page_num = page.get('page_number', 1)
            text = page.get('text', '')
            sentences = self._split_sentences(text)
            for sentence in sentences:
                sentence = sentence.strip()
                if len(sentence) < 15:
                    continue
                score = self._score_sentence(sentence)
                if score >= 0.35:
                    action = self._extract_action(sentence, score)
                    if action:
                        action['source_page'] = page_num
                        all_actions.append(action)
        return self._deduplicate(all_actions)

    def _split_sentences(self, text: str) -> List[str]:
        text = re.sub(r'\n+', ' ', text)
        sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z])', text)
        result = []
        for s in sentences:
            parts = re.split(r'\n\s*[-•*]\s*|\n\s*\d+\.\s+', s)
            result.extend([p.strip() for p in parts if p.strip()])
        return result

    def _score_sentence(self, sentence: str) -> float:
        score = 0.0
        lower = sentence.lower()
        for pattern in self._negative_patterns:
            if pattern.search(sentence):
                score -= 0.5
                break
        if re.search(r'\b(was|were|had|has been|have been)\b', lower):
            score -= 0.2
        pattern_matches = sum(1 for p in self._compiled_patterns if p.search(sentence))
        score += pattern_matches * 0.2
        words = set(lower.split())
        modal_matches = len(MODAL_VERBS & words)
        score += modal_matches * 0.25
        action_matches = len(ACTION_VERBS & words)
        score += action_matches * 0.2
        if re.search(r'\b(by|before|deadline|due|until|within|no later than)\b', lower):
            score += 0.2
        if re.search(r'\b(penalty|penali[sz]e|result in|failure|consequence|deducted|disqualified)\b', lower):
            score += 0.15
        return min(max(score, 0.0), 1.0)

    def _extract_action(self, sentence: str, confidence: float) -> Optional[Dict]:
        title = self._extract_title(sentence)
        if not title:
            return None
        title = re.sub(r'\s+', ' ', title).strip()[:200]
        return {
            'title': title,
            'description': sentence,
            'source_text': sentence,
            'confidence_score': round(confidence, 2),
            'status': 'pending',
            'priority': 'medium',
            'deadline': None,
            'responsible_person': None,
            'source_page': 1,
            'has_warning': False,
            'warning_text': None,
        }

    def _extract_title(self, sentence: str) -> str:
        for pattern, prefix in TITLE_PATTERNS:
            match = re.search(pattern, sentence, re.IGNORECASE)
            if match:
                extracted = match.group(1).strip()
                if len(extracted) > 3:
                    title = f"{prefix.capitalize()} {extracted}"
                    return title[0].upper() + title[1:]
        words = sentence.split()
        if len(words) <= 12:
            return sentence.rstrip('.,;:')
        return ' '.join(words[:10]) + '...'

    def _deduplicate(self, actions: List[Dict]) -> List[Dict]:
        seen = set()
        unique = []
        for action in actions:
            normalized = re.sub(r'\W+', '', action['title'].lower())
            if normalized not in seen:
                seen.add(normalized)
                unique.append(action)
        return unique
