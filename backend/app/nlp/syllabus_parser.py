"""
Syllabus Parser Module - Converts course syllabus documents into unit-wise task sheets
with work difficulty ratings, estimated completion hours, and actionable study tasks.
"""
import re
import math
from typing import Dict, List, Tuple, Optional


class SyllabusParser:
    """
    Parses syllabus and curriculum documents to generate structured, unit-wise task sheets
    complete with work difficulty classification and estimated study effort.
    """

    SYLLABUS_KEYWORDS = [
        'unit', 'module', 'chapter', 'syllabus', 'course', 'curriculum', 'credits',
        'prerequisites', 'learning outcomes', 'course code', 'lecture', 'tutorial',
        'practical', 'laboratory', 'examination', 'marking scheme', 'textbook',
        'reference books', 'topics', 'weightage', 'evaluation', 'semester'
    ]

    DIFFICULTY_HIGH_KEYWORDS = [
        'advanced', 'analysis', 'design', 'optimization', 'complexity', 'proof',
        'algorithm', 'architecture', 'synthesis', 'distributed', 'security',
        'quantum', 'calculus', 'theorem', 'concurrency', 'kernel', 'compilation',
        'stochastic', 'neural', 'deep learning', 'cryptography', 'embedded'
    ]

    DIFFICULTY_MEDIUM_KEYWORDS = [
        'implementation', 'structure', 'application', 'processing', 'model',
        'network', 'database', 'interface', 'protocol', 'management',
        'object-oriented', 'methodology', 'framework', 'pipeline', 'transformation'
    ]

    def __init__(self):
        pass

    def is_syllabus(self, text: str) -> Tuple[bool, float]:
        """
        Determines whether the given text is a syllabus / course outline.
        Returns (is_syllabus, confidence_score).
        """
        text_lower = text.lower()
        matches = sum(1 for kw in self.SYLLABUS_KEYWORDS if kw in text_lower)
        
        # Check for Unit/Module patterns
        unit_pattern_matches = len(re.findall(r'(?i)\b(?:unit|module|chapter)\s*[-:\dIVXLCDM]+', text))

        score = (matches / len(self.SYLLABUS_KEYWORDS)) * 0.6 + min(unit_pattern_matches * 0.1, 0.4)
        confidence = round(min(max(score, 0.0), 1.0), 2)
        
        # True if confidence >= 0.25 or explicit unit matches found
        return (confidence >= 0.25 or unit_pattern_matches >= 2, confidence)

    def parse_syllabus(self, text: str) -> Dict:
        """
        Parse text into a unit-wise task sheet with difficulty ratings.
        """
        is_syl, confidence = self.is_syllabus(text)
        
        # Extract raw units
        units_raw = self._extract_units(text)
        
        # If no explicit units detected, generate structured units from text chunks
        if not units_raw:
            units_raw = self._fallback_unit_segmentation(text)

        parsed_units = []
        total_hours = 0
        difficulty_scores = []

        for idx, u_raw in enumerate(units_raw, start=1):
            unit_info = self._process_unit(u_raw, idx)
            parsed_units.append(unit_info)
            total_hours += unit_info['estimated_hours']
            difficulty_scores.append(unit_info['difficulty_score'])

        # Calculate overall difficulty
        avg_difficulty = sum(difficulty_scores) / max(len(difficulty_scores), 1)
        overall_difficulty, overall_badge = self._get_difficulty_level(avg_difficulty)

        total_tasks = sum(len(u['tasks']) for u in parsed_units)

        return {
            'is_syllabus': is_syl,
            'confidence_score': confidence,
            'total_units': len(parsed_units),
            'total_tasks': total_tasks,
            'total_estimated_hours': total_hours,
            'overall_difficulty': overall_difficulty,
            'overall_difficulty_badge': overall_badge,
            'overall_difficulty_score': round(avg_difficulty, 1),
            'units': parsed_units
        }

    def _extract_units(self, text: str) -> List[Dict]:
        """
        Extract units/modules from text using regex boundary detection,
        supporting both standard headers and tabular syllabus structures (like DE.pdf).
        """
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        
        # 1. Standard headers (Unit 1: Data Engineering, Module 1: ...)
        unit_header_regex = re.compile(
            r'^(?:unit|module|chapter|section|part)\s*[:\-–]?\s*([0-9ivxlcdm]+)\s*[:\-–]?\s*(.*)$',
            re.IGNORECASE
        )
        
        # 2. Tabular row headers (1 Data Engineering 3, 1 | Data Engineering | 03)
        table_row_regex = re.compile(
            r'^(?:unit\s*)?([1-9]|1[0-2])(?:\s*\||\s+[\.\:\-]?)\s*([A-Za-z0-9\s,\-–&/:\(\)]+?)(?:\s*\||\s+)(\d{1,2})\s*(?:hours?|hrs?)?$',
            re.IGNORECASE
        )

        units = []
        current_unit = None

        for line in lines:
            if 'Detailed Syllabus' in line or (line.startswith('Unit') and 'Topic' in line and 'Hours' in line):
                continue

            match_std = unit_header_regex.match(line)
            match_tbl = table_row_regex.match(line)

            if match_std and not line.startswith('•') and not line.startswith('-') and not line.startswith('*'):
                if current_unit and (current_unit['content'] or current_unit['title']):
                    units.append(current_unit)
                
                num_str = match_std.group(1).upper()
                title_str = match_std.group(2).strip() or f"Unit {num_str}"
                
                hours = None
                h_match = re.search(r'(?:hours?|hrs?|\:)?\s*(\d{1,2})\s*(?:hours?|hrs?)?$', title_str, re.IGNORECASE)
                if h_match and not title_str.startswith('http'):
                    try:
                        hours = int(h_match.group(1))
                        title_str = title_str[:h_match.start()].strip()
                    except ValueError:
                        pass

                current_unit = {
                    'unit_number': f"Unit {num_str}",
                    'title': title_str or f"Unit {num_str}",
                    'prescribed_hours': hours,
                    'content': []
                }

            elif match_tbl and not line.startswith('•') and not line.startswith('-') and not line.startswith('*'):
                if current_unit and (current_unit['content'] or current_unit['title']):
                    units.append(current_unit)
                
                num_str = match_tbl.group(1).upper()
                title_str = match_tbl.group(2).strip()
                hours_str = match_tbl.group(3)
                hours = int(hours_str) if hours_str else None

                current_unit = {
                    'unit_number': f"Unit {num_str}",
                    'title': title_str,
                    'prescribed_hours': hours,
                    'content': []
                }

            elif current_unit:
                current_unit['content'].append(line)

        if current_unit and (current_unit['content'] or current_unit['title']):
            units.append(current_unit)

        return units

    def _fallback_unit_segmentation(self, text: str) -> List[Dict]:
        """
        Fallback segmentation when explicit "Unit X" tags are absent.
        Splits text into 3 to 5 logical study units based on paragraphs & headings.
        """
        paragraphs = [p.strip() for p in re.split(r'\n{2,}', text) if len(p.strip()) > 30]
        if not paragraphs:
            paragraphs = [line.strip() for line in text.split('\n') if len(line.strip()) > 20]

        if not paragraphs:
            paragraphs = ["General Course Topics & Learning Outcomes"]

        # Group paragraphs into 3-5 units
        num_units = min(max(3, len(paragraphs) // 3), 5)
        chunk_size = math.ceil(len(paragraphs) / num_units)

        units = []
        for i in range(num_units):
            chunk = paragraphs[i * chunk_size : (i + 1) * chunk_size]
            if not chunk:
                continue
            
            title = chunk[0].split('.')[0][:60].strip() or f"Unit {i+1}: Module Topics"
            units.append({
                'unit_number': f"Unit {i+1}",
                'title': title,
                'content': chunk
            })

        return units

    def _process_unit(self, raw_unit: Dict, idx: int) -> Dict:
        """
        Processes unit content, extracts subtopics & tasks, and calculates difficulty & effort.
        """
        content_lines = raw_unit.get('content', [])
        unit_text = ' '.join(content_lines) if isinstance(content_lines, list) else str(content_lines)
        
        title = raw_unit.get('title', f"Unit {idx}")
        unit_number = raw_unit.get('unit_number', f"Unit {idx}")
        prescribed_hours = raw_unit.get('prescribed_hours')

        # Extract topics / bullet items
        topics = self._extract_topics(content_lines, unit_text)

        # Calculate unit difficulty
        difficulty_score, difficulty_level, badge, reason = self._assess_difficulty(unit_text, topics)

        # Generate actionable tasks
        tasks = []
        unit_hours = 0

        for t_idx, topic in enumerate(topics, start=1):
            t_diff_score, t_diff_level, t_badge, t_reason = self._assess_difficulty(topic, [topic])
            
            # Hours based on difficulty
            hours_map = {'Easy': 1, 'Medium': 2, 'Hard': 3, 'Advanced': 4}
            t_hours = hours_map.get(t_diff_level, 2)
            unit_hours += t_hours

            priority_map = {'Easy': 'low', 'Medium': 'medium', 'Hard': 'high', 'Advanced': 'high'}
            priority = priority_map.get(t_diff_level, 'medium')

            tasks.append({
                'id': f"u{idx}_t{t_idx}",
                'task_number': f"{idx}.{t_idx}",
                'title': f"Study & Master: {topic[:80]}",
                'topic': topic,
                'difficulty': t_diff_level,
                'difficulty_badge': t_badge,
                'difficulty_score': t_diff_score,
                'difficulty_reason': t_reason,
                'estimated_hours': t_hours,
                'priority': priority,
                'status': 'pending',
                'unit_name': unit_number,
            })

        # Use prescribed hours from syllabus if available (e.g. 3, 6, 6, 10, 10, 10 from DE.pdf)
        if prescribed_hours and prescribed_hours > 0:
            unit_hours = prescribed_hours

        if not tasks:
            # Create default unit task
            tasks.append({
                'id': f"u{idx}_t1",
                'task_number': f"{idx}.1",
                'title': f"Complete {unit_number}: {title[:60]}",
                'topic': title,
                'difficulty': difficulty_level,
                'difficulty_badge': badge,
                'difficulty_score': difficulty_score,
                'difficulty_reason': reason,
                'estimated_hours': 5,
                'priority': 'medium',
                'status': 'pending',
                'unit_name': unit_number,
            })
            unit_hours = 5

        return {
            'unit_number': unit_number,
            'title': title,
            'description': unit_text[:250] + ('...' if len(unit_text) > 250 else ''),
            'difficulty': difficulty_level,
            'difficulty_badge': badge,
            'difficulty_score': difficulty_score,
            'difficulty_reason': reason,
            'estimated_hours': unit_hours,
            'task_count': len(tasks),
            'tasks': tasks
        }

    def _extract_topics(self, content_lines: List[str], full_unit_text: str) -> List[str]:
        """
        Extract topics and sub-topics from unit content lines.
        """
        topics = []
        
        # Look for bullet points or commas or semicolons
        for line in content_lines:
            cleaned = re.sub(r'^[•\-\*\d\.\)\s]+', '', line).strip()
            if not cleaned or len(cleaned) < 5:
                continue
            
            # If line has sub-items separated by commas or semicolons
            if ';' in cleaned:
                sub_parts = [p.strip() for p in cleaned.split(';') if len(p.strip()) > 5]
                topics.extend(sub_parts[:4])
            elif len(cleaned.split(',')) > 3:
                sub_parts = [p.strip() for p in cleaned.split(',') if len(p.strip()) > 5]
                topics.extend(sub_parts[:4])
            else:
                topics.append(cleaned[:120])

        # If too few, split full text by punctuation
        if len(topics) < 2:
            parts = [p.strip() for p in re.split(r'[\.\;\n]', full_unit_text) if len(p.strip()) > 10]
            topics = parts[:5]

        return topics[:8]  # Limit to 8 topics per unit for clean UI presentation

    def _assess_difficulty(self, text: str, topics: List[str]) -> Tuple[float, str, str, str]:
        """
        Evaluates the work difficulty of a unit/topic.
        Returns (score, level_name, badge_color, rationale_description).
        """
        text_lower = text.lower()

        high_count = sum(1 for kw in self.DIFFICULTY_HIGH_KEYWORDS if kw in text_lower)
        med_count = sum(1 for kw in self.DIFFICULTY_MEDIUM_KEYWORDS if kw in text_lower)
        length_factor = min(len(text) / 500.0, 2.0)

        raw_score = 3.0 + (high_count * 1.5) + (med_count * 0.8) + (length_factor * 0.5)
        score = round(min(max(raw_score, 1.0), 10.0), 1)

        level, badge = self._get_difficulty_level(score)

        # Generate reason
        if level == 'Advanced':
            reason = "High complexity unit featuring advanced theory, mathematical models, or system design."
        elif level == 'Hard':
            reason = "Challenging technical concepts requiring problem-solving, algorithms, and deep analysis."
        elif level == 'Medium':
            reason = "Moderate difficulty covering standard implementations, application models, and structures."
        else:
            reason = "Introductory & foundational topic focusing on core concepts and basic principles."

        return (score, level, badge, reason)

    def _get_difficulty_level(self, score: float) -> Tuple[str, str]:
        """
        Map numerical score (1.0 to 10.0) to difficulty level and color badge.
        """
        if score >= 7.5:
            return ('Advanced', 'purple')
        elif score >= 5.5:
            return ('Hard', 'red')
        elif score >= 3.5:
            return ('Medium', 'amber')
        else:
            return ('Easy', 'green')
