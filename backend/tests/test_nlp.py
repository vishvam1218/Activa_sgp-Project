"""
Tests for NLP components - action detection, deadline extraction, priority classification.
"""
import pytest
from app.nlp.action_detector import ActionDetector
from app.nlp.deadline_extractor import DeadlineExtractor
from app.nlp.priority_classifier import PriorityClassifier
from app.nlp.warning_detector import WarningDetector
from app.nlp.entity_extractor import EntityExtractor


class TestActionDetector:
    def setup_method(self):
        self.detector = ActionDetector()

    def test_detects_submit_action(self):
        text = "Students must submit the report by Friday."
        actions = self.detector.detect(text)
        assert len(actions) >= 1
        assert any('submit' in a['title'].lower() for a in actions)

    def test_detects_mandatory_action(self):
        text = "All teams must register before 5 PM."
        actions = self.detector.detect(text)
        assert len(actions) >= 1

    def test_no_false_positive_encouragement(self):
        text = "Students are encouraged to attend the seminar."
        actions = self.detector.detect(text)
        # Should detect as low-confidence or not at all
        # Encouraged is a low-priority signal
        for a in actions:
            assert a['confidence_score'] < 0.9

    def test_no_false_positive_past_tense(self):
        text = "The document was submitted yesterday."
        actions = self.detector.detect(text)
        # Past tense should not be a high-confidence action
        for a in actions:
            assert a['confidence_score'] < 0.7

    def test_failure_penalty_action(self):
        text = "Failure to comply may result in a penalty."
        actions = self.detector.detect(text)
        assert len(actions) >= 1

    def test_multi_sentence(self):
        text = (
            "All project groups must submit the final project report by 25 August 2026. "
            "Group leaders are required to upload the report to the department portal before 5:00 PM. "
            "Each group must also prepare a presentation for the final review."
        )
        actions = self.detector.detect(text)
        assert len(actions) >= 2

    def test_confidence_range(self):
        text = "Students must complete the registration form before Friday."
        actions = self.detector.detect(text)
        for a in actions:
            assert 0.0 <= a['confidence_score'] <= 1.0

    def test_title_extraction(self):
        text = "Submit the final report by August 25."
        actions = self.detector.detect(text)
        assert len(actions) >= 1
        # Title should be meaningful
        assert len(actions[0]['title']) > 5


class TestDeadlineExtractor:
    def setup_method(self):
        self.extractor = DeadlineExtractor()

    def test_extract_full_date(self):
        text = "Submit the report by 25 August 2026."
        result = self.extractor.extract(text)
        assert result is not None
        assert result['date'].year == 2026
        assert result['date'].month == 8
        assert result['date'].day == 25

    def test_extract_relative_tomorrow(self):
        text = "Submit before tomorrow at 5 PM."
        result = self.extractor.extract(text)
        assert result is not None

    def test_extract_within_days(self):
        text = "Complete within 3 days."
        result = self.extractor.extract(text)
        assert result is not None
        assert result['date'] is not None

    def test_extract_before_friday(self):
        text = "The submission must be done before Friday."
        result = self.extractor.extract(text)
        # May or may not detect depending on context
        # Should not crash
        assert result is None or result['date'] is not None

    def test_no_date_returns_none(self):
        text = "This is a general statement about the project."
        result = self.extractor.extract(text)
        assert result is None

    def test_month_only_not_extracted(self):
        text = "The project is about natural language processing."
        result = self.extractor.extract(text)
        assert result is None


class TestPriorityClassifier:
    def setup_method(self):
        self.classifier = PriorityClassifier()

    def test_high_priority_must(self):
        text = "Students must submit the report."
        assert self.classifier.classify(text) == 'high'

    def test_high_priority_mandatory(self):
        text = "Registration is mandatory for all students."
        assert self.classifier.classify(text) == 'high'

    def test_high_priority_with_deadline(self):
        text = "Complete the form."
        assert self.classifier.classify(text, has_deadline=True) == 'high'

    def test_high_priority_with_warning(self):
        text = "Attend the session."
        assert self.classifier.classify(text, has_warning=True) == 'high'

    def test_low_priority_optional(self):
        text = "Students may optionally attend the workshop."
        assert self.classifier.classify(text) == 'low'

    def test_medium_priority_should(self):
        text = "Students should review the guidelines."
        result = self.classifier.classify(text)
        assert result in ('medium', 'high')

    def test_penalty_is_high(self):
        text = "Failure to submit will result in a penalty."
        assert self.classifier.classify(text) == 'high'


class TestWarningDetector:
    def setup_method(self):
        self.detector = WarningDetector()

    def test_detect_penalty(self):
        text = "Late submission will result in a penalty."
        warning = self.detector.detect(text)
        assert warning is not None

    def test_detect_marks_deduction(self):
        text = "Marks will be deducted for late submissions."
        warning = self.detector.detect(text)
        assert warning is not None

    def test_detect_disqualification(self):
        text = "Any student found without valid ID will be immediately disqualified."
        warning = self.detector.detect(text)
        assert warning is not None

    def test_detect_not_permitted(self):
        text = "Students who fail to register will not be permitted to appear for the examination."
        warning = self.detector.detect(text)
        assert warning is not None

    def test_no_warning_normal_sentence(self):
        text = "The seminar will be held on Monday."
        warning = self.detector.detect(text)
        assert warning is None

    def test_detect_plagiarism_warning(self):
        text = "Plagiarism will result in zero marks for all involved students."
        warning = self.detector.detect(text)
        assert warning is not None


class TestEntityExtractor:
    def setup_method(self):
        self.extractor = EntityExtractor()

    def test_extract_group_leaders(self):
        text = "Group leaders are required to upload the report."
        entity = self.extractor.extract_responsible(text)
        assert entity == 'Group Leaders'

    def test_extract_all_students(self):
        text = "All students must register before August 15."
        entity = self.extractor.extract_responsible(text)
        assert entity is not None
        assert 'student' in entity.lower() or 'Student' in entity

    def test_extract_coordinator(self):
        text = "Group coordinators must submit the list of attendees."
        entity = self.extractor.extract_responsible(text)
        assert entity is not None

    def test_no_entity_general(self):
        text = "The report must be minimum 60 pages."
        entity = self.extractor.extract_responsible(text)
        # May or may not extract - should not crash
        assert entity is None or isinstance(entity, str)
