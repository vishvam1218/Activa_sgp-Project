"""
Tests for authentication routes.
"""
import pytest
import json


@pytest.fixture
def client(app):
    return app.test_client()


def test_register_success(client):
    resp = client.post('/api/auth/register', json={
        'name': 'Test User',
        'email': 'test@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    data = resp.get_json()
    assert resp.status_code == 201
    assert data['success'] is True
    assert 'token' in data['data']


def test_register_duplicate_email(client):
    payload = {
        'name': 'User A',
        'email': 'dup@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    }
    client.post('/api/auth/register', json=payload)
    resp = client.post('/api/auth/register', json=payload)
    assert resp.status_code == 409


def test_register_invalid_email(client):
    resp = client.post('/api/auth/register', json={
        'name': 'Test',
        'email': 'not-an-email',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    assert resp.status_code == 422


def test_register_password_mismatch(client):
    resp = client.post('/api/auth/register', json={
        'name': 'Test',
        'email': 'test2@example.com',
        'password': 'TestPass123',
        'confirm_password': 'Different123',
        'role': 'student',
    })
    assert resp.status_code == 422


def test_register_short_password(client):
    resp = client.post('/api/auth/register', json={
        'name': 'Test',
        'email': 'test3@example.com',
        'password': 'short',
        'confirm_password': 'short',
        'role': 'student',
    })
    assert resp.status_code == 422


def test_login_success(client):
    # Register first
    client.post('/api/auth/register', json={
        'name': 'Login Test',
        'email': 'logintest@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    resp = client.post('/api/auth/login', json={
        'email': 'logintest@example.com',
        'password': 'TestPass123',
    })
    data = resp.get_json()
    assert resp.status_code == 200
    assert data['success'] is True
    assert 'token' in data['data']


def test_login_wrong_password(client):
    client.post('/api/auth/register', json={
        'name': 'Wrong Pass',
        'email': 'wrongpass@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    resp = client.post('/api/auth/login', json={
        'email': 'wrongpass@example.com',
        'password': 'WrongPass999',
    })
    assert resp.status_code == 401


def test_login_nonexistent_user(client):
    resp = client.post('/api/auth/login', json={
        'email': 'nobody@example.com',
        'password': 'TestPass123',
    })
    assert resp.status_code == 401


def test_me_authenticated(client):
    reg_resp = client.post('/api/auth/register', json={
        'name': 'Me Test',
        'email': 'metest@example.com',
        'password': 'TestPass123',
        'confirm_password': 'TestPass123',
        'role': 'student',
    })
    token = reg_resp.get_json()['data']['token']

    resp = client.get('/api/auth/me', headers={'Authorization': f'Bearer {token}'})
    data = resp.get_json()
    assert resp.status_code == 200
    assert data['data']['user']['email'] == 'metest@example.com'


def test_me_unauthenticated(client):
    resp = client.get('/api/auth/me')
    assert resp.status_code == 401
