import AccountProfile from '../components/AccountProfile';
import { todayInStore } from '../context/birthday';
import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ArrowRight, ChevronDown, Eye, EyeOff } from 'lucide-react';

const Login = () => {
  const [step, setStep] = useState(1);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [localCode, setLocalCode] = useState(false);
  const [otp, setOtp] = useState('');
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [gender, setGender] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [usePassword, setUsePassword] = useState(false);

  if (user) return <AccountProfile key={user.id} user={user} logout={logout} />;

  const request = async (route, body) => {
    const response = await fetch('/api/auth/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.message || 'Could not connect. Please try again.');
    return data;
  };

  const runAuthAction = async action => {
    setIsLoading(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const sendCode = async (address, purpose) => {
    const result = await request('send-otp', { email: address, purpose });
    if (purpose === 'login' && result.passwordRequired) {
      setUsePassword(true);
      return;
    }
    setLocalCode(result.localCode === true);
    setOtp('');
    setStep(purpose === 'signup' ? 5 : 2);
  };

  const handleContinueWithEmail = event => {
    event.preventDefault();
    runAuthAction(async () => {
      if (usePassword) {
        const data = await request('login', { email: loginEmail, password: loginPassword });
        navigate(data.destination, { replace: true });
      } else {
        await sendCode(loginEmail, 'login');
      }
    });
  };

  const handleVerify = event => {
    event.preventDefault();
    runAuthAction(async () => {
      const data = step === 5
        ? await request('register', { first_name: firstName, last_name: lastName, email,
            contact_number: phone, password, birthdate, gender, otp })
        : await request('verify-otp', { email: loginEmail, otp });
      login(data.user, data.token);
      navigate('/');
    });
  };

  const handleSignup = event => {
    event.preventDefault();
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      setError('Use a password of at least 8 characters and up to 72 bytes.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    runAuthAction(() => sendCode(email, 'signup'));
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: '#ffffff',
      backgroundImage: 'url(/login-bg.jpg)',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{ 
        backgroundColor: 'rgba(255, 255, 255, 0.65)', 
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.8)',
        padding: '30px 25px', 
        borderRadius: '24px', 
        boxShadow: '0 20px 60px rgba(231, 90, 34, 0.15), 0 0 40px rgba(231, 90, 34, 0.08)', 
        width: '100%', 
        maxWidth: '420px',
        textAlign: 'center',
        position: 'relative',
        zIndex: 10
      }}>
        
        {/* Logo */}
        <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'center' }}>
          <img src="/logo.jpg" alt="Darja Logo" style={{ height: '50px', objectFit: 'contain' }} />
        </div>

        <h2 style={{ marginBottom: '5px', fontSize: '24px', fontWeight: '800', color: '#1f2937' }}>
          {step === 4 ? 'Create your account' : step === 2 || step === 5 ? 'Verify your email' : 'Welcome back'}
        </h2>
        <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>
          {step === 1 && (usePassword ? 'Enter your password to sign in.' : 'Enter your email to continue.')}
        </p>
        
        {error && (
          <div role="alert" style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '10px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleContinueWithEmail} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            
            {/* Email Input Container */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              border: '1px solid #f3f4f6', 
              borderRadius: '12px',
              padding: '4px',
              backgroundColor: '#f9fafb',
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
            }}>
              {/* Input Field */}
              <input 
                type="email"
                disabled={isLoading}
                value={loginEmail} 
                onChange={event => {
                  setLoginEmail(event.target.value);
                  setUsePassword(false);
                  setLoginPassword('');
                  setError('');
                }}
                autoComplete="username"
                placeholder="Enter your email ID"
                required 
                style={{ 
                  flex: 1, 
                  padding: '12px 15px', 
                  border: 'none', 
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '15px',
                  color: '#1f2937',
                  fontWeight: '500'
                }}
              />
            </div>

            {/* Continue Button */}
            {usePassword && (
              <label>
                Password
                <input style={{ display: 'block', width: '100%', padding: '12px 15px', border: '1px solid #ddd', borderRadius: '12px' }} type="password" value={loginPassword}
                  autoComplete="current-password" required onChange={event => setLoginPassword(event.target.value)} />
              </label>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              style={{ 
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px', 
                background: 'var(--brand-action-gradient)',
                color: 'white', 
                border: 'none', 
                borderRadius: '12px', 
                cursor: 'pointer', 
                fontWeight: '700',
                fontSize: '15px',
                position: 'relative',
                boxShadow: '0 4px 14px rgba(255, 69, 0, 0.3)'
              }}
            >
              {usePassword ? 'Sign in' : 'Continue'}
              <div style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                backgroundColor: 'white',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ArrowRight size={16} color="var(--primary)" strokeWidth={3} />
              </div>
            </button>
          </form>
        ) : step === 2 || step === 5 ? (
          <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ textAlign: 'left' }}>
              <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px', fontWeight: '600' }}>{localCode ? 'Enter the 4-digit local preview code.' : `Enter the code sent to ${step === 5 ? email : loginEmail}`}</p>
              <input 
                type="text" 
                value={otp}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label="Verification code"
                pattern={localCode ? "[0-9]{4}" : "[0-9]{6}"} 
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))} 
                placeholder={localCode ? "4-digit code" : "6-digit OTP"}
                maxLength={localCode ? 4 : 6}
                required 
                style={{ 
                  width: '100%', 
                  padding: '15px', 
                  border: '1px solid #f3f4f6', 
                  borderRadius: '12px',
                  outline: 'none',
                  fontSize: '15px',
                  backgroundColor: '#f9fafb',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)',
                  letterSpacing: '4px',
                  textAlign: 'center',
                  fontWeight: '700'
                }}
              />
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              style={{ 
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px', 
                background: 'var(--brand-action-gradient)',
                color: 'white', 
                border: 'none', 
                borderRadius: '12px', 
                cursor: isLoading ? 'not-allowed' : 'pointer', 
                fontWeight: '700',
                fontSize: '15px',
                opacity: isLoading ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(255, 69, 0, 0.3)'
              }}
            >
              {isLoading ? 'Processing...' : step === 5 ? 'Verify and create account' : 'Verify and sign in'}
            </button>
            <button type="button" disabled={isLoading} onClick={() => runAuthAction(() =>
              step === 5 ? sendCode(email, 'signup') : sendCode(loginEmail, 'login'))}>
              Resend code
            </button>
            {step === 2 && (
              <button type="button" disabled={isLoading} onClick={() => {
                setEmail(loginEmail);
                setError('');
                setStep(4);
              }}>Create an account</button>
            )}
            <button type="button" disabled={isLoading} onClick={() => {
              setError('');
              setStep(step === 5 ? 4 : 1);
            }}>Change email address</button>
          </form>
        ) : (
          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' }}>
            
            {/* Name Row */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <input 
                type="text" 
                value={firstName} 
                onChange={(e) => setFirstName(e.target.value)} 
                placeholder="First Name *"
                required 
                style={{ flex: 1, padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
              />
              <input 
                type="text" 
                value={lastName} 
                onChange={(e) => setLastName(e.target.value)} 
                placeholder="Last Name"
                style={{ flex: 1, padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
              />
            </div>

            {/* Email */}
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="Email ID *"
              required 
              style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
            />

            {/* Password */}
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword ? 'text' : 'password'} 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Choose New Password *"
                required 
                style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
              />
              <div style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#6b7280' }} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </div>
            </div>

            {/* Confirm Password */}
            <div style={{ position: 'relative' }}>
              <input 
                type={showConfirmPassword ? 'text' : 'password'} 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)} 
                placeholder="Confirm Password *"
                required 
                style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
              />
              <div style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#6b7280' }} onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </div>
            </div>

            {/* Birthdate */}
            <div>
              <input 
                type="date" 
                aria-label="Birthdate"
                max={todayInStore()}
                value={birthdate} 
                onChange={(e) => setBirthdate(e.target.value)} 
                placeholder="Please enter your birthdate * (DD/MM/YYYY)"
                required 
                style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '12px', outline: 'none', fontSize: '14px', backgroundColor: 'rgba(255, 255, 255, 0.8)', color: birthdate ? '#000' : '#9ca3af' }}
              />
            </div>

            {/* Phone (Editable) */}
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #e5e7eb', borderRadius: '12px', backgroundColor: 'rgba(255, 255, 255, 0.8)', padding: '0 10px', overflow: 'hidden' }}>
              <span style={{ color: '#4b5563', fontWeight: '500', marginRight: '8px' }}>+91</span>
              <div style={{ width: '1px', height: '16px', backgroundColor: '#d1d5db', marginRight: '8px' }}></div>
              <input 
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter mobile number *"
                required
                style={{ flex: 1, padding: '10px 0', border: 'none', outline: 'none', fontSize: '14px', backgroundColor: 'transparent' }}
              />
            </div>


            <button 
              type="submit" 
              disabled={isLoading}
              style={{ 
                marginTop: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px', 
                background: 'var(--brand-action-gradient)',
                color: 'white', 
                border: 'none', 
                borderRadius: '12px', 
                cursor: isLoading ? 'not-allowed' : 'pointer', 
                fontWeight: '800',
                fontSize: '15px',
                letterSpacing: '0.5px',
                opacity: isLoading ? 0.7 : 1,
                boxShadow: '0 4px 14px rgba(255, 69, 0, 0.3)'
              }}
            >
              {isLoading ? 'Sending…' : 'Send verification code'}
            </button>
            
            <div style={{ textAlign: 'center', marginTop: '8px' }}>
              <span style={{ color: '#4b5563', fontSize: '14px' }}>Already a Customer? </span>
              <button 
                type="button"
                onClick={() => { setError(''); setStep(1); }}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '14px', textDecoration: 'underline', fontWeight: '600', padding: 0 }}
              >
                Login
              </button>
            </div>
          </form>
        )}

        {step === 1 && !usePassword && (
          <>
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <span style={{ color: '#4b5563', fontSize: '14px' }}>Don't have an account? </span>
              <button 
                type="button"
                onClick={() => { setEmail(loginEmail); setError(''); setStep(4); }}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '14px', textDecoration: 'underline', fontWeight: '600', padding: 0 }}
              >
                Sign up
              </button>
            </div>
          </>
        )}

        {/* Footer */}
        <p style={{ marginTop: '35px', fontSize: '12px', color: '#9ca3af', lineHeight: '1.6' }}>
          By continuing, you agree to our<br/>
          <a href="#" style={{ color: '#4b5563', textDecoration: 'none', fontWeight: '600', borderBottom: '1px solid #d1d5db' }}>Terms of Service</a> & <a href="#" style={{ color: '#4b5563', textDecoration: 'none', fontWeight: '600', borderBottom: '1px solid #d1d5db' }}>Privacy Policy</a>
        </p>

      </div>
    </div>
  );
};

export default Login;
