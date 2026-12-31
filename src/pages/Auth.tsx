import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { login, signup, validateLogin, validateSignup } from '../data/auth';

type FormKind = 'login' | 'signup';
function AuthCard({ kind }: { kind: FormKind }) {
  const isSignup = kind === 'signup';
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(''); setSuccess('');
    const invalid = isSignup ? validateSignup(name, email, password, confirmation) : validateLogin(email, password);
    if (invalid) { setError(invalid); return; }
    setBusy(true);
    try {
      if (isSignup) {
        await signup(name, email, password, confirmation);
        setSuccess('Your account is ready.');
      } else {
        await login(email, password);
        setSuccess('You’re signed in.');
      }
      await new Promise(resolve => window.setTimeout(resolve, 300));
      navigate('/', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete that request.');
    } finally { setBusy(false); }
  };
  return <motion.section className="auth-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: .24 }}>
    <img className="auth-logo" src={import.meta.env.BASE_URL + 'brand/commuteplus-horizontal.svg'} alt="CommutePlus"/>
    <div className="auth-heading"><span className="eyebrow">{isSignup ? 'YOUR JOURNEYS, TOGETHER' : 'WELCOME BACK'}</span>
      <h1>{isSignup ? 'Create your account' : 'Log in to CommutePlus'}</h1>
      <p>{isSignup ? 'Save your preferences and keep your journeys in one place.' : 'Sign in to continue to your journeys and bookings.'}</p>
    </div>
    <form className="auth-form" onSubmit={submit} noValidate>
      {isSignup && <label>Full name
        <span className="auth-input-wrap"><UserRound size={18}/><input type="text" autoComplete="name" value={name}
          onChange={event => setName(event.target.value)} placeholder="Your full name" required minLength={2} maxLength={80}/></span>
      </label>}
      <label>Email address
        <span className="auth-input-wrap"><Mail size={18}/><input type="email" autoComplete="email" value={email}
          onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required/></span>
      </label>
      <label>Password
        <span className="auth-input-wrap"><LockKeyhole size={18}/><input type={showPassword ? 'text' : 'password'}
          autoComplete={isSignup ? 'new-password' : 'current-password'} value={password}
          onChange={event => setPassword(event.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} required/>
          <button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
        </span>
      </label>
      {isSignup && <label>Confirm password
        <span className="auth-input-wrap"><LockKeyhole size={18}/><input type={showConfirmation ? 'text' : 'password'}
          autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)}
          placeholder="Re-enter your password" required/>
          <button className="password-toggle" type="button" aria-label={showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'}
            onClick={() => setShowConfirmation(value => !value)}>{showConfirmation ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
        </span>
      </label>}
      {isSignup && <p className="auth-hint">Use at least 8 characters with a letter and a number.</p>}
      {error && <p className="form-error auth-message" role="alert">{error}</p>}
      {success && <p className="auth-success auth-message" role="status">{success}</p>}
      <button className="primary-button auth-submit" disabled={busy} type="submit">
        {busy && <LoaderCircle className="auth-spinner" size={17}/>}
        {busy ? (isSignup ? 'Creating account…' : 'Logging in…') : (isSignup ? 'Create Account' : 'Login')}
      </button>
    </form>
    <p className="auth-switch">{isSignup ? 'Already have an account?' : "Don't have an account?"}
      {' '}<Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Login' : 'Sign up'}</Link>
    </p>
  </motion.section>;
}
export function LoginPage() { return <div className="auth-page"><AuthCard kind="login"/></div>; }
export function SignupPage() { return <div className="auth-page"><AuthCard kind="signup"/></div>; }
