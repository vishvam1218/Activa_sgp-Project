import React, { useState } from 'react';
import { BookOpen, Clock, AlertTriangle, CheckCircle, ChevronDown, ChevronUp, Plus, Shield, Sparkles, Filter, Check } from 'lucide-react';
import { documentService } from '@/services/documentService';
import type { SyllabusTaskSheet, SyllabusUnit, SyllabusTask } from '@/types';
import toast from 'react-hot-toast';

interface SyllabusTaskSheetViewProps {
  documentId: number;
  taskSheet: SyllabusTaskSheet | null;
  onTasksImported?: () => void;
}

export default function SyllabusTaskSheetView({ documentId, taskSheet, onTasksImported }: SyllabusTaskSheetViewProps) {
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({ 'Unit 1': true });
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [importing, setImporting] = useState(false);
  const [importedTaskIds, setImportedTaskIds] = useState<Set<string>>(new Set());

  if (!taskSheet || !taskSheet.units || taskSheet.units.length === 0) {
    return (
      <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>
        <BookOpen size={40} color="var(--color-text-tertiary)" style={{ margin: '0 auto 1rem' }} />
        <h3 style={{ fontFamily: 'Manrope', marginBottom: '0.5rem', color: 'var(--color-text)' }}>
          No Syllabus Units Detected
        </h3>
        <p style={{ fontSize: '0.875rem' }}>
          This document does not appear to contain a structured course syllabus or unit outline.
        </p>
      </div>
    );
  }

  const toggleUnit = (unitNumber: string) => {
    setExpandedUnits(prev => ({ ...prev, [unitNumber]: !prev[unitNumber] }));
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Easy': return { bg: '#ecfdf5', text: '#059669', border: '#a7f3d0' };
      case 'Medium': return { bg: '#fffbeb', text: '#d97706', border: '#fde68a' };
      case 'Hard': return { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' };
      case 'Advanced': return { bg: '#faf5ff', text: '#9333ea', border: '#e9d5ff' };
      default: return { bg: '#f3f4f6', text: '#4b5563', border: '#e5e7eb' };
    }
  };

  const handleImportAll = async () => {
    setImporting(true);
    const toastId = toast.loading('Converting unit tasks into workspace action items...');
    try {
      const resp = await documentService.importSyllabusTasks(documentId);
      toast.dismiss(toastId);
      if (resp.success) {
        toast.success(`Successfully imported ${resp.data?.imported_count || 'all'} unit tasks to Action Items!`);
        if (onTasksImported) onTasksImported();
      } else {
        toast.error(resp.message || 'Import failed.');
      }
    } catch {
      toast.dismiss(toastId);
      toast.error('Failed to import syllabus tasks.');
    } finally {
      setImporting(false);
    }
  };

  const handleImportSingleTask = async (task: SyllabusTask) => {
    try {
      const resp = await documentService.importSyllabusTasks(documentId, [task]);
      if (resp.success) {
        toast.success(`Task "${task.title}" added to Action Items!`);
        setImportedTaskIds(prev => new Set(prev).add(task.id));
        if (onTasksImported) onTasksImported();
      }
    } catch {
      toast.error('Failed to import task.');
    }
  };

  const overallColors = getDifficultyColor(taskSheet.overall_difficulty);

  return (
    <div className="animate-fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Header Summary Banner */}
      <div className="card" style={{
        padding: '1.5rem',
        background: 'linear-gradient(135deg, var(--color-surface), var(--color-surface-2))',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: 44, height: 44, borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', flexShrink: 0,
            }}>
              <Sparkles size={22} />
            </div>
            <div>
              <h2 style={{ fontFamily: 'Manrope', fontSize: '1.25rem', fontWeight: 800 }}>
                Unit-Wise Syllabus Task Sheet
              </h2>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                Automated curriculum decomposition with work difficulty ratings & effort estimation
              </p>
            </div>
          </div>

          <button
            onClick={handleImportAll}
            disabled={importing}
            className="btn btn-primary"
            style={{ gap: '0.5rem', padding: '0.625rem 1.25rem' }}
          >
            <Plus size={16} /> Import All Unit Tasks to Workspace
          </button>
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--color-border-light)'
        }}>
          <div style={{ background: 'var(--color-surface)', padding: '0.875rem 1.125rem', borderRadius: '10px', border: '1px solid var(--color-border-light)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '2px' }}>Total Units</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Manrope', color: 'var(--color-primary)' }}>
              {taskSheet.total_units} Units
            </div>
          </div>

          <div style={{ background: 'var(--color-surface)', padding: '0.875rem 1.125rem', borderRadius: '10px', border: '1px solid var(--color-border-light)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '2px' }}>Total Study Tasks</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Manrope', color: '#0284c7' }}>
              {taskSheet.total_tasks} Tasks
            </div>
          </div>

          <div style={{ background: 'var(--color-surface)', padding: '0.875rem 1.125rem', borderRadius: '10px', border: '1px solid var(--color-border-light)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', fontWeight: 600, textTransform: 'uppercase', marginBottom: '2px' }}>Est. Total Effort</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'Manrope', color: '#d97706', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Clock size={18} /> {taskSheet.total_estimated_hours} Hours
            </div>
          </div>

          <div style={{
            background: overallColors.bg,
            border: `1px solid ${overallColors.border}`,
            padding: '0.875rem 1.125rem',
            borderRadius: '10px',
          }}>
            <div style={{ fontSize: '0.75rem', color: overallColors.text, fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>Overall Work Difficulty</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'Manrope', color: overallColors.text }}>
              {taskSheet.overall_difficulty} ({taskSheet.overall_difficulty_score} / 10)
            </div>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={15} color="var(--color-text-secondary)" />
          <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Filter Difficulty:</span>
          {['all', 'Easy', 'Medium', 'Hard', 'Advanced'].map(diff => (
            <button
              key={diff}
              onClick={() => setSelectedDifficulty(diff)}
              className="btn btn-sm"
              style={{
                background: selectedDifficulty === diff ? 'var(--color-primary)' : 'var(--color-surface)',
                color: selectedDifficulty === diff ? 'white' : 'var(--color-text-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '100px',
                fontSize: '0.75rem',
                textTransform: 'capitalize',
              }}
            >
              {diff}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search topics or tasks..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{
            padding: '0.375rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            fontSize: '0.8125rem',
            width: '220px',
          }}
        />
      </div>

      {/* Units List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {taskSheet.units.map((unit: SyllabusUnit) => {
          const isExpanded = expandedUnits[unit.unit_number] !== false;
          const uColors = getDifficultyColor(unit.difficulty);

          const filteredTasks = unit.tasks.filter((t: SyllabusTask) => {
            const matchesDiff = selectedDifficulty === 'all' || t.difficulty === selectedDifficulty;
            const matchesQuery = !searchQuery || t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.topic.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesDiff && matchesQuery;
          });

          if (selectedDifficulty !== 'all' && filteredTasks.length === 0) return null;

          return (
            <div key={unit.unit_number} className="card" style={{ overflow: 'hidden', border: '1px solid var(--color-border)' }}>
              
              {/* Unit Card Header */}
              <div
                onClick={() => toggleUnit(unit.unit_number)}
                style={{
                  padding: '1.25rem 1.5rem',
                  background: 'var(--color-surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  userSelect: 'none',
                  borderBottom: isExpanded ? '1px solid var(--color-border-light)' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flex: 1 }}>
                  <span style={{
                    padding: '0.25rem 0.625rem', borderRadius: '8px',
                    background: 'var(--color-primary-50)', color: 'var(--color-primary)',
                    fontFamily: 'Manrope', fontWeight: 800, fontSize: '0.8125rem'
                  }}>
                    {unit.unit_number}
                  </span>
                  <div>
                    <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', fontWeight: 700, color: 'var(--color-text)' }}>
                      {unit.title}
                    </h3>
                    <p style={{ fontSize: '0.78125rem', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
                      {unit.tasks.length} study tasks • {unit.estimated_hours} hrs estimated effort
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {/* Difficulty Badge */}
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '100px',
                    background: uColors.bg,
                    color: uColors.text,
                    border: `1px solid ${uColors.border}`,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}>
                    {unit.difficulty} Work ({unit.difficulty_score}/10)
                  </span>

                  <button style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                </div>
              </div>

              {/* Unit Card Body */}
              {isExpanded && (
                <div style={{ padding: '1.25rem 1.5rem', background: 'var(--color-bg)' }}>
                  
                  {/* Difficulty Rationale */}
                  <div style={{
                    padding: '0.875rem 1rem',
                    background: 'var(--color-surface)',
                    borderRadius: '10px',
                    borderLeft: `4px solid ${uColors.text}`,
                    marginBottom: '1rem',
                    fontSize: '0.8125rem',
                    color: 'var(--color-text-secondary)',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem'
                  }}>
                    <AlertTriangle size={15} color={uColors.text} style={{ marginTop: '2px', flexShrink: 0 }} />
                    <div>
                      <strong style={{ color: 'var(--color-text)', display: 'block', marginBottom: '2px' }}>
                        Work Difficulty Evaluation:
                      </strong>
                      {unit.difficulty_reason}
                    </div>
                  </div>

                  {/* Tasks Checklist */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                    {filteredTasks.map((task: SyllabusTask) => {
                      const tColors = getDifficultyColor(task.difficulty);
                      const isImported = importedTaskIds.has(task.id);

                      return (
                        <div
                          key={task.id}
                          style={{
                            padding: '0.875rem 1rem',
                            background: 'var(--color-surface)',
                            borderRadius: '10px',
                            border: '1px solid var(--color-border-light)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '1rem',
                            flexWrap: 'wrap'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                            <span style={{
                              fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-tertiary)',
                              background: 'var(--color-surface-2)', padding: '2px 6px', borderRadius: '4px',
                            }}>
                              Task {task.task_number}
                            </span>
                            <div>
                              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                                {task.title}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '2px' }}>
                                {task.difficulty_reason}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                            <span style={{
                              fontSize: '0.7rem', fontWeight: 600,
                              background: tColors.bg, color: tColors.text,
                              padding: '2px 8px', borderRadius: '100px'
                            }}>
                              {task.difficulty}
                            </span>

                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              <Clock size={12} /> {task.estimated_hours}h
                            </span>

                            <button
                              onClick={() => handleImportSingleTask(task)}
                              disabled={isImported}
                              className="btn btn-ghost btn-sm"
                              style={{
                                fontSize: '0.75rem', padding: '4px 8px', gap: '4px',
                                color: isImported ? 'var(--color-success)' : 'var(--color-primary)'
                              }}
                            >
                              {isImported ? <Check size={13} /> : <Plus size={13} />}
                              {isImported ? 'Imported' : 'Add to Tasks'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}
