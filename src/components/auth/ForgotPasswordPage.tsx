import React, { useState } from 'react';
import { Leaf, Mail, ArrowLeft, RefreshCw, AlertCircle, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiUrl } from '../../lib/api';

export const ForgotPasswordPage: React.FC = () => {
  const { setCurrentView, showToast } = useApp();

  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [sentInfo, setSentInfo] = useState<{
    email: string;
    resetLink?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || isSubmitting) return;

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await res.json();
      if (res.ok) {
        setSentInfo({
          email: data.email || cleanEmail,
          resetLink: data.resetLink
        });
        showToast(
          'Reset Email Sent ✉️',
          `A password reset link was sent to ${data.email || cleanEmail} (valid for 5 minutes).`,
          'success'
        );
      } else {
        const msg = data.error || 'Could not send password reset email.';
        setErrorMessage(msg);
        showToast('Reset Request Failed', msg, 'warning');
      }
    } catch (err: any) {
      const msg = err.message || 'Could not reach authentication server.';
      setErrorMessage(msg);
      showToast('Error', msg, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!sentInfo?.email || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: sentInfo.email })
      });
      const data = await res.json();
      if (res.ok) {
        setSentInfo({
          email: data.email || sentInfo.email,
          resetLink: data.resetLink || sentInfo.resetLink
        });
        showToast(
          'Reset Email Resent ✉️',
          `A fresh password reset link was sent to ${sentInfo.email} (valid for 5 minutes).`,
          'success'
        );
      } else {
        showToast('Resend Failed', data.error || 'Could not resend reset email.', 'warning');
      }
    } catch (err: any) {
      showToast('Error', err.message || 'Could not reach authentication server.', 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-forest-800 mx-auto flex items-center justify-center text-white shadow-md shadow-emerald-950/20">
          <Leaf className="w-7 h-7 text-emerald-200 fill-emerald-300/30" />
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
          {sentInfo ? 'Verify Your Email' : 'Forgot Password'}
        </h2>
        <p className="text-xs text-stone-500 max-w-sm mx-auto">
          {sentInfo
            ? 'Open the password reset email we sent to verify your email address and create a new password.'
            : 'Enter the email address associated with your account to verify your identity and reset your password.'}
        </p>
      </div>

      {sentInfo ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-6 text-center">
          <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center shadow-md bg-emerald-100 text-emerald-800">
            <Mail className="w-8 h-8" />
          </div>

          <div className="space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Reset Email Dispatched
            </span>
            <h3 className="font-serif text-2xl font-bold text-forest-950">Check Your Inbox</h3>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              A password reset verification email has been sent to{' '}
              <strong className="text-forest-950 font-semibold">{sentInfo.email}</strong> (link is valid for 5 minutes).
            </p>

            <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs text-stone-700 space-y-2 max-w-sm mx-auto">
              <p className="text-[11px] text-stone-500 leading-normal">
                Click the <strong>Reset Password</strong> button inside your email to open the password creation page. Check Spam / Junk if you don't see it in your primary inbox.
              </p>

              <div className="flex flex-col gap-2 pt-1">
                <a
                  href="https://mail.google.com/mail/u/0/#search/EcoSphere"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  <Mail className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Open Gmail (Search "EcoSphere")</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleResend}
              className="text-emerald-800 hover:text-emerald-950 font-bold hover:underline flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
              <span>{isSubmitting ? 'Resending...' : 'Resend Reset Email'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('account')}
              className="text-stone-500 hover:text-stone-800 font-medium"
            >
              Back to Sign In
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="you@sustainable-mail.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Sending Verification Email...</span>
                </>
              ) : (
                <>
                  <span>Verify Email & Send Reset Link</span>
                  <ArrowRight className="w-4 h-4 text-emerald-300" />
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-stone-100 text-center">
            <button
              type="button"
              onClick={() => setCurrentView('account')}
              className="text-xs text-stone-500 hover:text-forest-950 font-semibold inline-flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
