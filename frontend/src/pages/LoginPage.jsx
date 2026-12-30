import React, { useState } from 'react';
import { ShieldCheck, Star, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import BrandLogo from '../components/BrandLogo';
import Modal from '../components/Modal';

export default function LoginPage() {
  const { login, register, addToast } = useApp();
  const [tab, setTab] = useState('login');

  // Login state — zero role selection anywhere
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Register state (creates Customer account automatically)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Forgot Password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const res = login({ identifier, password, rememberMe });
    if (res.error) setErrorMsg(res.error);
  };

  const handleDemoShortcut = (demoEmail) => {
    setTab('login');
    setErrorMsg('');
    setIdentifier(demoEmail);
    setPassword('demo1234');
    login({ identifier: demoEmail, password: 'demo1234', rememberMe });
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const res = register({ name: regName, email: regEmail, password: regPassword });
    if (res.error) setErrorMsg(res.error);
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
    addToast('Reset Link Sent', `Recovery instructions sent to ${resetEmail}.`, 'success');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Hero Panel — Warm Soft Blush/Peach Aesthetic matching V2 Screenshot */}
      <section className="lg:col-span-7 hero-warm-gradient px-6 sm:px-12 lg:px-16 py-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-neutral-200/70">
        <BrandLogo />

        <div className="max-w-xl my-12 lg:my-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-brand-200 text-brand-600 text-xs font-semibold shadow-xs mb-6">
            <ShieldCheck className="w-3.5 h-3.5" />
            Trusted Automotive Service Platform
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-ink leading-[1.12] tracking-tight">
            Precision Care for Every{' '}
            <span className="text-brand-600">Engine You Drive.</span>
          </h1>

          <p className="mt-5 text-[15.5px] text-ink-secondary/85 leading-relaxed">
            Book certified vehicle maintenance, track live service bay progress, verify 10-point
            QA inspections, and receive instant digital payment receipts — all powered by
            Expert_Engines.
          </p>

          <div className="mt-10 pt-7 border-t border-brand-200/70 grid grid-cols-3 gap-4 sm:gap-6">
            <div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                48,200+
              </div>
              <div className="text-xs text-ink-muted mt-1">Services Completed</div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                99.4%
              </div>
              <div className="text-xs text-ink-muted mt-1">QA Pass Accuracy</div>
            </div>
            <div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-ink flex items-center gap-1.5">
                4.9 <Star className="w-5 h-5 fill-brand-500 text-brand-500" />
              </div>
              <div className="text-xs text-ink-muted mt-1">Verified Owner Rating</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-ink-muted">
          © 2026 Expert Engines Automotive Systems · Certified Service Network
        </div>
      </section>

      {/* Right Panel — Unified Single Login Form (NO Role Dropdown) */}
      <section className="lg:col-span-5 flex items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-[430px]">
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold text-ink">
              {tab === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              {tab === 'login'
                ? 'Log in to access your Expert_Engines dashboard.'
                : 'Register to manage your vehicles and book certified services.'}
            </p>
          </div>

          {/* Login / Register Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-neutral-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                tab === 'login'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-neutral-500 hover:text-ink'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition ${
                tab === 'register'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-neutral-500 hover:text-ink'
              }`}
            >
              Register
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-ink mb-1.5">
                  Email / Username
                </label>
                <input
                  id="login-email"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="username"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-ink placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-ink placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition"
                />
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-neutral-300 text-brand-600 focus:ring-brand-500 accent-[#CC3B00]"
                  />
                  Remember Me
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(identifier.includes('@') ? identifier : '');
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.99] text-white text-sm font-semibold shadow-brand transition flex items-center justify-center gap-2"
              >
                Login
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-ink mb-1.5">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g., Kavindu Bandara"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-ink mb-1.5">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand transition"
              >
                Create Account
              </button>
            </form>
          )}

          {/* Prototype Demo Access Section matching V2 Screenshot */}
          <div className="mt-7 pt-6 border-t border-neutral-200">
            <div className="text-xs font-bold text-ink uppercase tracking-wider mb-1">
              Demo access
            </div>
            <p className="text-xs text-ink-muted leading-relaxed mb-3.5">
              Use a shortcut below, or log in as{' '}
              <span className="font-mono text-ink">customer@example.com</span>,{' '}
              <span className="font-mono text-ink">admin@example.com</span>, or{' '}
              <span className="font-mono text-ink">technician@example.com</span> with{' '}
              <span className="font-mono text-ink">demo1234</span>.
            </p>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoShortcut('customer@example.com')}
                className="px-2.5 py-2.5 rounded-xl border border-neutral-200 bg-surface-warm hover:bg-brand-100 hover:border-brand-300 text-ink hover:text-brand-700 text-xs font-semibold leading-tight text-center transition"
              >
                Customer Demo Login
              </button>
              <button
                type="button"
                onClick={() => handleDemoShortcut('admin@example.com')}
                className="px-2.5 py-2.5 rounded-xl border border-neutral-200 bg-surface-warm hover:bg-brand-100 hover:border-brand-300 text-ink hover:text-brand-700 text-xs font-semibold leading-tight text-center transition"
              >
                Admin Demo Login
              </button>
              <button
                type="button"
                onClick={() => handleDemoShortcut('technician@example.com')}
                className="px-2.5 py-2.5 rounded-xl border border-neutral-200 bg-surface-warm hover:bg-brand-100 hover:border-brand-300 text-ink hover:text-brand-700 text-xs font-semibold leading-tight text-center transition"
              >
                Technician Demo Login
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password"
        subtitle="Enter the email address associated with your Expert_Engines account"
        maxWidth="max-w-md"
      >
        {resetSent ? (
          <div className="text-center py-4 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#EAF7F0] text-[#147048] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-ink">Check your inbox</h4>
            <p className="text-xs text-ink-muted leading-relaxed">
              We sent a password recovery link to <strong>{resetEmail}</strong>. For prototype
              testing, you can also sign in using password <code className="font-mono">demo1234</code>.
            </p>
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="mt-2 px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-brand"
              >
                Send Reset Link
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
