import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiClientError } from '../lib/api';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const submitCredentials = async (targetEmail: string, targetPassword: string) => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const user = await login({ email: targetEmail, password: targetPassword });
      showToast({
        type: 'success',
        title: `Welcome back, ${user.name}`
      });
      navigate(fromPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to sign in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }
    await submitCredentials(email.trim(), password);
  };

  const handleDemoSignIn = async () => {
    setEmail('demo@applytrack.dev');
    setPassword('DemoPass123!');
    await submitCredentials('demo@applytrack.dev', 'DemoPass123!');
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Brand / Product Ledger Panel */}
      <div className="hidden flex-col justify-between bg-slate-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">ApplyTrack</p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
              Internship Ledger
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 font-mono text-xs text-blue-300">
            Saved → Applied → Interview → Offer
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white">
            Stop losing internships inside messy spreadsheets.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Track every application stage, follow-up deadline, referral note, and monthly response rate in one fast, distraction-free ledger.
          </p>

          <ul className="space-y-3 text-sm text-slate-200">
            {[
              'Real-time MongoDB aggregation analytics & monthly momentum',
              'Follow-up radar for overdue and upcoming recruiter nudges',
              'Instant search, status filtering, sorting & RFC-4180 CSV export'
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-xs text-slate-500">
          Built on MongoDB · Express · React · Node.js
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold text-slate-900">ApplyTrack</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Sign in to your ledger</h2>
          <p className="mt-1 text-sm text-slate-600">
            Continue tracking your active internship &amp; job pipeline.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              isLoading={isSubmitting}
              leftIcon={<ArrowRight className="h-4 w-4" />}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <Button
              variant="secondary"
              className="w-full"
              disabled={isSubmitting}
              leftIcon={<Sparkles className="h-4 w-4 text-orange-600" />}
              onClick={() => void handleDemoSignIn()}
            >
              Try Demo Account (Pre-seeded Internships)
            </Button>
            <p className="mt-2 text-center font-mono text-[11px] text-slate-500">
              demo@applytrack.dev · DemoPass123!
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to ApplyTrack?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
