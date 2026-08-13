"""
Pytest configuration and fixtures for backend tests.
"""
import pytest
import os
import sys

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import create_app, db as _db
from app.config.config import TestingConfig


@pytest.fixture(scope='session')
def app():
    """Create application for testing."""
    app = create_app(TestingConfig)
    app.config['TESTING'] = True
    app.config['WTF_CSRF_ENABLED'] = False

    with app.app_context():
        _db.create_all()
        yield app
        _db.session.remove()
        _db.drop_all()


@pytest.fixture(scope='function')
def db(app):
    """Database fixture with rollback after each test."""
    with app.app_context():
        yield _db
        _db.session.rollback()


@pytest.fixture(scope='function')
def client(app):
    """Test client fixture."""
    return app.test_client()


@pytest.fixture
def auth_headers(client):
    """Register and login a test user, return auth headers."""
    client.post('/api/auth/register', json={
        'name': 'Fixture User',
        'email': 'fixture@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    resp = client.post('/api/auth/login', json={
        'email': 'fixture@example.com',
        'password': 'TestPass123',
    })
    token = resp.get_json()['data']['token']
    return {'Authorization': f'Bearer {token}'}
