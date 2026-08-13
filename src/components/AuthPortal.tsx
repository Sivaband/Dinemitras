/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useAppState } from '../state';
import { UserRole } from '../types';
import { supabase } from '../supabaseClient';
import {
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  MapPin,
  QrCode,
  ChevronRight,
  ChevronLeft,
  Check,
  AlertCircle,
  Sparkles,
  Shield,
  Briefcase,
  Layers,
  ArrowRight,
  Eye,
  EyeOff
} from 'lucide-react';

interface AuthPortalProps {
  initialRequestedRole?: 'superadmin' | 'admin' | 'staff';
}

export default function AuthPortal({ initialRequestedRole }: AuthPortalProps) {
  const {
    currentUser,
    login,
    signup,
    logout,
    verifyOnboardingEmail,
    onboardingSetupRestaurant,
    onboardingSetupBranch,
    sendPasswordResetEmail,
    updatePassword,
    restaurantAccess,
    clearRestaurantAccess
  } = useAppState();

  const getInitialMode = (): 'login' | 'signup' | 'forgot' | 'reset' => {
    const path = window.location.pathname;
    if (path === '/register') return 'signup';
    if (path === '/forgot-password') return 'forgot';
    if (path === '/reset-password') return 'reset';
    return 'login';
  };

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>(getInitialMode);
  
  // Forgot Password States
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  // Reset Password States
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [isSessionChecking, setIsSessionChecking] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(false);

  React.useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/register') setMode('signup');
      else if (path === '/forgot-password') setMode('forgot');
      else if (path === '/reset-password') setMode('reset');
      else if (path === '/' || path === '/login') setMode('login');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  React.useEffect(() => {
    // 1. Listen for PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setMode('reset');
        setLinkInvalid(false);
        setResetError('');
        window.history.pushState(null, '', '/reset-password');
        window.dispatchEvent(new Event('popstate'));
      }
    });

    // 2. Fallback check for session if on /reset-password route (handles refresh)
    const checkRecoverySession = async () => {
      if (window.location.pathname === '/reset-password') {
        setIsSessionChecking(true);
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) {
            setLinkInvalid(true);
          } else {
            setLinkInvalid(false);
          }
        } catch (err: any) {
          setLinkInvalid(true);
        } finally {
          setIsSessionChecking(false);
        }
      }
    };

    checkRecoverySession();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotLoading(true);
    const res = await sendPasswordResetEmail(forgotEmail);
    setForgotLoading(false);
    if (res.success) {
      setForgotSent(true);
    } else {
      setForgotError(res.error || 'If an account exists for this email address, we have sent a password reset link.');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    // Validation Rules
    if (newPassword.length < 8) {
      setResetError('Password must be at least 8 characters long.');
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      setResetError('Password must contain at least one uppercase letter.');
      return;
    }
    if (!/[a-z]/.test(newPassword)) {
      setResetError('Password must contain at least one lowercase letter.');
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      setResetError('Password must contain at least one number.');
      return;
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(newPassword)) {
      setResetError('Password must contain at least one special character.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    const res = await updatePassword(newPassword);
    if (res.success) {
      setResetSuccess(true);
      setTimeout(async () => {
        try {
          await supabase.auth.signOut();
        } catch (err) {
          console.error('Error signing out recovery session:', err);
        }
        logout();
        window.history.pushState(null, '', '/login');
        window.dispatchEvent(new Event('popstate'));
        // Reset states
        setNewPassword('');
        setConfirmPassword('');
        setResetSuccess(false);
        setResetLoading(false);
      }, 2000);
    } else {
      setResetLoading(false);
      setResetError(res.error || 'Failed to update password. Link might be expired.');
    }
  };

  // Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register Form States
  const [regOwnerName, setRegOwnerName] = useState('');
  const [regRestaurantName, setRegRestaurantName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regGst, setRegGst] = useState('');
  const [regError, setRegError] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Onboarding Form States
  const [onbCuisine, setOnbCuisine] = useState('Multi-cuisine');
  const [onbLogo, setOnbLogo] = useState('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=120&auto=format&fit=crop&q=60');
  const [onbDesc, setOnbDesc] = useState('Crafted recipes made with premium fresh ingredients.');
  
  const [onbBranchName, setOnbBranchName] = useState('');
  const [onbBranchAddress, setOnbBranchAddress] = useState('');
  const [onbBranchPhone, setOnbBranchPhone] = useState('+91 96*******84');

  const [onbTableCount, setOnbTableCount] = useState(8);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [onbError, setOnbError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = await login(loginEmail, loginPassword);
    if (!res.success) {
      setLoginError(res.error || 'Authentication failed');
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!regOwnerName || !regRestaurantName || !regEmail || !regPhone || !regPassword) {
      setRegError('Please fill in all required fields.');
      return;
    }
    const res = await signup({
      restaurantName: regRestaurantName,
      ownerName: regOwnerName,
      email: regEmail,
      phone: regPhone,
      password: regPassword,
      businessAddress: regAddress,
      gstNumber: regGst
    });
    if (!res.success) {
      setRegError(res.error || 'Registration failed');
    }
  };

  // Helper to pre-populate login form for easy demo testing
  const useCredentialPreset = (email: string, pass: string) => {
    setLoginEmail(email);
    setLoginPassword(pass);
    setMode('login');
  };

  // Render blocked screens for Pending, Rejected, and Suspended statuses
  if (restaurantAccess) {
    return (
      <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 md:p-12 font-sans">
        <div className="w-full max-w-xl bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
          
          {restaurantAccess.status === 'pending' ? (
            /* PENDING APPROVAL SCREEN */
            <div className="space-y-6 text-center">
              <div className="inline-flex bg-amber-500/10 p-4 rounded-full text-amber-400 animate-pulse mb-2">
                <span className="text-3xl">⏳</span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Awaiting Super Admin Approval</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Thank you for registering with DineMitras. Your brand application has been successfully received and is currently under review by our administration team.
              </p>
              
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-left max-w-md mx-auto space-y-2 text-xs font-mono text-slate-400">
                <div className="flex justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="text-slate-500">Request Number:</span>
                  <span className="text-white font-bold">REG-{restaurantAccess.updatedAt ? new Date(restaurantAccess.updatedAt).toISOString().slice(0,10).replace(/-/g,'') : '20260806'}-XXXXXX</span>
                </div>
                <div className="flex justify-between border-b border-slate-800/80 pb-1.5">
                  <span className="text-slate-500">Submission Date:</span>
                  <span className="text-slate-300">{restaurantAccess.updatedAt ? new Date(restaurantAccess.updatedAt).toLocaleDateString() : new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Estimated Review Time:</span>
                  <span className="text-amber-400 font-semibold">24 - 48 Hours</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <button
                  onClick={async () => {
                    window.location.reload();
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-5 py-2.5 rounded-xl cursor-pointer shadow-lg text-xs transition"
                >
                  Refresh Status
                </button>
                <button
                  onClick={() => {
                    clearRestaurantAccess();
                    window.history.pushState(null, '', '/login');
                    window.dispatchEvent(new Event('popstate'));
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold px-5 py-2.5 rounded-xl cursor-pointer text-xs transition"
                >
                  Return to Login
                </button>
              </div>
            </div>
          ) : restaurantAccess.status === 'rejected' ? (
            /* REJECTED SCREEN */
            <div className="space-y-6 text-center">
              <div className="inline-flex bg-rose-500/10 p-4 rounded-full text-rose-400 mb-2">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Registration Request Rejected</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Unfortunately, your brand registration request for DineMitras has been declined by the system administrators.
              </p>
              
              <div className="bg-rose-950/20 border border-rose-500/20 rounded-2xl p-4 text-left max-w-md mx-auto space-y-2 text-xs">
                <span className="font-bold text-rose-400 block mb-1">Reason for Rejection:</span>
                <p className="text-slate-300 leading-relaxed italic font-medium">
                  "{restaurantAccess.reason || 'No specific reason provided. Please contact platform support.'}"
                </p>
              </div>

              <div className="flex justify-center pt-4">
                <button
                  onClick={() => {
                    clearRestaurantAccess();
                    window.history.pushState(null, '', '/login');
                    window.dispatchEvent(new Event('popstate'));
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold px-5 py-2.5 rounded-xl cursor-pointer text-xs transition"
                >
                  Return to Login
                </button>
              </div>
            </div>
          ) : (
            /* SUSPENDED SCREEN */
            <div className="space-y-6 text-center">
              <div className="inline-flex bg-red-500/10 p-4 rounded-full text-red-500 mb-2">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Account Access Suspended</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Access to your restaurant tenant has been administratively suspended. All digital ordering channels and staff portals are temporarily offline.
              </p>
              
              <div className="bg-red-950/20 border border-red-500/20 rounded-2xl p-4 text-left max-w-md mx-auto space-y-2 text-xs">
                <span className="font-bold text-red-400 block mb-1">Suspension Notice:</span>
                <p className="text-slate-300 leading-relaxed italic font-medium">
                  "{restaurantAccess.reason || 'This account has been suspended for policy violations or billing outstanding issues. Contact support.'}"
                </p>
              </div>

              <div className="flex justify-center pt-4">
                <button
                  onClick={() => {
                    clearRestaurantAccess();
                    window.history.pushState(null, '', '/login');
                    window.dispatchEvent(new Event('popstate'));
                  }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-semibold px-5 py-2.5 rounded-xl cursor-pointer text-xs transition"
                >
                  Return to Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // If currentUser is logged in, but hasn't completed onboarding, show Onboarding steps
  if (currentUser && currentUser.onboardingStep < 5) {
    const step = currentUser.onboardingStep;
    return (
      <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 md:p-12 font-sans">
        <div className="w-full max-w-xl bg-slate-900/90 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          {/* Accent Glow */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Heading */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <span className="text-amber-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-1">
                Step {step} of 3 • Tenant Provisioning
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">Onboarding Brand Owner</h2>
            </div>
            <button
              onClick={logout}
              className="text-xs bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 px-3 py-1.5 rounded-lg border border-slate-700/60 cursor-pointer transition"
            >
              Log Out
            </button>
          </div>

          {/* Progress Indicators */}
          <div className="grid grid-cols-3 gap-2 mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex flex-col gap-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    s < step
                      ? 'bg-emerald-500'
                      : s === step
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-slate-800'
                  }`}
                />
                <span className="text-[9px] text-center font-mono uppercase font-semibold tracking-wider text-slate-500 hidden sm:inline">
                  {s === 1 ? 'Verify Email' : s === 2 ? 'Tenant Setup' : 'Add Branch & Finish'}
                </span>
              </div>
            ))}
          </div>

          {/* Step 1: Simulated Email Verification */}
          {step === 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 flex items-start gap-4">
                <div className="bg-amber-500/10 p-3 rounded-xl text-amber-400 shrink-0 mt-0.5">
                  <Mail className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1 text-sm">Verify your business email</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    We sent a mock validation email to <strong className="text-slate-200">{currentUser.email}</strong> to activate your multi-tenant sandbox profile.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-center">
                  <span className="text-[10px] text-slate-500 font-mono block uppercase tracking-wider mb-2">Simulated Outbox Preview</span>
                  <div className="text-xs text-slate-400 text-left border-t border-slate-800/80 pt-2 space-y-1">
                    <p><strong className="text-slate-300">From:</strong> auth@dinemitras.com</p>
                    <p><strong className="text-slate-300">To:</strong> {currentUser.email}</p>
                    <p><strong className="text-slate-300">Subject:</strong> Verify your restaurant account</p>
                    <p className="mt-3 text-slate-300 italic">"Welcome to Dinemitras! Click the button below to verify your email and unlock your brand dashboard."</p>
                  </div>
                </div>

                <button
                  onClick={verifyOnboardingEmail}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold py-3 px-4 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition-all duration-200"
                >
                  <span>Verify Email Address</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Restaurant Tenant Creation */}
          {step === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Now let's configure your central restaurant cloud tenant details. This establishes your default branding, cuisine, and taxation structure.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Restaurant Brand Name
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={regRestaurantName}
                      onChange={(e) => setRegRestaurantName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                      placeholder="e.g. Sizzling Charcoal"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                      Primary Cuisine
                    </label>
                    <input
                      type="text"
                      value={onbCuisine}
                      onChange={(e) => setOnbCuisine(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                      placeholder="e.g. BBQ & Steaks"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                      Brand Logo URL
                    </label>
                    <input
                      type="text"
                      value={onbLogo}
                      onChange={(e) => setOnbLogo(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Description / Slogan
                  </label>
                  <textarea
                    rows={2}
                    value={onbDesc}
                    onChange={(e) => setOnbDesc(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2 px-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                  />
                </div>

                {onbError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-xs text-center font-medium">
                    {onbError}
                  </div>
                )}

                <button
                  disabled={isSettingUp}
                  onClick={async () => {
                    setIsSettingUp(true);
                    setOnbError('');
                    try {
                      const res = await onboardingSetupRestaurant({
                        name: regRestaurantName,
                        cuisine: onbCuisine,
                        logo: onbLogo,
                        description: onbDesc
                      });
                      if (res && !res.success) {
                        setOnbError(res.error || 'Failed to setup restaurant tenant.');
                      }
                    } catch (err: any) {
                      setOnbError(err.message || 'An unexpected error occurred.');
                    } finally {
                      setIsSettingUp(false);
                    }
                  }}
                  className={`w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold py-3 px-4 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition-all duration-200 ${isSettingUp ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span>{isSettingUp ? 'Provisioning Tenant...' : 'Provision Restaurant Tenant'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Branch Creation */}
          {step === 3 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Dinemitras is natively multi-branch! Let's set up your first physical branch location where digital QR ordering will be active.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Branch Name
                  </label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={onbBranchName}
                      onChange={(e) => setOnbBranchName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                      placeholder="e.g. Downtown Bistro"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Street Address
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={onbBranchAddress}
                      onChange={(e) => setOnbBranchAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Branch Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={onbBranchPhone}
                      onChange={(e) => setOnbBranchPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    />
                  </div>
                </div>

                {onbError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-red-400 text-xs text-center font-medium">
                    {onbError}
                  </div>
                )}

                <button
                  disabled={isSettingUp}
                  onClick={async () => {
                    setIsSettingUp(true);
                    setOnbError('');
                    try {
                      const res = await onboardingSetupBranch(onbBranchName, onbBranchAddress, onbBranchPhone);
                      if (res && !res.success) {
                        setOnbError(res.error || 'Failed to register branch.');
                      }
                    } catch (err: any) {
                      setOnbError(err.message || 'An unexpected error occurred.');
                    } finally {
                      setIsSettingUp(false);
                    }
                  }}
                  className={`w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold py-3 px-4 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition-all duration-200 ${isSettingUp ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span>{isSettingUp ? 'Registering Outlet...' : 'Register Outlet & Branch'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans overflow-y-auto">
      {/* Left side: Premium Branding & Quick Preset Credentials */}
      <div className="w-full md:w-[42%] bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800/80 p-6 md:p-10 flex flex-col justify-between shrink-0 relative overflow-hidden">
        <div className="absolute top-1/2 -left-12 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-tr from-amber-500 to-rose-500 p-2 rounded-xl shadow-lg ring-1 ring-white/10">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-white text-base">Dinemitras QR SaaS</span>
              <p className="text-[10px] font-mono text-amber-400 uppercase tracking-widest font-semibold">Multi-Tenant Console</p>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white leading-tight">
              Instant Digital Dining Infrastructure
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Log in to access branch-specific digital menus, manage orders in real-time, generate secure QR codes, or simulate instant staff kitchen alerts.
            </p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800/60 space-y-4">
          <div className="bg-slate-950/40 border border-slate-800 p-4 rounded-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-500 font-bold block mb-1">
              Secure Cloud Access
            </span>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Use your registered credentials to log in. Multi-tenant partitioning ensures secure role-based isolation of your menus, reports, and staff terminals.
            </p>
          </div>
        </div>
      </div>

      {/* Right side: Login & Sign Up Forms */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 md:p-12">
        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-xl">
          {/* Tabs for Login / Register */}
          {mode !== 'forgot' && (
            <div className="flex border-b border-slate-800 mb-6">
              <button
                onClick={() => {
                  window.history.pushState(null, '', '/login');
                  window.dispatchEvent(new Event('popstate'));
                }}
                className={`flex-1 pb-3 text-sm font-semibold tracking-tight transition cursor-pointer relative ${
                  mode === 'login' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Login Portal</span>
                {mode === 'login' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
                )}
              </button>
              {/* <button
                onClick={() => {
                  window.history.pushState(null, '', '/register');
                  window.dispatchEvent(new Event('popstate'));
                }}
                className={`flex-1 pb-3 text-sm font-semibold tracking-tight transition cursor-pointer relative ${
                  mode === 'signup' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>Register Brand</span>
                {mode === 'signup' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
                )}
              </button> */}
            </div>
          )}

          {mode === 'forgot' ? (
            /* FORGOT PASSWORD FORM */
            <form onSubmit={handleForgot} className="space-y-4">
              <div className="text-center pb-2 border-b border-slate-800 mb-4">
                <h3 className="text-sm font-bold text-white">Reset Password</h3>
                <p className="text-xs text-slate-400 mt-1">Enter your registered email to receive recovery instructions.</p>
              </div>

              {forgotSent ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Instructions Sent!</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    If an account exists for <strong className="text-white">{forgotEmail}</strong>, we have sent a password reset link.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotSent(false);
                      setForgotEmail('');
                      window.history.pushState(null, '', '/login');
                      window.dispatchEvent(new Event('popstate'));
                    }}
                    className="text-amber-500 font-bold hover:underline block mt-2 text-left cursor-pointer bg-transparent border-none p-0"
                  >
                    Back to Login
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                      Registered Business Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition animate-none"
                        placeholder="name@business.com"
                        disabled={forgotLoading}
                      />
                    </div>
                  </div>

                  {forgotError && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl flex items-start gap-2 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                      <p className="font-medium leading-relaxed">{forgotError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className={`w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition duration-200 mt-2 text-xs flex items-center justify-center gap-2 ${forgotLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {forgotLoading ? (
                      <span className="h-4 w-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                    ) : null}
                    <span>{forgotLoading ? 'Sending...' : 'Send Reset Link'}</span>
                  </button>

                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        window.history.pushState(null, '', '/login');
                        window.dispatchEvent(new Event('popstate'));
                      }}
                      className="text-xs text-slate-400 hover:text-white font-semibold cursor-pointer bg-transparent border-none"
                    >
                      Back to <span className="text-amber-500 font-bold hover:underline">Login Portal</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          ) : mode === 'reset' ? (
            /* RESET PASSWORD FORM */
            <div className="space-y-4">
              <div className="text-center pb-2 border-b border-slate-800 mb-4">
                <h3 className="text-sm font-bold text-white">Set New Password</h3>
                <p className="text-xs text-slate-400 mt-1">Configure a new secure password for your brand account.</p>
              </div>

              {isSessionChecking ? (
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                  <div className="h-6 w-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-xs text-slate-400">Verifying your recovery link...</span>
                </div>
              ) : linkInvalid ? (
                <div className="space-y-4">
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl flex items-start gap-2.5 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="font-medium leading-relaxed">This password reset link is invalid, expired, or has already been used.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLinkInvalid(false);
                      setResetError('');
                      window.history.pushState(null, '', '/login');
                      window.dispatchEvent(new Event('popstate'));
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl cursor-pointer transition duration-200 mt-2 text-xs border border-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back to Login</span>
                  </button>
                </div>
              ) : resetSuccess ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Password Updated Successfully!</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Your password has been changed. Signing out of temporary recovery session and redirecting you to the login portal...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleResetSubmit} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-10 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                        placeholder="••••••••"
                        disabled={resetLoading}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer bg-transparent border-none"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                        placeholder="••••••••"
                        disabled={resetLoading}
                      />
                    </div>
                  </div>

                  {/* Password Strength Indicator */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5 text-[10px]">
                    <span className="font-mono text-slate-500 uppercase tracking-wider block mb-1 font-bold">Password Requirements:</span>
                    <div className="flex items-center gap-1.5">
                      <Check className={`w-3.5 h-3.5 ${newPassword.length >= 8 ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span className={newPassword.length >= 8 ? 'text-emerald-400/80' : 'text-slate-400'}>Minimum 8 characters</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className={`w-3.5 h-3.5 ${(/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span className={(/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) ? 'text-emerald-400/80' : 'text-slate-400'}>Mixed case letters (A-Z, a-z)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className={`w-3.5 h-3.5 ${/[0-9]/.test(newPassword) ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span className={/[0-9]/.test(newPassword) ? 'text-emerald-400/80' : 'text-slate-400'}>At least one number</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className={`w-3.5 h-3.5 ${/[!@#$%^&*(),.?":{}|<>]/.test(newPassword) ? 'text-emerald-400' : 'text-slate-600'}`} />
                      <span className={/[!@#$%^&*(),.?":{}|<>]/.test(newPassword) ? 'text-emerald-400/80' : 'text-slate-400'}>Special character (!@#$%^&*)</span>
                    </div>
                  </div>

                  {resetError && (
                    <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl flex items-start gap-2 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="font-medium leading-relaxed">{resetError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={resetLoading}
                    className={`w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition duration-200 mt-2 text-xs flex items-center justify-center gap-2 ${resetLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {resetLoading ? (
                      <span className="h-4 w-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                    ) : null}
                    <span>{resetLoading ? 'Updating Password...' : 'Update Password'}</span>
                  </button>

                  <div className="pt-1 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        window.history.pushState(null, '', '/login');
                        window.dispatchEvent(new Event('popstate'));
                      }}
                      className="text-xs text-slate-400 hover:text-white font-semibold cursor-pointer bg-transparent border-none flex items-center justify-center gap-1 mx-auto"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back to Login</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : mode === 'login' ? (
            /* LOGIN FORM */
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                  Business Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="name@business.com"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-semibold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      window.history.pushState(null, '', '/forgot-password');
                      window.dispatchEvent(new Event('popstate'));
                    }}
                    className="text-[10px] text-amber-500 hover:underline font-bold cursor-pointer bg-transparent border-none p-0"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-10 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl flex items-start gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="font-medium leading-relaxed">{loginError}</p>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition duration-200 mt-2 text-xs"
              >
                Login
              </button>

              <div className="border-t border-slate-800/80 pt-4 mt-4 text-center space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    window.history.pushState(null, '', '/register');
                    window.dispatchEvent(new Event('popstate'));
                  }}
                  className="text-xs text-slate-400 hover:text-white font-semibold flex items-center justify-center gap-1.5 mx-auto cursor-pointer bg-transparent border-none"
                >
                  <span>New owner?</span>
                  <span className="text-amber-500 font-bold hover:underline">Create Restaurant Account</span>
                </button>

                {/* <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      window.history.pushState(null, '', '/customer');
                      window.dispatchEvent(new Event('popstate'));
                    }}
                    className="text-[11px] text-amber-500/80 hover:text-amber-400 font-bold bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/10 hover:border-amber-500/20 px-3 py-1.5 rounded-lg cursor-pointer transition-all duration-200"
                  >
                    Go to Guest Ordering App
                  </button>
                </div> */}
              </div>
            </form>
          ) : (
            /* SIGN UP / REGISTER FORM */
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                  Owner Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={regOwnerName}
                    onChange={(e) => setRegOwnerName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="Your Name"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                  Restaurant Brand Name *
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={regRestaurantName}
                    onChange={(e) => setRegRestaurantName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="e.g. Spice & Coal"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Owner Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-3 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="owner@brand.com"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Phone *
                  </label>
                  <input
                    type="text"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-3 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="+91 **********"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type={showRegPassword ? "text" : "password"}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 pl-10 pr-10 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    Business Address
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-3 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="Address, City"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5 font-semibold">
                    GST/Tax ID
                  </label>
                  <input
                    type="text"
                    value={regGst}
                    onChange={(e) => setRegGst(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl py-2.5 px-3 text-xs font-medium text-white placeholder-slate-600 focus:outline-none transition"
                    placeholder="GSTIN1234"
                  />
                </div>
              </div>

              {regError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl flex items-start gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="font-medium leading-relaxed">{regError}</p>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-bold py-3 rounded-xl cursor-pointer shadow-lg shadow-amber-500/10 transition duration-200 mt-2"
              >
                Register & Setup Sandbox Tenant
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
