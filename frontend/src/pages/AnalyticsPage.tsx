import React, { useState, useEffect } from 'react';
import { BarChart2, TrendingUp, FileText, CheckSquare } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { analyticsService } from '@/services/index';
import toast from 'react-hot-toast';

const PRIORITY_COLORS = { high: '#dc2626', medium: '#d97706', low: '#059669' };
const STATUS_COLORS: Record<string, string> = {
  pending: '#78716c', in_progress: '#0284c7', completed: '#059669', overdue: '#dc2626'
};

export default function AnalyticsPage() {
  const [dashData, setDashData] = useState<any>(null);
  const [taskData, setTaskData] = useState<any>(null);
  const [docData, setDocData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'documents'>('overview');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [d, t, docs] = await Promise.all([
          analyticsService.dashboard(),
          analyticsService.tasks(),
          analyticsService.documents(),
        ]);
        if (d.success) setDashData(d.data);
        if (t.success) setTaskData(t.data);
        if (docs.success) setDocData(docs.data);
      } catch { toast.error('Failed to load analytics.'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 32, width: 200, marginBottom: '1rem', borderRadius: '8px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: '12px' }} />)}
        </div>
      </div>
    );
  }

  const priorityData = taskData?.priority_breakdown ? Object.entries(taskData.priority_breakdown).map(([k, v]) => ({ name: k, value: v })) : [];
  const statusData = taskData?.status_breakdown ? Object.entries(taskData.status_breakdown).map(([k, v]) => ({ name: k, value: v })) : [];
  const byDocData = taskData?.tasks_by_document?.slice(0, 8) || [];
  const monthlyData = taskData?.monthly_trend || [];
  const weeklyDocData = docData?.weekly_trend || [];

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Analytics</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          Productivity insights and task metrics.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.25rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.75rem' }}>
        {[
          { key: 'overview', label: 'Overview', icon: BarChart2 },
          { key: 'tasks', label: 'Tasks', icon: CheckSquare },
          { key: 'documents', label: 'Documents', icon: FileText },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              padding: '0.625rem 1rem',
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.875rem', fontWeight: 600,
              color: activeTab === tab.key ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              borderBottom: `2px solid ${activeTab === tab.key ? 'var(--color-primary)' : 'transparent'}`,
              marginBottom: '-1px',
              display: 'flex', alignItems: 'center', gap: '0.5rem',
            }}
          >
            <tab.icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && dashData && (
        <div>
          {/* Key metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            {[
              { label: 'Total Documents', value: dashData.stats.total_documents, color: '#4f46e5' },
              { label: 'Total Tasks', value: dashData.stats.total_tasks, color: '#7c3aed' },
              { label: 'Completion Rate', value: `${taskData ? taskData.completion_rate : 0}%`, color: '#059669' },
              { label: 'Overdue Tasks', value: dashData.stats.overdue_tasks, color: '#dc2626' },
            ].map(m => (
              <div key={m.label} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>{m.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
            {statusData.length > 0 && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 className="section-title" style={{ marginBottom: '1rem' }}>Task Status Distribution</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={statusData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {statusData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name as string] || '#ccc'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {priorityData.length > 0 && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 className="section-title" style={{ marginBottom: '1rem' }}>Priority Distribution</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={priorityData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {priorityData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name as keyof typeof PRIORITY_COLORS] || '#ccc'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {monthlyData.length > 0 && (
            <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
              <h3 className="section-title" style={{ marginBottom: '1rem' }}>Tasks Created (Monthly Trend)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 12 }} />
                  <Line type="monotone" dataKey="tasks" stroke="#4f46e5" strokeWidth={2} dot={{ fill: '#4f46e5', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {activeTab === 'tasks' && taskData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            {[
              { label: 'Total Tasks', value: taskData.total },
              { label: 'Completed', value: taskData.completed },
              { label: 'Completion Rate', value: `${taskData.completion_rate}%` },
              { label: 'High Priority', value: taskData.priority_breakdown?.high || 0 },
            ].map(m => (
              <div key={m.label} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>{m.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: 'var(--color-primary)' }}>{m.value}</div>
              </div>
            ))}
          </div>

          {byDocData.length > 0 && (
            <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
              <h3 className="section-title" style={{ marginBottom: '1rem' }}>Tasks by Document</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={byDocData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="document" width={160} tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && docData && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            {[
              { label: 'Total Documents', value: docData.total, color: '#4f46e5' },
              { label: 'Analyzed', value: docData.completed, color: '#059669' },
              { label: 'Failed', value: docData.failed, color: '#dc2626' },
              { label: 'Processing', value: docData.processing, color: '#d97706' },
            ].map(m => (
              <div key={m.label} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>{m.label}</div>
                <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>

          {weeklyDocData.length > 0 && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 className="section-title" style={{ marginBottom: '1rem' }}>Documents Uploaded (Weekly)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyDocData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="documents" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
