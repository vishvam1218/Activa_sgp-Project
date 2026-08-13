"""
Document Processing Service - Orchestrates the full 15-step pipeline.
"""
import os
import re
import logging
from typing import Optional, List, Dict, Tuple
from datetime import datetime

logger = logging.getLogger(__name__)


class DocumentProcessingService:
    """
    Orchestrates the complete document processing pipeline:
    1. Validate document
    2. Extract full text
    3. Extract page-level text
    4. Clean text
    5. Split into sentences
    6. Detect actionable sentences
    7. Detect dates
    8. Normalize dates
    9. Detect persons/entities
    10. Detect priority
    11. Generate action items
    12. Attach source evidence
    13. Calculate confidence
    14. Generate summary
    15. Return structured response
    """

    def __init__(self):
        from app.nlp.action_detector import ActionDetector
        from app.nlp.deadline_extractor import DeadlineExtractor
        from app.nlp.entity_extractor import EntityExtractor
        from app.nlp.priority_classifier import PriorityClassifier
        from app.nlp.warning_detector import WarningDetector
        from app.nlp.summary_generator import SummaryGenerator
        from app.nlp.syllabus_parser import SyllabusParser

        self.action_detector = ActionDetector()
        self.deadline_extractor = DeadlineExtractor()
        self.entity_extractor = EntityExtractor()
        self.priority_classifier = PriorityClassifier()
        self.warning_detector = WarningDetector()
        self.summary_generator = SummaryGenerator()
        self.syllabus_parser = SyllabusParser()

    def process(self, file_path: str, file_type: str) -> Dict:
        """
        Full pipeline: process a document file and return structured results.
        Returns:
        {
            'success': bool,
            'full_text': str,
            'pages': [{'page_number': int, 'text': str}],
            'action_items': [...],
            'summary': str,
            'page_count': int,
            'warnings': [...],
            'error': str (if failed)
        }
        """
        try:
            # STEP 1: Validate
            if not os.path.exists(file_path):
                return {'success': False, 'error': 'File not found.'}

            file_size = os.path.getsize(file_path)
            if file_size == 0:
                return {'success': False, 'error': 'Document is empty.'}

            # STEP 2 & 3: Extract text + pages
            extraction_result = self._extract_text(file_path, file_type)
            if not extraction_result['success']:
                return extraction_result

            full_text = extraction_result['full_text']
            pages = extraction_result['pages']

            # STEP 4: Clean text
            clean_text = self._clean_text(full_text)

            if len(clean_text.strip()) < 20:
                return {
                    'success': False,
                    'error': 'Document has no readable text content. '
                             'The file may be scanned/image-based or encrypted.'
                }

            # STEP 5-13: Detect actions with source evidence
            action_items = self._detect_actions(pages if pages else [{'page_number': 1, 'text': clean_text}])

            # STEP 14: Summary
            summary_bullets = self.summary_generator.generate(clean_text, num_sentences=5)
            summary = '\n'.join(f'• {s}' for s in summary_bullets)

            # Document-level warnings
            doc_warnings = self.warning_detector.detect_all(clean_text)

            # STEP 15: Unit-wise Syllabus Task Sheet & Difficulty Assessment
            syllabus_task_sheet = self.syllabus_parser.parse_syllabus(clean_text)

            return {
                'success': True,
                'full_text': clean_text,
                'pages': pages,
                'action_items': action_items,
                'summary': summary,
                'page_count': len(pages),
                'warnings': doc_warnings,
                'syllabus_task_sheet': syllabus_task_sheet,
            }

        except Exception as e:
            logger.exception(f"Processing failed for {file_path}: {e}")
            return {'success': False, 'error': f'Processing failed: {str(e)}'}

    def _extract_text(self, file_path: str, file_type: str) -> Dict:
        """Extract text from document based on file type."""
        try:
            if file_type == 'pdf':
                return self._extract_pdf(file_path)
            elif file_type == 'docx':
                return self._extract_docx(file_path)
            elif file_type == 'txt':
                return self._extract_txt(file_path)
            else:
                return {'success': False, 'error': f'Unsupported file type: {file_type}'}
        except Exception as e:
            logger.error(f"Text extraction failed: {e}")
            return {'success': False, 'error': f'Text extraction failed: {str(e)}'}

    def _extract_pdf(self, file_path: str) -> Dict:
        """Extract text from PDF using pdfplumber."""
        try:
            import pdfplumber
        except ImportError:
            return self._extract_pdf_fallback(file_path)

        try:
            pages = []
            full_text_parts = []

            with pdfplumber.open(file_path) as pdf:
                for i, page in enumerate(pdf.pages, start=1):
                    text = page.extract_text() or ''
                    
                    # Extract structured table rows
                    try:
                        tables = page.extract_tables()
                        if tables:
                            table_lines = []
                            for tbl in tables:
                                for row in tbl:
                                    clean_cells = [str(c).strip().replace('\n', ' ') for c in row if c is not None and str(c).strip()]
                                    if clean_cells:
                                        table_lines.append("  ".join(clean_cells))
                            if table_lines:
                                text = text + "\n\n" + "\n".join(table_lines)
                    except Exception as te:
                        logger.warning(f"Table extraction notice: {te}")

                    pages.append({'page_number': i, 'text': text})
                    full_text_parts.append(text)

            full_text = '\n\n'.join(full_text_parts)

            if not full_text.strip():
                return {
                    'success': False,
                    'error': 'PDF contains no extractable text. It may be image-based or encrypted.'
                }

            return {'success': True, 'full_text': full_text, 'pages': pages}

        except Exception as e:
            logger.error(f"pdfplumber failed: {e}")
            # Try fallback
            return self._extract_pdf_fallback(file_path)

    def _extract_pdf_fallback(self, file_path: str) -> Dict:
        """Fallback PDF extraction using PyMuPDF."""
        try:
            import fitz  # PyMuPDF
            doc = fitz.open(file_path)
            pages = []
            full_text_parts = []
            for i, page in enumerate(doc, start=1):
                text = page.get_text()
                pages.append({'page_number': i, 'text': text})
                full_text_parts.append(text)
            doc.close()
            full_text = '\n\n'.join(full_text_parts)
            return {'success': True, 'full_text': full_text, 'pages': pages}
        except Exception as e:
            return {'success': False, 'error': f'PDF extraction failed: {str(e)}'}

    def _extract_docx(self, file_path: str) -> Dict:
        """Extract text from DOCX using python-docx."""
        try:
            from docx import Document as DocxDocument
            doc = DocxDocument(file_path)
            paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
            full_text = '\n'.join(paragraphs)
            # DOCX doesn't have pages natively - split into logical chunks
            chunk_size = max(1, len(paragraphs) // 3) if len(paragraphs) > 3 else len(paragraphs)
            pages = []
            for i, start in enumerate(range(0, len(paragraphs), chunk_size), start=1):
                chunk_text = '\n'.join(paragraphs[start:start + chunk_size])
                if chunk_text.strip():
                    pages.append({'page_number': i, 'text': chunk_text})

            if not pages:
                pages = [{'page_number': 1, 'text': full_text}]

            return {'success': True, 'full_text': full_text, 'pages': pages}
        except Exception as e:
            return {'success': False, 'error': f'DOCX extraction failed: {str(e)}'}

    def _extract_txt(self, file_path: str) -> Dict:
        """Extract text from TXT file."""
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                full_text = f.read()
            pages = [{'page_number': 1, 'text': full_text}]
            return {'success': True, 'full_text': full_text, 'pages': pages}
        except Exception as e:
            return {'success': False, 'error': f'Text file extraction failed: {str(e)}'}

    def _clean_text(self, text: str) -> str:
        """Clean extracted text."""
        # Normalize whitespace
        text = re.sub(r'\r\n', '\n', text)
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r'[ \t]{2,}', ' ', text)
        # Remove non-printable chars except newlines
        text = re.sub(r'[^\x20-\x7E\n]', ' ', text)
        # Remove page numbers (standalone numbers on a line)
        text = re.sub(r'^\s*\d+\s*$', '', text, flags=re.MULTILINE)
        return text.strip()

    def _detect_actions(self, pages: List[Dict]) -> List[Dict]:
        """Run full NLP pipeline on page-level text."""
        actions = self.action_detector.detect_from_pages(pages)

        enriched = []
        for action in actions:
            sentence = action.get('source_text', '')
            source_page = action.get('source_page')

            # Deadline
            deadline_result = self.deadline_extractor.extract(sentence)
            deadline_dt = deadline_result['date'] if deadline_result else None

            # Entity
            responsible = self.entity_extractor.extract_responsible(sentence)

            # Warning
            warning_text = self.warning_detector.detect(sentence)
            has_warning = bool(warning_text)

            # Check for warning in nearby context (same page)
            if not has_warning and source_page is not None:
                page_text = next(
                    (p['text'] for p in pages if p['page_number'] == source_page), ''
                )
                page_warnings = self.warning_detector.detect_all(page_text)
                if page_warnings:
                    has_warning = True
                    warning_text = page_warnings[0]['text']

            # Priority
            priority = self.priority_classifier.classify(
                sentence,
                has_deadline=bool(deadline_dt),
                has_warning=has_warning
            )

            # Adjust confidence based on completeness
            base_confidence = action.get('confidence_score', 0.5)
            if deadline_dt:
                base_confidence = min(base_confidence + 0.05, 0.99)
            if responsible:
                base_confidence = min(base_confidence + 0.03, 0.99)

            enriched.append({
                'title': action['title'],
                'source_text': sentence,
                'source_page': source_page,
                'deadline': deadline_dt,
                'responsible_person': responsible,
                'priority': priority,
                'has_warning': has_warning,
                'warning_text': warning_text,
                'confidence_score': round(base_confidence, 3),
                'extraction_method': action.get('extraction_method', 'nlp'),
            })

        return enriched
