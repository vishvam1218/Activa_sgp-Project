"""
Study Planner Module - Scheduler, Capacity Overload Alert Engine,
Spaced Repetition Generator, and Exam Readiness Calculator.
"""
from datetime import datetime, timedelta
from typing import Dict, List, Tuple


class StudyPlanner:
    """
    Schedules study tasks across user-selected date ranges based on daily study hours capacity,
    detects workload overloads, generates spaced repetition revision tasks, and calculates exam readiness.
    """

    def __init__(self):
        pass

    def generate_plan(
        self,
        tasks: List[Dict],
        start_date: datetime,
        target_date: datetime,
        hours_per_day: float = 2.0,
        days_per_week: int = 6
    ) -> Dict:
        """
        Distributes study tasks over available study days up to daily capacity.
        Returns scheduled task items, workload alerts, and schedule metrics.
        """
        if target_date <= start_date:
            target_date = start_date + timedelta(days=30)

        total_days = (target_date - start_date).days
        available_study_days = int(total_days * (days_per_week / 7.0))
        available_minutes = available_study_days * hours_per_day * 60

        total_required_minutes = sum(t.get('estimated_minutes', 45) for t in tasks)

        is_overloaded = total_required_minutes > available_minutes
        overload_warning = None

        if is_overloaded:
            req_hours = round(total_required_minutes / 60.0, 1)
            avail_hours = round(available_minutes / 60.0, 1)
            overload_warning = (
                f"Your selected study period ({total_days} days) may not be sufficient to complete all "
                f"{len(tasks)} study tasks at {hours_per_day} hrs/day. "
                f"Required: {req_hours} hrs, Available capacity: {avail_hours} hrs. "
                f"Consider increasing daily study hours or extending target date."
            )

        # Distribute tasks day by day
        scheduled_tasks = []
        current_date = start_date
        current_day_minutes = 0
        max_minutes_per_day = hours_per_day * 60

        for task in tasks:
            # Skip non-study days (e.g. if 5 days/week, skip Sunday)
            while current_date.weekday() >= days_per_week:
                current_date += timedelta(days=1)
                current_day_minutes = 0

            task_minutes = task.get('estimated_minutes', 45)
            if current_day_minutes + task_minutes > max_minutes_per_day and current_day_minutes > 0:
                current_date += timedelta(days=1)
                while current_date.weekday() >= days_per_week:
                    current_date += timedelta(days=1)
                current_day_minutes = 0

            scheduled_item = dict(task)
            scheduled_item['scheduled_date'] = current_date.strftime('%Y-%m-%d')
            scheduled_tasks.append(scheduled_item)

            current_day_minutes += task_minutes

        return {
            'total_tasks': len(tasks),
            'start_date': start_date.strftime('%Y-%m-%d'),
            'target_date': target_date.strftime('%Y-%m-%d'),
            'hours_per_day': hours_per_day,
            'days_per_week': days_per_week,
            'total_required_hours': round(total_required_minutes / 60.0, 1),
            'available_capacity_hours': round(available_minutes / 60.0, 1),
            'is_overloaded': is_overloaded,
            'overload_warning': overload_warning,
            'scheduled_tasks': scheduled_tasks
        }

    def generate_revision_tasks(self, topic_title: str, completion_date: datetime = None) -> List[Dict]:
        """
        Generates 3 spaced repetition revision tasks (2 days, 7 days, 14 days later).
        """
        completion_date = completion_date or datetime.utcnow()
        revisions = []

        intervals = [
            (2, 'Revision 1: Recall & Core Definitions', 'high'),
            (7, 'Revision 2: Problem Solving & Applications', 'medium'),
            (14, 'Revision 3: Master Review & Self Exam', 'medium')
        ]

        for days, label, priority in intervals:
            rev_date = completion_date + timedelta(days=days)
            revisions.append({
                'title': f"{label} for {topic_title[:50]}",
                'description': f"Spaced repetition review scheduled {days} days after topic completion.",
                'task_type': 'revision',
                'priority': priority,
                'status': 'pending',
                'scheduled_date': rev_date.strftime('%Y-%m-%d'),
                'estimated_minutes': 25,
            })

        return revisions

    def calculate_exam_readiness(
        self,
        total_topics: int,
        completed_topics: int,
        total_tasks: int,
        completed_tasks: int,
        exam_date: datetime = None
    ) -> Dict:
        """
        Calculates exam readiness score (0 to 100%) and pace warnings.
        """
        if total_topics <= 0:
            return {
                'readiness_score': 0,
                'status_label': 'Not Started',
                'days_remaining': None,
                'warning': None
            }

        topic_pct = (completed_topics / total_topics) * 60.0
        task_pct = (completed_tasks / max(total_tasks, 1)) * 40.0
        readiness_score = round(min(topic_pct + task_pct, 100.0), 1)

        days_remaining = (exam_date - datetime.utcnow()).days if exam_date else None

        warning = None
        if days_remaining is not None and days_remaining > 0:
            remaining_topics = total_topics - completed_topics
            topics_per_day_needed = remaining_topics / days_remaining
            if topics_per_day_needed > 1.5:
                warning = f"At your current pace, {remaining_topics} topics remain with only {days_remaining} days left until exam. Increase daily study targets!"

        if readiness_score >= 80:
            status_label = 'Excellent Preparedness'
        elif readiness_score >= 50:
            status_label = 'Moderate Progress'
        else:
            status_label = 'Action Needed'

        return {
            'readiness_score': readiness_score,
            'status_label': status_label,
            'days_remaining': days_remaining,
            'completed_topics': completed_topics,
            'total_topics': total_topics,
            'warning': warning
        }
