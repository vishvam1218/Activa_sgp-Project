"""
Syllabus Extractor Module - Extracts course metadata, units, topics, subtopics,
hours, prerequisites, objectives, and course outcomes (COs) with source traceability.
"""
import re
from typing import Dict, List, Optional, Tuple


class SyllabusExtractor:
    """
    Extracts structured syllabus metadata and hierarchy (Course -> Units -> Topics -> Subtopics)
    with source traceability (page number, original text snippet, confidence score).
    """

    def __init__(self):
        pass

    def extract(self, full_text: str, pages: List[Dict] = None) -> Dict:
        """
        Main extraction entry point. Returns full course structure dictionary.
        """
        pages = pages or [{'page_number': 1, 'text': full_text}]
        
        # 1. Course Metadata
        meta = self._extract_metadata(full_text)

        # 2. Units, Topics & Subtopics Hierarchy
        units = self._extract_hierarchy(full_text, pages)

        # 3. Prescribed Hours
        total_hrs = meta['total_hours'] or sum(u.get('hours', 0) for u in units)

        return {
            'course_name': meta['course_name'],
            'course_code': meta['course_code'],
            'department': meta['department'],
            'semester': meta['semester'],
            'academic_year': meta['academic_year'],
            'credits': meta['credits'],
            'total_hours': total_hrs or "Not specified",
            'theory_hours': meta['theory_hours'] or "Not specified",
            'practical_hours': meta['practical_hours'] or "Not specified",
            'prerequisites': meta['prerequisites'],
            'objectives': meta['objectives'],
            'outcomes': meta['outcomes'],
            'description': meta['description'],
            'suggested_books': meta['suggested_books'],
            'units': units,
            'total_units': len(units),
            'total_topics': sum(len(u.get('topics', [])) for u in units)
        }

    def _extract_metadata(self, text: str) -> Dict:
        """Extract course level metadata from first 2000 characters."""
        snippet = text[:2500]

        # Course Code (e.g. CS402, IT-301, 2160701, CE 101)
        code_match = re.search(r'\b(?:Course\s*Code|Subject\s*Code|Code)\s*[:\-–]?\s*([A-Z0-9\-\s]{3,12})\b', snippet, re.IGNORECASE)
        if not code_match:
            code_match = re.search(r'\b([A-Z]{2,4}\s*[-–]?\s*\d{3,4})\b', snippet)
        course_code = code_match.group(1).strip() if code_match else None

        # Course Name
        name_match = re.search(r'(?:Course\s*Title|Subject|Course\s*Name|Name\s*of\s*the\s*Course)\s*[:\-–]?\s*([A-Za-z0-9\s,&:\-\–]{4,80})', snippet, re.IGNORECASE)
        if name_match:
            course_name = name_match.group(1).split('\n')[0].strip()
        else:
            # Fallback to first bold/prominent header line
            first_lines = [l.strip() for l in snippet.split('\n') if len(l.strip()) > 5]
            course_name = first_lines[0] if first_lines else "Syllabus Course"

        # Department
        dept_match = re.search(r'(?:Department|Dept\.?|Branch)\s*[:\-–]?\s*([A-Za-z0-9\s,&]{4,60})', snippet, re.IGNORECASE)
        department = dept_match.group(1).split('\n')[0].strip() if dept_match else None

        # Semester
        sem_match = re.search(r'\b(?:Semester|Sem\.?)\s*[:\-–]?\s*([0-9IVXLC]+|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth)\b', snippet, re.IGNORECASE)
        semester = f"Semester {sem_match.group(1).strip()}" if sem_match else None

        # Academic Year
        year_match = re.search(r'\b(?:Academic\s*Year|Year)\s*[:\-–]?\s*(\d{4}[-–]\d{2,4}|\d{4})\b', snippet, re.IGNORECASE)
        academic_year = year_match.group(1).strip() if year_match else None

        # Credits
        cred_match = re.search(r'\b(?:Credits?|Total\s*Credits?)\s*[:\-–]?\s*(\d+(?:\.\d+)?)\b', snippet, re.IGNORECASE)
        credits_val = float(cred_match.group(1)) if cred_match else None

        # Hours
        hrs_match = re.search(r'\b(?:Total\s*Hours?|Hours?)\s*[:\-–]?\s*(\d{1,3})\b', snippet, re.IGNORECASE)
        total_hours = int(hrs_match.group(1)) if hrs_match else None

        theory_match = re.search(r'\b(?:Theory\s*Hours?|L)\s*[:\-–]?\s*(\d{1,2})\b', snippet, re.IGNORECASE)
        theory_hours = int(theory_match.group(1)) if theory_match else None

        pract_match = re.search(r'\b(?:Practical\s*Hours?|P|Lab)\s*[:\-–]?\s*(\d{1,2})\b', snippet, re.IGNORECASE)
        practical_hours = int(pract_match.group(1)) if pract_match else None

        # Prerequisites
        pre_match = re.search(r'(?:Prerequisites?|Pre-requisite)\s*[:\-–]?\s*(.+?)(?=\n\n|\n[A-Z]|$)', text, re.DOTALL | re.IGNORECASE)
        prerequisites = pre_match.group(1).strip()[:300] if pre_match else "Not specified"

        # Course Objectives
        obj_match = re.search(r'(?:Course\s*Objectives?|Objectives?)\s*[:\-–]?\s*(.+?)(?=\n\n|\n[A-Z]|$)', text, re.DOTALL | re.IGNORECASE)
        objectives = obj_match.group(1).strip()[:400] if obj_match else "Not specified"

        # Course Outcomes (COs)
        co_matches = re.findall(r'\b(CO\d+[:\-–]?.+?)(?=\n|CO\d+|$)', text, re.IGNORECASE)
        outcomes = "\n".join(co_matches[:6]) if co_matches else "Not specified"

        # Books
        book_matches = re.findall(r'(?:Textbook|Reference|Book)[s]?\s*[:\-–]?\s*(.+?)(?=\n\n|$)', text, re.DOTALL | re.IGNORECASE)
        books = "\n".join(b.strip() for b in book_matches[:4]) if book_matches else "Not specified"

        return {
            'course_name': course_name,
            'course_code': course_code,
            'department': department,
            'semester': semester,
            'academic_year': academic_year,
            'credits': credits_val,
            'total_hours': total_hours,
            'theory_hours': theory_hours,
            'practical_hours': practical_hours,
            'prerequisites': prerequisites,
            'objectives': objectives,
            'outcomes': outcomes,
            'description': objectives if objectives != "Not specified" else "Not specified",
            'suggested_books': books,
        }

    def _extract_hierarchy(self, text: str, pages: List[Dict]) -> List[Dict]:
        """
        Extract Units -> Topics -> Subtopics with page numbers and source snippets.
        """
        lines = [line.strip() for line in text.split('\n') if line.strip()]

        unit_regex = re.compile(
            r'^(?:unit|module|chapter|section)\s*[:\-–]?\s*([0-9ivxlcdm]+)\s*[:\-–]?\s*(.*)$',
            re.IGNORECASE
        )
        table_unit_regex = re.compile(
            r'^(?:unit\s*)?([1-9]|1[0-2])(?:\s*\||\s+[\.\:\-]?)\s*([A-Za-z0-9\s,\-–&/:\(\)]+?)(?:\s*\||\s+)(\d{1,2})\s*(?:hours?|hrs?)?$',
            re.IGNORECASE
        )

        units = []
        current_unit = None

        for line in lines:
            if 'Detailed Syllabus' in line or (line.startswith('Unit') and 'Topic' in line and 'Hours' in line):
                continue

            match_std = unit_regex.match(line)
            match_tbl = table_unit_regex.match(line)

            if match_std and not line.startswith('•') and not line.startswith('-') and not line.startswith('*'):
                if current_unit: units.append(current_unit)
                num = match_std.group(1).upper()
                title = match_std.group(2).strip() or f"Unit {num}"
                
                # Check for hours
                hrs = None
                h_m = re.search(r'(\d{1,2})\s*(?:hours?|hrs?)?$', title, re.IGNORECASE)
                if h_m:
                    hrs = int(h_m.group(1))
                    title = title[:h_m.start()].strip()

                page_num, snippet = self._find_source(title, pages)

                current_unit = {
                    'unit_number': f"Unit {num}",
                    'title': title,
                    'hours': hrs,
                    'source_page': page_num,
                    'source_text': snippet,
                    'confidence_score': 0.94,
                    'raw_lines': []
                }

            elif match_tbl and not line.startswith('•') and not line.startswith('-') and not line.startswith('*'):
                if current_unit: units.append(current_unit)
                num = match_tbl.group(1).upper()
                title = match_tbl.group(2).strip()
                hrs = int(match_tbl.group(3)) if match_tbl.group(3) else None

                page_num, snippet = self._find_source(title, pages)

                current_unit = {
                    'unit_number': f"Unit {num}",
                    'title': title,
                    'hours': hrs,
                    'source_page': page_num,
                    'source_text': snippet,
                    'confidence_score': 0.96,
                    'raw_lines': []
                }

            elif current_unit:
                current_unit['raw_lines'].append(line)

        if current_unit: units.append(current_unit)

        # Fallback if no explicit units found
        if not units:
            units = self._fallback_units(lines, pages)

        # Process Topics and Subtopics for each unit
        processed_units = []
        for idx, u in enumerate(units, start=1):
            topics = self._extract_topics_and_subtopics(u['raw_lines'], pages, u['unit_number'])
            processed_units.append({
                'unit_number': u['unit_number'],
                'title': u['title'],
                'description': u.get('source_text', '')[:250],
                'hours': u.get('hours') or max(len(topics) * 2, 4),
                'source_page': u['source_page'],
                'source_text': u['source_text'],
                'confidence_score': u['confidence_score'],
                'topics': topics
            })

        return processed_units

    def _extract_topics_and_subtopics(self, lines: List[str], pages: List[Dict], unit_num: str) -> List[Dict]:
        """Extract individual topics and nested subtopics."""
        topics = []
        
        for line in lines:
            cleaned = re.sub(r'^[•\-\*\d\.\)\s]+', '', line).strip()
            if not cleaned or len(cleaned) < 4:
                continue

            # Classify topic type (theory, programming, mathematical, practical)
            t_type = self._classify_topic_type(cleaned)
            
            # Check for subtopics separated by semicolons or commas
            subtopics = []
            if ';' in cleaned:
                parts = [p.strip() for p in cleaned.split(';') if len(p.strip()) > 3]
                main_topic = parts[0]
                for sub in parts[1:]:
                    subtopics.append({'title': sub, 'description': 'Not specified'})
            elif ',' in cleaned and len(cleaned.split(',')) > 3:
                parts = [p.strip() for p in cleaned.split(',') if len(p.strip()) > 3]
                main_topic = parts[0]
                for sub in parts[1:]:
                    subtopics.append({'title': sub, 'description': 'Not specified'})
            else:
                main_topic = cleaned

            page_num, snippet = self._find_source(main_topic, pages)

            topics.append({
                'title': main_topic[:100],
                'description': f"Extracted from {unit_num} curriculum topics.",
                'topic_type': t_type,
                'hours': 2,
                'status': 'not_started',
                'source_page': page_num,
                'source_text': snippet,
                'confidence_score': 0.92,
                'subtopics': subtopics
            })

        if not topics:
            topics.append({
                'title': f"{unit_num} Core Topics",
                'description': "General topics covered in this unit.",
                'topic_type': 'theory',
                'hours': 4,
                'status': 'not_started',
                'source_page': 1,
                'source_text': '',
                'confidence_score': 0.85,
                'subtopics': []
            })

        return topics[:8]

    def _classify_topic_type(self, title: str) -> str:
        """Classify topic as theory, programming, mathematical, or practical."""
        title_lower = title.lower()
        
        prog_kw = ['code', 'syntax', 'programming', 'implementation', 'class', 'function', 'object', 'script', 'python', 'java', 'c++']
        math_kw = ['equation', 'formula', 'theorem', 'derivation', 'calculus', 'probability', 'proof', 'matrix', 'algebra', 'vector']
        pract_kw = ['lab', 'practical', 'experiment', 'workbench', 'execution', 'exercise', 'demonstration', 'testing']

        if any(k in title_lower for k in prog_kw): return 'programming'
        if any(k in title_lower for k in math_kw): return 'mathematical'
        if any(k in title_lower for k in pract_kw): return 'practical'
        return 'theory'

    def _find_source(self, query: str, pages: List[Dict]) -> Tuple[int, str]:
        """Find page number and source snippet for traceability."""
        query_word = query.split()[0].lower() if query else ''
        for p in pages:
            if query_word and query_word in p.get('text', '').lower():
                return (p['page_number'], p['text'][:300])
        return (1, query[:200])

    def _fallback_units(self, lines: List[str], pages: List[Dict]) -> List[Dict]:
        """Fallback units when explicit Unit X labels are absent."""
        chunks = [lines[i:i+6] for i in range(0, len(lines), 6)]
        units = []
        for idx, chunk in enumerate(chunks[:5], start=1):
            title = chunk[0][:60] if chunk else f"Unit {idx}"
            units.append({
                'unit_number': f"Unit {idx}",
                'title': title,
                'hours': 6,
                'source_page': 1,
                'source_text': " ".join(chunk)[:300],
                'confidence_score': 0.80,
                'raw_lines': chunk
            })
        return units
