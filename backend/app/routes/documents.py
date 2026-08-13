from flask import Blueprint, request, jsonify, current_app, send_from_directory
from flask_jwt_extended import get_jwt_identity
from app import db
from app.models.document import Document, DocumentPage
from app.models.action_item import ActionItem
from app.middleware.auth import require_auth, get_current_user
from app.services.file_handler import FileHandlerService
from app.services.document_processing import DocumentProcessingService
from app.services.notification_service import NotificationService
from app.nlp.similarity_detector import SimilarityDetector
from datetime import datetime
import logging
import json

documents_bp = Blueprint('documents', __name__)
logger = logging.getLogger(__name__)


def get_file_handler():
    return FileHandlerService(current_app.config['UPLOAD_FOLDER'])


@documents_bp.route('', methods=['GET'])
@require_auth
def list_documents():
    user = get_current_user()
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    status = request.args.get('status')

    query = Document.query.filter_by(user_id=user.id).order_by(Document.upload_date.desc())
    if status:
        query = query.filter_by(processing_status=status)

    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'success': True,
        'data': {
            'documents': [d.to_dict() for d in paginated.items],
            'total': paginated.total,
            'pages': paginated.pages,
            'current_page': page,
        }
    })


@documents_bp.route('/<int:doc_id>', methods=['GET'])
@require_auth
def get_document(doc_id):
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    include_text = request.args.get('include_text', 'false').lower() == 'true'
    return jsonify({'success': True, 'data': doc.to_dict(include_text=include_text)})


@documents_bp.route('/upload', methods=['POST'])
@require_auth
def upload_document():
    user = get_current_user()

    if 'file' not in request.files:
        return jsonify({'success': False, 'message': 'No file provided.'}), 400

    file = request.files['file']
    handler = get_file_handler()

    # Validate
    is_valid, error_msg = handler.validate_file(file)
    if not is_valid:
        return jsonify({'success': False, 'message': error_msg}), 400

    # Compute hash for duplicate detection
    content_hash = handler.compute_hash(file)

    # Check for duplicates
    existing = Document.query.filter_by(
        user_id=user.id, content_hash=content_hash
    ).first()

    if existing:
        # Check text similarity for soft duplicates
        return jsonify({
            'success': True,
            'data': {
                'duplicate_detected': True,
                'existing_document': existing.to_dict(),
                'message': 'An identical document already exists in your workspace.',
                'similarity': 100.0,
            }
        }), 200

    # Check filename similarity
    similar_docs = Document.query.filter_by(user_id=user.id).all()
    filename_similar = []
    original_name = file.filename
    for d in similar_docs:
        if _filename_similarity(d.original_filename, original_name) > 0.7:
            filename_similar.append({'id': d.id, 'filename': d.original_filename, 'similarity': 75.0})

    # Save file
    try:
        stored_filename, file_path, file_type, file_size = handler.save_file(file, user.id)
    except Exception as e:
        logger.error(f"File save failed: {e}")
        return jsonify({'success': False, 'message': 'Failed to save file. Please try again.'}), 500

    # Create document record
    doc = Document(
        user_id=user.id,
        original_filename=original_name,
        stored_filename=stored_filename,
        file_type=file_type,
        file_size=file_size,
        processing_status='uploaded',
        content_hash=content_hash,
    )
    db.session.add(doc)
    db.session.commit()

    response_data = {
        'document': doc.to_dict(),
        'duplicate_detected': False,
    }

    if filename_similar:
        response_data['similar_documents'] = filename_similar[:3]

    return jsonify({
        'success': True,
        'message': 'Document uploaded successfully.',
        'data': response_data
    }), 201


