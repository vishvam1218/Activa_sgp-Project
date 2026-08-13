from flask import Blueprint, request, jsonify
from app.models.notification import Notification
from app.middleware.auth import require_auth, get_current_user
from app.services.notification_service import NotificationService
from app import db

notifications_bp = Blueprint('notifications', __name__)


@notifications_bp.route('', methods=['GET'])
@require_auth
def list_notifications():
    user = get_current_user()
    unread_only = request.args.get('unread', 'false').lower() == 'true'

    query = Notification.query.filter_by(user_id=user.id).order_by(Notification.created_at.desc())
    if unread_only:
        query = query.filter_by(is_read=False)

    notifications = query.limit(50).all()
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()

    return jsonify({
        'success': True,
        'data': {
            'notifications': [n.to_dict() for n in notifications],
            'unread_count': unread_count,
        }
    })


@notifications_bp.route('/<int:notif_id>/read', methods=['PATCH'])
@require_auth
def mark_read(notif_id):
    user = get_current_user()
    success = NotificationService.mark_read(notif_id, user.id)
    if not success:
        return jsonify({'success': False, 'message': 'Notification not found.'}), 404
    return jsonify({'success': True, 'message': 'Notification marked as read.'})


@notifications_bp.route('/read-all', methods=['POST'])
@require_auth
def mark_all_read():
    user = get_current_user()
    count = NotificationService.mark_all_read(user.id)
    return jsonify({'success': True, 'message': f'{count} notifications marked as read.'})


@notifications_bp.route('/<int:notif_id>', methods=['DELETE'])
@require_auth
def delete_notification(notif_id):
    user = get_current_user()
    notif = Notification.query.filter_by(id=notif_id, user_id=user.id).first()
    if not notif:
        return jsonify({'success': False, 'message': 'Notification not found.'}), 404
    db.session.delete(notif)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Notification deleted.'})
