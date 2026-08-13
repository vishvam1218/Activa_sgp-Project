from datetime import datetime
from app import db


class Course(db.Model):
    __tablename__ = 'courses'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='SET NULL'), nullable=True, index=True)
    course_name = db.Column(db.String(255), nullable=False)
    course_code = db.Column(db.String(100), nullable=True)
    department = db.Column(db.String(200), nullable=True)
    semester = db.Column(db.String(50), nullable=True)
    academic_year = db.Column(db.String(50), nullable=True)
    credits = db.Column(db.Float, nullable=True)
    total_hours = db.Column(db.Integer, nullable=True)
    theory_hours = db.Column(db.Integer, nullable=True)
    practical_hours = db.Column(db.Integer, nullable=True)
    prerequisites = db.Column(db.Text, nullable=True)
    objectives = db.Column(db.Text, nullable=True)
    outcomes = db.Column(db.Text, nullable=True)
    description = db.Column(db.Text, nullable=True)
    exam_date = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    units = db.relationship('Unit', backref='course', lazy='dynamic', cascade='all, delete-orphan')
    study_tasks = db.relationship('StudyTask', backref='course', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_units=False):
        total_units_count = self.units.count()
        total_topics_count = sum(u.topics.count() for u in self.units)
        completed_topics_count = sum(sum(1 for t in u.topics if t.status == 'completed') for u in self.units)

        progress_pct = round((completed_topics_count / total_topics_count * 100), 1) if total_topics_count > 0 else 0.0

        data = {
            'id': self.id,
            'user_id': self.user_id,
            'document_id': self.document_id,
            'course_name': self.course_name,
            'course_code': self.course_code or 'Not specified',
            'department': self.department or 'Not specified',
            'semester': self.semester or 'Not specified',
            'academic_year': self.academic_year or 'Not specified',
            'credits': self.credits,
            'total_hours': self.total_hours or 0,
            'theory_hours': self.theory_hours or 0,
            'practical_hours': self.practical_hours or 0,
            'prerequisites': self.prerequisites or 'Not specified',
            'objectives': self.objectives or 'Not specified',
            'outcomes': self.outcomes or 'Not specified',
            'description': self.description or 'Not specified',
            'exam_date': self.exam_date.isoformat() if self.exam_date else None,
            'total_units': total_units_count,
            'total_topics': total_topics_count,
            'completed_topics': completed_topics_count,
            'progress_percent': progress_pct,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }

        if include_units:
            data['units'] = [u.to_dict(include_topics=True) for u in self.units.order_by('id')]

        return data
