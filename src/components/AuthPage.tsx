import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
  User,
  Hash,
  Building2,
  BookOpen,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Database,
  Phone,
} from 'lucide-react';
import { useTeamSync } from '../context/TeamSyncContext';

export const AuthPage: React.FC = () => {
  const {
    login,
    registerStudent,
    requestPhoneOtp,
    verifyPhoneOtp,
    resetPassword,
    isCloudMode,
    supabaseConfigurationError,
    supabaseConnectionState,
    supabaseConnectionError,
    authError,
  } = useTeamSync();
  const [portalRole, setPortalRole] = useState<'student' | 'faculty'>('student');
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [fullName, setFullName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [course, setCourse] = useState('B.Tech CSE');
  const [academicYear, setAcademicYear] = useState('3rd Year');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const switchRole = (role: 'student' | 'faculty') => {
    setPortalRole(role);
    setMode('login');
    setError('');
    setInfo('');
    setEmail('');
    setPassword('');
    setPhone('');
    setOtp('');
    setOtpSent(false);
    setAuthMethod('email');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'reset') {
        const res = await resetPassword(email);
        if (res.ok) setInfo(res.message);
        else setError(res.message);
        return;
      }

      if (mode === 'register') {
        if (portalRole === 'faculty') {
          setError('Faculty self-registration is disabled. Contact university administration.');
          return;
        }
        const res = await registerStudent({
          fullName,
          email,
          password,
          registrationNumber,
          department,
          course,
          academicYear,
        });
        if (!res.ok) setError(res.error || 'Registration failed.');
        else if (res.message) setInfo(res.message);
        return;
      }

      const res = await login(email, password, portalRole);
      if (!res.ok) setError(res.error || 'Authentication failed.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const result = await requestPhoneOtp(phone);
      if (!result.ok) {
        setError(result.error || 'Could not send the verification code.');
        return;
      }
      setOtpSent(true);
      setOtp('');
      setInfo('A 6-digit verification code was sent by SMS.');
    } catch (otpError) {
      setError(otpError instanceof Error ? otpError.message : 'Could not send the verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      await handleSendPhoneOtp();
      return;
    }

    setError('');
    setInfo('');
    setLoading(true);
    try {
      const result = await verifyPhoneOtp(phone, otp);
      if (!result.ok) setError(result.error || 'Phone verification failed.');
    } catch (otpError) {
      setError(otpError instanceof Error ? otpError.message : 'Phone verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-950 p-8 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight text-white">TeamSync</span>
                <p className="text-xs text-indigo-300 font-medium">Project Teammate Matcher</p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border ${
                isCloudMode && supabaseConnectionState !== 'error'
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : isCloudMode
                  ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              {!isCloudMode
                ? 'Local Demo Mode'
                : supabaseConnectionState === 'error'
                ? 'Supabase Connection Error'
                : supabaseConnectionState === 'connected'
                ? 'Supabase Database Connected'
                : 'Connecting to Supabase...'}
            </span>
          </div>

          <div className="mt-12 lg:mt-16 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Academic Collaboration & Portfolio Engine
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Find Your Team.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300">
                Build Your Ideas.
              </span>
              <br />
              Grow Together.
            </h1>
            <p className="mt-5 text-slate-300 text-base leading-relaxed">
              Match with complementary student builders across departments, collaborate inside
              private team workspaces, analyze skill gaps in real time, and auto-generate ATS-ready
              resumes from completed projects.
            </p>
          </div>
        </div>

      </div>

      {/* Right Authentication Form */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Role Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-900 border border-slate-800 mb-6">
            <button
              type="button"
              onClick={() => switchRole('student')}
              className={`flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition ${
                portalRole === 'student'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => switchRole('faculty')}
              className={`flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition ${
                portalRole === 'faculty'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Faculty Portal
            </button>
          </div>

          <div className="glass-card p-7">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">
                {mode === 'login'
                  ? portalRole === 'student'
                    ? 'Student Sign In'
                    : 'Faculty Monitoring Sign In'
                  : mode === 'register'
                  ? 'Create Student Account'
                  : 'Reset Password'}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {portalRole === 'faculty'
                  ? 'Provisioned university faculty accounts have read-only oversight access.'
                  : mode === 'register'
                  ? 'Register with your official university credentials to build or join project teams.'
                  : 'Access your TeamSync workspaces, matches, and academic portfolio.'}
              </p>
            </div>

            {(error || authError) && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error || authError}</span>
              </div>
            )}

            {info && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{info}</span>
              </div>
            )}

            {!isCloudMode && supabaseConfigurationError && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                {supabaseConfigurationError}
              </div>
            )}
            {isCloudMode && supabaseConnectionState === 'error' && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                Supabase database error: {supabaseConnectionError}
              </div>
            )}

            {portalRole === 'student' && mode !== 'reset' && (
              <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-950 border border-slate-800 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('email');
                    setPhone('');
                    setOtp('');
                    setOtpSent(false);
                    setError('');
                    setInfo('');
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition ${
                    authMethod === 'email'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Email and password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('phone');
                    setPhone('');
                    setOtp('');
                    setOtpSent(false);
                    setError('');
                    setInfo('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition ${
                    authMethod === 'phone'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  Phone OTP
                </button>
              </div>
            )}

            <form
              onSubmit={authMethod === 'phone' ? handlePhoneSubmit : handleSubmit}
              className="space-y-4"
            >
              {authMethod === 'phone' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Phone number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        pattern="[+][1-9][0-9]{7,14}"
                        title="Use E.164 format, including country code (for example, +91 followed by your number)."
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setOtp('');
                          setOtpSent(false);
                        }}
                        placeholder="+<country code><number>"
                        className="input-dark pl-10"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Include + and your country code, such as +91.
                    </p>
                  </div>

                  {otpSent && (
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        6-digit SMS code
                      </label>
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter code"
                        className="input-dark"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition disabled:opacity-60"
                  >
                    {loading
                      ? otpSent
                        ? 'Verifying code...'
                        : 'Sending code...'
                      : otpSent
                      ? 'Verify code'
                      : 'Send 6-digit code'}
                  </button>

                  {otpSent && (
                    <button
                      type="button"
                      onClick={handleSendPhoneOtp}
                      disabled={loading}
                      className="w-full py-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 disabled:opacity-60"
                    >
                      Resend code
                    </button>
                  )}
                </>
              ) : (
                <>
              {mode === 'register' && portalRole === 'student' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Siddharth Kulkarni"
                        className="input-dark pl-10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Registration Number
                      </label>
                      <div className="relative">
                        <Hash className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          required
                          value={registrationNumber}
                          onChange={(e) => setRegistrationNumber(e.target.value)}
                          placeholder="23BCE1099"
                          className="input-dark pl-10"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Academic Year
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <select
                          value={academicYear}
                          onChange={(e) => setAcademicYear(e.target.value)}
                          className="input-dark pl-10"
                        >
                          <option>1st Year</option>
                          <option>2nd Year</option>
                          <option>3rd Year</option>
                          <option>4th Year</option>
                          <option>Postgraduate</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Department
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <select
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="input-dark pl-10"
                        >
                          <option>Computer Science & Engineering</option>
                          <option>Electronics & Communication</option>
                          <option>Biotechnology & Bioinformatics</option>
                          <option>Mechanical Engineering</option>
                          <option>Data Science & AI</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Course / Degree
                      </label>
                      <div className="relative">
                        <BookOpen className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          required
                          value={course}
                          onChange={(e) => setCourse(e.target.value)}
                          placeholder="B.Tech CSE"
                          className="input-dark pl-10"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  University Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    name="teamsync-email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@university.edu"
                    className="input-dark pl-10"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-300">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setError('');
                          setInfo('');
                        }}
                        className="text-xs text-indigo-400 hover:text-indigo-300"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="input-dark pl-10"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition shadow-lg ${
                  portalRole === 'faculty'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/20'
                }`}
              >
                {mode === 'login'
                  ? 'Sign In to TeamSync'
                  : mode === 'register'
                  ? 'Create Student Account'
                  : 'Send Password Reset'}
                <ArrowRight className="w-4 h-4" />
              </button>
                </>
              )}
            </form>

            {portalRole === 'student' && (
              <div className="mt-5 pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
                {mode === 'login' ? (
                  <>
                    New student on campus?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setEmail('');
                        setPassword('');
                        setError('');
                        setInfo('');
                      }}
                      className="text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      Register Student Account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setInfo('');
                    }}
                    className="text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    Back to Sign In
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
