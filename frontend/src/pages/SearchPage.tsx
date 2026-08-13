import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Search, FileText, CheckSquare, Clock, X } from 'lucide-react';
import { searchService } from '@/services/index';
import { formatDate, formatRelativeDate, getPriorityClass, getStatusClass, formatStatus } from '@/utils';
import type { SearchResult } from '@/types';
import toast from 'react-hot-toast';

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'documents' | 'tasks'>('all');
  const [history, setHistory] = useState<any[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<any>(null);

  useEffect(() => {
    inputRef.current?.focus();
    searchService.history().then(r => { if (r.success) setHistory(r.data); });
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim() || q.trim().length < 2) {
      setResults(null);
      return;
    }
    setLoading(true);
    try {
      const resp = await searchService.search(q.trim());
      if (resp.success) {
        setResults(resp.data);
        setHistory(prev => {
          const existing = prev.filter(h => h.query !== q.trim());
          return [{ query: q.trim(), result_count: resp.data.total }, ...existing].slice(0, 5);
        });
      }
    } catch { toast.error('Search failed.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(query), 350);
    return () => clearTimeout(debounceRef.current);
  }, [query, doSearch]);

  const docs = results?.documents || [];
  const tasks = results?.tasks || [];
  const displayDocs = activeTab === 'tasks' ? [] : docs;
  const displayTasks = activeTab === 'documents' ? [] : tasks;

  function highlight(text: string, q: string) {
    if (!q || !text) return text;
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part)
        ? <mark key={i} style={{ background: '#fef9c3', color: 'inherit', borderRadius: '2px', padding: '0 1px' }}>{part}</mark>
        : part
    );
  }

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '1rem' }}>Search</h1>

        <div style={{ position: 'relative' }}>
          <Search size={20} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-tertiary)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search documents, tasks, action items..."
            className="input"
            style={{ paddingLeft: '3rem', paddingRight: query ? '3rem' : '1rem', fontSize: '1rem', height: '52px' }}
          />
          {query && (
            <button onClick={() => { setQuery(''); setResults(null); }} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-tertiary)' }}>
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: '12px' }} />)}
        </div>
      )}

      {!loading && results && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
              {results.total} result{results.total !== 1 ? 's' : ''} for "<strong>{query}</strong>"
            </p>
            <div style={{ display: 'flex', gap: '0.375rem' }}>
              {['all', 'documents', 'tasks'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={activeTab === tab ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                >
                  {tab === 'all' ? `All (${results.total})` : tab === 'documents' ? `Docs (${docs.length})` : `Tasks (${tasks.length})`}
                </button>
              ))}
            </div>
          </div>

          {results.total === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
              <Search size={40} style={{ margin: '0 auto 1rem' }} />
              <p>No results found for "{query}"</p>
              <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Try different keywords or search terms.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {displayDocs.map(doc => (
                <Link key={doc.id} to={`/documents/${doc.id}`} style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '8px', background: 'var(--color-primary-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FileText size={17} color="var(--color-primary)" />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text)' }}>
                            {highlight(doc.original_filename, query)}
                          </span>
                          <span style={{ fontSize: '0.7rem', background: 'var(--color-surface-2)', color: 'var(--color-text-secondary)', padding: '1px 6px', borderRadius: '4px' }}>
                            Document
                          </span>
                        </div>
                        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                          {doc.action_count} actions • {formatDate(doc.upload_date)}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}

              {displayTasks.map(task => (
                <Link key={task.id} to="/tasks" style={{ textDecoration: 'none' }}>
                  <div className="card" style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '8px', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <CheckSquare size={17} color="#7c3aed" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text)' }}>
                            {highlight(task.title, query)}
                          </span>
                          <span style={{ fontSize: '0.7rem', background: '#ede9fe', color: '#7c3aed', padding: '1px 6px', borderRadius: '4px' }}>Task</span>
                          <span className={getPriorityClass(task.priority)} style={{ fontSize: '0.6875rem', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>{task.priority}</span>
                          <span className={getStatusClass(task.status)} style={{ fontSize: '0.6875rem', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>{formatStatus(task.status)}</span>
                        </div>
                        {task.deadline && (
                          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                            <Clock size={12} /> {formatRelativeDate(task.deadline)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {!loading && !results && history.length > 0 && (
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
            Recent searches
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            {history.map((h, idx) => (
              <button key={idx} onClick={() => setQuery(h.query)} className="btn btn-ghost btn-sm" style={{ justifyContent: 'flex-start', gap: '0.5rem' }}>
                <Clock size={13} />
                <span>{h.query}</span>
                {h.result_count !== undefined && <span style={{ marginLeft: 'auto', color: 'var(--color-text-tertiary)', fontSize: '0.75rem' }}>{h.result_count} results</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {!loading && !query && history.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-tertiary)' }}>
          <Search size={48} style={{ margin: '0 auto 1rem' }} />
          <p style={{ fontSize: '0.9375rem' }}>Start typing to search</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>Search across all your documents and extracted tasks</p>
        </div>
      )}
    </div>
  );
}
