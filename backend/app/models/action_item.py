from datetime import datetime
from app import db


class ActionItem(db.Model):
    __tablename__ = 'action_items'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='CASCADE'), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    title = db.Column(db.String(500), nullable=False)
    description = db.Column(db.Text, nullable=True)
    deadline = db.Column(db.DateTime, nullable=True, index=True)
    priority = db.Column(db.Enum('low', 'medium', 'high'), nullable=False, default='medium')
    status = db.Column(
        db.Enum('pending', 'in_progress', 'completed', 'overdue'),
        nullable=False, default='pending', index=True
    )
    responsible_person = db.Column(db.String(255), nullable=True)
    confidence_score = db.Column(db.Numeric(4, 3), nullable=True)
    source_page = db.Column(db.Integer, nullable=True)
    source_text = db.Column(db.Text, nullable=True)
    extraction_method = db.Column(
        db.Enum('rule_based', 'nlp', 'ml', 'manual', 'llm'),
        nullable=False, default='nlp'
    )
    has_warning = db.Column(db.Boolean, nullable=False, default=False)
    warning_text = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    notifications = db.relationship('Notification', backref='action_item', lazy='dynamic')

    def update_overdue_status(self):
        """Auto-mark as overdue if deadline passed and not completed."""
        if (
            self.deadline
            and self.deadline < datetime.utcnow()
            and self.status in ('pending', 'in_progress')
        ):
            self.status = 'overdue'
            return True
        return False

    def to_dict(self):
        return {
            'id': self.id,
            'document_id': self.document_id,
            'user_id': self.user_id,
            'title': self.title,
            'description': self.description,
            'deadline': self.deadline.isoformat() if self.deadline else None,
            'priority': self.priority,
            'status': self.status,
            'responsible_person': self.responsible_person,
            'confidence_score': float(self.confidence_score) if self.confidence_score is not None else None,
            'source_page': self.source_page,
            'source_text': self.source_text,
            'extraction_method': self.extraction_method,
            'has_warning': self.has_warning,
            'warning_text': self.warning_text,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'document_name': self.document.original_filename if self.document else None,
        }

    def __repr__(self):
        return f'<ActionItem {self.title[:50]}>'
