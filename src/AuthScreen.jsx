import React, { useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';
import { s } from './styles.js';
import PigeonLogo from './PigeonLogo.jsx';

export default function AuthScreen({ auth }) {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const [method, setMethod] = useState('phone');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [confirmObj, setConfirmObj] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    // Check if already opened as an installed phone app
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      setShowLogin(true);
    }
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleOneClickDownload = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setShowLogin(true);
      }
    } else {
      alert(
        "To install on your phone: Tap your browser menu (⋮ or Share) and tap 'Install App' or 'Add to Home Screen'."
      );
      setShowLogin(true);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    try {
      if (isSignUp) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (phone.length < 10)
      return alert('Enter phone with +91 (e.g. +919876543210)');
    setSending(true);
    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(
          auth,
          'recaptcha-container',
          { size: 'invisible' }
        );
      }
      const confirmation = await signInWithPhoneNumber(
        auth,
        phone.trim(),
        window.recaptchaVerifier
      );
      setConfirmObj(confirmation);
      alert('OTP Sent to ' + phone);
    } catch (err) {
      alert(err.message);
    }
    setSending(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || !confirmObj) return;
    try {
      await confirmObj.confirm(otp.trim());
    } catch (err) {
      alert('Invalid OTP: ' + err.message);
    }
  };

  // SCREEN A: 1-CLICK APP DOWNLOAD LANDING SCREEN (WHEN OPENED IN BROWSER)
  if (!showLogin && !isInstalled) {
    return (
      <div style={s.authBg}>
        <div style={{ ...s.authCard, textAlign: 'center' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <PigeonLogo size={96} />
          </div>
          <span style={s.badge}>OFFICIAL LOFT & TOURNAMENT APP</span>
          <h2 style={{ margin: '12px 0 6px', color: '#0f172a' }}>
            High-Flyer Loft Pro
          </h2>
          <p style={{ margin: '0 0 22px', color: '#64748b', fontSize: 14 }}>
            Download the app directly onto your phone for Breeding, 500+ Flying
            Logs & Live 60-Loft Tournaments.
          </p>
          <button
            type="button"
            onClick={handleOneClickDownload}
            style={{ ...s.greenBtn, width: '100%', fontSize: 16, padding: 14 }}
          >
            ⬇ Download & Install App
          </button>
          <p style={{ marginTop: 16, fontSize: 13 }}>
            <button
              type="button"
              onClick={() => setShowLogin(true)}
              style={s.linkBtn}
            >
              Already installed? Open Login
            </button>
          </p>
        </div>
      </div>
    );
  }

  // SCREEN B: PHONE OTP & EMAIL LOGIN (INSIDE THE INSTALLED APP)
  return (
    <div style={s.authBg}>
      <div style={s.authCard}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            marginBottom: 14,
          }}
        >
          <PigeonLogo size={76} />
          <span style={{ ...s.badge, marginTop: 10 }}>HIGH-FLYER LOFT PRO</span>
          <h2 style={{ margin: '8px 0 2px', color: '#0f172a' }}>
            Loft Owner & Admin Login
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setMethod('phone')}
            style={
              method === 'phone'
                ? { ...s.darkBtn, flex: 1, padding: 10 }
                : {
                    ...s.logoutBtn,
                    flex: 1,
                    color: '#0f172a',
                    borderColor: '#cbd5e1',
                  }
            }
          >
            Phone OTP
          </button>
          <button
            type="button"
            onClick={() => setMethod('email')}
            style={
              method === 'email'
                ? { ...s.darkBtn, flex: 1, padding: 10 }
                : {
                    ...s.logoutBtn,
                    flex: 1,
                    color: '#0f172a',
                    borderColor: '#cbd5e1',
                  }
            }
          >
            Email Login
          </button>
        </div>

        {method === 'phone' ? (
          !confirmObj ? (
            <form onSubmit={handleSendOtp} style={s.col}>
              <label style={s.label}>Phone Number (with +91)</label>
              <input
                type="tel"
                placeholder="+919876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                style={s.input}
              />
              <div id="recaptcha-container"></div>
              <button type="submit" disabled={sending} style={s.greenBtn}>
                {sending ? 'Sending OTP...' : 'Send OTP Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={s.col}>
              <label style={s.label}>Enter 6-Digit OTP sent to {phone}</label>
              <input
                type="text"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                style={s.input}
              />
              <button type="submit" style={s.greenBtn}>
                Verify & Login
              </button>
              <button
                type="button"
                onClick={() => setConfirmObj(null)}
                style={s.linkBtn}
              >
                Change Phone Number
              </button>
            </form>
          )
        ) : (
          <>
            <form onSubmit={handleEmailAuth} style={s.col}>
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={s.input}
              />
              <input
                type="password"
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={s.input}
              />
              <button type="submit" style={s.greenBtn}>
                {isSignUp ? 'Sign Up Free' : 'Sign In'}
              </button>
            </form>
            <p style={{ marginTop: 14, fontSize: 13, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                style={s.linkBtn}
              >
                {isSignUp
                  ? 'Already registered? Login'
                  : 'New loft? Sign Up with Email'}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
