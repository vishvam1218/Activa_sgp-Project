from flask import Blueprint, request, jsonify
import difflib
import json
from app.models.document import Document
from app.models.action_item import ActionItem
from app.models.notification import DocumentComparison
from app.middleware.auth import require_auth, get_current_user
from app import db

compare_bp = Blueprint('compare', __name__)


def _diff_text(text_a: str, text_b: str) -> dict:
    """Generate word-level diff between two texts."""
    lines_a = text_a.splitlines(keepends=True) if text_a else []
    lines_b = text_b.splitlines(keepends=True) if text_b else []

    differ = difflib.unified_diff(
        lines_a, lines_b,
        fromfile='Document A',
        tofile='Document B',
        n=2
    )

    diff_text = ''.join(list(differ))

    # Structured diff
    matcher = difflib.SequenceMatcher(None, lines_a, lines_b)
    added, removed, changed = [], [], []

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == 'insert':
            for line in lines_b[j1:j2]:
                line = line.strip()
                if line:
                    added.append(line)
        elif tag == 'delete':
            for line in lines_a[i1:i2]:
                line = line.strip()
                if line:
                    removed.append(line)
        elif tag == 'replace':
            for old, new in zip(lines_a[i1:i2], lines_b[j1:j2]):
                old, new = old.strip(), new.strip()
                if old and new and old != new:
                    changed.append({'from': old, 'to': new})

    similarity = round(matcher.ratio() * 100, 1)

    return {
        'added': added[:50],
        'removed': removed[:50],
        'changed': changed[:50],
        'similarity_percent': similarity,
        'diff_text': diff_text[:5000],
    }


def _compare_actions(actions_a: list, actions_b: list) -> dict:
    """Compare extracted action items from two documents."""
    titles_a = {a['title'].lower(): a for a in actions_a}
    titles_b = {a['title'].lower(): a for a in actions_b}

    new_in_b = [titles_b[t] for t in titles_b if t not in titles_a]
    removed_from_a = [titles_a[t] for t in titles_a if t not in titles_b]
    common = []

    for title_a, item_a in titles_a.items():
        if title_a in titles_b:
            item_b = titles_b[title_a]
            changes = {}
            if item_a.get('deadline') != item_b.get('deadline'):
                changes['deadline'] = {'from': item_a.get('deadline'), 'to': item_b.get('deadline')}
            if item_a.get('priority') != item_b.get('priority'):
                changes['priority'] = {'from': item_a.get('priority'), 'to': item_b.get('priority')}
            if item_a.get('responsible_person') != item_b.get('responsible_person'):
                changes['responsible_person'] = {
                    'from': item_a.get('responsible_person'),
                    'to': item_b.get('responsible_person')
                }
            if changes:
                common.append({'title': item_a['title'], 'changes': changes})

    return {
        'new_actions': new_in_b,
        'removed_actions': removed_from_a,
        'changed_actions': common,
    }


@compare_bp.route('', methods=['POST'])
@require_auth
def compare_documents():
    user = get_current_user()
    data = request.get_json()

    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    doc_a_id = data.get('document_a_id')
    doc_b_id = data.get('document_b_id')

    if not doc_a_id or not doc_b_id:
        return jsonify({'success': False, 'message': 'Both document_a_id and document_b_id are required.'}), 400

    if doc_a_id == doc_b_id:
        return jsonify({'success': False, 'message': 'Cannot compare a document with itself.'}), 400

    doc_a = Document.query.filter_by(id=doc_a_id, user_id=user.id).first()
    doc_b = Document.query.filter_by(id=doc_b_id, user_id=user.id).first()

    if not doc_a:
        return jsonify({'success': False, 'message': 'Document A not found.'}), 404
    if not doc_b:
        return jsonify({'success': False, 'message': 'Document B not found.'}), 404

    # Text diff
    text_diff = _diff_text(
        doc_a.extracted_text or '',
        doc_b.extracted_text or ''
    )

    # Action comparison
    actions_a = [a.to_dict() for a in ActionItem.query.filter_by(document_id=doc_a_id, user_id=user.id).all()]
    actions_b = [a.to_dict() for a in ActionItem.query.filter_by(document_id=doc_b_id, user_id=user.id).all()]
    action_diff = _compare_actions(actions_a, actions_b)

    result = {
        'document_a': {'id': doc_a.id, 'name': doc_a.original_filename},
        'document_b': {'id': doc_b.id, 'name': doc_b.original_filename},
        'text_diff': text_diff,
        'action_diff': action_diff,
    }

    # Save comparison
    comparison = DocumentComparison(
        document_a_id=doc_a_id,
        document_b_id=doc_b_id,
        user_id=user.id,
        comparison_result=json.dumps(result),
    )
    db.session.add(comparison)
    db.session.commit()

    return jsonify({'success': True, 'data': result})


@compare_bp.route('/history', methods=['GET'])
@require_auth
def comparison_history():
    user = get_current_user()
    comparisons = DocumentComparison.query.filter_by(user_id=user.id) \
        .order_by(DocumentComparison.created_at.desc()).limit(10).all()
    return jsonify({'success': True, 'data': [c.to_dict() for c in comparisons]})
