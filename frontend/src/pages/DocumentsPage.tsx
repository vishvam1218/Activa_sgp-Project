import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Trash2, Eye, RefreshCw, AlertCircle, CheckCircle,
         Clock, XCircle, Plus, ChevronRight, Loader } from 'lucide-react';
import { documentService } from '@/services/documentService';
import { formatFileSize, formatDate, formatStatus, getErrorMessage } from '@/utils';
import type { Document } from '@/types';
import toast from 'react-hot-toast';
import DocumentPreviewModal from '@/components/DocumentPreviewModal';

const PROCESSING_STAGES = [
  'Uploading file...',
  'Extracting text...',
  'Understanding document...',
  'Finding action items...',
  'Detecting deadlines...',
  'Finalizing results...',
];

function UploadZone({ onUpload }: { onUpload: (file: File) => void }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
    onDrop: (accepted, rejected) => {
      if (rejected.length > 0) {
        const err = rejected[0].errors[0];
        if (err.code === 'file-too-large') toast.error('File is too large. Maximum size is 20MB.');
        else if (err.code === 'file-invalid-type') toast.error('Unsupported file type. Please upload PDF, DOCX, or TXT.');
        else toast.error('File upload error: ' + err.message);
        return;
      }
      if (accepted.length > 0) onUpload(accepted[0]);
    },
  });

  return (
    <div
      {...getRootProps()}
      style={{
        border: `2px dashed ${isDragActive ? 'var(--color-primary)' : 'var(--color-border)'}`,
        borderRadius: '16px',
        padding: '3rem 2rem',
        textAlign: 'center',
        cursor: 'pointer',
        background: isDragActive ? 'var(--color-primary-50)' : 'var(--color-surface)',
        transition: 'all 0.2s ease',
      }}
    >
      <input {...getInputProps()} />
      <div style={{
        width: 64, height: 64,
        borderRadius: '16px',
        background: isDragActive ? 'var(--color-primary-100)' : 'var(--color-surface-2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 1.25rem',
        transition: 'all 0.2s',
      }}>
        <Upload size={28} color={isDragActive ? 'var(--color-primary)' : 'var(--color-text-secondary)'} />
      </div>
      <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', marginBottom: '0.375rem', color: isDragActive ? 'var(--color-primary)' : 'var(--color-text)' }}>
        {isDragActive ? 'Drop your document here' : 'Drag & drop your document'}
      </h3>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
        or click to browse your files
      </p>
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
        {['PDF', 'DOCX', 'TXT'].map(type => (
          <span key={type} style={{
            padding: '0.25rem 0.625rem', borderRadius: '100px',
            background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
            fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)',
          }}>{type}</span>
        ))}
        <span style={{
          padding: '0.25rem 0.625rem', borderRadius: '100px',
          background: 'var(--color-surface-2)', border: '1px solid var(--color-border)',
          fontSize: '0.75rem', color: 'var(--color-text-tertiary)',
        }}>Max 20MB</span>
      </div>
    </div>
  );
}