@documents_bp.route('/<int:doc_id>/analyze', methods=['POST'])
@require_auth
def analyze_document(doc_id):
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    handler = get_file_handler()
    if not handler.file_exists(doc.stored_filename):
        return jsonify({'success': False, 'message': 'Document file is missing from storage.'}), 404

    # Mark as processing
    doc.processing_status = 'processing'
    db.session.commit()

    file_path = handler.get_file_path(doc.stored_filename)

    try:
        processor = DocumentProcessingService()
        result = processor.process(file_path, doc.file_type)

        if not result['success']:
            doc.processing_status = 'failed'
            db.session.commit()
            return jsonify({'success': False, 'message': result.get('error', 'Processing failed.')}), 422

        # Update document
        doc.extracted_text = result['full_text']
        doc.summary = result.get('summary', '')
        doc.page_count = result.get('page_count', 1)
        doc.processing_status = 'completed'

        # Save pages
        DocumentPage.query.filter_by(document_id=doc.id).delete()
        for page_data in result.get('pages', []):
            page = DocumentPage(
                document_id=doc.id,
                page_number=page_data['page_number'],
                page_text=page_data['text'],
            )
            db.session.add(page)

        # Save action items (delete old ones from analysis, keep manual)
        ActionItem.query.filter(
            ActionItem.document_id == doc.id,
            ActionItem.extraction_method.in_(['nlp', 'rule_based', 'ml'])
        ).delete(synchronize_session=False)

        saved_actions = []
        for item_data in result.get('action_items', []):
            deadline = item_data.get('deadline')
            action = ActionItem(
                document_id=doc.id,
                user_id=user.id,
                title=item_data['title'],
                description=item_data.get('source_text', '')[:500],
                deadline=deadline,
                priority=item_data.get('priority', 'medium'),
                status='pending',
                responsible_person=item_data.get('responsible_person'),
                confidence_score=item_data.get('confidence_score', 0.5),
                source_page=item_data.get('source_page'),
                source_text=item_data.get('source_text', ''),
                extraction_method=item_data.get('extraction_method', 'nlp'),
                has_warning=item_data.get('has_warning', False),
                warning_text=item_data.get('warning_text'),
            )
            db.session.add(action)
            saved_actions.append(action)

        db.session.commit()

        # Auto-check overdue status
        for action in saved_actions:
            action.update_overdue_status()
        db.session.commit()

        # Send notification
        NotificationService.create_analysis_complete_notification(
            user.id, doc, len(saved_actions)
        )

        # Schedule reminders for items with deadlines
        NotificationService.create_deadline_reminders(user.id, saved_actions)

        return jsonify({
            'success': True,
            'message': 'Document analyzed successfully.',
            'data': {
                'document': doc.to_dict(),
                'action_items': [a.to_dict() for a in saved_actions],
                'warnings': result.get('warnings', []),
                'page_count': doc.page_count,
                'summary': doc.summary,
                'syllabus_task_sheet': result.get('syllabus_task_sheet'),
            }
        })

    except Exception as e:
        logger.exception(f"Analysis error for doc {doc_id}: {e}")
        doc.processing_status = 'failed'
        db.session.commit()
        return jsonify({'success': False, 'message': 'Document analysis failed. Please try again.'}), 500


@documents_bp.route('/<int:doc_id>/actions', methods=['GET'])
@require_auth
def get_document_actions(doc_id):
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    actions = ActionItem.query.filter_by(document_id=doc_id, user_id=user.id).all()
    return jsonify({'success': True, 'data': {'action_items': [a.to_dict() for a in actions]}})


@documents_bp.route('/<int:doc_id>/source', methods=['GET'])
@require_auth
def get_document_source(doc_id):
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    page_num = request.args.get('page', type=int)
    if page_num:
        page = DocumentPage.query.filter_by(document_id=doc_id, page_number=page_num).first()
        return jsonify({
            'success': True,
            'data': {'page': page.to_dict() if page else None}
        })

    pages = DocumentPage.query.filter_by(document_id=doc_id).order_by(DocumentPage.page_number).all()
    return jsonify({
        'success': True,
        'data': {
            'pages': [p.to_dict() for p in pages],
            'full_text': doc.extracted_text,
        }
    })


@documents_bp.route('/<int:doc_id>', methods=['DELETE'])
@require_auth
def delete_document(doc_id):
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    # Delete file from disk
    handler = get_file_handler()
    handler.delete_file(doc.stored_filename)

    db.session.delete(doc)
    db.session.commit()

    return jsonify({'success': True, 'message': 'Document deleted successfully.'})


