import React, { useState, useEffect, useCallback } from 'react';
import { Bell, Check, CheckCheck, Trash2, Clock, AlertTriangle, CheckCircle, Zap, Info } from 'lucide-react';
import { notificationService } from '@/services/index';
import { formatDate, getErrorMessage } from '@/utils';
import type { Notification } from '@/types';
import toast from 'react-hot-toast';

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  deadline_reminder: { icon: Clock, color: '#d97706', bg: '#fef3c7' },
  overdue: { icon: AlertTriangle, color: '#dc2626', bg: '#fee2e2' },
  analysis_complete: { icon: CheckCircle, color: '#059669', bg: '#d1fae5' },
  high_priority: { icon: Zap, color: '#7c3aed', bg: '#ede9fe' },
  system: { icon: Info, color: '#0284c7', bg: '#e0f2fe' },
};

function NotificationItem({ notif, onRead, onDelete }: {
  notif: Notification; onRead: (id: number) => void; onDelete: (id: number) => void;
}) {
  const config = TYPE_CONFIG[notif.notification_type] || TYPE_CONFIG.system;
  const Icon = config.icon;

  return (
    <div style={{
      padding: '1rem',
      borderRadius: '12px',
      border: `1px solid ${notif.is_read ? 'var(--color-border)' : 'var(--color-primary-200)'}`,
      background: notif.is_read ? 'var(--color-surface)' : 'var(--color-primary-50)',
      display: 'flex', alignItems: 'flex-start', gap: '0.875rem',
      transition: 'all 0.2s',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '10px',
        background: config.bg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={16} color={config.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: notif.is_read ? 500 : 700, color: 'var(--color-text)' }}>
            {notif.title}
          </span>
          {!notif.is_read && (
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary)', flexShrink: 0, marginTop: '4px' }} />
          )}
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginTop: '0.25rem', lineHeight: 1.5 }}>
          {notif.message}
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '0.375rem' }}>
          {formatDate(notif.created_at, 'MMM d, yyyy • h:mm a')}
        </p>
      </div>
      <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
        {!notif.is_read && (
          <button onClick={() => onRead(notif.id)} className="btn btn-ghost btn-sm" title="Mark as read" style={{ padding: '4px 8px' }}>
            <Check size={14} />
          </button>
        )}
        <button onClick={() => onDelete(notif.id)} className="btn btn-ghost btn-sm" title="Delete" style={{ padding: '4px 8px', color: 'var(--color-danger)' }}>
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await notificationService.list(unreadOnly);
      if (resp.success) setNotifications(resp.data.notifications);
    } catch { toast.error('Failed to load notifications.'); }
    finally { setLoading(false); }
  }, [unreadOnly]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const handleRead = async (id: number) => {
    try {
      await notificationService.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationService.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            Notifications
            {unreadCount > 0 && (
              <span style={{
                background: 'var(--color-primary)',
                color: 'white',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: '100px',
                fontFamily: 'Inter',
              }}>
                {unreadCount} new
              </span>
            )}
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
            {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer', userSelect: 'none' }}>
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={e => setUnreadOnly(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            Unread only
          </label>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="btn btn-secondary btn-sm">
              <CheckCheck size={15} /> Mark all read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: '12px' }} />)}
        </div>
      ) : notifications.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <Bell size={48} color="var(--color-text-tertiary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontFamily: 'Manrope', marginBottom: '0.5rem' }}>
            {unreadOnly ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
            Notifications appear here when documents are analyzed or deadlines approach.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          {notifications.map(notif => (
            <NotificationItem key={notif.id} notif={notif} onRead={handleRead} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
