import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Calendar, Clock, AlertTriangle, CheckCircle, Play, ArrowLeft, RefreshCw } from 'lucide-react';
import { syllabusService } from '@/services/syllabusService';
import type { StudyTask } from '@/types';
import toast from 'react-hot-toast';

export default function StudyPlanPage() {
  const [searchParams] = useSearchParams();
  const courseIdParam = searchParams.get('course_id');
  const courseId = courseIdParam ? Number(courseIdParam) : undefined;

  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [hoursPerDay, setHoursPerDay] = useState(2.0);
  const [daysPerWeek, setDaysPerWeek] = useState(6);

  const [planResult, setPlanResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleGeneratePlan = async () => {
    setLoading(true);
    try {
      const resp = await syllabusService.generateStudyPlan({
        course_id: courseId,
        start_date: startDate,
        target_date: targetDate,
        hours_per_day: hoursPerDay,
        days_per_week: daysPerWeek,
      });
      if (resp.success) {
        setPlanResult(resp.data);
        toast.success('Study plan generated and synced to calendar!');
      }
    } catch {
      toast.error('Failed to generate study plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGeneratePlan();
  }, [courseId]);

  return (
    <div className="animate-fadeIn" style={{ paddingBottom: '3rem' }}>
      
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/syllabus" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          <ArrowLeft size={16} /> Back to Syllabus Dashboard
        </Link>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', fontWeight: 800 }}>
          🎓 Automated Study Plan & Scheduler
        </h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          Distribute your course workload across daily study capacity with overload protection
        </p>
      </div>

      {/* Configurator Card */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', fontWeight: 700, marginBottom: '1rem' }}>
          Study Plan Capacity Configurator
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <label className="form-label">Start Date</label>
            <input type="date" className="input" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Target / Exam Date</label>
            <input type="date" className="input" value={targetDate} onChange={e => setTargetDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Available Study Hours/Day</label>
            <select className="input" value={hoursPerDay} onChange={e => setHoursPerDay(Number(e.target.value))}>
              <option value={1}>1.0 Hour / Day</option>
              <option value={2}>2.0 Hours / Day</option>
              <option value={3}>3.0 Hours / Day</option>
              <option value={4}>4.0 Hours / Day</option>
              <option value={6}>6.0 Hours / Day</option>
            </select>
          </div>
          <div>
            <label className="form-label">Study Days / Week</label>
            <select className="input" value={daysPerWeek} onChange={e => setDaysPerWeek(Number(e.target.value))}>
              <option value={5}>5 Days / Week (Mon-Fri)</option>
              <option value={6}>6 Days / Week (Mon-Sat)</option>
              <option value={7}>7 Days / Week (Every Day)</option>
            </select>
          </div>
        </div>

        <button onClick={handleGeneratePlan} disabled={loading} className="btn btn-primary" style={{ gap: '0.5rem' }}>
          {loading ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
          Recalculate & Schedule Plan
        </button>
      </div>

      {/* Overload Alert */}
      {planResult?.is_overloaded && (
        <div style={{ padding: '1.25rem', borderRadius: '12px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <AlertTriangle size={22} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.9375rem', marginBottom: '2px' }}>Capacity Overload Warning</div>
            <div style={{ fontSize: '0.875rem' }}>{planResult.overload_warning}</div>
          </div>
        </div>
      )}

      {/* Plan Summary Banner */}
      {planResult && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Total Tasks</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{planResult.total_tasks}</div>
          </div>
          <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Required Hours</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-primary)' }}>{planResult.total_required_hours} hrs</div>
          </div>
          <div className="card" style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>Available Capacity</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: planResult.is_overloaded ? '#dc2626' : '#059669' }}>
              {planResult.available_capacity_hours} hrs
            </div>
          </div>
        </div>
      )}

      {/* Day-by-Day Scheduled Tasks View */}
      {planResult?.scheduled_tasks && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', fontWeight: 800, marginBottom: '1rem' }}>
            Scheduled Daily Timeline
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {planResult.scheduled_tasks.map((task: any, idx: number) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.875rem 1rem', background: 'var(--color-surface-2)', borderRadius: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="badge badge-primary">{task.scheduled_date}</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{task.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
                      Type: {task.task_type} • Est. {task.estimated_minutes} mins
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
