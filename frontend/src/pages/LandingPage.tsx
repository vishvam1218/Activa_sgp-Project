import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, FileText, CheckSquare, Clock, Bell, ArrowRight, ChevronDown,
         Brain, Search, BarChart2, Shield, GitCompare, Star, Users,
         TrendingUp, AlertTriangle } from 'lucide-react';

// Document Intelligence Flow visualization
function IntelligenceFlow() {
  const steps = [
    { label: 'Document Upload', icon: FileText, color: '#6366f1' },
    { label: 'Text Extraction', icon: Brain, color: '#7c3aed' },
    { label: 'Action Detection', icon: Zap, color: '#8b5cf6' },
    { label: 'Deadline Analysis', icon: Clock, color: '#a78bfa' },
    { label: 'Task Creation', icon: CheckSquare, color: '#c4b5fd' },
  ];

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 0,
      padding: '1.5rem',
    }}>
      {steps.map((step, idx) => (
        <React.Fragment key={step.label}>
          <div
            className="animate-float"
            style={{
              animationDelay: `${idx * 0.3}s`,
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              background: 'rgba(255,255,255,0.9)',
              borderRadius: '12px',
              padding: '0.75rem 1.25rem',
              border: '1px solid rgba(99, 102, 241, 0.15)',
              boxShadow: '0 4px 12px rgba(79, 70, 229, 0.1)',
              minWidth: '220px',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div style={{
              width: 36, height: 36,
              borderRadius: '10px',
              background: `linear-gradient(135deg, ${step.color}20, ${step.color}10)`,
              border: `1px solid ${step.color}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <step.icon size={16} color={step.color} strokeWidth={2.5} />
            </div>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#1c1917' }}>
              {step.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div style={{
              width: '2px',
              height: '20px',
              background: `linear-gradient(to bottom, ${step.color}60, ${steps[idx+1].color}60)`,
              margin: '2px 0',
            }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Sample document demo
function DocumentDemo() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep(s => (s + 1) % 4), 2500);
    return () => clearInterval(timer);
  }, []);

  const extractedActions = [
    {
      title: 'Submit Final Project Report',
      deadline: 'Aug 25, 2026',
      priority: 'High',
      person: 'Project Groups',
      confidence: 95,
    },
    {
      title: 'Upload Report to Portal',
      deadline: 'Aug 25, 5 PM',
      priority: 'High',
      person: 'Group Leaders',
      confidence: 92,
    },
    {
      title: 'Prepare Final Presentation',
      deadline: 'Aug 25, 2026',
      priority: 'Medium',
      person: 'Each Group',
      confidence: 88,
    },
  ];

  return (
    <div style={{
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
      overflow: 'hidden',
      maxWidth: '480px',
    }}>
      {/* Window chrome */}
      <div style={{
        padding: '0.75rem 1rem',
        background: 'var(--color-surface-2)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
      }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
        <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--color-text-tertiary)' }}>
          Project_Guidelines.pdf → Analysis Complete
        </span>
      </div>

      {/* Original text */}
      <div style={{ padding: '1rem', background: '#fafaf9', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
          Original Document Text
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
          <span style={{ background: '#eef2ff', padding: '1px 2px', borderRadius: '2px' }}>All project groups must submit</span> the final project report{' '}
          <span style={{ background: '#fef3c7', padding: '1px 2px', borderRadius: '2px' }}>by 25 August 2026</span>.{' '}
          <span style={{ background: '#eef2ff', padding: '1px 2px', borderRadius: '2px' }}>Group leaders are required to upload</span> the report to the department portal{' '}
          <span style={{ background: '#fef3c7', padding: '1px 2px', borderRadius: '2px' }}>before 5:00 PM</span>.
        </p>
      </div>

      {/* Extracted actions */}
      <div style={{ padding: '1rem' }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
          Detected Action Items
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {extractedActions.map((action, idx) => (
            <div
              key={idx}
              style={{
                padding: '0.75rem',
                borderRadius: '10px',
                border: '1px solid var(--color-border)',
                background: step === idx ? 'var(--color-primary-50)' : 'var(--color-surface)',
                borderColor: step === idx ? 'var(--color-primary-200)' : 'var(--color-border)',
                transition: 'all 0.3s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  {action.title}
                </div>
                <span style={{
                  fontSize: '0.6875rem',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontWeight: 600,
                  flexShrink: 0,
                }} className={action.priority === 'High' ? 'badge-high' : 'badge-medium'}>
                  {action.priority}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.375rem', fontSize: '0.7rem', color: 'var(--color-text-secondary)' }}>
                <span>⏰ {action.deadline}</span>
                <span>👤 {action.person}</span>
                <span style={{ color: action.confidence >= 90 ? '#059669' : '#d97706' }}>
                  ✓ {action.confidence}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const features = [
  { icon: FileText, title: 'Multi-format Upload', desc: 'Support for PDF, DOCX, and TXT documents with instant processing.', color: '#4f46e5' },
  { icon: Brain, title: 'Smart NLP Analysis', desc: 'Hybrid rule-based + NLP engine extracts actions, deadlines, and responsibilities.', color: '#7c3aed' },
  { icon: AlertTriangle, title: 'Warning Detection', desc: 'Automatically surfaces penalties, consequences, and critical notices.', color: '#d97706' },
  { icon: Clock, title: 'Deadline Tracking', desc: 'Auto-detects and normalizes dates. Never miss another deadline.', color: '#059669' },
  { icon: Bell, title: 'Smart Reminders', desc: 'Automated reminders at 7, 3, and 1 day before every deadline.', color: '#0284c7' },
  { icon: GitCompare, title: 'Document Comparison', desc: 'Compare document versions to spot changes in requirements and deadlines.', color: '#db2777' },
  { icon: Search, title: 'Global Search', desc: 'Full-text search across all your documents and extracted tasks.', color: '#0891b2' },
  { icon: BarChart2, title: 'Analytics Dashboard', desc: 'Visual insights into completion rates, priority distribution, and trends.', color: '#7c3aed' },
];

export default function LandingPage() {
  return (
    <div style={{ fontFamily: 'Inter, sans-serif', background: 'var(--color-bg)', minHeight: '100vh' }}>

      {/* ===== NAVBAR ===== */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(250, 250, 249, 0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--color-border)',
        padding: '0 2rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '60px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{
            width: 32, height: 32,
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
            borderRadius: '8px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={18} color="white" strokeWidth={2.5} />
          </div>
          <span style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 800, fontSize: '1rem', color: 'var(--color-text)' }}>
            Activa
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link to="/login" className="btn btn-secondary btn-sm">Sign in</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section style={{
        padding: '5rem 2rem',
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '4rem',
        alignItems: 'center',
      }}>
        <div className="animate-fadeIn">
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            background: 'var(--color-primary-50)',
            border: '1px solid var(--color-primary-200)',
            borderRadius: '100px',
            padding: '0.375rem 0.875rem',
            marginBottom: '1.5rem',
          }}>
            <Zap size={13} color="var(--color-primary)" strokeWidth={2.5} />
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)' }}>
              AI-Powered Document Intelligence
            </span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2.5rem, 5vw, 3.5rem)',
            fontFamily: 'Manrope, sans-serif',
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--color-text)',
            marginBottom: '1.25rem',
          }}>
            Turn Documents<br />
            <span className="gradient-text">Into Actions.</span>
          </h1>

          <p style={{
            fontSize: '1.0625rem',
            color: 'var(--color-text-secondary)',
            lineHeight: 1.7,
            marginBottom: '2rem',
            maxWidth: '480px',
          }}>
            Upload your documents. Automatically discover tasks, deadlines, priorities,
            and responsibilities — then track everything from one intelligent workspace.
          </p>

          <div style={{ display: 'flex', gap: '0.875rem', flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started Free
              <ArrowRight size={18} />
            </Link>
            <a href="#how-it-works" className="btn btn-secondary btn-lg">
              See How It Works
              <ChevronDown size={18} />
            </a>
          </div>

          {/* Social proof */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '1rem',
            marginTop: '2.5rem',
            paddingTop: '2rem',
            borderTop: '1px solid var(--color-border)',
          }}>
            <div style={{ display: 'flex', gap: '-4px' }}>
              {['A', 'B', 'C', 'D'].map((l, i) => (
                <div key={l} style={{
                  width: 28, height: 28,
                  borderRadius: '50%',
                  background: `hsl(${250 + i * 20}, 70%, 60%)`,
                  border: '2px solid white',
                  marginLeft: i > 0 ? '-8px' : 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.6875rem', fontWeight: 700, color: 'white',
                }}>
                  {l}
                </div>
              ))}
            </div>
            <div>
              <div style={{ display: 'flex', gap: '2px', marginBottom: '2px' }}>
                {[1,2,3,4,5].map(s => <Star key={s} size={13} fill="#f59e0b" color="#f59e0b" />)}
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                Used by students &amp; faculty across universities
              </span>
            </div>
          </div>
        </div>

        {/* Hero visual */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <DocumentDemo />
        </div>
      </section>

      {/* ===== PROBLEM STATEMENT ===== */}
      <section style={{
        background: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        borderBottom: '1px solid var(--color-border)',
        padding: '4rem 2rem',
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'Manrope', fontSize: '1.875rem', marginBottom: '1rem' }}>
            Important things get buried in documents
          </h2>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '1rem', lineHeight: 1.7, marginBottom: '2.5rem' }}>
            PDFs, circulars, guidelines, notices — critical deadlines, penalties, and tasks
            are hidden in dense text. You miss them. Things go wrong.
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            textAlign: 'left',
          }}>
            {[
              { label: 'Missed deadlines', icon: Clock, color: '#dc2626' },
              { label: 'Unread penalties', icon: AlertTriangle, color: '#d97706' },
              { label: 'Forgotten responsibilities', icon: Users, color: '#7c3aed' },
              { label: 'Lost requirements', icon: FileText, color: '#0284c7' },
            ].map(item => (
              <div key={item.label} style={{
                padding: '1.25rem',
                borderRadius: '12px',
                border: '1px solid var(--color-border)',
                display: 'flex', alignItems: 'center', gap: '0.875rem',
              }}>
                <div style={{
                  width: 40, height: 40,
                  borderRadius: '10px',
                  background: `${item.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <item.icon size={18} color={item.color} />
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how-it-works" style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontFamily: 'Manrope', fontSize: '2rem', marginBottom: '0.75rem' }}>
              How it works
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1rem' }}>
              From document to tracked tasks in seconds.
            </p>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '2rem',
          }}>
            {[
              { num: '01', title: 'Upload', desc: 'Drag and drop your PDF, DOCX, or TXT document.', icon: FileText },
              { num: '02', title: 'Analyze', desc: 'Our NLP engine reads and understands the document.', icon: Brain },
              { num: '03', title: 'Review', desc: 'See extracted actions, deadlines, and warnings.', icon: CheckSquare },
              { num: '04', title: 'Track', desc: 'Manage tasks, get reminders, track completion.', icon: TrendingUp },
            ].map((step, idx) => (
              <div key={step.num} style={{
                position: 'relative',
                padding: '1.75rem',
                borderRadius: '16px',
                border: '1px solid var(--color-border)',
                background: 'var(--color-surface)',
              }}>
                <div style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  color: 'var(--color-primary)',
                  letterSpacing: '0.05em',
                  marginBottom: '1rem',
                }}>
                  {step.num}
                </div>
                <div style={{
                  width: 44, height: 44,
                  borderRadius: '12px',
                  background: 'var(--color-primary-50)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <step.icon size={20} color="var(--color-primary)" />
                </div>
                <h3 style={{ fontFamily: 'Manrope', fontSize: '1.0625rem', marginBottom: '0.5rem' }}>
                  {step.title}
                </h3>
                <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section style={{
        background: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        borderBottom: '1px solid var(--color-border)',
        padding: '5rem 2rem',
      }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontFamily: 'Manrope', fontSize: '2rem', marginBottom: '0.75rem' }}>
              Everything you need
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1rem' }}>
              Purpose-built for documents, tasks, and academic workflows.
            </p>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1.25rem',
          }}>
            {features.map(feature => (
              <div key={feature.title} className="card" style={{ padding: '1.5rem' }}>
                <div style={{
                  width: 40, height: 40,
                  borderRadius: '10px',
                  background: `${feature.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem',
                }}>
                  <feature.icon size={19} color={feature.color} />
                </div>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  {feature.title}
                </h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== INTELLIGENCE VISUALIZATION ===== */}
      <section style={{ padding: '5rem 2rem' }}>
        <div style={{
          maxWidth: '1000px', margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '4rem',
          alignItems: 'center',
        }}>
          <div>
            <h2 style={{ fontFamily: 'Manrope', fontSize: '2rem', marginBottom: '1rem' }}>
              Document Intelligence Pipeline
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.7, marginBottom: '1.5rem' }}>
              Our hybrid NLP engine combines rule-based patterns, linguistic analysis,
              and date normalization to reliably extract structured information from
              any academic or professional document.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                'Action verb + obligation keyword detection',
                'Contextual deadline extraction with dateparser',
                'Responsible person/role identification',
                'Priority signal classification',
                'Penalty and warning detection',
                'Confidence scoring for every extraction',
              ].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--color-primary)', flexShrink: 0 }} />
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <IntelligenceFlow />
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section style={{
        background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
        padding: '5rem 2rem',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{
            fontFamily: 'Manrope',
            fontSize: '2.25rem',
            color: 'white',
            marginBottom: '1rem',
            fontWeight: 800,
          }}>
            Start transforming your documents today
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: '2rem', fontSize: '1rem' }}>
            Free to use. No credit card required.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" style={{
              background: 'white',
              color: 'var(--color-primary)',
              padding: '0.875rem 2rem',
              borderRadius: '10px',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.9375rem',
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            }}>
              Get Started Free
              <ArrowRight size={18} />
            </Link>
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <Link to="/login" style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.875rem', textDecoration: 'none' }}>
              Already have an account? Sign in →
            </Link>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer style={{
        background: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        padding: '2rem',
        textAlign: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <div style={{
            width: 24, height: 24,
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
            borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={13} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontFamily: 'Manrope' }}>Activa Action Tracker</span>
        </div>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-tertiary)' }}>
          A university semester project. Built with ❤ using Flask + React.
        </p>
      </footer>
    </div>
  );
}
