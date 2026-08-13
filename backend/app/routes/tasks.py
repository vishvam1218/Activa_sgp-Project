from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from app import db
from app.models.action_item import ActionItem
from app.models.document import Document
from app.middleware.auth import require_auth, get_current_user
from app.services.notification_service import NotificationService
from datetime import datetime
import logging

tasks_bp = Blueprint('tasks', __name__)
logger = logging.getLogger(__name__)


def _sync_overdue(user_id: int):
    """Update overdue status for all pending tasks."""
    pending = ActionItem.query.filter(
        ActionItem.user_id == user_id,
        ActionItem.status.in_(['pending', 'in_progress']),
        ActionItem.deadline != None,
        ActionItem.deadline < datetime.utcnow()
    ).all()
    for item in pending:
        item.status = 'overdue'
        NotificationService.create_overdue_notification(user_id, item)
    if pending:
        db.session.commit()


@tasks_bp.route('', methods=['GET'])
@require_auth
def list_tasks():
    user = get_current_user()

    # Sync overdue status
    _sync_overdue(user.id)

    status = request.args.get('status')
    priority = request.args.get('priority')
    doc_id = request.args.get('document_id', type=int)
    sort_by = request.args.get('sort', 'created_at')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 50, type=int)

    query = ActionItem.query.filter_by(user_id=user.id)

    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority=priority)
    if doc_id:
        query = query.filter_by(document_id=doc_id)

    # Sort
    if sort_by == 'deadline':
        query = query.order_by(ActionItem.deadline.asc().nullslast())
    elif sort_by == 'priority':
        # high > medium > low
        from sqlalchemy import case
        priority_order = case(
            {'high': 1, 'medium': 2, 'low': 3},
            value=ActionItem.priority
        )
        query = query.order_by(priority_order)
    else:
        query = query.order_by(ActionItem.created_at.desc())

    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'success': True,
        'data': {
            'tasks': [t.to_dict() for t in paginated.items],
            'total': paginated.total,
            'pages': paginated.pages,
            'current_page': page,
        }
    })


@tasks_bp.route('', methods=['POST'])
@require_auth
def create_task():
    user = get_current_user()
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    title = (data.get('title') or '').strip()
    if not title:
        return jsonify({'success': False, 'message': 'Task title is required.'}), 422

    # Validate document belongs to user
    doc_id = data.get('document_id')
    if doc_id:
        doc = Document.query.filter_by(id=doc_id, user_id=user.id).first()
        if not doc:
            return jsonify({'success': False, 'message': 'Document not found.'}), 404
    else:
        # Need a document_id - create a placeholder "manual" document entry not needed
        # Let's find if user has any document
        any_doc = Document.query.filter_by(user_id=user.id).first()
        if not any_doc:
            return jsonify({
                'success': False,
                'message': 'Please upload a document first to create tasks.'
            }), 422
        doc_id = any_doc.id

    deadline = None
    raw_deadline = data.get('deadline')
    if raw_deadline:
        try:
            deadline = datetime.fromisoformat(raw_deadline.replace('Z', '+00:00').replace('+00:00', ''))
        except ValueError:
            import dateparser
            parsed = dateparser.parse(raw_deadline)
            if parsed:
                deadline = parsed
            else:
                return jsonify({'success': False, 'message': 'Invalid deadline format.'}), 422

    priority = data.get('priority', 'medium')
    if priority not in ('low', 'medium', 'high'):
        priority = 'medium'

    action = ActionItem(
        document_id=doc_id,
        user_id=user.id,
        title=title,
        description=data.get('description', ''),
        deadline=deadline,
        priority=priority,
        status='pending',
        responsible_person=data.get('responsible_person', ''),
        extraction_method='manual',
        confidence_score=1.0,
    )
    action.update_overdue_status()

    db.session.add(action)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Task created.',
        'data': action.to_dict()
    }), 201


@tasks_bp.route('/<int:task_id>', methods=['GET'])
@require_auth
def get_task(task_id):
    user = get_current_user()
    task = ActionItem.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404
    return jsonify({'success': True, 'data': task.to_dict()})


@tasks_bp.route('/<int:task_id>', methods=['PUT'])
@require_auth
def update_task(task_id):
    user = get_current_user()
    task = ActionItem.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    # Update fields
    if 'title' in data:
        title = data['title'].strip()
        if not title:
            return jsonify({'success': False, 'message': 'Title cannot be empty.'}), 422
        task.title = title

    if 'description' in data:
        task.description = data['description']

    if 'deadline' in data:
        raw = data['deadline']
        if raw is None:
            task.deadline = None
        else:
            try:
                task.deadline = datetime.fromisoformat(raw.replace('Z', '+00:00').replace('+00:00', ''))
            except ValueError:
                import dateparser
                parsed = dateparser.parse(raw)
                if parsed:
                    task.deadline = parsed
                else:
                    return jsonify({'success': False, 'message': 'Invalid deadline format.'}), 422

    if 'priority' in data:
        if data['priority'] in ('low', 'medium', 'high'):
            task.priority = data['priority']

    if 'status' in data:
        if data['status'] in ('pending', 'in_progress', 'completed', 'overdue'):
            task.status = data['status']

    if 'responsible_person' in data:
        task.responsible_person = data['responsible_person']

    # If manually edited, mark as manual
    task.extraction_method = 'manual'

    # Recalculate overdue
    if task.status != 'completed':
        task.update_overdue_status()

    db.session.commit()
    return jsonify({'success': True, 'message': 'Task updated.', 'data': task.to_dict()})


@tasks_bp.route('/<int:task_id>/status', methods=['PATCH'])
@require_auth
def update_task_status(task_id):
    user = get_current_user()
    task = ActionItem.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    data = request.get_json()
    new_status = (data or {}).get('status')
    if new_status not in ('pending', 'in_progress', 'completed', 'overdue'):
        return jsonify({'success': False, 'message': 'Invalid status.'}), 422

    task.status = new_status
    db.session.commit()

    return jsonify({'success': True, 'message': f'Task marked as {new_status}.', 'data': task.to_dict()})


@tasks_bp.route('/<int:task_id>', methods=['DELETE'])
@require_auth
def delete_task(task_id):
    user = get_current_user()
    task = ActionItem.query.filter_by(id=task_id, user_id=user.id).first()
    if not task:
        return jsonify({'success': False, 'message': 'Task not found.'}), 404

    db.session.delete(task)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Task deleted.'})


@tasks_bp.route('/calendar', methods=['GET'])
@require_auth
def get_calendar_tasks():
    """Return tasks grouped by deadline date for calendar view."""
    user = get_current_user()
    _sync_overdue(user.id)

    year = request.args.get('year', datetime.utcnow().year, type=int)
    month = request.args.get('month', datetime.utcnow().month, type=int)

    from datetime import date
    import calendar
    start = datetime(year, month, 1)
    end_day = calendar.monthrange(year, month)[1]
    end = datetime(year, month, end_day, 23, 59, 59)

    tasks = ActionItem.query.filter(
        ActionItem.user_id == user.id,
        ActionItem.deadline != None,
        ActionItem.deadline >= start,
        ActionItem.deadline <= end,
    ).order_by(ActionItem.deadline).all()

    # Group by date
    grouped = {}
    for task in tasks:
        date_key = task.deadline.strftime('%Y-%m-%d')
        if date_key not in grouped:
            grouped[date_key] = []
        grouped[date_key].append(task.to_dict())

    return jsonify({'success': True, 'data': {'calendar': grouped}})
