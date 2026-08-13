from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os

db = SQLAlchemy()
jwt = JWTManager()


def create_app(config_object=None):
    app = Flask(__name__, instance_relative_config=False)

    # Load config
    if config_object is None:
        from app.config.config import get_config
        config_object = get_config()

    app.config.from_object(config_object)

    # Ensure upload folder exists
    os.makedirs(app.config.get('UPLOAD_FOLDER', 'uploads'), exist_ok=True)

    # JWT config: support both headers and ?token= query parameter for document previews
    app.config['JWT_TOKEN_LOCATION'] = ['headers', 'query_string']
    app.config['JWT_QUERY_STRING_NAME'] = 'token'

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)

    # CORS - allow frontend origin
    CORS(app, resources={
        r"/api/*": {
            "origins": [
                app.config.get('FRONTEND_URL', 'http://localhost:5173'),
                "http://localhost:3000",
                "http://127.0.0.1:5173",
            ],
            "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True,
        }
    })

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.documents import documents_bp
    from app.routes.tasks import tasks_bp
    from app.routes.notifications import notifications_bp
    from app.routes.search import search_bp
    from app.routes.compare import compare_bp
    from app.routes.analytics import analytics_bp
    from app.routes.users import users_bp
    from app.routes.syllabus import syllabus_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(documents_bp, url_prefix='/api/documents')
    app.register_blueprint(tasks_bp, url_prefix='/api/tasks')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')
    app.register_blueprint(search_bp, url_prefix='/api/search')
    app.register_blueprint(compare_bp, url_prefix='/api/compare')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    app.register_blueprint(syllabus_bp, url_prefix='/api/syllabus')

    # Create tables (for development / testing)
    with app.app_context():
        # Import all models so SQLAlchemy knows about them
        from app.models import User, Document, DocumentPage, ActionItem
        from app.models import Notification, DocumentComparison, SearchHistory, TaskAssignment, AuditLog
        db.create_all()

    # JWT error handlers
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_data):
        return {'success': False, 'message': 'Token has expired. Please log in again.'}, 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return {'success': False, 'message': 'Invalid token. Please log in again.'}, 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return {'success': False, 'message': 'Authentication required.'}, 401

    # Health check
    @app.route('/api/health')
    def health():
        return {'success': True, 'message': 'Activa API is running.'}

    return app
