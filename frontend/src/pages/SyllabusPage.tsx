import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Sparkles, CheckCircle, Clock, Calendar, AlertTriangle, Plus, ChevronRight, BarChart2, Shield } from 'lucide-react';
import { syllabusService } from '@/services/syllabusService';
import { documentService } from '@/services/documentService';
import type { Course, StudyTask, ExamReadiness } from '@/types';
import toast from 'react-hot-toast';

export default function SyllabusPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cResp, pResp] = await Promise.all([
          syllabusService.listCourses(),
          syllabusService.getStudyPlan(),
        ]);
        if (cResp.success) setCourses(cResp.data?.courses || []);
        if (pResp.success) setUpcomingTasks((pResp.data?.study_tasks || []).filter(t => t.status === 'pending').slice(0, 5));
      } catch {
        toast.error('Failed to load syllabus dashboard.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalCourses = courses.length;
  const avgProgress = totalCourses > 0 ? round(courses.reduce((acc, c) => acc + (c.progress_percent || 0), 0) / totalCourses) : 0;

  function round(val: number) { return Math.round(val * 10) / 10; }

  return (
    <div className="animate-fadeIn">
      
      {/* Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.25rem' }}>
            <span style={{ fontSize: '1.5rem' }}>📚</span>
            <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', fontWeight: 800 }}>
              Syllabus Intelligence
            </h1>
          </div>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
            From Syllabus to Progress — Automated curriculum mapping, task generation & study planning
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.625rem' }}>
          <Link to="/syllabus/plan" className="btn btn-secondary" style={{ gap: '0.5rem' }}>
            <Calendar size={16} /> Study Planner
          </Link>
          <Link to="/documents" className="btn btn-primary" style={{ gap: '0.5rem' }}>
            <Plus size={16} /> Upload Syllabus
          </Link>
        </div>
      </div>

      {/* Main Stats Banner */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem', background: 'linear-gradient(135deg, var(--color-surface), var(--color-surface-2))' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: 52, height: 52, borderRadius: '14px',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0
            }}>
              <BookOpen size={26} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Enrolled Courses</div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, fontFamily: 'Manrope' }}>{totalCourses} Courses</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: 52, height: 52, borderRadius: '14px',
              background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669', flexShrink: 0
            }}>
              <BarChart2 size={26} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Overall Progress</div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, fontFamily: 'Manrope', color: '#059669' }}>{avgProgress}%</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
              width: 52, height: 52, borderRadius: '14px',
              background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706', flexShrink: 0
            }}>
              <Clock size={26} />
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase' }}>Upcoming Tasks</div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, fontFamily: 'Manrope', color: '#d97706' }}>{upcomingTasks.length} Pending</div>
            </div>
          </div>

        </div>
      </div>

      {/* Courses Grid & Upcoming Study Tasks */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        
        {/* Left Column: Enrolled Courses */}
        <div style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', fontWeight: 700 }}>
              Your Enrolled Syllabi
            </h2>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[1, 2].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: '12px' }} />)}
            </div>
          ) : courses.length === 0 ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
              <BookOpen size={44} color="var(--color-text-tertiary)" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ fontFamily: 'Manrope', marginBottom: '0.5rem' }}>No Syllabus Enrolled Yet</h3>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                Upload your course syllabus document to automatically extract units, topics, and study plans.
              </p>
              <Link to="/documents" className="btn btn-primary">Upload Syllabus</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {courses.map(course => (
                <div key={course.id} className="card card-interactive" style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.875rem' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-primary)', background: 'var(--color-primary-50)', padding: '2px 8px', borderRadius: '100px', textTransform: 'uppercase' }}>
                        {course.course_code || 'COURSE'}
                      </span>
                      <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', fontWeight: 700, marginTop: '4px' }}>
                        {course.course_name}
                      </h3>
                      <div style={{ fontSize: '0.78125rem', color: 'var(--color-text-secondary)', display: 'flex', gap: '0.75rem', marginTop: '2px' }}>
                        {course.semester && <span>{course.semester}</span>}
                        {course.credits && <span>{course.credits} Credits</span>}
                        <span>{course.total_units} Units</span>
                        <span>{course.total_topics} Topics</span>
                      </div>
                    </div>

                    <Link to={`/syllabus/courses/${course.id}`} className="btn btn-primary btn-sm" style={{ gap: '0.375rem' }}>
                      Continue <ChevronRight size={14} />
                    </Link>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
                      <span>Syllabus Completion</span>
                      <span style={{ color: 'var(--color-primary)' }}>{course.progress_percent}%</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 4, background: 'var(--color-border-light)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${course.progress_percent}%`, background: 'var(--color-primary)', transition: 'width 0.3s' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Study Tasks */}
        <div>
          <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>
            Next Study Tasks
          </h2>

          <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {upcomingTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-tertiary)', fontSize: '0.875rem' }}>
                No pending study tasks. Select a course to generate your study plan!
              </div>
            ) : (
              upcomingTasks.map(task => (
                <div key={task.id} style={{ padding: '0.75rem', background: 'var(--color-surface-2)', borderRadius: '8px', borderLeft: '3px solid var(--color-primary)' }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 700, marginBottom: '2px' }}>
                    {task.title}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
                    <span>Type: {task.task_type}</span>
                    <span>{task.estimated_minutes} mins</span>
                  </div>
                </div>
              ))
            )}

            <Link to="/syllabus/plan" className="btn btn-secondary btn-sm" style={{ textAlign: 'center', marginTop: '0.5rem' }}>
              View Full Study Calendar
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
