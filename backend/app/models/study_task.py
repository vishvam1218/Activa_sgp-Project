from datetime import datetime
from app import db


class StudyTask(db.Model):
    __tablename__ = 'study_tasks'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey('courses.id', ondelete='CASCADE'), nullable=False, index=True)
    unit_id = db.Column(db.Integer, db.ForeignKey('units.id', ondelete='CASCADE'), nullable=False, index=True)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id', ondelete='CASCADE'), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    task_type = db.Column(
        db.Enum('study', 'practice', 'revision', 'implementation', 'assessment'),
        nullable=False, default='study'
    )
    priority = db.Column(db.Enum('high', 'medium', 'low'), nullable=False, default='medium')
    status = db.Column(db.Enum('pending', 'completed'), nullable=False, default='pending')
    scheduled_date = db.Column(db.DateTime, nullable=True, index=True)
    estimated_minutes = db.Column(db.Integer, nullable=False, default=45)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'course_id': self.course_id,
            'unit_id': self.unit_id,
            'topic_id': self.topic_id,
            'title': self.title,
            'description': self.description or '',
            'task_type': self.task_type,
            'priority': self.priority,
            'status': self.status,
            'scheduled_date': self.scheduled_date.isoformat() if self.scheduled_date else None,
            'estimated_minutes': self.estimated_minutes,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
