"""
Task Generator Module - Topic-Type Aware Automatic Study Task Generator.
Generates tailored study tasks (3 to 7 per topic) based on whether the topic
is Theory, Programming, Mathematical, or Practical.
"""
from typing import List, Dict


class TaskGenerator:
    """
    Intelligent generator converting topics into actionable study tasks
    tailored by topic classification type (theory, programming, mathematical, practical).
    """

    TASK_TEMPLATES = {
        'theory': [
            {'title': 'Read core concepts of {topic}', 'task_type': 'study', 'minutes': 30, 'priority': 'medium'},
            {'title': 'Understand key definitions and terms for {topic}', 'task_type': 'study', 'minutes': 25, 'priority': 'medium'},
            {'title': 'Study core architectural & structural points', 'task_type': 'study', 'minutes': 35, 'priority': 'high'},
            {'title': 'Prepare concise revision notes for {topic}', 'task_type': 'revision', 'minutes': 30, 'priority': 'medium'},
            {'title': 'Review exam prep & self-assessment questions', 'task_type': 'assessment', 'minutes': 30, 'priority': 'high'},
        ],
        'programming': [
            {'title': 'Understand syntax & framework fundamentals for {topic}', 'task_type': 'study', 'minutes': 30, 'priority': 'high'},
            {'title': 'Study code examples and algorithm workflow', 'task_type': 'study', 'minutes': 30, 'priority': 'medium'},
            {'title': 'Implement sample hands-on code for {topic}', 'task_type': 'implementation', 'minutes': 45, 'priority': 'high'},
            {'title': 'Solve coding practice exercises for {topic}', 'task_type': 'practice', 'minutes': 45, 'priority': 'high'},
            {'title': 'Debug, optimize, and test implementation', 'task_type': 'implementation', 'minutes': 30, 'priority': 'medium'},
        ],
        'mathematical': [
            {'title': 'Understand mathematical formula & principles for {topic}', 'task_type': 'study', 'minutes': 30, 'priority': 'high'},
            {'title': 'Study step-by-step mathematical derivation', 'task_type': 'study', 'minutes': 35, 'priority': 'medium'},
            {'title': 'Solve worked textbook examples for {topic}', 'task_type': 'practice', 'minutes': 40, 'priority': 'high'},
            {'title': 'Practice independent problem solving exercises', 'task_type': 'practice', 'minutes': 45, 'priority': 'high'},
            {'title': 'Revise key formulas and equation shortcuts', 'task_type': 'revision', 'minutes': 20, 'priority': 'medium'},
        ],
        'practical': [
            {'title': 'Understand lab objective & setup for {topic}', 'task_type': 'study', 'minutes': 25, 'priority': 'medium'},
            {'title': 'Study step-by-step procedure & commands', 'task_type': 'study', 'minutes': 30, 'priority': 'medium'},
            {'title': 'Perform practical execution / lab exercise', 'task_type': 'implementation', 'minutes': 60, 'priority': 'high'},
            {'title': 'Record observations, output logs, & results', 'task_type': 'assessment', 'minutes': 30, 'priority': 'medium'},
            {'title': 'Review mistakes & verify practical deliverables', 'task_type': 'revision', 'minutes': 25, 'priority': 'high'},
        ]
    }

    def __init__(self):
        pass

    def generate_tasks_for_topic(self, topic_title: str, topic_type: str = 'theory', subtopics: List[Dict] = None) -> List[Dict]:
        """
        Generate 3 to 7 actionable study tasks tailored to the topic title & type.
        """
        topic_type = topic_type.lower() if topic_type in self.TASK_TEMPLATES else 'theory'
        templates = self.TASK_TEMPLATES[topic_type]

        tasks = []
        for tmpl in templates:
            formatted_title = tmpl['title'].replace('{topic}', topic_title[:60])
            tasks.append({
                'title': formatted_title,
                'description': f"Subtask generated for topic: {topic_title}",
                'task_type': tmpl['task_type'],
                'estimated_minutes': tmpl['minutes'],
                'priority': tmpl['priority'],
                'status': 'pending',
            })

        # Include subtopics as individual practice / revision tasks if present
        if subtopics:
            for sub in subtopics[:3]:
                sub_title = sub.get('title') if isinstance(sub, dict) else str(sub)
                if sub_title:
                    tasks.append({
                        'title': f"Study subtopic: {sub_title[:60]}",
                        'description': f"Subtopic under {topic_title}",
                        'task_type': 'practice',
                        'estimated_minutes': 25,
                        'priority': 'medium',
                        'status': 'pending',
                    })

        return tasks[:7]  # Ensure bounded 3 to 7 tasks limit
