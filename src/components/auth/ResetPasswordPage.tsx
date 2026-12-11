import React, { useState, useEffect, useRef } from 'react';
import { Leaf, Lock, Eye, EyeOff, RefreshCw, CheckCircle2, AlertCircle, Mail, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiUrl } from '../../lib/api';

export const ResetPasswordPage: React.FC = () => {
  const { setCurrentView, showToast } = useApp();

  const [token, setToken] = useState('');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [status, setStatus] = useState<'verifying' | 'ready' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const [isExpired, setIsExpired] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const formRef = useRef<HTMLFormElement>(null);
  const tabIdRef = useRef<string>(`reset_tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (status !== 'success') {
      setCountdown(3);
      return;
    }
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token') || params.get('reset_token') || '';
    const urlEmail = params.get('email') || '';

    setToken(urlToken);
    setVerifiedEmail(urlEmail);

    if (!urlToken) {
      setStatus('error');
      setErrorMessage('No password reset token found. Please verify your email on the Forgot Password page first.');
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await fetch(
          apiUrl(`/api/auth/verify-reset-token?token=${encodeURIComponent(urlToken)}${urlEmail ? `&email=${encodeURIComponent(urlEmail)}` : ''}`)
        );
        const data = await res.json();
        if (cancelled) return;

        if (res.ok && data.valid) {
          setVerifiedEmail(data.email || urlEmail);
          setStatus('ready');
        } else {
          setStatus('error');
          setIsExpired(Boolean(data.expired));
          setVerifiedEmail(data.email || urlEmail);
          setErrorMessage(data.error || 'Invalid or expired password reset link.');
        }
      } catch {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage('Could not reach server to verify your reset link.');
      }
    };

    verifyToken();
    return () => {
      cancelled = true;
    };
  }, []);

  const isFormComplete = Boolean(password.trim() && confirmPassword.trim());

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormComplete || isSubmitting) return;

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match. Please ensure both passwords match.');
      showToast('Password Mismatch', 'New password and confirm password must match.', 'warning');
      return;
    }

    setPasswordError('');
    setIsSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const resetAt = Date.now();
        localStorage.setItem(
          'ecosphere_password_reset',
          JSON.stringify({ email: data.email || verifiedEmail, ts: resetAt, senderTabId: tabIdRef.current })
        );

        let originalSiteTabAcked = false;
        if (typeof BroadcastChannel !== 'undefined') {
          const channel = new BroadcastChannel('ecosphere_auth_channel');
          await new Promise<void>((resolve) => {
            const timeoutId = setTimeout(() => {
              channel.close();
              resolve();
            }, 250);

            channel.onmessage = (event) => {
              if (event.data?.type === 'PASSWORD_RESET_ACK' && event.data?.ts === resetAt) {
                originalSiteTabAcked = true;
                clearTimeout(timeoutId);
                channel.close();
                resolve();
              }
            };

            channel.postMessage({
              type: 'PASSWORD_RESET',
              email: data.email || verifiedEmail,
              ts: resetAt,
              senderTabId: tabIdRef.current
            });
          });
        }

        setStatus('success');
        if (!originalSiteTabAcked) {
          showToast('Password Updated!', 'Your password has been updated. You can now sign in.', 'success');
        }

        if (redirectTimerRef.current) {
          clearTimeout(redirectTimerRef.current);
        }
        redirectTimerRef.current = setTimeout(() => {
          redirectTimerRef.current = null;
          setCurrentView('account');
          if (originalSiteTabAcked || window.opener || window.history.length <= 2) {
            try {
              window.close();
            } catch {
              // If browser prevents closing the tab, it has already navigated to the Sign In page
            }
          }
        }, 3000);
      } else {
        if (data.expired) {
          setIsExpired(true);
          setStatus('error');
          setErrorMessage(data.error || 'This password reset link has expired.');
        } else {
          setPasswordError(data.error || 'Could not update password.');
        }
        showToast('Reset Failed', data.error || 'Could not update password.', 'warning');
      }
    } catch (err: any) {
      const msg = err.message || 'Could not reach server to update password.';
      setPasswordError(msg);
      showToast('Error', msg, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendReset = async () => {
    if ((!verifiedEmail && !token) || isResending) return;
    setIsResending(true);
    try {
      const res = await fetch(apiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verifiedEmail || undefined, token: token || undefined })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(
          'Reset Email Resent ✉️',
          `A fresh password reset link was sent to ${data.email || verifiedEmail} (valid for 5 minutes).`,
          'success'
        );
        setErrorMessage(`A fresh password reset link has been sent to ${data.email || verifiedEmail}. Please check your inbox and click "Reset Password" within 5 minutes.`);
      } else {
        showToast('Resend Failed', data.error || 'Could not resend password reset email.', 'warning');
      }
    } catch (err: any) {
      showToast('Error', err.message || 'Could not reach server to resend reset email.', 'warning');
    } finally {
      setIsResending(false);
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
          {status === 'success' ? 'Password Updated' : 'Create New Password'}
        </h2>
        {verifiedEmail && status === 'ready' && (
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Email verified for <strong className="text-forest-950">{verifiedEmail}</strong>. Enter and confirm your new password below.
          </p>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-6">
        {status === 'verifying' && (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center animate-pulse">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
            <h3 className="font-serif text-xl font-bold text-stone-900">Verifying Reset Link...</h3>
            <p className="text-xs text-stone-600">Please wait while we verify your email reset link.</p>
          </div>
        )}

        {status === 'ready' && (
          <form
            ref={formRef}
            onSubmit={handleResetSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isFormComplete) {
                e.preventDefault();
              }
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="font-bold text-stone-700 block mb-1">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  placeholder="Create your new password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  placeholder="Confirm your new password"
                  className={`w-full pl-9 pr-10 py-2.5 rounded-xl border outline-none ${
                    passwordError
                      ? 'border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-stone-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordError && (
                <p className="text-rose-600 text-[11px] mt-1 font-medium">{passwordError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Save New Password</span>
              )}
            </button>
          </form>
        )}

        {status === 'success' && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center shadow-md">
              <CheckCircle2 className="w-8 h-8 text-emerald-700" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Password Saved
              </span>
              <h3 className="font-serif text-2xl font-bold text-forest-950">Password Successfully Updated!</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              You can now sign in to your account using your new password.
            </p>
            <p className="text-[11px] font-medium text-emerald-700">
              Returning to your email tab in {countdown} {countdown === 1 ? 'second' : 'seconds'}...
            </p>
            <button
              type="button"
              onClick={() => {
                if (redirectTimerRef.current) {
                  clearTimeout(redirectTimerRef.current);
                  redirectTimerRef.current = null;
                }
                setCurrentView('account');
              }}
              className="w-full bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs py-3 px-5 rounded-xl transition shadow"
            >
              Go to Sign In
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-800 mx-auto flex items-center justify-center shadow-md">
              <AlertCircle className="w-8 h-8 text-rose-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border text-rose-800 bg-rose-50 border-rose-200">
                {isExpired ? 'Reset Link Expired' : 'Reset Notice'}
              </span>
              <h3 className="font-serif text-2xl font-bold text-stone-900">
                {isExpired ? 'Password Reset Link Expired' : 'Verification Needed'}
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm mx-auto">
              {errorMessage}
            </p>

            {isExpired && (verifiedEmail || token) ? (
              <button
                type="button"
                disabled={isResending}
                onClick={handleResendReset}
                className="w-full py-3 bg-forest-900 hover:bg-forest-800 disabled:opacity-50 text-white font-bold rounded-xl transition shadow flex items-center justify-center gap-2 text-xs"
              >
                {isResending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Resending Reset Email...</span>
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    <span>Resend Password Reset Email</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentView('forgot-password')}
                className="w-full py-3 bg-forest-900 hover:bg-forest-800 text-white font-bold rounded-xl transition shadow text-xs"
              >
                Go to Forgot Password
              </button>
            )}

            <div className="pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setCurrentView('account')}
                className="text-xs text-stone-500 hover:text-stone-800 font-medium inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
