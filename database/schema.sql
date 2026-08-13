-- Smart Document Action Tracker - Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS smart_document_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_document_tracker;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'faculty', 'admin') NOT NULL DEFAULT 'student',
    avatar_url VARCHAR(500) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ============================================================
-- DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    original_filename VARCHAR(500) NOT NULL,
    stored_filename VARCHAR(500) NOT NULL,
    file_type ENUM('pdf', 'docx', 'txt') NOT NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processing_status ENUM('uploaded', 'processing', 'completed', 'failed') NOT NULL DEFAULT 'uploaded',
    extracted_text LONGTEXT NULL,
    summary TEXT NULL,
    page_count INT NULL,
    version_group_id VARCHAR(36) NULL COMMENT 'UUID grouping related document versions',
    content_hash VARCHAR(64) NULL COMMENT 'SHA256 for duplicate detection',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_documents_user (user_id),
    INDEX idx_documents_status (processing_status),
    INDEX idx_documents_hash (content_hash),
    INDEX idx_documents_version (version_group_id),
    FULLTEXT idx_documents_text (extracted_text)
) ENGINE=InnoDB;

-- ============================================================
-- DOCUMENT PAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS document_pages (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    document_id INT UNSIGNED NOT NULL,
    page_number INT NOT NULL,
    page_text LONGTEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    INDEX idx_pages_document (document_id),
    UNIQUE KEY uq_page_document (document_id, page_number)
) ENGINE=InnoDB;

-- ============================================================
-- ACTION ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS action_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    document_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(500) NOT NULL,
    description TEXT NULL,
    deadline DATETIME NULL,
    priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
    status ENUM('pending', 'in_progress', 'completed', 'overdue') NOT NULL DEFAULT 'pending',
    responsible_person VARCHAR(255) NULL,
    confidence_score DECIMAL(4,3) NULL COMMENT '0.000 to 1.000',
    source_page INT NULL,
    source_text TEXT NULL,
    extraction_method ENUM('rule_based', 'nlp', 'ml', 'manual', 'llm') NOT NULL DEFAULT 'nlp',
    has_warning BOOLEAN NOT NULL DEFAULT FALSE,
    warning_text TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_actions_document (document_id),
    INDEX idx_actions_user (user_id),
    INDEX idx_actions_status (status),
    INDEX idx_actions_priority (priority),
    INDEX idx_actions_deadline (deadline),
    FULLTEXT idx_actions_text (title, description)
) ENGINE=InnoDB;

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    action_item_id INT UNSIGNED NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    notification_type ENUM('deadline_reminder', 'overdue', 'system', 'analysis_complete', 'high_priority') NOT NULL DEFAULT 'system',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    scheduled_for DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (action_item_id) REFERENCES action_items(id) ON DELETE SET NULL,
    INDEX idx_notif_user (user_id),
    INDEX idx_notif_read (user_id, is_read),
    INDEX idx_notif_scheduled (scheduled_for)
) ENGINE=InnoDB;

-- ============================================================
-- DOCUMENT COMPARISONS
-- ============================================================
CREATE TABLE IF NOT EXISTS document_comparisons (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    document_a_id INT UNSIGNED NOT NULL,
    document_b_id INT UNSIGNED NOT NULL,
    user_id INT UNSIGNED NOT NULL,
    comparison_result LONGTEXT NULL COMMENT 'JSON with diff results',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_a_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (document_b_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_compare_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- SEARCH HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS search_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    query VARCHAR(500) NOT NULL,
    result_count INT NULL,
    searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_search_user (user_id),
    INDEX idx_search_time (user_id, searched_at)
) ENGINE=InnoDB;

-- ============================================================
-- TASK ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS task_assignments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    action_item_id INT UNSIGNED NOT NULL,
    assigned_to_user_id INT UNSIGNED NULL,
    assigned_person_name VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (action_item_id) REFERENCES action_items(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_assign_action (action_item_id)
) ENGINE=InnoDB;

-- ============================================================
-- AUDIT LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INT UNSIGNED NULL,
    metadata JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_time (created_at)
) ENGINE=InnoDB;
