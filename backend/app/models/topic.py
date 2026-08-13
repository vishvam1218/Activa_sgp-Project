from datetime import datetime
from app import db


class Topic(db.Model):
    __tablename__ = 'topics'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    unit_id = db.Column(db.Integer, db.ForeignKey('units.id', ondelete='CASCADE'), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    topic_type = db.Column(
        db.Enum('theory', 'programming', 'mathematical', 'practical'),
        nullable=False, default='theory'
    )
    hours = db.Column(db.Integer, nullable=True)
    status = db.Column(
        db.Enum('not_started', 'in_progress', 'completed'),
        nullable=False, default='not_started'
    )
    source_page = db.Column(db.Integer, nullable=True)
    source_text = db.Column(db.Text, nullable=True)
    confidence_score = db.Column(db.Float, nullable=True, default=0.90)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    subtopics = db.relationship('Subtopic', backref='topic', lazy='dynamic', cascade='all, delete-orphan')
    study_tasks = db.relationship('StudyTask', backref='topic', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_subtopics=False, include_tasks=False):
        sub_list = self.subtopics.order_by('id').all()
        task_list = self.study_tasks.order_by('id').all()

        total_tasks = len(task_list)
        completed_tasks = sum(1 for t in task_list if t.status == 'completed')

        data = {
            'id': self.id,
            'unit_id': self.unit_id,
            'title': self.title,
            'description': self.description or 'Not specified',
            'topic_type': self.topic_type,
            'hours': self.hours or 2,
            'status': self.status,
            'source_page': self.source_page,
            'source_text': self.source_text or '',
            'confidence_score': self.confidence_score or 0.90,
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

        if include_subtopics:
            data['subtopics'] = [s.to_dict() for s in sub_list]
        if include_tasks:
            data['study_tasks'] = [t.to_dict() for t in task_list]

        return data
