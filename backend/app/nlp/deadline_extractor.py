"""
Deadline Extractor - Detects and normalizes dates/deadlines from text.
Uses dateparser + regex patterns for robust date extraction.
"""
import re
import dateparser
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Tuple


# Patterns that indicate a deadline context
DEADLINE_CONTEXT_PATTERNS = [
    r'\b(?:by|before|until|no later than|due|deadline|last date|on or before|submit by)\b\s+(.{3,60}?)(?:[.,;]|$)',
    r'\b(?:within)\b\s+(\d+\s+(?:days?|weeks?|hours?|months?))',
    r'\b(?:due date|deadline|last date)\s*[:is]\s*(.{3,60}?)(?:[.,;]|$)',
    r'\b(?:on)\s+(\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4})',
    r'\b(?:by|before)\s+(tomorrow|today|next\s+\w+)',
]

# Months for regex
MONTHS = (
    'January|February|March|April|May|June|July|August|September|October|November|December|'
    'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'
)

# Direct date patterns (regex)
DATE_REGEX_PATTERNS = [
    # "25 August 2026" or "25th August 2026"
    rf'\b(\d{{1,2}})(?:st|nd|rd|th)?\s+({MONTHS}),?\s+(\d{{4}})\b',
    # "August 25, 2026"
    rf'\b({MONTHS})\s+(\d{{1,2}})(?:st|nd|rd|th)?,?\s+(\d{{4}})\b',
    # "25/08/2026" or "25-08-2026"
    r'\b(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})\b',
    # "2026-08-25"
    r'\b(\d{4})[/\-](\d{1,2})[/\-](\d{1,2})\b',
    # Relative: "tomorrow", "next Monday", etc.
    r'\b(tomorrow|today|next\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday))\b',
    # "within N days/weeks"
    r'\bwithin\s+(\d+)\s+(days?|weeks?|months?)\b',
    # "in N days"
    r'\bin\s+(\d+)\s+(days?|weeks?|months?)\b',
]

# Time patterns
TIME_PATTERN = re.compile(
    r'\b(\d{1,2}):(\d{2})\s*(?:AM|PM|am|pm)?\b|'
    r'\b(\d{1,2})\s*(?:AM|PM|am|pm)\b|'
    r'\b(\d{1,2}):(\d{2})\s*(?:hours?|hrs?)\b',
    re.IGNORECASE
)


class DeadlineExtractor:
    """Extracts and normalizes deadline dates from text."""

    DATEPARSER_SETTINGS = {
        'PREFER_DATES_FROM': 'future',
        'RETURN_AS_TIMEZONE_AWARE': False,
        'PREFER_DAY_OF_MONTH': 'first',
    }

    def extract(self, text: str) -> Optional[Dict]:
        """
        Extract the most likely deadline from a sentence.
        Returns: {'date': datetime, 'raw_text': str, 'is_ambiguous': bool}
        """
        # Try context-aware extraction first
        result = self._extract_with_context(text)
        if result:
            return result

        # Fallback: try dateparser on the full sentence
        return self._fallback_parse(text)

    def extract_all(self, text: str) -> List[Dict]:
        """Extract all dates/deadlines from text."""
        results = []
        sentences = re.split(r'[.!?\n]', text)
        for sentence in sentences:
            sentence = sentence.strip()
            if len(sentence) < 5:
                continue
            result = self.extract(sentence)
            if result:
                results.append({**result, 'sentence': sentence})
        return results

    def _extract_with_context(self, text: str) -> Optional[Dict]:
        """Extract dates that appear in deadline context."""
        for pattern in DEADLINE_CONTEXT_PATTERNS:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                date_str = match.group(1).strip()
                parsed = self._parse_date_string(date_str, text)
                if parsed:
                    return parsed
        return None

    def _parse_date_string(self, date_str: str, context: str = '') -> Optional[Dict]:
        """Parse a date string into a normalized datetime."""
        # Check for relative dates
        relative = self._parse_relative(date_str)
        if relative:
            return relative

        # Check for "within N days/weeks"
        within = self._parse_within(date_str)
        if within:
            return within

        # Try dateparser
        parsed = dateparser.parse(
            date_str,
            settings=self.DATEPARSER_SETTINGS,
            languages=['en']
        )
        if parsed:
            # Attach time if found in context
            time_match = TIME_PATTERN.search(context)
            if time_match:
                parsed = self._attach_time(parsed, time_match)
            return {
                'date': parsed,
                'raw_text': date_str,
                'is_ambiguous': False,
            }

        return None

    def _parse_relative(self, text: str) -> Optional[Dict]:
        """Handle relative date expressions."""
        lower = text.lower().strip()
        now = datetime.utcnow()

        if lower in ('today', 'this day'):
            return {'date': now.replace(hour=23, minute=59), 'raw_text': text, 'is_ambiguous': False}
        if lower == 'tomorrow':
            d = now + timedelta(days=1)
            return {'date': d.replace(hour=23, minute=59), 'raw_text': text, 'is_ambiguous': False}

        # "next Monday" etc.
        day_match = re.match(r'next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)', lower)
        if day_match:
            target_day = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].index(day_match.group(1))
            days_ahead = target_day - now.weekday()
            if days_ahead <= 0:
                days_ahead += 7
            d = now + timedelta(days=days_ahead)
            return {'date': d.replace(hour=23, minute=59), 'raw_text': text, 'is_ambiguous': False}

        return None

    def _parse_within(self, text: str) -> Optional[Dict]:
        """Handle 'within N days/weeks' expressions."""
        match = re.match(r'(\d+)\s+(days?|weeks?|months?)', text, re.IGNORECASE)
        if match:
            amount = int(match.group(1))
            unit = match.group(2).lower()
            now = datetime.utcnow()

            if 'day' in unit:
                d = now + timedelta(days=amount)
            elif 'week' in unit:
                d = now + timedelta(weeks=amount)
            elif 'month' in unit:
                d = now + timedelta(days=amount * 30)
            else:
                return None

            return {'date': d, 'raw_text': text, 'is_ambiguous': True}
        return None

    def _fallback_parse(self, text: str) -> Optional[Dict]:
        """Last resort: try dateparser on the full text."""
        # Only try if there's a date-like word
        has_date_hint = bool(re.search(
            rf'\b({MONTHS}|\d{{4}}|tomorrow|today|next\s+\w+)\b',
            text, re.IGNORECASE
        ))
        if not has_date_hint:
            return None

        parsed = dateparser.parse(
            text,
            settings={**self.DATEPARSER_SETTINGS, 'PREFER_DATES_FROM': 'future'},
            languages=['en']
        )
        if parsed and parsed.year >= datetime.utcnow().year:
            return {
                'date': parsed,
                'raw_text': text[:60],
                'is_ambiguous': True,
            }
        return None

    def _attach_time(self, date: datetime, time_match) -> datetime:
        """Attach extracted time to a date."""
        try:
            groups = time_match.groups()
            if groups[0] and groups[1]:
                hour, minute = int(groups[0]), int(groups[1])
            elif groups[2]:
                hour, minute = int(groups[2]), 0
            elif groups[3] and groups[4]:
                hour, minute = int(groups[3]), int(groups[4])
            else:
                return date

            # Handle AM/PM
            am_pm_match = re.search(r'\b(AM|PM|am|pm)\b', time_match.group())
            if am_pm_match:
                period = am_pm_match.group().upper()
                if period == 'PM' and hour != 12:
                    hour += 12
                elif period == 'AM' and hour == 12:
                    hour = 0

            return date.replace(hour=min(hour, 23), minute=min(minute, 59), second=0)
        except Exception:
            return date
