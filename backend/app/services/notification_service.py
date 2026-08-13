"""
Notification Service - Creates and manages in-app notifications.
"""
import logging
from datetime import datetime, timedelta
from typing import Optional, List
from app import db
from app.models.notification import Notification

logger = logging.getLogger(__name__)

# Days before deadline to send reminders
REMINDER_DAYS = [7, 3, 1]


class NotificationService:
    """Creates and manages user notifications."""

    @staticmethod
    def create_notification(
        user_id: int,
        title: str,
        message: str,
        notification_type: str = 'system',
        action_item_id: Optional[int] = None,
    ) -> Optional[Notification]:
        """Create a new notification."""
        try:
            # Prevent duplicates: check if similar notification exists recently
            existing = Notification.query.filter_by(
                user_id=user_id,
                action_item_id=action_item_id,
                notification_type=notification_type,
                is_read=False,
            ).filter(
                Notification.created_at >= datetime.utcnow() - timedelta(hours=12)
            ).first()

            if existing:
                return existing

            notification = Notification(
                user_id=user_id,
                action_item_id=action_item_id,
                title=title,
                message=message,
                notification_type=notification_type,
                scheduled_for=datetime.utcnow(),
            )
            db.session.add(notification)
            db.session.commit()
            return notification
        except Exception as e:
            db.session.rollback()
            logger.error(f"Failed to create notification: {e}")
            return None

    @staticmethod
    def create_overdue_notification(user_id: int, action_item) -> None:
        """Create overdue notification for an action item."""
        NotificationService.create_notification(
            user_id=user_id,
            title=f'Overdue: {action_item.title[:60]}',
            message=f'"{action_item.title}" deadline has passed. Please take immediate action.',
            notification_type='overdue',
            action_item_id=action_item.id,
        )

    @staticmethod
    def create_deadline_reminders(user_id: int, action_items: List) -> None:
        """Create deadline reminder notifications for upcoming tasks."""
        now = datetime.utcnow()
        for item in action_items:
            if not item.deadline or item.status == 'completed':
                continue

            days_until = (item.deadline - now).days
            if days_until < 0:
                # Overdue
                if item.status != 'completed':
                    NotificationService.create_overdue_notification(user_id, item)
            elif days_until in REMINDER_DAYS:
                day_str = 'tomorrow' if days_until == 1 else f'in {days_until} days'
                NotificationService.create_notification(
                    user_id=user_id,
                    title=f'Reminder: {item.title[:60]}',
                    message=f'"{item.title}" is due {day_str}.',
                    notification_type='deadline_reminder',
                    action_item_id=item.id,
                )

    @staticmethod
    def create_analysis_complete_notification(user_id: int, document, action_count: int) -> None:
        """Notify user when document analysis is complete."""
        NotificationService.create_notification(
            user_id=user_id,
            title='Document Analysis Complete',
            message=f'"{document.original_filename}" has been analyzed. '
                    f'{action_count} action item{"s" if action_count != 1 else ""} detected.',
            notification_type='analysis_complete',
        )

    @staticmethod
    def mark_read(notification_id: int, user_id: int) -> bool:
        """Mark a notification as read."""
        try:
            notification = Notification.query.filter_by(
                id=notification_id, user_id=user_id
            ).first()
            if notification:
                notification.is_read = True
                db.session.commit()
                return True
            return False
        except Exception as e:
            db.session.rollback()
            logger.error(f"Failed to mark notification read: {e}")
            return False

    @staticmethod
    def mark_all_read(user_id: int) -> int:
        """Mark all notifications as read. Returns count updated."""
        try:
            count = Notification.query.filter_by(
                user_id=user_id, is_read=False
            ).update({'is_read': True})
            db.session.commit()
            return count
        except Exception as e:
            db.session.rollback()
            logger.error(f"Failed to mark all notifications read: {e}")
            return 0