@documents_bp.route('/<int:doc_id>/file', methods=['GET'])
@require_auth
def serve_document_file(doc_id):
    """Serve the uploaded document file inline for preview or download."""
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    handler = get_file_handler()
    if not handler.file_exists(doc.stored_filename):
        return jsonify({'success': False, 'message': 'Document file is missing from storage.'}), 404

    mimetype_map = {
        'pdf': 'application/pdf',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'txt': 'text/plain; charset=utf-8'
    }
    content_type = mimetype_map.get(doc.file_type.lower(), 'application/octet-stream')

    return send_from_directory(
        directory=current_app.config['UPLOAD_FOLDER'],
        path=doc.stored_filename,
        mimetype=content_type,
        as_attachment=False,
        download_name=doc.original_filename
    )


@documents_bp.route('/<int:doc_id>/syllabus', methods=['GET'])
@require_auth
def get_syllabus_task_sheet(doc_id):
    """Generate or retrieve unit-wise syllabus task sheet with work difficulty ratings."""
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    text = doc.extracted_text
    if not text:
        handler = get_file_handler()
        if handler.file_exists(doc.stored_filename):
            processor = DocumentProcessingService()
            file_path = handler.get_file_path(doc.stored_filename)
            res = processor.process(file_path, doc.file_type)
            text = res.get('full_text', '')

    from app.nlp.syllabus_parser import SyllabusParser
    parser = SyllabusParser()
    task_sheet = parser.parse_syllabus(text or '')

    return jsonify({
        'success': True,
        'data': {
            'document_id': doc.id,
            'document_name': doc.original_filename,
            'syllabus_task_sheet': task_sheet
        }
    })


@documents_bp.route('/<int:doc_id>/import-syllabus-tasks', methods=['POST'])
@require_auth
def import_syllabus_tasks(doc_id):
    """Import unit-wise syllabus tasks into tracked action items."""
    user = get_current_user()
    doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
    if not doc:
        return jsonify({'success': False, 'message': 'Document not found.'}), 404

    req_data = request.get_json() or {}
    unit_tasks = req_data.get('tasks', [])

    if not unit_tasks:
        from app.nlp.syllabus_parser import SyllabusParser
        parser = SyllabusParser()
        sheet = parser.parse_syllabus(doc.extracted_text or '')
        unit_tasks = []
        for unit in sheet.get('units', []):
            unit_tasks.extend(unit.get('tasks', []))

    created_items = []
    for t in unit_tasks:
        priority_map = {'Easy': 'low', 'Medium': 'medium', 'Hard': 'high', 'Advanced': 'high'}
        prio = priority_map.get(t.get('difficulty', 'Medium'), 'medium')

        item = ActionItem(
            document_id=doc.id,
            user_id=user.id,
            title=t.get('title', 'Syllabus Task'),
            description=f"[{t.get('unit_name', 'Unit')}] Difficulty: {t.get('difficulty', 'Medium')} ({t.get('difficulty_reason', '')}). Est. Effort: {t.get('estimated_hours', 4)} hrs.",
            priority=prio,
            status='pending',
            extraction_method='nlp',
            confidence_score=0.90,
            has_warning=(t.get('difficulty') in ['Hard', 'Advanced']),
            warning_text=f"High difficulty topic ({t.get('difficulty')}). Estimated study time: {t.get('estimated_hours', 5)} hours." if t.get('difficulty') in ['Hard', 'Advanced'] else None,
        )
        db.session.add(item)
        created_items.append(item)

    db.session.commit()

    return jsonify({
        'success': True,
        'message': f"Successfully imported {len(created_items)} unit tasks into your workspace action items.",
        'data': {'imported_count': len(created_items)}
    })


def _filename_similarity(a: str, b: str) -> float:
    """Simple character-level filename similarity."""
    a_lower = a.lower().replace('_', ' ').replace('-', ' ')
    b_lower = b.lower().replace('_', ' ').replace('-', ' ')
    a_words = set(a_lower.split())
    b_words = set(b_lower.split())
    if not a_words or not b_words:
        return 0.0
    intersection = a_words & b_words
    union = a_words | b_words
    return len(intersection) / len(union)
