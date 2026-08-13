"""
Auth Routes - User registration, login, profile, password management.
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from app import db
from app.models.user import User
from app.middleware.auth import require_auth, get_current_user
from app.services.auth_service import validate_email

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    confirm_password = data.get('confirm_password') or ''
    role = data.get('role') or 'student'

    errors = []
    if not name or len(name) < 2:
        errors.append('Name must be at least 2 characters.')
    if not email or not validate_email(email):
        errors.append('A valid email address is required.')
    if len(password) < 8:
        errors.append('Password must be at least 8 characters.')
    if password != confirm_password:
        errors.append('Passwords do not match.')
    if role not in ('student', 'faculty', 'admin'):
        errors.append('Invalid role. Choose student, faculty, or admin.')

    if errors:
        return jsonify({'success': False, 'message': 'Validation failed.', 'errors': errors}), 422

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'An account with this email already exists.'}), 409

    user = User(name=name, email=email, role=role)
    user.set_password(password)

    try:
        db.session.add(user)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': 'Registration failed. Please try again.'}), 500

    token = create_access_token(identity=str(user.id))
    return jsonify({
        'success': True,
        'message': 'Account created successfully.',
        'data': {'user': user.to_dict(), 'token': token}
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data:
        return jsonify({'success': False, 'message': 'Request body required.'}), 400

    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and password are required.'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'success': False, 'message': 'Invalid email or password.'}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({
        'success': True,
        'message': 'Login successful.',
        'data': {'user': user.to_dict(), 'token': token}
    }), 200


@auth_bp.route('/me', methods=['GET'])
@require_auth
def me():
    user = get_current_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404
    return jsonify({'success': True, 'data': {'user': user.to_dict()}}), 200