function UploadProgress({ stage, filename }: { stage: number; filename: string }) {
  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <Loader size={20} color="var(--color-primary)" className="animate-spin" />
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>Processing: {filename}</div>
          <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{PROCESSING_STAGES[Math.min(stage, PROCESSING_STAGES.length - 1)]}</div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {PROCESSING_STAGES.map((s, idx) => (
          <div key={s} className="stage-item">
            <div className={`stage-dot ${idx < stage ? 'done' : idx === stage ? 'active animate-pulse-soft' : 'pending'}`} />
            <span style={{ color: idx < stage ? 'var(--color-success)' : idx === stage ? 'var(--color-primary)' : 'var(--color-text-tertiary)', fontWeight: idx === stage ? 600 : 400 }}>
              {s}
            </span>
            {idx < stage && <CheckCircle size={14} color="var(--color-success)" style={{ marginLeft: 'auto' }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function DocumentCard({ doc, onDelete, onAnalyze, onPreview }: { doc: Document; onDelete: () => void; onAnalyze: () => void; onPreview: () => void }) {
  const navigate = useNavigate();
  const statusColors: Record<string, string> = {
    completed: '#059669', processing: '#d97706', failed: '#dc2626', uploaded: '#6366f1',
  };
  const StatusIcon = { completed: CheckCircle, processing: Clock, failed: XCircle, uploaded: Upload }[doc.processing_status] || Clock;

  return (
    <div className="card card-interactive" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
        <div style={{
          width: 44, height: 44, borderRadius: '10px',
          background: 'var(--color-primary-50)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <FileText size={20} color="var(--color-primary)" />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doc.original_filename}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexShrink: 0 }}>
              <StatusIcon size={14} color={statusColors[doc.processing_status]} />
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: statusColors[doc.processing_status], textTransform: 'capitalize' }}>
                {formatStatus(doc.processing_status)}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.375rem', fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
            <span>{doc.file_type.toUpperCase()}</span>
            <span>{formatFileSize(doc.file_size)}</span>
            <span>{formatDate(doc.upload_date)}</span>
            <span>{doc.action_count} actions</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', paddingTop: '0.875rem', borderTop: '1px solid var(--color-border-light)' }}>
        <button onClick={onPreview} className="btn btn-primary btn-sm" title="Preview document inline">
          <Eye size={14} /> Preview
        </button>
        <button onClick={() => navigate(`/documents/${doc.id}`)} className="btn btn-secondary btn-sm" title="View details and full breakdown">
          <FileText size={14} /> Details
        </button>
        {doc.processing_status === 'uploaded' || doc.processing_status === 'failed' ? (
          <button onClick={onAnalyze} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} /> Analyze
          </button>
        ) : doc.processing_status === 'completed' ? (
          <button onClick={onAnalyze} className="btn btn-ghost btn-sm">
            <RefreshCw size={14} /> Re-analyze
          </button>
        ) : null}
        <button onClick={onDelete} className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', color: 'var(--color-danger)' }}>
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

export default function DocumentsPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState(0);
  const [uploadFilename, setUploadFilename] = useState('');
  const [duplicateInfo, setDuplicateInfo] = useState<any>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const handleOpenPreview = (doc: Document) => {
    setPreviewDoc(doc);
    setIsPreviewOpen(true);
  };

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await documentService.list();
      if (resp.success) setDocuments(resp.data.documents);
    } catch { toast.error('Failed to load documents.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleUpload = async (file: File, force = false) => {
    if (uploading) return;
    setUploading(true);
    setUploadFilename(file.name);
    setUploadStage(0);

    const stageTimer = setInterval(() => {
      setUploadStage(s => Math.min(s + 1, 2));
    }, 800);

    try {
      const uploadResp = await documentService.upload(file);
      clearInterval(stageTimer);

      if (!uploadResp.success) {
        toast.error(uploadResp.message || 'Upload failed.');
        setUploading(false);
        return;
      }

      if (uploadResp.data?.duplicate_detected) {
        setDuplicateInfo(uploadResp.data);
        setPendingFile(null);
        setUploading(false);
        return;
      }

      const doc = uploadResp.data?.document;
      if (!doc) { setUploading(false); return; }

      // Analyze
      setUploadStage(3);
      const stageTimer2 = setInterval(() => {
        setUploadStage(s => Math.min(s + 1, 5));
      }, 1200);

      const analyzeResp = await documentService.analyze(doc.id);
      clearInterval(stageTimer2);
      setUploadStage(6);

      await new Promise(r => setTimeout(r, 500));
      setUploading(false);

      if (analyzeResp.success) {
        toast.success(`✓ ${file.name} analyzed. ${analyzeResp.data?.action_items?.length || 0} actions detected.`);
        navigate(`/documents/${doc.id}`);
      } else {
        toast.error(analyzeResp.message || 'Analysis failed.');
        await fetchDocs();
      }
    } catch (err) {
      clearInterval(stageTimer);
      setUploading(false);
      toast.error(getErrorMessage(err));
    }
  };

  const handleAnalyze = async (doc: Document) => {
    const toastId = toast.loading(`Analyzing ${doc.original_filename}...`);
    try {
      const resp = await documentService.analyze(doc.id);
      toast.dismiss(toastId);
      if (resp.success) {
        toast.success(`Analyzed! ${resp.data?.action_items?.length || 0} actions detected.`);
        navigate(`/documents/${doc.id}`);
      } else {
        toast.error(resp.message || 'Analysis failed.');
      }
    } catch (err) {
      toast.dismiss(toastId);
      toast.error(getErrorMessage(err));
    }
    fetchDocs();
  };

  const handleDelete = async (doc: Document) => {
    if (!confirm(`Delete "${doc.original_filename}"? This cannot be undone.`)) return;
    try {
      await documentService.delete(doc.id);
      toast.success('Document deleted.');
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Documents</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
            {documents.length} document{documents.length !== 1 ? 's' : ''} in your workspace
          </p>
        </div>
      </div>

      {/* Duplicate warning */}
      {duplicateInfo && (
        <div style={{
          padding: '1.25rem',
          background: '#fffbeb',
          border: '1px solid #fde68a',
          borderRadius: '12px',
          marginBottom: '1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <AlertCircle size={18} color="#d97706" />
            <strong style={{ color: '#92400e' }}>Similar document detected</strong>
          </div>
          <p style={{ fontSize: '0.875rem', color: '#78350f', marginBottom: '1rem' }}>
            An identical document "{duplicateInfo.existing_document?.original_filename}" already exists in your workspace.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Link to={`/documents/${duplicateInfo.existing_document?.id}`} className="btn btn-secondary btn-sm">
              <Eye size={14} /> View Existing
            </Link>
            <button onClick={() => setDuplicateInfo(null)} className="btn btn-ghost btn-sm">Dismiss</button>
          </div>
        </div>
      )}

      {/* Upload zone */}
      {uploading ? (
        <div style={{ marginBottom: '2rem' }}>
          <UploadProgress stage={uploadStage} filename={uploadFilename} />
        </div>
      ) : (
        <div style={{ marginBottom: '2rem' }}>
          <UploadZone onUpload={handleUpload} />
        </div>
      )}

      {/* Document list */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 140, borderRadius: '12px' }} />)}
        </div>
      ) : documents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <FileText size={48} color="var(--color-text-tertiary)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontFamily: 'Manrope', marginBottom: '0.5rem' }}>Your document workspace is empty.</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Upload your first document to get started.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1rem' }}>
          {documents.map(doc => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              onDelete={() => handleDelete(doc)}
              onAnalyze={() => handleAnalyze(doc)}
              onPreview={() => handleOpenPreview(doc)}
            />
          ))}
        </div>
      )}

      <DocumentPreviewModal
        doc={previewDoc}
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        onReanalyze={handleAnalyze}
      />
    </div>
  );
}
