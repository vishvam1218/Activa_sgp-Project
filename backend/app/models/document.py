from datetime import datetime
from app import db


class Document(db.Model):
    __tablename__ = 'documents'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    original_filename = db.Column(db.String(500), nullable=False)
    stored_filename = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.Enum('pdf', 'docx', 'txt'), nullable=False)
    file_size = db.Column(db.BigInteger, nullable=False, default=0)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    processing_status = db.Column(
        db.Enum('uploaded', 'processing', 'completed', 'failed'),
        nullable=False, default='uploaded'
    )
    extracted_text = db.Column(db.Text, nullable=True)
    summary = db.Column(db.Text, nullable=True)
    page_count = db.Column(db.Integer, nullable=True)
    version_group_id = db.Column(db.String(36), nullable=True, index=True)
    content_hash = db.Column(db.String(64), nullable=True, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    pages = db.relationship('DocumentPage', backref='document', lazy='dynamic', cascade='all, delete-orphan')
    action_items = db.relationship('ActionItem', backref='document', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_text=False):
        data = {
            'id': self.id,
            'user_id': self.user_id,
            'original_filename': self.original_filename,
            'file_type': self.file_type,
            'file_size': self.file_size,
            'upload_date': self.upload_date.isoformat() if self.upload_date else None,
            'processing_status': self.processing_status,
            'summary': self.summary,
            'page_count': self.page_count,
            'version_group_id': self.version_group_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'action_count': self.action_items.count(),
        }
        if include_text:
            data['extracted_text'] = self.extracted_text
        return data

    def __repr__(self):
        return f'<Document {self.original_filename}>'


class DocumentPage(db.Model):
    __tablename__ = 'document_pages'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    document_id = db.Column(db.Integer, db.ForeignKey('documents.id', ondelete='CASCADE'), nullable=False, index=True)
    page_number = db.Column(db.Integer, nullable=False)
    page_text = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('document_id', 'page_number', name='uq_page_document'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'document_id': self.document_id,
            'page_number': self.page_number,
            'page_text': self.page_text,
        }
