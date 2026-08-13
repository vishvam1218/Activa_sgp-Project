from flask import Blueprint, request, jsonify
from app import db
from app.models.user import User
from app.middleware.auth import require_auth, get_current_user
import re

users_bp = Blueprint('users', __name__)


def validate_email(email: str) -> bool:
    return bool(re.match(r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$', email))


@users_bp.route('/profile', methods=['PUT'])
@require_auth
def update_profile():
    user = get_current_user()
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    errors = []

    if 'name' in data:
        name = data['name'].strip()
        if len(name) < 2:
            errors.append('Name must be at least 2 characters.')
        else:
            user.name = name

    if 'email' in data:
        email = data['email'].strip().lower()
        if not validate_email(email):
            errors.append('Invalid email address.')
        elif User.query.filter(User.email == email, User.id != user.id).first():
            errors.append('Email is already in use.')
        else:
            user.email = email

    if 'role' in data:
        if data['role'] in ('student', 'faculty', 'admin'):
            user.role = data['role']

    if errors:
        return jsonify({'success': False, 'message': 'Validation failed.', 'errors': errors}), 422

    try:
        db.session.commit()
        return jsonify({'success': True, 'message': 'Profile updated.', 'data': user.to_dict()})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to update profile.'}), 500


@users_bp.route('/password', methods=['PUT'])
@require_auth
def change_password():
    user = get_current_user()
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    current_password = data.get('current_password', '')
    new_password = data.get('new_password', '')
    confirm_password = data.get('confirm_password', '')

    if not user.check_password(current_password):
        return jsonify({'success': False, 'message': 'Current password is incorrect.'}), 400

    errors = []
    if len(new_password) < 8:
        errors.append('New password must be at least 8 characters.')
    if new_password != confirm_password:
        errors.append('Passwords do not match.')
    if new_password == current_password:
        errors.append('New password must differ from current password.')

    if errors:
        return jsonify({'success': False, 'message': 'Validation failed.', 'errors': errors}), 422

    user.set_password(new_password)
    try:
        db.session.commit()
        return jsonify({'success': True, 'message': 'Password changed successfully.'})
    except Exception:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Failed to change password.'}), 500
