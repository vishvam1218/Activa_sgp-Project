import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { taskService } from '@/services/taskService';
import { formatDate, getPriorityClass } from '@/utils';
import toast from 'react-hot-toast';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export default function CalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [calendarData, setCalendarData] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const fetchCalendar = async () => {
    setLoading(true);
    try {
      const resp = await taskService.getCalendar(year, month + 1);
      if (resp.success) setCalendarData(resp.data.calendar);
    } catch { toast.error('Failed to load calendar.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCalendar(); }, [year, month]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const selectedTasks = selectedDate ? (calendarData[selectedDate] || []) : [];

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Calendar</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          Task deadlines at a glance.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem', alignItems: 'start' }}>
        {/* Calendar */}
        <div className="card" style={{ padding: '1.5rem' }}>
          {/* Month navigation */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <button onClick={prevMonth} className="btn btn-ghost btn-sm"><ChevronLeft size={18} /></button>
            <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem' }}>
              {MONTH_NAMES[month]} {year}
            </h2>
            <button onClick={nextMonth} className="btn btn-ghost btn-sm"><ChevronRight size={18} /></button>
          </div>

          {/* Day headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '0.5rem' }}>
            {DAY_NAMES.map(day => (
              <div key={day} style={{ textAlign: 'center', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-tertiary)', padding: '0.5rem 0' }}>
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {Array.from({ length: totalCells }).map((_, idx) => {
              const dayNum = idx - firstDay + 1;
              const isCurrentMonth = dayNum > 0 && dayNum <= daysInMonth;
              const dateKey = isCurrentMonth
                ? `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                : '';
              const tasks = dateKey ? (calendarData[dateKey] || []) : [];
              const isToday = isCurrentMonth && dayNum === today.getDate() && month === today.getMonth() && year === today.getFullYear();
              const isSelected = dateKey === selectedDate;
              const hasTasks = tasks.length > 0;

              return (
                <div
                  key={idx}
                  onClick={() => isCurrentMonth && setSelectedDate(isSelected ? null : dateKey)}
                  style={{
                    minHeight: '56px',
                    padding: '4px 6px',
                    borderRadius: '8px',
                    cursor: isCurrentMonth && hasTasks ? 'pointer' : 'default',
                    background: isSelected ? 'var(--color-primary-50)'
                      : isToday ? 'rgba(79,70,229,0.06)'
                      : 'transparent',
                    border: isSelected ? '1px solid var(--color-primary-200)'
                      : isToday ? '1px solid var(--color-primary-100)'
                      : '1px solid transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  {isCurrentMonth && (
                    <>
                      <div style={{
                        fontSize: '0.8125rem',
                        fontWeight: isToday ? 800 : 500,
                        color: isToday ? 'var(--color-primary)' : isCurrentMonth ? 'var(--color-text)' : 'var(--color-text-tertiary)',
                        marginBottom: '2px',
                      }}>
                        {dayNum}
                      </div>
                      {tasks.slice(0, 2).map((task, ti) => (
                        <div key={ti} style={{
                          fontSize: '0.6875rem',
                          fontWeight: 600,
                          padding: '1px 4px',
                          borderRadius: '3px',
                          marginBottom: '1px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          background: task.priority === 'high' ? '#fee2e2' : task.priority === 'medium' ? '#fef3c7' : '#d1fae5',
                          color: task.priority === 'high' ? '#b91c1c' : task.priority === 'medium' ? '#92400e' : '#065f46',
                        }}>
                          {task.title}
                        </div>
                      ))}
                      {tasks.length > 2 && (
                        <div style={{ fontSize: '0.6rem', color: 'var(--color-text-tertiary)', marginTop: '1px' }}>
                          +{tasks.length - 2} more
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Side panel */}
        <div>
          {selectedDate && selectedTasks.length > 0 ? (
            <div className="card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontFamily: 'Manrope', fontSize: '0.9375rem', marginBottom: '1rem' }}>
                Tasks on {formatDate(selectedDate)}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {selectedTasks.map(task => (
                  <div key={task.id} style={{ padding: '0.75rem', borderRadius: '10px', border: '1px solid var(--color-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{task.title}</span>
                      <span className={getPriorityClass(task.priority)} style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: '4px', fontWeight: 600, flexShrink: 0 }}>
                        {task.priority}
                      </span>
                    </div>
                    {task.responsible_person && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', marginTop: '0.25rem' }}>
                        👤 {task.responsible_person}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: '1.5rem', textAlign: 'center' }}>
              <Calendar size={36} color="var(--color-text-tertiary)" style={{ margin: '0 auto 0.75rem' }} />
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                {selectedDate ? 'No tasks on this date.' : 'Click a date to see tasks.'}
              </p>
            </div>
          )}

          {/* Legend */}
          <div className="card" style={{ padding: '1rem', marginTop: '1rem' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Legend</div>
            {[
              { label: 'High priority', bg: '#fee2e2', color: '#b91c1c' },
              { label: 'Medium priority', bg: '#fef3c7', color: '#92400e' },
              { label: 'Low priority', bg: '#d1fae5', color: '#065f46' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
                <div style={{ width: 12, height: 12, borderRadius: '3px', background: item.bg, flexShrink: 0 }} />
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
