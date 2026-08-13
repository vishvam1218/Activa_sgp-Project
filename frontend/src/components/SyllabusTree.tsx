import React, { useState } from 'react';
import { BookOpen, Folder, ChevronRight, ChevronDown, CheckCircle, FileText, Code, Calculator, Activity } from 'lucide-react';
import type { Course, Unit, Topic } from '@/types';

interface SyllabusTreeProps {
  course: Course;
  onSelectTopic?: (topic: Topic, unit: Unit) => void;
}

export default function SyllabusTree({ course, onSelectTopic }: SyllabusTreeProps) {
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    [`course_${course.id}`]: true,
    'unit_0': true,
  });

  const toggleNode = (nodeId: string) => {
    setExpandedNodes(prev => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  const getTopicIcon = (type: string) => {
    switch (type) {
      case 'programming': return Code;
      case 'mathematical': return Calculator;
      case 'practical': return Activity;
      default: return FileText;
    }
  };

  return (
    <div className="card" style={{ padding: '1.5rem', background: 'var(--color-surface)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <BookOpen size={18} color="var(--color-primary)" />
        <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', fontWeight: 700 }}>
          Interactive Syllabus Tree
        </h3>
      </div>

      {/* Course Root */}
      <div style={{ paddingLeft: '0.5rem' }}>
        <div
          onClick={() => toggleNode(`course_${course.id}`)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 0.75rem', borderRadius: '8px',
            background: 'var(--color-primary-50)', color: 'var(--color-primary)',
            fontWeight: 800, fontSize: '0.9375rem', cursor: 'pointer',
            userSelect: 'none', marginBottom: '0.5rem'
          }}
        >
          {expandedNodes[`course_${course.id}`] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          <Folder size={18} />
          <span>{course.course_name} ({course.course_code || 'COURSE'})</span>
          <span style={{ marginLeft: 'auto', fontSize: '0.75rem', fontWeight: 600 }}>
            {course.progress_percent}% Complete
          </span>
        </div>

        {/* Units Branch */}
        {expandedNodes[`course_${course.id}`] && course.units && (
          <div style={{ paddingLeft: '1.25rem', borderLeft: '2px solid var(--color-border-light)', marginLeft: '0.75rem' }}>
            {course.units.map((unit, uIdx) => {
              const uKey = `unit_${uIdx}`;
              const isUExpanded = expandedNodes[uKey] !== false;

              return (
                <div key={unit.id || uIdx} style={{ marginBottom: '0.75rem' }}>
                  <div
                    onClick={() => toggleNode(uKey)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.5rem',
                      padding: '0.4rem 0.625rem', borderRadius: '6px',
                      background: 'var(--color-surface-2)',
                      fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer',
                      userSelect: 'none', color: 'var(--color-text)'
                    }}
                  >
                    {isUExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span style={{ color: 'var(--color-primary)' }}>{unit.unit_number}:</span>
                    <span>{unit.title}</span>
                    <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {unit.progress_percent || 0}%
                    </span>
                  </div>

                  {/* Topics Leaf */}
                  {isUExpanded && unit.topics && (
                    <div style={{ paddingLeft: '1.25rem', borderLeft: '1.5px dashed var(--color-border-light)', marginLeft: '0.625rem', marginTop: '0.375rem' }}>
                      {unit.topics.map(topic => {
                        const Icon = getTopicIcon(topic.topic_type);
                        const isDone = topic.status === 'completed';

                        return (
                          <div
                            key={topic.id}
                            onClick={() => onSelectTopic && onSelectTopic(topic, unit)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '0.5rem',
                              padding: '0.375rem 0.5rem', borderRadius: '6px',
                              fontSize: '0.8125rem', cursor: 'pointer',
                              color: isDone ? 'var(--color-success)' : 'var(--color-text-secondary)',
                              transition: 'all 0.15s',
                              marginBottom: '2px',
                            }}
                            className="hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {isDone ? <CheckCircle size={14} color="var(--color-success)" /> : <Icon size={14} />}
                            <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>{topic.title}</span>
                            <span style={{ marginLeft: 'auto', fontSize: '0.7rem', padding: '1px 6px', borderRadius: '4px', background: 'var(--color-surface-2)', textTransform: 'capitalize' }}>
                              {topic.topic_type}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
