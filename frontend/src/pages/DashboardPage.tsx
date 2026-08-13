import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart2, CheckSquare, Clock, FileText, AlertTriangle, TrendingUp, Upload,
         Plus, Search, GitCompare, ArrowRight, RefreshCw, Zap } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '@/hooks/useAuth';
import { analyticsService } from '@/services/index';
import { formatRelativeDate, formatDate, getPriorityClass, getStatusClass,
         formatStatus, getGreeting, formatFileSize } from '@/utils';
import type { DashboardData, ActionItem, Document } from '@/types';
import toast from 'react-hot-toast';

function StatCard({ label, value, icon: Icon, color, subtitle }: {
  label: string; value: number | string; icon: any; color: string; subtitle?: string;
}) {
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500, marginBottom: '0.375rem' }}>{label}</p>
          <p style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: 'var(--color-text)', lineHeight: 1 }}>{value}</p>
          {subtitle && <p style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '0.25rem' }}>{subtitle}</p>}
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: '10px',
          background: `${color}15`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={20} color={color} />
        </div>
      </div>
    </div>
  );
}

function IntelligenceViz() {
  const steps = [
    { label: 'Document', icon: FileText },
    { label: 'Analysis', icon: Zap },
    { label: 'Actions', icon: CheckSquare },
    { label: 'Deadlines', icon: Clock },
    { label: 'Tracking', icon: TrendingUp },
  ];

  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.25rem' }}>
        Document Intelligence
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        {steps.map((step, idx) => (
          <React.Fragment key={step.label}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.375rem', minWidth: '64px' }}>
              <div
                className="animate-float"
                style={{
                  animationDelay: `${idx * 0.4}s`,
                  width: 40, height: 40,
                  borderRadius: '10px',
                  background: `linear-gradient(135deg, rgba(79,70,229,${0.12 + idx * 0.05}), rgba(124,58,237,${0.08 + idx * 0.05}))`,
                  border: '1px solid rgba(79,70,229,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <step.icon size={18} color="var(--color-primary)" strokeWidth={2} />
              </div>
              <span style={{ fontSize: '0.65rem', fontWeight: 600, color: 'var(--color-text-secondary)', textAlign: 'center', whiteSpace: 'nowrap' }}>
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div style={{
                flex: 1, height: '2px',
                background: `linear-gradient(to right, rgba(79,70,229,0.3), rgba(124,58,237,0.3))`,
                minWidth: '24px',
                marginBottom: '16px',
              }} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

function PriorityPieChart({ data }: { data: { high: number; medium: number; low: number } }) {
  const COLORS = ['#dc2626', '#d97706', '#059669'];
  const chartData = [
    { name: 'High', value: data.high },
    { name: 'Medium', value: data.medium },
    { name: 'Low', value: data.low },
  ].filter(d => d.value > 0);

  if (chartData.length === 0) {
    return <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-tertiary)', fontSize: '0.8125rem' }}>No data yet</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={120}>
      <PieChart>
        <Pie data={chartData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={2} dataKey="value">
          {chartData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(value, name) => [`${value} tasks`, name]} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resp = await analyticsService.dashboard();
      if (resp.success) setData(resp.data);
    } catch {
      toast.error('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) {
    return (
      <div>
        <div style={{ marginBottom: '2rem' }}>
          <div className="skeleton" style={{ height: 28, width: 200, marginBottom: '0.5rem' }} />
          <div className="skeleton" style={{ height: 16, width: 300 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: '12px' }} />)}
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>
            {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Here's what needs your attention today.
          </p>
        </div>
        <button onClick={fetchData} className="btn btn-secondary btn-sm">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <StatCard label="Total Documents" value={stats?.total_documents ?? 0} icon={FileText} color="#4f46e5" />
        <StatCard label="Pending Actions" value={stats?.pending_tasks ?? 0} icon={CheckSquare} color="#7c3aed" subtitle="Tasks in progress" />
        <StatCard label="Due Soon" value={stats?.due_soon ?? 0} icon={Clock} color="#d97706" subtitle="Next 7 days" />
        <StatCard label="Completed" value={stats?.completed_tasks ?? 0} icon={TrendingUp} color="#059669" />
        <StatCard label="Overdue" value={stats?.overdue_tasks ?? 0} icon={AlertTriangle} color="#dc2626" subtitle="Needs attention" />
      </div>

      {/* Intelligence visualization */}
      <div style={{ marginBottom: '2rem' }}>
        <IntelligenceViz />
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>

        {/* Upcoming Deadlines */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} color="#d97706" /> Upcoming Deadlines
            </h2>
            <Link to="/tasks" style={{ fontSize: '0.8125rem', color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600 }}>View calendar</Link>
          </div>
          {data?.upcoming_deadlines?.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--color-text-tertiary)', fontSize: '0.875rem' }}>
              No upcoming deadlines.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {data?.upcoming_deadlines?.slice(0, 5).map(task => (
                <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{task.title}</span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{formatRelativeDate(task.deadline)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attention required */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={16} color="#dc2626" /> Attention Required
            </h2>
            <Link to="/tasks?status=overdue" style={{ fontSize: '0.8125rem', color: 'var(--color-danger)', textDecoration: 'none', fontWeight: 600 }}>View overdue</Link>
          </div>
          {data?.attention_required?.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--color-text-tertiary)', fontSize: '0.875rem' }}>
              ✅ All clear! Nothing needs urgent attention.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {data?.attention_required?.slice(0, 5).map(task => (
                <div key={task.id} style={{
                  padding: '0.75rem', borderRadius: '10px',
                  border: `1px solid ${task.status === 'overdue' ? '#fecaca' : 'var(--color-border)'}`,
                  background: task.status === 'overdue' ? '#fff5f5' : 'var(--color-surface)',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{task.title}</span>
                    <span className={getStatusClass(task.status)} style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: '4px', fontWeight: 600, flexShrink: 0 }}>
                      {formatStatus(task.status)}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '0.25rem' }}>
                    {task.document_name} • {formatRelativeDate(task.deadline)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>

        {/* Recent Documents */}
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 className="section-title">Recent Documents</h2>
            <Link to="/documents" style={{ fontSize: '0.8125rem', color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600 }}>All docs</Link>
          </div>
          {data?.recent_documents?.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              <p style={{ color: 'var(--color-text-tertiary)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>Your document workspace is empty.</p>
              <Link to="/documents" className="btn btn-primary btn-sm">
                <Upload size={14} /> Upload Document
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {data?.recent_documents?.map(doc => (
                <Link key={doc.id} to={`/documents/${doc.id}`} style={{ textDecoration: 'none' }}>
                  <div style={{
                    padding: '0.75rem',
                    borderRadius: '10px',
                    border: '1px solid var(--color-border)',
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    transition: 'all 0.2s',
                  }}>
                    <div style={{
                      width: 36, height: 36,
                      borderRadius: '8px',
                      background: 'var(--color-primary-50)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <FileText size={16} color="var(--color-primary)" />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p style={{ fontSize: '0.8125rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--color-text)' }}>
                        {doc.original_filename}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
                        {doc.action_count} actions • {formatDate(doc.upload_date)}
                      </p>
                    </div>
                    <span style={{
                      fontSize: '0.65rem', fontWeight: 600, padding: '2px 6px', borderRadius: '4px',
                      background: doc.processing_status === 'completed' ? '#d1fae5' : 'var(--color-surface-2)',
                      color: doc.processing_status === 'completed' ? '#065f46' : 'var(--color-text-secondary)',
                    }}>
                      {doc.processing_status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Priority distribution + Quick actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Priority chart */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>Priority Distribution</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <PriorityPieChart data={data?.priority_distribution || { high: 0, medium: 0, low: 0 }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[
                  { label: 'High', color: '#dc2626', value: data?.priority_distribution?.high ?? 0 },
                  { label: 'Medium', color: '#d97706', value: data?.priority_distribution?.medium ?? 0 },
                  { label: 'Low', color: '#059669', value: data?.priority_distribution?.low ?? 0 },
                ].map(item => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color }} />
                    <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{item.label}: <strong>{item.value}</strong></span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h2 className="section-title" style={{ marginBottom: '1rem' }}>Quick Actions</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
              {[
                { label: 'Upload Doc', icon: Upload, to: '/documents', color: 'var(--color-primary)' },
                { label: 'Add Task', icon: Plus, to: '/tasks', color: '#7c3aed' },
                { label: 'Compare', icon: GitCompare, to: '/compare', color: '#db2777' },
                { label: 'Search', icon: Search, to: '/search', color: '#0891b2' },
              ].map(action => (
                <Link key={action.label} to={action.to} style={{ textDecoration: 'none' }}>
                  <div style={{
                    padding: '0.875rem',
                    borderRadius: '10px',
                    border: '1px solid var(--color-border)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}>
                    <action.icon size={18} color={action.color} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text)' }}>{action.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
