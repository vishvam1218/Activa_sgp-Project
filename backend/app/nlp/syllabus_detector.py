"""
Syllabus Detector Module - Multi-signal document classification engine.
Classifies documents into Syllabus, Notice, Assignment, Project Guidelines,
Circular, Meeting Document, or General Document with confidence scores.
"""
import re
from typing import Dict, Tuple


class SyllabusDetector:
    """
    Multi-signal classifier evaluating vocabulary, document structure, section headers,
    and metadata patterns to determine document type.
    """

    DOCUMENT_SIGNALS = {
        'Syllabus': [
            'syllabus', 'course', 'subject', 'unit', 'module', 'chapter', 'topics',
            'learning objectives', 'course outcomes', 'teaching scheme', 'curriculum',
            'contents', 'practical', 'theory', 'examination', 'marks', 'credits',
            'semester', 'prerequisite', 'reference books', 'textbooks', 'co1', 'co2', 'co3'
        ],
        'Notice': [
            'notice', 'announcement', 'attention', 'date', 'signed', 'bharmal', 'principal',
            'director', 'office', 'registrar', 'informed', 'deadline', 'hereby'
        ],
        'Assignment': [
            'assignment', 'homework', 'submission date', 'questions', 'total marks',
            'due date', 'problem 1', 'problem 2', 'q1', 'q2', 'submit', 'roll no'
        ],
        'Project Guidelines': [
            'project', 'guidelines', 'abstract', 'capstone', 'synopsis', 'guide',
            'team members', 'deliverables', 'viva', 'report', 'architecture', 'github'
        ],
        'Circular': [
            'circular', 'ref no', 'all students', 'all faculty', 'compliance',
            'memorandum', 'policy', 'enclosed', 'order'
        ],
        'Meeting Document': [
            'minutes of meeting', 'mom', 'agenda', 'attendees', 'present', 'absent',
            'action items', 'discussion', 'adjourned', 'chairperson'
        ]
    }

    def __init__(self):
        pass

    def classify(self, text: str) -> Dict:
        """
        Classifies document text and calculates confidence scores for all categories.
        Returns:
        {
            'document_type': str,
            'confidence': float, # 0.0 to 1.0
            'confidence_percent': int,
            'is_syllabus': bool,
            'needs_user_confirmation': bool,
            'scores': { 'Syllabus': float, ... }
        }
        """
        if not text or len(text.strip()) < 15:
            return {
                'document_type': 'General Document',
                'confidence': 0.50,
                'confidence_percent': 50,
                'is_syllabus': False,
                'needs_user_confirmation': False,
                'scores': {'General Document': 0.50}
            }

        text_lower = text.lower()
        word_count = len(text_lower.split())

        scores = {}
        for doc_type, keywords in self.DOCUMENT_SIGNALS.items():
            matches = sum(1 for kw in keywords if kw in text_lower)
            # Normalize by keyword set length
            ratio = matches / len(keywords)
            
            # Additional structural weights for Syllabus
            if doc_type == 'Syllabus':
                unit_pattern_matches = len(re.findall(r'(?i)\b(?:unit|module|chapter)\s*[-:\dIVXLCDM]+', text))
                if unit_pattern_matches >= 2:
                    ratio += min(unit_pattern_matches * 0.12, 0.45)

            scores[doc_type] = round(min(ratio * 2.2, 0.99), 2)

        # Determine best match
        best_type = max(scores, key=scores.get)
        best_score = scores[best_type]

        # Default to General Document if score is too low across the board
        if best_score < 0.20:
            best_type = 'General Document'
            best_score = 0.60

        is_syllabus = (best_type == 'Syllabus') or (scores.get('Syllabus', 0) >= 0.40)
        needs_confirmation = is_syllabus and (scores.get('Syllabus', 0) < 0.70)

        return {
            'document_type': best_type,
            'confidence': best_score,
            'confidence_percent': int(best_score * 100),
            'is_syllabus': is_syllabus,
            'needs_user_confirmation': needs_confirmation,
            'scores': scores
        }
