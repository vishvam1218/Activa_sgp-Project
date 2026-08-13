import React, { useState, useEffect } from 'react';
import { GitCompare, FileText, Plus, Minus, ArrowLeftRight, AlertTriangle } from 'lucide-react';
import { compareService } from '@/services/index';
import { documentService } from '@/services/documentService';
import { getErrorMessage } from '@/utils';
import type { Document, ComparisonResult } from '@/types';
import toast from 'react-hot-toast';

export default function ComparePage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [docAId, setDocAId] = useState<number | ''>('');
  const [docBId, setDocBId] = useState<number | ''>('');
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [docsLoading, setDocsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'text' | 'actions'>('actions');

  useEffect(() => {
    documentService.list().then(r => {
      if (r.success) setDocuments(r.data.documents.filter((d: Document) => d.processing_status === 'completed'));
    }).finally(() => setDocsLoading(false));
  }, []);

  const handleCompare = async () => {
    if (!docAId || !docBId) {
      toast.error('Please select both documents to compare.');
      return;
    }
    setLoading(true);
    try {
      const resp = await compareService.compare(Number(docAId), Number(docBId));
      if (resp.success) {
        setResult(resp.data);
        setActiveTab('actions');
      } else {
        toast.error(resp.message || 'Comparison failed.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const completedDocs = documents.filter(d => d.processing_status === 'completed');

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Compare Documents</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          Compare two analyzed documents to find changes in requirements, deadlines, and action items.
        </p>
      </div>

      {/* Document selector */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '1rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Document A</label>
            <select
              className="input"
              value={docAId}
              onChange={e => setDocAId(Number(e.target.value) || '')}
              disabled={docsLoading || completedDocs.length === 0}
            >
              <option value="">Select document...</option>
              {completedDocs.filter(d => d.id !== Number(docBId)).map(doc => (
                <option key={doc.id} value={doc.id}>{doc.original_filename}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', paddingBottom: '4px' }}>
            <ArrowLeftRight size={20} color="var(--color-text-tertiary)" />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem' }}>Document B</label>
            <select
              className="input"
              value={docBId}
              onChange={e => setDocBId(Number(e.target.value) || '')}
              disabled={docsLoading || completedDocs.length === 0}
            >
              <option value="">Select document...</option>
              {completedDocs.filter(d => d.id !== Number(docAId)).map(doc => (
                <option key={doc.id} value={doc.id}>{doc.original_filename}</option>
              ))}
            </select>
          </div>
        </div>

        {completedDocs.length < 2 && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--color-warning-light)', border: '1px solid #fde68a', borderRadius: '8px', fontSize: '0.875rem', color: '#92400e' }}>
            You need at least 2 analyzed documents to compare. Upload and analyze more documents first.
          </div>
        )}

        <div style={{ marginTop: '1.25rem' }}>
          <button
            onClick={handleCompare}
            disabled={loading || !docAId || !docBId || docAId === docBId}
            className="btn btn-primary"
          >
            {loading ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Comparing...</> : <><GitCompare size={16} /> Compare</>}
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div>
          {/* Stats */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: 'var(--color-primary)' }}>
                {result.text_diff.similarity_percent}%
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Text similarity</div>
            </div>
            <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: '#059669' }}>
                +{result.action_diff.new_actions.length}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>New actions in B</div>
            </div>
            <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: '#dc2626' }}>
                -{result.action_diff.removed_actions.length}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Removed from A</div>
            </div>
            <div className="card" style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'Manrope', color: '#d97706' }}>
                {result.action_diff.changed_actions.length}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Changed actions</div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0.25rem', borderBottom: '1px solid var(--color-border)', marginBottom: '1.5rem' }}>
            {[{ key: 'actions', label: 'Action Differences' }, { key: 'text', label: 'Text Diff' }].map(tab => (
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
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'actions' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {result.action_diff.new_actions.length > 0 && (
                <div className="card" style={{ padding: '1.25rem' }}>
                  <h3 className="section-title" style={{ marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Plus size={16} color="#059669" /> New in Document B ({result.action_diff.new_actions.length})
                  </h3>
                  {result.action_diff.new_actions.map((a: any, i: number) => (
                    <div key={i} style={{ padding: '0.625rem 0.875rem', borderRadius: '8px', background: '#d1fae5', border: '1px solid #a7f3d0', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#065f46' }}>{a.title}</span>
                    </div>
                  ))}
                </div>
              )}
              {result.action_diff.removed_actions.length > 0 && (
                <div className="card" style={{ padding: '1.25rem' }}>
                  <h3 className="section-title" style={{ marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Minus size={16} color="#dc2626" /> Removed from Document A ({result.action_diff.removed_actions.length})
                  </h3>
                  {result.action_diff.removed_actions.map((a: any, i: number) => (
                    <div key={i} style={{ padding: '0.625rem 0.875rem', borderRadius: '8px', background: '#fee2e2', border: '1px solid #fecaca', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#b91c1c', textDecoration: 'line-through' }}>{a.title}</span>
                    </div>
                  ))}
                </div>
              )}
              {result.action_diff.changed_actions.length > 0 && (
                <div className="card" style={{ padding: '1.25rem' }}>
                  <h3 className="section-title" style={{ marginBottom: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertTriangle size={16} color="#d97706" /> Changed Actions ({result.action_diff.changed_actions.length})
                  </h3>
                  {result.action_diff.changed_actions.map((a: any, i: number) => (
                    <div key={i} style={{ padding: '0.875rem', borderRadius: '8px', background: '#fef3c7', border: '1px solid #fde68a', marginBottom: '0.5rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#92400e', marginBottom: '0.5rem' }}>{a.title}</div>
                      {Object.entries(a.changes).map(([field, change]: any) => (
                        <div key={field} style={{ fontSize: '0.8125rem', color: '#78350f', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{field}:</span>
                          <span className="diff-removed">{change.from || 'N/A'}</span>
                          <span>→</span>
                          <span className="diff-added">{change.to || 'N/A'}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              {result.action_diff.new_actions.length === 0 && result.action_diff.removed_actions.length === 0 && result.action_diff.changed_actions.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
                  No action item differences detected. The documents have identical extracted actions.
                </div>
              )}
            </div>
          )}

          {activeTab === 'text' && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '2rem', marginBottom: '1.25rem' }}>
                <div><strong style={{ fontSize: '0.8125rem' }}>Added lines:</strong> <span style={{ color: '#059669', fontWeight: 700 }}>+{result.text_diff.added.length}</span></div>
                <div><strong style={{ fontSize: '0.8125rem' }}>Removed lines:</strong> <span style={{ color: '#dc2626', fontWeight: 700 }}>-{result.text_diff.removed.length}</span></div>
              </div>
              {result.text_diff.diff_text ? (
                <pre style={{
                  fontFamily: 'ui-monospace, monospace', fontSize: '0.8125rem',
                  lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  background: '#fafaf9', padding: '1rem', borderRadius: '8px',
                  maxHeight: '500px', overflowY: 'auto',
                  border: '1px solid var(--color-border)',
                }}>
                  {result.text_diff.diff_text.split('\n').map((line, i) => {
                    const color = line.startsWith('+') ? '#065f46' : line.startsWith('-') ? '#b91c1c' : 'var(--color-text-secondary)';
                    const bg = line.startsWith('+') ? '#d1fae5' : line.startsWith('-') ? '#fee2e2' : 'transparent';
                    return (
                      <span key={i} style={{ display: 'block', background: bg, color }}>{line || '\n'}</span>
                    );
                  })}
                </pre>
              ) : (
                <p style={{ color: 'var(--color-text-tertiary)', textAlign: 'center', padding: '2rem' }}>
                  No text differences found.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
