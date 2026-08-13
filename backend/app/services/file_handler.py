"""
File Handler Service - Secure file storage and validation.
"""
import os
import uuid
import hashlib
import logging
from typing import Optional, Tuple
from werkzeug.utils import secure_filename
from werkzeug.datastructures import FileStorage

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {'pdf', 'docx', 'txt'}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20MB


class FileHandlerService:
    """Handles secure file upload, storage, and retrieval."""

    def __init__(self, upload_folder: str):
        self.upload_folder = upload_folder
        os.makedirs(upload_folder, exist_ok=True)

    def validate_file(self, file: FileStorage) -> Tuple[bool, Optional[str]]:
        """
        Validate uploaded file.
        Returns (is_valid, error_message).
        """
        if not file or not file.filename:
            return False, 'No file provided.'

        filename = secure_filename(file.filename)
        if not filename:
            return False, 'Invalid filename.'

        ext = self._get_extension(filename)
        if ext not in ALLOWED_EXTENSIONS:
            return False, f'File type .{ext} is not supported. Allowed: PDF, DOCX, TXT.'

        # Check size (read and seek back)
        file.seek(0, 2)
        size = file.tell()
        file.seek(0)

        if size == 0:
            return False, 'File is empty.'
        if size > MAX_FILE_SIZE:
            mb = MAX_FILE_SIZE // (1024 * 1024)
            return False, f'File exceeds maximum size of {mb}MB.'

        return True, None

    def save_file(self, file: FileStorage, user_id: int) -> Tuple[Optional[str], Optional[str], str, int]:
        """
        Save uploaded file securely.
        Returns (stored_filename, file_path, file_type, file_size) or raises exception.
        """
        filename = secure_filename(file.filename)
        ext = self._get_extension(filename)

        # Generate unique stored filename
        unique_id = uuid.uuid4().hex
        stored_filename = f"user_{user_id}_{unique_id}.{ext}"
        file_path = os.path.join(self.upload_folder, stored_filename)

        file.seek(0)
        file.save(file_path)
        file_size = os.path.getsize(file_path)

        return stored_filename, file_path, ext, file_size

    def get_file_path(self, stored_filename: str) -> str:
        """Get the full path to a stored file."""
        return os.path.join(self.upload_folder, stored_filename)

    def file_exists(self, stored_filename: str) -> bool:
        """Check if a stored file exists."""
        return os.path.exists(self.get_file_path(stored_filename))

    def delete_file(self, stored_filename: str) -> bool:
        """Delete a stored file. Returns True if deleted."""
        path = self.get_file_path(stored_filename)
        if os.path.exists(path):
            os.remove(path)
            return True
        return False

    def compute_hash(self, file: FileStorage) -> str:
        """Compute SHA-256 hash of file content."""
        sha256 = hashlib.sha256()
        file.seek(0)
        for chunk in iter(lambda: file.read(8192), b''):
            sha256.update(chunk)
        file.seek(0)
        return sha256.hexdigest()

    def _get_extension(self, filename: str) -> str:
        """Get lowercase file extension."""
        if '.' not in filename:
            return ''
        return filename.rsplit('.', 1)[1].lower()
