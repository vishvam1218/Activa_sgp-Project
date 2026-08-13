import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, Mail, Lock, Shield, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { userService } from '@/services/index';
import { getErrorMessage } from '@/utils';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [activeSection, setActiveSection] = useState<'profile' | 'password' | 'about'>('profile');

  // Profile form
  const profileForm = useForm({ defaultValues: { name: user?.name || '', email: user?.email || '', role: user?.role || 'student' } });
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const handleProfileSave = async (data: any) => {
    setProfileError('');
    setProfileSuccess('');
    try {
      const resp = await userService.updateProfile(data);
      if (resp.success) {
        updateUser(resp.data);
        setProfileSuccess('Profile updated successfully.');
        toast.success('Profile updated!');
      } else {
        setProfileError(resp.message || 'Update failed.');
      }
    } catch (err) { setProfileError(getErrorMessage(err)); }
  };

  // Password form
  const pwdForm = useForm({ defaultValues: { current_password: '', new_password: '', confirm_password: '' } });
  const [pwdError, setPwdError] = useState('');
  const [pwdErrors, setPwdErrors] = useState<string[]>([]);

  const handlePasswordSave = async (data: any) => {
    setPwdError('');
    setPwdErrors([]);
    try {
      const resp = await userService.changePassword(data);
      if (resp.success) {
        toast.success('Password changed!');
        pwdForm.reset();
      } else {
        setPwdError(resp.message || 'Failed to change password.');
        if (resp.errors) setPwdErrors(resp.errors);
      }
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setPwdError(msg);
      if (err?.response?.data?.errors) setPwdErrors(err.response.data.errors);
    }
  };

  const sections = [
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'password', label: 'Password', icon: Lock },
    { key: 'about', label: 'About', icon: Shield },
  ];

  return (
    <div className="animate-fadeIn">
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontFamily: 'Manrope', fontSize: '1.625rem', marginBottom: '0.25rem' }}>Settings</h1>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Manage your account preferences.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        {/* Sidebar */}
        <nav className="card" style={{ padding: '0.625rem' }}>
          {sections.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveSection(key as any)}
              className={`nav-item ${activeSection === key ? 'active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        {/* Content */}
        <div className="card" style={{ padding: '1.75rem' }}>
          {activeSection === 'profile' && (
            <div>
              <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={18} /> Profile Information
              </h2>

              {profileError && (
                <div style={{ padding: '0.75rem', background: 'var(--color-danger-light)', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} /> {profileError}
                </div>
              )}
              {profileSuccess && (
                <div style={{ padding: '0.75rem', background: '#d1fae5', border: '1px solid #a7f3d0', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.875rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={16} /> {profileSuccess}
                </div>
              )}

              {/* Avatar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '2rem', padding: '1.25rem', background: 'var(--color-surface-2)', borderRadius: '12px' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem', fontWeight: 800, color: 'white',
                }}>
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', fontFamily: 'Manrope' }}>{user?.name}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>{user?.email}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-tertiary)', textTransform: 'capitalize', marginTop: '2px' }}>{user?.role}</div>
                </div>
              </div>

              <form onSubmit={profileForm.handleSubmit(handleProfileSave)}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Full Name</label>
                    <input {...profileForm.register('name')} className="input" placeholder="Your full name" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Email Address</label>
                    <input {...profileForm.register('email')} type="email" className="input" placeholder="your@email.com" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Role</label>
                    <select {...profileForm.register('role')} className="input">
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <button type="submit" disabled={profileForm.formState.isSubmitting} className="btn btn-primary">
                      {profileForm.formState.isSubmitting ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Saving...</> : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {activeSection === 'password' && (
            <div>
              <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Lock size={18} /> Change Password
              </h2>

              {pwdError && (
                <div style={{ padding: '0.75rem', background: 'var(--color-danger-light)', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '1.25rem', fontSize: '0.875rem', color: 'var(--color-danger)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: pwdErrors.length ? '0.5rem' : 0 }}>
                    <AlertCircle size={16} /> {pwdError}
                  </div>
                  {pwdErrors.map((e, i) => <div key={i} style={{ paddingLeft: '1.375rem' }}>• {e}</div>)}
                </div>
              )}

              <form onSubmit={pwdForm.handleSubmit(handlePasswordSave)}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Current Password</label>
                    <input {...pwdForm.register('current_password')} type="password" className="input" placeholder="Your current password" autoComplete="current-password" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>New Password</label>
                    <input {...pwdForm.register('new_password')} type="password" className="input" placeholder="Min. 8 characters" autoComplete="new-password" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.375rem' }}>Confirm New Password</label>
                    <input {...pwdForm.register('confirm_password')} type="password" className="input" placeholder="Repeat new password" autoComplete="new-password" />
                  </div>
                  <div>
                    <button type="submit" disabled={pwdForm.formState.isSubmitting} className="btn btn-primary">
                      {pwdForm.formState.isSubmitting ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Changing...</> : 'Change Password'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {activeSection === 'about' && (
            <div>
              <h2 style={{ fontFamily: 'Manrope', fontSize: '1.125rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={18} /> About Activa Action Tracker
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ padding: '1.25rem', background: 'var(--color-surface-2)', borderRadius: '12px' }}>
                  <div style={{ fontWeight: 700, fontFamily: 'Manrope', marginBottom: '0.5rem' }}>🎓 University Semester Project</div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
                    Activa is a full-stack web application built as a university semester project
                    in software engineering. It leverages hybrid NLP, rule-based extraction, and a modern React frontend
                    to convert raw documents into structured, trackable action items.
                  </p>
                </div>
                {[
                  ['Frontend', 'React 18, TypeScript, Vite, Tailwind CSS, Recharts'],
                  ['Backend', 'Python, Flask, SQLAlchemy, JWT Auth'],
                  ['NLP Engine', 'spaCy, dateparser, TF-IDF, rule-based patterns'],
                  ['Database', 'MySQL (production), SQLite (testing)'],
                  ['Document Parsing', 'pdfplumber, python-docx'],
                ].map(([label, value]) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid var(--color-border-light)' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>{label}</span>
                    <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', textAlign: 'right', maxWidth: '60%' }}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
