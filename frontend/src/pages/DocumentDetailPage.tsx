import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, FileText, RefreshCw, Trash2, AlertTriangle, CheckCircle,
         Clock, User, Shield, Eye, Plus, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { documentService } from '@/services/documentService';
import { taskService } from '@/services/taskService';
import { formatDate, formatRelativeDate, getPriorityClass, getStatusClass,
         formatStatus, formatConfidence, getConfidenceLevel, formatFileSize, getErrorMessage } from '@/utils';
import type { Document, ActionItem, SyllabusTaskSheet } from '@/types';
import toast from 'react-hot-toast';
import DocumentPreviewModal from '@/components/DocumentPreviewModal';
import SyllabusTaskSheetView from '@/components/SyllabusTaskSheetView';

function ConfidenceBadge({ score }: { score: number | null | undefined }) {
  const level = getConfidenceLevel(score);
  const colors = { high: '#059669', medium: '#d97706', low: '#dc2626' };
  return (
    <span style={{
      fontSize: '0.75rem', fontWeight: 600,
      color: colors[level],
      background: `${colors[level]}15`,
      padding: '2px 6px', borderRadius: '4px',
    }}>
      {formatConfidence(score)} confidence
    </span>
  );
}

function ActionCard({ action, onAddToTasks }: { action: ActionItem; onAddToTasks: (a: ActionItem) => void }) {
  const [showSource, setShowSource] = useState(false);

  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 700 }}>{action.title}</h3>
            <span className={getPriorityClass(action.priority)} style={{ fontSize: '0.6875rem', padding: '2px 8px', borderRadius: '100px', fontWeight: 600 }}>
              {action.priority.toUpperCase()}
            </span>
            <ConfidenceBadge score={action.confidence_score} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: '0.75rem' }}>
            {action.deadline && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Clock size={13} /> {formatDate(action.deadline)} ({formatRelativeDate(action.deadline)})
              </span>
            )}
            {action.responsible_person && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <User size={13} /> {action.responsible_person}
              </span>
            )}
            {action.source_page && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <BookOpen size={13} /> Page {action.source_page}
              </span>
            )}
          </div>

          {/* Warning */}
          {action.has_warning && action.warning_text && (
            <div className="warning-box" style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
              <AlertTriangle size={14} color="#d97706" style={{ marginTop: '1px', flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#92400e', marginBottom: '2px' }}>Potential Consequence</div>
                <div style={{ fontSize: '0.8125rem', color: '#78350f' }}>{action.warning_text}</div>
              </div>
            </div>
          )}

          {/* Source evidence */}
          {action.source_text && (
            <div>
              <button
                onClick={() => setShowSource(p => !p)}
                className="btn btn-ghost btn-sm"
                style={{ padding: '4px 8px', gap: '4px', marginBottom: showSource ? '0.5rem' : 0 }}
              >
                {showSource ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                Source Evidence
              </button>
              {showSource && (
                <div className="source-evidence">
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.375rem', fontStyle: 'normal' }}>
                    Page {action.source_page} — Original text:
                  </div>
                  "{action.source_text}"
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', paddingTop: '0.875rem', borderTop: '1px solid var(--color-border-light)' }}>
        <button onClick={() => onAddToTasks(action)} className="btn btn-primary btn-sm">
          <Plus size={14} /> Add to Tasks
        </button>
        <span className={`${getStatusClass(action.status)}`} style={{ fontSize: '0.75rem', padding: '4px 10px', borderRadius: '6px', fontWeight: 600, display: 'flex', alignItems: 'center' }}>
          {formatStatus(action.status)}
        </span>
      </div>
    </div>
  );
}

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<Document | null>(null);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'actions' | 'syllabus' | 'source' | 'text'>('overview');
  const [fullText, setFullText] = useState('');
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [syllabusSheet, setSyllabusSheet] = useState<SyllabusTaskSheet | null>(null);

  const fetchActions = async () => {
    if (!id) return;
    try {
      const actionsResp = await documentService.getActions(Number(id));
      if (actionsResp.success) setActions(actionsResp.data?.action_items || []);
    } catch {}
  };

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [docResp, actionsResp, syllabusResp] = await Promise.all([
          documentService.get(Number(id)),
          documentService.getActions(Number(id)),
          documentService.getSyllabusTaskSheet(Number(id)),
        ]);
        if (docResp.success) setDoc(docResp.data as Document);
        if (actionsResp.success) setActions(actionsResp.data?.action_items || []);
        if (syllabusResp.success) setSyllabusSheet(syllabusResp.data?.syllabus_task_sheet || null);
      } catch { toast.error('Failed to load document.'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  const handleLoadText = async () => {
    if (fullText) return;
    try {
      const resp = await documentService.getSource(Number(id));
      setFullText(resp.data?.full_text || 'No text available.');
    } catch { toast.error('Failed to load document text.'); }
  };

  const handleAddToTasks = async (action: ActionItem) => {
    if (action.status !== 'pending') {
      toast('This action is already in your tasks.');
      return;
    }
    toast.success(`"${action.title}" is already tracked as a task.`);
    navigate('/tasks');
  };

  const handleDelete = async () => {
    if (!doc || !confirm(`Delete "${doc.original_filename}"? This cannot be undone.`)) return;
    try {
      await documentService.delete(doc.id);
      toast.success('Document deleted.');
      navigate('/documents');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleReanalyze = async () => {
    if (!doc) return;
    const toastId = toast.loading('Re-analyzing document...');
    try {
      const resp = await documentService.analyze(doc.id);
      toast.dismiss(toastId);
      if (resp.success) {
        toast.success(`Re-analyzed! ${resp.data?.action_items?.length || 0} actions detected.`);
        setActions(resp.data?.action_items || []);
        setDoc(resp.data?.document || doc);
      } else {
        toast.error(resp.message || 'Re-analysis failed.');
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 28, width: 300, marginBottom: '1rem', borderRadius: '8px' }} />
        <div className="skeleton" style={{ height: 200, borderRadius: '12px', marginBottom: '1rem' }} />
      </div>
    );
  }

  if (!doc) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem' }}>
        <h2>Document not found</h2>
        <Link to="/documents" className="btn btn-primary" style={{ marginTop: '1rem' }}>Back to Documents</Link>
      </div>
    );
  }

  const warningActions = actions.filter(a => a.has_warning);
  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'actions', label: `Actions (${actions.length})` },
    { key: 'syllabus', label: `🎓 Syllabus Task Sheet (${syllabusSheet?.total_units || 0} Units)` },
    { key: 'source', label: 'Source Evidence' },
    { key: 'text', label: 'Raw Text' },
  ];

  return (
    <div className="animate-fadeIn">
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <button onClick={() => navigate('/documents')} className="btn btn-ghost btn-sm" style={{ marginBottom: '1rem' }}>
          <ArrowLeft size={15} /> Back to Documents
        </button>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{
              width: 48, height: 48, borderRadius: '12px',
              background: 'var(--color-primary-50)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <FileText size={24} color="var(--color-primary)" />
            </div>
            <div>
              <h1 style={{ fontFamily: 'Manrope', fontSize: '1.375rem', marginBottom: '0.25rem' }}>{doc.original_filename}</h1>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', flexWrap: 'wrap' }}>
                <span>{doc.file_type.toUpperCase()}</span>
                <span>{formatFileSize(doc.file_size)}</span>
                {doc.page_count && <span>{doc.page_count} pages</span>}
                <span>{formatDate(doc.upload_date)}</span>
                <span style={{
                  fontWeight: 600,
                  color: doc.processing_status === 'completed' ? '#059669' : doc.processing_status === 'failed' ? '#dc2626' : '#d97706',
                }}>
                  {formatStatus(doc.processing_status)}
                </span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={() => setIsPreviewOpen(true)} className="btn btn-primary btn-sm">
              <Eye size={14} /> Preview Document
            </button>
            <button onClick={handleReanalyze} className="btn btn-secondary btn-sm">
              <RefreshCw size={14} /> Re-analyze
            </button>
            <button onClick={handleDelete} className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {[
          { label: 'Actions Detected', value: actions.length, color: 'var(--color-primary)' },
          { label: 'With Deadlines', value: actions.filter(a => a.deadline).length, color: '#d97706' },
          { label: 'High Priority', value: actions.filter(a => a.priority === 'high').length, color: '#dc2626' },
          { label: 'Warnings', value: warningActions.length, color: '#d97706' },
        ].map(stat => (
          <div key={stat.label} className="card" style={{ padding: '0.875rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Manrope', color: stat.color }}>{stat.value}</span>
            <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.25rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key as any); if (tab.key === 'text') handleLoadText(); }}
            style={{
              padding: '0.625rem 1rem',
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.875rem', fontWeight: 600,
              color: activeTab === tab.key ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              borderBottom: `2px solid ${activeTab === tab.key ? 'var(--color-primary)' : 'transparent'}`,
              marginBottom: '-1px',
              transition: 'all 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {doc.summary && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 className="section-title" style={{ marginBottom: '1rem' }}>Quick Summary</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {doc.summary.split('\n').filter(l => l.trim()).map((line, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                    <span style={{ color: 'var(--color-primary)', marginTop: '2px' }}>•</span>
                    <span>{line.replace(/^[•\-]\s*/, '')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {warningActions.length > 0 && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 className="section-title" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={16} color="#d97706" /> Warnings Detected
              </h2>
              {warningActions.map(a => (
                <div key={a.id} className="warning-box" style={{ marginBottom: '0.5rem' }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#92400e', marginBottom: '0.25rem' }}>{a.title}</div>
                  <div style={{ fontSize: '0.8125rem', color: '#78350f' }}>{a.warning_text}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'actions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {actions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
              No action items detected. Try re-analyzing the document.
            </div>
          ) : (
            actions.map(action => (
              <ActionCard key={action.id} action={action} onAddToTasks={handleAddToTasks} />
            ))
          )}
        </div>
      )}

      {activeTab === 'syllabus' && (
        <SyllabusTaskSheetView
          documentId={doc.id}
          taskSheet={syllabusSheet}
          onTasksImported={fetchActions}
        />
      )}

      {activeTab === 'source' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {actions.filter(a => a.source_text).map(action => (
            <div key={action.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>{action.title}</span>
                {action.source_page && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', background: 'var(--color-surface-2)', padding: '2px 8px', borderRadius: '4px' }}>
                    Page {action.source_page}
                  </span>
                )}
              </div>
              <div className="source-evidence">"{action.source_text}"</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'text' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 className="section-title" style={{ marginBottom: '1rem' }}>Extracted Text</h2>
          <pre style={{
            fontFamily: 'inherit', fontSize: '0.875rem', lineHeight: 1.7,
            color: 'var(--color-text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            maxHeight: '600px', overflowY: 'auto',
          }}>
          </pre>
        </div>
      )}

      <DocumentPreviewModal
        doc={doc}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onReanalyze={handleReanalyze}
      />
    </div>
  );
}
