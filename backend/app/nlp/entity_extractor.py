"""
Entity Extractor - Detects responsible persons/groups from text.
Uses rule-based patterns for academic/office document contexts.
"""
import re
from typing import Optional, List


# Academic/office responsible entity patterns
ENTITY_PATTERNS = [
    # Named roles
    (r'\b(group\s+leaders?)\b', 'Group Leaders'),
    (r'\b(class\s+representatives?|CR)\b', 'Class Representative'),
    (r'\b(faculty\s+coordinators?|faculty\s+mentors?|faculty\s+advisors?)\b', 'Faculty Coordinator'),
    (r'\b(project\s+(?:team|group)s?)\b', 'Project Team'),
    (r'\b(team\s+leaders?)\b', 'Team Leader'),
    (r'\b(department\s+(?:head|office|coordinator))\b', 'Department Office'),
    (r'\b(training\s+and\s+placement\s+(?:cell|officer|office)|T&P)\b', 'T&P Cell'),
    (r'\b(examination\s+(?:cell|controller|office))\b', 'Examination Cell'),
    (r'\b(subject\s+teachers?|course\s+instructors?)\b', 'Subject Teacher'),
    (r'\b(principal|dean|hod|head\s+of\s+department)\b', 'Head of Department'),
    # Student groups
    (r'\b(all\s+students?|every\s+student)\b', 'All Students'),
    (r'\b(all\s+(?:final\s+year|semester\s+\w+)\s+students?)\b', 'Students'),
    (r'\b(all\s+(?:groups?|teams?))\b', 'All Groups'),
    (r'\b(each\s+(?:group|team|student))\b', 'Each Group/Student'),
    (r'\b(participants?)\b', 'Participants'),
    (r'\b(candidates?)\b', 'Candidates'),
    (r'\b(interns?)\b', 'Interns'),
    # Generic
    (r'\b(students?\s+of\s+semester\s+\w+)\b', 'Students'),
    (r'\b(group\s+coordinators?)\b', 'Group Coordinators'),
]

# Named person patterns (proper nouns after "Mr/Ms/Dr/Prof")
NAMED_PERSON_PATTERN = re.compile(
    r'\b(?:Mr\.?|Ms\.?|Mrs\.?|Dr\.?|Prof\.?)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)',
    re.IGNORECASE
)

# "Assigned to" pattern
ASSIGNED_TO_PATTERN = re.compile(
    r'\b(?:assigned\s+to|responsibility\s+of|handled\s+by|coordinated\s+by|'
     r'submitted\s+by|reported\s+to)\s+([A-Za-z\s]+?)(?:[.,;]|$)',
    re.IGNORECASE
)


class EntityExtractor:
    """Extracts responsible persons/entities from text."""

    def __init__(self):
        self._compiled_patterns = [
            (re.compile(p, re.IGNORECASE), label)
            for p, label in ENTITY_PATTERNS
        ]

    def extract_responsible(self, sentence: str) -> Optional[str]:
        """
        Extract the responsible entity from a sentence.
        Returns a string label or None.
        """
        # Named person (e.g., "Dr. Mehta")
        named_match = NAMED_PERSON_PATTERN.search(sentence)
        if named_match:
            return named_match.group(0)

        # "Assigned to" style
        assigned_match = ASSIGNED_TO_PATTERN.search(sentence)
        if assigned_match:
            return assigned_match.group(1).strip().rstrip('.,')

        # Match role patterns
        for pattern, label in self._compiled_patterns:
            if pattern.search(sentence):
                return label

        # Generic subject extraction (who must do something)
        # "All X must/should/are required to..."
        subject_match = re.match(
            r'^(All\s+\w+(?:\s+\w+){0,3})\s+(?:must|shall|should|are\s+required|will\s+be\s+required)',
            sentence.strip(),
            re.IGNORECASE
        )
        if subject_match:
            return subject_match.group(1).strip()

        # "Each X must..."
        each_match = re.match(
            r'^Each\s+(\w+(?:\s+\w+)?)\s+(?:must|shall|should|will)',
            sentence.strip(),
            re.IGNORECASE
        )
        if each_match:
            return f"Each {each_match.group(1)}"

        return None

    def extract_all_entities(self, text: str) -> List[str]:
        """Extract all unique entities from a block of text."""
        found = []
        sentences = re.split(r'[.!?\n]', text)
        for sentence in sentences:
            entity = self.extract_responsible(sentence)
            if entity and entity not in found:
                found.append(entity)
        return found
