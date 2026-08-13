from datetime import datetime
from app import db


class Unit(db.Model):
    __tablename__ = 'units'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id', ondelete='CASCADE'), nullable=False, index=True)
    unit_number = db.Column(db.String(50), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    hours = db.Column(db.Integer, nullable=True)
    source_page = db.Column(db.Integer, nullable=True)
    source_text = db.Column(db.Text, nullable=True)
    confidence_score = db.Column(db.Float, nullable=True, default=0.90)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    topics = db.relationship('Topic', backref='unit', lazy='dynamic', cascade='all, delete-orphan')
    study_tasks = db.relationship('StudyTask', backref='unit', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_topics=False):
        topic_list = self.topics.order_by('id').all()
        total_topics = len(topic_list)
        completed_topics = sum(1 for t in topic_list if t.status == 'completed')
        progress_pct = round((completed_topics / total_topics * 100), 1) if total_topics > 0 else 0.0

        data = {
            'id': self.id,
            'course_id': self.course_id,
            'unit_number': self.unit_number,
            'title': self.title,
            'description': self.description or 'Not specified',
            'hours': self.hours or 0,
            'source_page': self.source_page,
            'source_text': self.source_text or '',
            'confidence_score': self.confidence_score or 0.90,
            'total_topics': total_topics,
            'completed_topics': completed_topics,
            'pending_topics': total_topics - completed_topics,
            'progress_percent': progress_pct,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

        if include_topics:
            data['topics'] = [t.to_dict(include_subtopics=True) for t in topic_list]

        return data
