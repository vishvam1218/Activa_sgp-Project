from flask import Blueprint, request, jsonify
from sqlalchemy import func, case
from datetime import datetime, timedelta
from app.models.document import Document
from app.models.action_item import ActionItem
from app.middleware.auth import require_auth, get_current_user
from app import db

analytics_bp = Blueprint('analytics', __name__)


@analytics_bp.route('/dashboard', methods=['GET'])
@require_auth
def dashboard_analytics():
    user = get_current_user()
    now = datetime.utcnow()

    total_docs = Document.query.filter_by(user_id=user.id).count()
    total_tasks = ActionItem.query.filter_by(user_id=user.id).count()
    pending_tasks = ActionItem.query.filter_by(user_id=user.id, status='pending').count()
    in_progress_tasks = ActionItem.query.filter_by(user_id=user.id, status='in_progress').count()
    completed_tasks = ActionItem.query.filter_by(user_id=user.id, status='completed').count()
    overdue_tasks = ActionItem.query.filter_by(user_id=user.id, status='overdue').count()

    # Due soon (next 7 days)
    soon_threshold = now + timedelta(days=7)
    due_soon = ActionItem.query.filter(
        ActionItem.user_id == user.id,
        ActionItem.deadline != None,
        ActionItem.deadline <= soon_threshold,
        ActionItem.deadline >= now,
        ActionItem.status.in_(['pending', 'in_progress'])
    ).count()

    # Upcoming tasks
    upcoming = ActionItem.query.filter(
        ActionItem.user_id == user.id,
        ActionItem.deadline != None,
        ActionItem.deadline >= now,
        ActionItem.status.in_(['pending', 'in_progress'])
    ).order_by(ActionItem.deadline.asc()).limit(5).all()

    # Attention required (overdue + high priority)
    attention = ActionItem.query.filter(
        ActionItem.user_id == user.id,
        ActionItem.status.in_(['overdue', 'pending']),
        ActionItem.priority == 'high'
    ).order_by(ActionItem.deadline.asc().nullslast()).limit(5).all()

    # Recent documents
    recent_docs = Document.query.filter_by(user_id=user.id) \
        .order_by(Document.upload_date.desc()).limit(5).all()

    # Priority distribution
    priority_counts = db.session.query(
        ActionItem.priority, func.count(ActionItem.id)
    ).filter_by(user_id=user.id).group_by(ActionItem.priority).all()

    priority_dist = {p: c for p, c in priority_counts}

    return jsonify({
        'success': True,
        'data': {
            'stats': {
                'total_documents': total_docs,
                'total_tasks': total_tasks,
                'pending_tasks': pending_tasks + in_progress_tasks,
                'completed_tasks': completed_tasks,
                'overdue_tasks': overdue_tasks,
                'due_soon': due_soon,
            },
            'upcoming_deadlines': [t.to_dict() for t in upcoming],
            'attention_required': [t.to_dict() for t in attention],
            'recent_documents': [d.to_dict() for d in recent_docs],
            'priority_distribution': {
                'high': priority_dist.get('high', 0),
                'medium': priority_dist.get('medium', 0),
                'low': priority_dist.get('low', 0),
            },
        }
    })


@analytics_bp.route('/tasks', methods=['GET'])
@require_auth
def task_analytics():
    user = get_current_user()

    # Status breakdown
    status_counts = db.session.query(
        ActionItem.status, func.count(ActionItem.id)
    ).filter_by(user_id=user.id).group_by(ActionItem.status).all()

    # Priority breakdown
    priority_counts = db.session.query(
        ActionItem.priority, func.count(ActionItem.id)
    ).filter_by(user_id=user.id).group_by(ActionItem.priority).all()

    # Completion rate
    total = ActionItem.query.filter_by(user_id=user.id).count()
    completed = ActionItem.query.filter_by(user_id=user.id, status='completed').count()
    completion_rate = round((completed / total * 100), 1) if total > 0 else 0

    # Tasks by document
    by_doc = db.session.query(
        Document.original_filename,
        func.count(ActionItem.id).label('task_count')
    ).join(ActionItem, ActionItem.document_id == Document.id) \
     .filter(ActionItem.user_id == user.id) \
     .group_by(Document.id, Document.original_filename) \
     .order_by(func.count(ActionItem.id).desc()) \
     .limit(10).all()

    # Monthly trend (last 6 months)
    monthly_data = []
    now = datetime.utcnow()
    for i in range(5, -1, -1):
        month_start = (now.replace(day=1) - timedelta(days=i*30)).replace(day=1, hour=0, minute=0, second=0)
        if i > 0:
            month_end = (now.replace(day=1) - timedelta(days=(i-1)*30)).replace(day=1, hour=0, minute=0, second=0)
        else:
            month_end = now

        count = ActionItem.query.filter(
            ActionItem.user_id == user.id,
            ActionItem.created_at >= month_start,
            ActionItem.created_at < month_end,
        ).count()

        monthly_data.append({
            'month': month_start.strftime('%b %Y'),
            'tasks': count,
        })

    return jsonify({
        'success': True,
        'data': {
            'status_breakdown': {s: c for s, c in status_counts},
            'priority_breakdown': {p: c for p, c in priority_counts},
            'completion_rate': completion_rate,
            'tasks_by_document': [
                {'document': name, 'count': count}
                for name, count in by_doc
            ],
            'monthly_trend': monthly_data,
            'total': total,
            'completed': completed,
        }
    })


@analytics_bp.route('/documents', methods=['GET'])
@require_auth
def document_analytics():
    user = get_current_user()

    total = Document.query.filter_by(user_id=user.id).count()
    completed = Document.query.filter_by(user_id=user.id, processing_status='completed').count()
    failed = Document.query.filter_by(user_id=user.id, processing_status='failed').count()
    processing = Document.query.filter_by(user_id=user.id, processing_status='processing').count()

    # File type breakdown
    type_counts = db.session.query(
        Document.file_type, func.count(Document.id)
    ).filter_by(user_id=user.id).group_by(Document.file_type).all()

    # Documents per week (last 8 weeks)
    weekly_data = []
    now = datetime.utcnow()
    for i in range(7, -1, -1):
        week_start = now - timedelta(days=(i+1)*7)
        week_end = now - timedelta(days=i*7)
        count = Document.query.filter(
            Document.user_id == user.id,
            Document.upload_date >= week_start,
            Document.upload_date < week_end,
        ).count()
        weekly_data.append({
            'week': week_start.strftime('%b %d'),
            'documents': count,
        })

    return jsonify({
        'success': True,
        'data': {
            'total': total,
            'completed': completed,
            'failed': failed,
            'processing': processing,
            'type_breakdown': {ft: c for ft, c in type_counts},
            'weekly_trend': weekly_data,
        }
    })
