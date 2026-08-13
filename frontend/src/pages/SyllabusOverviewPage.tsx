import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BookOpen, Calendar, CheckCircle, Clock, FileText, ChevronDown, ChevronRight, Sparkles, AlertCircle, ArrowLeft } from 'lucide-react';
import { syllabusService } from '@/services/syllabusService';
import SyllabusTree from '@/components/SyllabusTree';
import type { Course, Unit, Topic } from '@/types';
import toast from 'react-hot-toast';

export default function SyllabusOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = Number(id);

  const [course, setCourse] = useState<Course | null>(null);
  const [readiness, setReadiness] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState<{ topic: Topic; unit: Unit } | null>(null);
  const [expandedUnits, setExpandedUnits] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      try {
        const [cResp, pResp] = await Promise.all([
          syllabusService.getCourse(courseId),
          syllabusService.getCourseProgress(courseId),
        ]);
        if (cResp.success && cResp.data) setCourse(cResp.data);
        if (pResp.success) setReadiness(pResp.data?.exam_readiness);
      } catch {
        toast.error('Failed to load course details.');
      } finally {
        setLoading(false);
      }
    };
    if (courseId) fetchCourse();
  }, [courseId]);

  const toggleUnit = (idx: number) => {
    setExpandedUnits(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleTaskStatus = async (taskId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await syllabusService.updateTaskStatus(taskId, nextStatus);
      toast.success(nextStatus === 'completed' ? 'Task completed!' : 'Task marked pending.');
      // Refresh
      const res = await syllabusService.getCourse(courseId);
      if (res.success && res.data) setCourse(res.data);
    } catch {
      toast.error('Failed to update task.');
    }
  };

  if (loading) {
    return <div className="p-8"><div className="spinner" style={{ margin: '3rem auto' }} /></div>;
  }

  if (!course) {
    return <div className="p-8 text-center">Course not found.</div>;
  }

  return (
    <div className="animate-fadeIn" style={{ paddingBottom: '3rem' }}>
      
      {/* Back Header */}
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/syllabus" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          <ArrowLeft size={16} /> Back to Syllabus Dashboard
        </Link>
      </div>

      {/* Course Overview Banner */}
      <div className="card" style={{ padding: '1.75rem', marginBottom: '1.5rem', background: 'linear-gradient(135deg, var(--color-surface), var(--color-surface-2))' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.375rem' }}>
              <span className="badge badge-primary">{course.course_code || 'COURSE'}</span>
              {course.semester && <span className="badge badge-secondary">{course.semester}</span>}
              {course.credits && <span className="badge badge-neutral">{course.credits} Credits</span>}
            </div>
            <h1 style={{ fontFamily: 'Manrope', fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.375rem' }}>
              {course.course_name}
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', maxWidth: 650 }}>
              {course.description !== 'Not specified' ? course.description : 'Structured unit-wise study plan & learning outcomes.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.625rem' }}>
            <Link to={`/syllabus/plan?course_id=${course.id}`} className="btn btn-primary" style={{ gap: '0.5rem' }}>
              <Calendar size={16} /> Generate Study Plan
            </Link>
          </div>
        </div>

        {/* Course Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border-light)' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Total Units</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{course.total_units} Units</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Total Topics</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{course.total_topics} Topics</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Prescribed Hours</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{course.total_hours} Hours</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Exam Readiness</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-success)' }}>
              {readiness?.readiness_score || 0}%
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Units List + Syllabus Tree Sidebar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        
        {/* Left Column: Expandable Units & Topics */}
        <div style={{ gridColumn: 'span 2' }}>
          <h2 style={{ fontFamily: 'Manrope', fontSize: '1.25rem', fontWeight: 800, marginBottom: '1rem' }}>
            Course Units & Learning Topics
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {course.units?.map((unit, uIdx) => {
              const isExpanded = expandedUnits[uIdx] !== false;

              return (
                <div key={unit.id || uIdx} className="card" style={{ padding: '1.25rem' }}>
                  {/* Unit Card Header */}
                  <div
                    onClick={() => toggleUnit(uIdx)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', userSelect: 'none' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {isExpanded ? <ChevronDown size={20} color="var(--color-primary)" /> : <ChevronRight size={20} />}
                      <div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                          {unit.unit_number}
                        </span>
                        <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', fontWeight: 700 }}>
                          {unit.title}
                        </h3>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ textAlign: 'right', fontSize: '0.78125rem', color: 'var(--color-text-secondary)' }}>
                        <div>{unit.topics?.length || 0} Topics • {unit.hours} Hrs</div>
                        <div style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{unit.progress_percent}% Complete</div>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Topic Items */}
                  {isExpanded && unit.topics && (
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border-light)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {unit.topics.map(topic => (
                        <div key={topic.id} style={{ background: 'var(--color-surface-2)', borderRadius: '8px', padding: '0.875rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                                {topic.topic_type}
                              </span>
                              <span style={{ fontSize: '0.9375rem', fontWeight: 700 }}>{topic.title}</span>
                            </div>

                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
                              Confidence: {intPct(topic.confidence_score)}%
                            </span>
                          </div>

                          {/* Subtopics Bullet List */}
                          {topic.subtopics && topic.subtopics.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginBottom: '0.75rem' }}>
                              {topic.subtopics.map((sub, sIdx) => (
                                <span key={sIdx} style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '4px', background: 'var(--color-surface)', color: 'var(--color-text-secondary)', border: '1px solid var(--color-border-light)' }}>
                                  • {sub.title}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Study Tasks Checklist */}
                          {topic.study_tasks && topic.study_tasks.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                              {topic.study_tasks.map(task => {
                                const isDone = task.status === 'completed';
                                return (
                                  <div
                                    key={task.id}
                                    onClick={() => handleTaskStatus(task.id, task.status)}
                                    style={{
                                      display: 'flex', alignItems: 'center', gap: '0.5rem',
                                      fontSize: '0.8125rem', cursor: 'pointer',
                                      color: isDone ? 'var(--color-text-tertiary)' : 'var(--color-text)',
                                      textDecoration: isDone ? 'line-through' : 'none'
                                    }}
                                  >
                                    <CheckCircle size={15} color={isDone ? 'var(--color-success)' : 'var(--color-border)'} />
                                    <span>{task.title}</span>
                                    <span style={{ marginLeft: 'auto', fontSize: '0.7rem', color: 'var(--color-text-tertiary)' }}>
                                      {task.estimated_minutes}m
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar: Syllabus Tree & Source Traceability */}
        <div>
          <SyllabusTree course={course} />

          {/* Course Details Card */}
          <div className="card" style={{ padding: '1.25rem', marginTop: '1.25rem' }}>
            <h3 style={{ fontFamily: 'Manrope', fontSize: '0.9375rem', fontWeight: 700, marginBottom: '0.75rem' }}>
              Suggested References
            </h3>
            <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', whiteSpace: 'pre-line' }}>
              {course.outcomes !== 'Not specified' ? course.outcomes : 'Standard departmental reference literature.'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );

  function intPct(val?: number) {
    return Math.round((val || 0.90) * 100);
  }
}
