from flask import Blueprint, request, jsonify
from sqlalchemy import or_
from app.models.document import Document
from app.models.action_item import ActionItem
from app.models.notification import SearchHistory
from app.middleware.auth import require_auth, get_current_user
from app import db

search_bp = Blueprint('search', __name__)


@search_bp.route('', methods=['GET'])
@require_auth
def search():
    user = get_current_user()
    query = request.args.get('q', '').strip()

    if not query or len(query) < 2:
        return jsonify({
            'success': False,
            'message': 'Search query must be at least 2 characters.'
        }), 400

    if len(query) > 200:
        query = query[:200]

    like_query = f'%{query}%'

    # Search documents
    docs = Document.query.filter(
        Document.user_id == user.id,
        or_(
            Document.original_filename.ilike(like_query),
            Document.extracted_text.ilike(like_query),
            Document.summary.ilike(like_query),
        )
    ).limit(10).all()

    # Search tasks
    tasks = ActionItem.query.filter(
        ActionItem.user_id == user.id,
        or_(
            ActionItem.title.ilike(like_query),
            ActionItem.description.ilike(like_query),
            ActionItem.responsible_person.ilike(like_query),
            ActionItem.source_text.ilike(like_query),
        )
    ).limit(20).all()

    total = len(docs) + len(tasks)

    # Save search history
    try:
        history = SearchHistory(user_id=user.id, query=query, result_count=total)
        db.session.add(history)
        db.session.commit()
    except Exception:
        db.session.rollback()

    return jsonify({
        'success': True,
        'data': {
            'query': query,
            'total': total,
            'documents': [d.to_dict() for d in docs],
            'tasks': [t.to_dict() for t in tasks],
        }
    })


@search_bp.route('/history', methods=['GET'])
@require_auth
def search_history():
    user = get_current_user()
    history = SearchHistory.query.filter_by(user_id=user.id) \
        .order_by(SearchHistory.searched_at.desc()).limit(10).all()
    return jsonify({
        'success': True,
        'data': [h.to_dict() for h in history]
    })
