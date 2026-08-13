from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app import db
from app.models.user import User


def require_auth(f):
    """Decorator to require JWT authentication on a route."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            verify_jwt_in_request(locations=['headers', 'query_string'])
            raw_id = get_jwt_identity()
            user_id = int(raw_id) if raw_id is not None else None
            user = db.session.get(User, user_id) if user_id else None
            if not user:
                return jsonify({'success': False, 'message': 'User not found.'}), 401
        except Exception:
            return jsonify({'success': False, 'message': 'Authentication required.'}), 401
        return f(*args, **kwargs)
    return decorated_function


def require_role(*roles):
    """Decorator to require specific user role."""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            try:
                verify_jwt_in_request()
                raw_id = get_jwt_identity()
                user_id = int(raw_id) if raw_id is not None else None
                user = db.session.get(User, user_id) if user_id else None
                if not user:
                    return jsonify({'success': False, 'message': 'User not found.'}), 401
                if user.role not in roles:
                    return jsonify({'success': False, 'message': 'Insufficient permissions.'}), 403
            except Exception:
                return jsonify({'success': False, 'message': 'Authentication required.'}), 401
            return f(*args, **kwargs)
        return decorated_function
    return decorator


def get_current_user():
    """Get the current authenticated user from JWT."""
    try:
        raw_id = get_jwt_identity()
        user_id = int(raw_id) if raw_id is not None else None
        return db.session.get(User, user_id) if user_id else None
    except Exception:
        return None
