import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Download, FileText, CheckCircle, Clock, XCircle, RefreshCw, Eye, BookOpen, Search, Copy, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { documentService } from '@/services/documentService';
import { formatFileSize, formatDate, formatStatus, getErrorMessage } from '@/utils';
import type { Document, ActionItem, SyllabusTaskSheet } from '@/types';
import toast from 'react-hot-toast';
import SyllabusTaskSheetView from '@/components/SyllabusTaskSheetView';

interface DocumentPreviewModalProps {
  doc: Document | null;
  isOpen: boolean;
  onClose: () => void;
  onReanalyze?: (doc: Document) => void;
}

export default function DocumentPreviewModal({ doc, isOpen, onClose, onReanalyze }: DocumentPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'pages' | 'actions' | 'syllabus'>('preview');
  const [pages, setPages] = useState<Array<{ page_number: number; text: string }>>([]);
  const [fullText, setFullText] = useState('');
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [syllabusSheet, setSyllabusSheet] = useState<SyllabusTaskSheet | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);
  const [selectedPage, setSelectedPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !doc) return;
    setActiveTab('preview');
    setSearchTerm('');
    setSelectedPage(1);

    const loadData = async () => {
      setLoadingContent(true);
      try {
        const [sourceResp, actionsResp, syllabusResp] = await Promise.all([
          documentService.getSource(doc.id),
          documentService.getActions(doc.id),
          documentService.getSyllabusTaskSheet(doc.id),
        ]);
        if (sourceResp.success) {
          setPages(sourceResp.data?.pages || []);
          setFullText(sourceResp.data?.full_text || '');
        }
        if (actionsResp.success) {
          setActions(actionsResp.data?.action_items || []);
        }
        if (syllabusResp.success) {
          setSyllabusSheet(syllabusResp.data?.syllabus_task_sheet || null);
        }
      } catch (err) {
        console.error('Failed to load document preview details:', err);
      } finally {
        setLoadingContent(false);
      }
    };
    loadData();
  }, [isOpen, doc]);

  if (!isOpen || !doc) return null;

  const fileUrl = documentService.getFileUrl(doc.id);
  const isPdf = doc.file_type.toLowerCase() === 'pdf';
  const isTxt = doc.file_type.toLowerCase() === 'txt';
  const isDocx = doc.file_type.toLowerCase() === 'docx';

  const handleCopyText = () => {
    const textToCopy = activeTab === 'pages' && pages[selectedPage - 1] 
      ? pages[selectedPage - 1].text 
      : fullText;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    toast.success('Copied text to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredText = fullText.split('\n').filter(line => 
    !searchTerm || line.toLowerCase().includes(searchTerm.toLowerCase())
  ).join('\n');

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.5rem',
    }} onClick={onClose}>
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '1100px',
        height: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid var(--color-border)',
        overflow: 'hidden',
        animation: 'fadeIn 0.2s ease-out',
      }} onClick={e => e.stopPropagation()}>

        {/* Modal Header */}
        <div style={{
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid var(--color-border-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--color-surface)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <div style={{
              width: 42, height: 42, borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', flexShrink: 0,
            }}>
              <FileText size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '2px' }}>
                <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)' }}>
                  {doc.original_filename}
                </h2>
                <span style={{
                  padding: '2px 8px', borderRadius: '100px',
                  background: 'var(--color-primary-50)', color: 'var(--color-primary)',
                  fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase'
                }}>
                  {doc.file_type}
                </span>
                <span style={{
                  padding: '2px 8px', borderRadius: '100px',
                  background: doc.processing_status === 'completed' ? '#ecfdf5' : '#fffbeb',
                  color: doc.processing_status === 'completed' ? '#059669' : '#d97706',
                  fontSize: '0.7rem', fontWeight: 600,
                }}>
                  {formatStatus(doc.processing_status)}
                </span>
              </div>
              <div style={{ fontSize: '0.78125rem', color: 'var(--color-text-secondary)', display: 'flex', gap: '0.875rem' }}>
                <span>Size: {formatFileSize(doc.file_size)}</span>
                <span>Uploaded: {formatDate(doc.upload_date)}</span>
                {doc.page_count && <span>Pages: {doc.page_count}</span>}
                <span>Actions: {actions.length}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
              title="Open file in new browser tab"
              style={{ gap: '0.375rem' }}
            >
              <ExternalLink size={14} /> Open Raw
            </a>
            <a
              href={fileUrl}
              download={doc.original_filename}
              className="btn btn-secondary btn-sm"
              title="Download original file"
              style={{ gap: '0.375rem' }}
            >
              <Download size={14} /> Download
            </a>
            {onReanalyze && (
              <button
                onClick={() => onReanalyze(doc)}
                className="btn btn-ghost btn-sm"
                title="Re-analyze document"
              >
                <RefreshCw size={14} /> Re-analyze
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '0.5rem', borderRadius: '8px', color: 'var(--color-text-secondary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Tab navigation */}
        <div style={{
          padding: '0 1.5rem',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'var(--color-surface-2)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {[
              { key: 'preview', label: '👁️ Visual Document Preview' },
              { key: 'syllabus', label: `🎓 Syllabus Task Sheet (${syllabusSheet?.total_units || 0})` },
              { key: 'pages', label: `📑 Page Breakdown (${pages.length || doc.page_count || 1})` },
              { key: 'actions', label: `⚡ Detected Actions (${actions.length})` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                style={{
                  padding: '0.75rem 1rem',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '0.875rem', fontWeight: 600,
                  color: activeTab === tab.key ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                  borderBottom: `2.5px solid ${activeTab === tab.key ? 'var(--color-primary)' : 'transparent'}`,
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {activeTab !== 'actions' && (
              <button onClick={handleCopyText} className="btn btn-ghost btn-sm" style={{ gap: '0.375rem', fontSize: '0.75rem' }}>
                {copied ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy Text'}
              </button>
            )}
          </div>
        </div>

        {/* Modal Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: 'var(--color-bg)' }}>
          {loadingContent ? (
            <div style={{ textAlign: 'center', padding: '4rem' }}>
              <div className="skeleton" style={{ height: 300, borderRadius: '12px' }} />
            </div>
          ) : activeTab === 'preview' ? (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              {isPdf ? (
                <div style={{ flex: 1, background: '#525659', borderRadius: '12px', overflow: 'hidden', minHeight: '550px' }}>
                  <iframe
                    src={fileUrl}
                    title={doc.original_filename}
                    style={{ width: '100%', height: '100%', border: 'none', minHeight: '550px' }}
                  />
                </div>
              ) : (
                <div className="card" style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
                      Extracted Document View ({isDocx ? 'Microsoft Word Document' : 'Plain Text'})
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <Search size={14} color="var(--color-text-tertiary)" />
                      <input
                        type="text"
                        placeholder="Search text..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        style={{
                          padding: '0.25rem 0.625rem',
                          borderRadius: '6px',
                          border: '1px solid var(--color-border)',
                          fontSize: '0.8125rem',
                          width: '180px',
                        }}
                      />
                    </div>
                  </div>
                  <pre style={{
                    fontFamily: 'Consolas, Monaco, "Andale Mono", monospace',
                    fontSize: '0.875rem',
                    lineHeight: 1.7,
                    color: 'var(--color-text)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    background: 'var(--color-surface-2)',
                    padding: '1.25rem',
                    borderRadius: '10px',
                    flex: 1,
                    overflowY: 'auto',
                    maxHeight: '500px',
                    border: '1px solid var(--color-border-light)',
                  }}>
                    {filteredText || fullText || 'No text content available in document.'}
                  </pre>
                </div>
              )}
            </div>
          ) : activeTab === 'syllabus' ? (
            <SyllabusTaskSheetView
              documentId={doc.id}
              taskSheet={syllabusSheet}
              onTasksImported={async () => {
                const actionsResp = await documentService.getActions(doc.id);
                if (actionsResp.success) setActions(actionsResp.data?.action_items || []);
              }}
            />
          ) : activeTab === 'pages' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
              {pages.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <button
                    onClick={() => setSelectedPage(p => Math.max(1, p - 1))}
                    disabled={selectedPage <= 1}
                    className="btn btn-secondary btn-sm"
                  >
                    <ChevronLeft size={16} /> Prev Page
                  </button>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                    Page {selectedPage} of {pages.length}
                  </span>
                  <button
                    onClick={() => setSelectedPage(p => Math.min(pages.length, p + 1))}
                    disabled={selectedPage >= pages.length}
                    className="btn btn-secondary btn-sm"
                  >
                    Next Page <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {pages.map((p, idx) => (
                <div
                  key={p.page_number}
                  className="card"
                  style={{
                    padding: '1.5rem',
                    display: pages.length > 1 && (idx + 1) !== selectedPage ? 'none' : 'block'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--color-border-light)' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                      Page {p.page_number}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
                      {p.text.length} characters
                    </span>
                  </div>
                  <pre style={{
                    fontFamily: 'inherit', fontSize: '0.875rem', lineHeight: 1.7,
                    color: 'var(--color-text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  }}>
                    {p.text}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {actions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
                  No action items detected for this document yet.
                </div>
              ) : (
                actions.map(action => (
                  <div key={action.id} className="card" style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <h4 style={{ fontSize: '0.9375rem', fontWeight: 700 }}>{action.title}</h4>
                      <span className={`badge priority-${action.priority}`}>
                        {action.priority.toUpperCase()}
                      </span>
                    </div>
                    {action.source_text && (
                      <div className="source-evidence" style={{ marginTop: '0.5rem' }}>
                        "{action.source_text}"
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
