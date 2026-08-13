import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Filter, CheckCircle, Clock, AlertTriangle, Edit3, Trash2, X } from 'lucide-react';
import { taskService } from '@/services/taskService';
import { documentService } from '@/services/documentService';
import { formatRelativeDate, getPriorityClass, getStatusClass, formatStatus, getErrorMessage } from '@/utils';
import type { ActionItem, Document } from '@/types';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['all', 'pending', 'in_progress', 'completed', 'overdue'];
const PRIORITY_OPTIONS = ['all', 'high', 'medium', 'low'];

function TaskModal({ task, documents, onClose, onSave }: {
  task?: ActionItem | null;
  documents: Document[];
  onClose: () => void;
  onSave: () => void;
}) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    deadline: task?.deadline ? task.deadline.split('T')[0] : '',
    priority: task?.priority || 'medium',
    responsible_person: task?.responsible_person || '',
    status: task?.status || 'pending',
    document_id: task?.document_id || (documents[0]?.id || ''),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!form.title.trim()) { setError('Title is required.'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        deadline: form.deadline || undefined,
        document_id: form.document_id ? Number(form.document_id) : undefined,
      };
      if (task?.id) {
        await taskService.update(task.id, payload);
        toast.success('Task updated.');
      } else {
        await taskService.create(payload as any);
        toast.success('Task created.');
      }
      onSave();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card" style={{ padding: '1.75rem', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem' }}>{task ? 'Edit Task' : 'Create Task'}</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm"><X size={16} /></button>
        </div>

        {error && <div style={{ padding: '0.75rem', background: 'var(--color-danger-light)', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.875rem', color: 'var(--color-danger)' }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Title *</label>
            <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title..." />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Description</label>
            <textarea className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional notes..." rows={3} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Deadline</label>
              <input type="date" className="input" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as any }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Status</label>
              <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Responsible</label>
              <input className="input" value={form.responsible_person} onChange={e => setForm(f => ({ ...f, responsible_person: e.target.value }))} placeholder="Who's responsible?" />
            </div>
          </div>
          {documents.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Document</label>
              <select className="input" value={form.document_id} onChange={e => setForm(f => ({ ...f, document_id: Number(e.target.value) }))}>
                {documents.map(d => <option key={d.id} value={d.id}>{d.original_filename}</option>)}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.625rem', marginTop: '1.5rem' }}>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
            {saving ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Saving...</> : 'Save Task'}
          </button>
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task, onStatusChange, onEdit, onDelete }: {
  task: ActionItem;
  onStatusChange: (id: number, status: string) => void;
  onEdit: (task: ActionItem) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <tr style={{ borderBottom: '1px solid var(--color-border-light)' }}>
      <td style={{ padding: '0.875rem 1rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem' }}>
          <button onClick={() => onStatusChange(task.id, task.status === 'completed' ? 'pending' : 'completed')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', flexShrink: 0, marginTop: '2px' }}>
            {task.status === 'completed' ? <CheckCircle size={18} color="#059669" fill="#d1fae5" /> : <div style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--color-border)' }} />}
          </button>
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 600, textDecoration: task.status === 'completed' ? 'line-through' : 'none', color: task.status === 'completed' ? 'var(--color-text-tertiary)' : 'var(--color-text)' }}>
              {task.title}
            </p>
            {task.document_name && <p style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>{task.document_name}</p>}
          </div>
        </div>
      </td>
      <td style={{ padding: '0.875rem 0.5rem' }}>
        <span className={getPriorityClass(task.priority)} style={{ fontSize: '0.6875rem', padding: '3px 8px', borderRadius: '100px', fontWeight: 600 }}>{task.priority}</span>
      </td>
      <td style={{ padding: '0.875rem 0.5rem' }}>
        <span className={getStatusClass(task.status)} style={{ fontSize: '0.6875rem', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>{formatStatus(task.status)}</span>
      </td>
      <td style={{ padding: '0.875rem 0.5rem', fontSize: '0.8125rem', color: task.deadline && new Date(task.deadline) < new Date() && task.status !== 'completed' ? '#dc2626' : 'var(--color-text-secondary)' }}>
        {task.deadline ? formatRelativeDate(task.deadline) : '—'}
      </td>
      <td style={{ padding: '0.875rem 0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
        {task.responsible_person || '—'}
      </td>
      <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }}>
        <div style={{ display: 'flex', gap: '0.375rem', justifyContent: 'flex-end' }}>
          <button onClick={() => onEdit(task)} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }}><Edit3 size={14} /></button>
          <button onClick={() => onDelete(task.id)} className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', color: 'var(--color-danger)' }}><Trash2 size={14} /></button>
        </div>
      </td>
    </tr>
  );
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<ActionItem[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<ActionItem | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { sort: sortBy };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      const resp = await taskService.list(params);
      if (resp.success) setTasks(resp.data.tasks);
    } catch { toast.error('Failed to load tasks.'); }
    finally { setLoading(false); }
  }, [statusFilter, priorityFilter, sortBy]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useEffect(() => {
    documentService.list().then(r => { if (r.success) setDocuments(r.data.documents); });
  }, []);

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await taskService.updateStatus(id, status);
      setTasks(prev => prev.map(t => t.id === id ? { ...t, status: status as any } : t));
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this task?')) return;
    try {
      await taskService.delete(id);
      toast.success('Task deleted.');
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch (err) { toast.error(getErrorMessage(err)); }
  };

  const summaryStats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    overdue: tasks.filter(t => t.status === 'overdue').length,
    dueSoon: tasks.filter(t => {
      if (!t.deadline || t.status === 'completed') return false;
      const days = Math.ceil((new Date(t.deadline).getTime() - Date.now()) / 86400000);
      return days >= 0 && days <= 7;
    }).length,
  };

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Action Items</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setEditingTask(null); setShowModal(true); }} className="btn btn-primary">
          <Plus size={16} /> Add Task
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Total', value: summaryStats.total, color: '#4f46e5' },
          { label: 'Completed', value: summaryStats.completed, color: '#059669' },
          { label: 'Due Soon', value: summaryStats.dueSoon, color: '#d97706' },
          { label: 'Overdue', value: summaryStats.overdue, color: '#dc2626' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: '0.625rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 800, fontSize: '1.375rem', color: s.color, fontFamily: 'Manrope' }}>{s.value}</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '0.875rem 1rem', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          <Filter size={15} /> Filter:
        </div>
        <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8125rem' }}>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s === 'all' ? 'All Status' : formatStatus(s)}</option>)}
        </select>
        <select className="input" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8125rem' }}>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p === 'all' ? 'All Priority' : p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
        </select>
        <select className="input" value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8125rem' }}>
          <option value="created_at">Newest First</option>
          <option value="deadline">By Deadline</option>
          <option value="priority">By Priority</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 56, borderRadius: '8px' }} />)}
        </div>
      ) : tasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <CheckCircle size={48} color="var(--color-text-tertiary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontFamily: 'Manrope', marginBottom: '0.5rem' }}>No tasks found</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
            Upload and analyze documents to auto-extract tasks, or create one manually.
          </p>
          <button onClick={() => setShowModal(true)} className="btn btn-primary btn-sm"><Plus size={14} /> Create Task</button>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--color-surface-2)', borderBottom: '1px solid var(--color-border)' }}>
                {['Task', 'Priority', 'Status', 'Deadline', 'Responsible', ''].map(col => (
                  <th key={col} style={{ padding: '0.75rem 1rem', textAlign: col === '' ? 'right' : 'left', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <TaskRow key={task.id} task={task} onStatusChange={handleStatusChange} onEdit={(t) => { setEditingTask(t); setShowModal(true); }} onDelete={handleDelete} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <TaskModal task={editingTask} documents={documents} onClose={() => { setShowModal(false); setEditingTask(null); }} onSave={() => { setShowModal(false); setEditingTask(null); fetchTasks(); }} />
      )}
    </div>
  );
}
