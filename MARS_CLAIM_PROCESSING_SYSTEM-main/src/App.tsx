/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import DashboardLayout from './components/layout/DashboardLayout';
import ClaimDashboard from './components/claims/ClaimDashboard';
import ClaimsList from './components/claims/ClaimsList';
import ClaimIntakeForm from './components/claims/ClaimIntakeForm';
import UserManagement from './components/admin/UserManagement';
import MemberManagement from './components/admin/MemberManagement';
import SettingsManager from './components/settings/SettingsManager';
import { Toaster, toast } from 'sonner';
import { api } from './lib/api';
import { LogIn, Loader2, Mail, Lock, ArrowRight, Chrome, Eye, EyeOff, Shield, FileText, Users } from 'lucide-react';

interface LocalUser {
  id: string;
  email: string;
  displayName?: string;
  role: string;
  avatar?: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [claimsView, setClaimsView] = useState<'list' | 'intake'>('list');
  const [prefillCallSheet, setPrefillCallSheet] = useState<{cs: string, id: string} | null>(null);
  const [user, setUser] = useState<LocalUser | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const currentUser = api.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      setUserRole(currentUser.role);
    }
    setLoading(false);
  }, []);

  const handleGoogleLogin = async () => {
    toast.error('Google login is not available in local mode. Please use email/password.');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsAuthLoading(true);
    try {
      const data = await api.login(email.trim(), password);
      setUser(data.user);
      setUserRole(data.user.role);
      toast.success('Signed in successfully');
    } catch (error: any) {
      console.error('Auth error:', error);
      setAuthError('Invalid email or password');
      toast.error('Failed to sign in');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    api.logout();
    setUser(null);
    setUserRole(null);
    setEmail('');
    setPassword('');
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-mars-navy">
        <Loader2 className="w-12 h-12 text-mars-accent animate-spin" />
        <p className="mt-4 text-mars-muted font-medium">Initializing MARS...</p>
      </div>
    );
  }

  if (!user) {
    const features = [
      { icon: Shield, title: 'Role-based access', desc: 'Administrators and claims officers see only what they need.' },
      { icon: FileText, title: 'Structured claims', desc: 'Call sheets, tariffs, and audit trails in one workflow.' },
      { icon: Users, title: 'Member verification', desc: 'Validate medical aid details before settlement.' },
    ];
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-mars-navy flex">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-mars-blob/35 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-mars-blob/25 blur-3xl" />

        <div className="hidden lg:flex flex-1 flex-col justify-between p-12 xl:p-16 relative z-10 max-w-2xl">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-white/45 mb-5">MARS Ambulance Services</p>
            <h1 className="text-4xl xl:text-6xl font-black text-white leading-[1.1] tracking-tight">
              MARS Claims
              <br />
              <span className="text-mars-accent">Processing</span>
            </h1>
            <p className="mt-6 max-w-lg text-base xl:text-lg text-mars-muted leading-relaxed">
              Secure claims intake, verification, and settlement for your organisation. Authorized access only.
            </p>
          </div>
          <div className="grid gap-4 max-w-xl">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 backdrop-blur-sm"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                  <Icon className="h-5 w-5 text-white" strokeWidth={1.75} />
                </div>
                <div>
                  <p className="font-bold text-white text-sm">{title}</p>
                  <p className="text-sm text-gray-400 mt-0.5 leading-snug">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10 relative z-10 min-h-screen lg:min-h-0">
          <div className="lg:hidden mb-8 text-center max-w-md">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">MARS Ambulance Services</p>
            <h1 className="text-2xl font-black text-white mt-3 tracking-tight">
              MARS Claims <span className="text-mars-accent">Processing</span>
            </h1>
          </div>
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl shadow-black/30 p-8 md:p-10 border border-gray-100">
            <div className="mb-8 text-center lg:text-left">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-mars-navy text-white text-2xl font-black mb-5 shadow-lg">
                M
              </div>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">Sign In</h2>
              <p className="text-sm text-gray-500 mt-1">Claims Processing System</p>
            </div>

            <form onSubmit={handleAuth} className="space-y-4 text-left">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    required
                    placeholder="name@organisation.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-mars-accent/30 focus:border-mars-accent outline-none transition-all text-gray-900 placeholder:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-600 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3.5 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-mars-accent/30 focus:border-mars-accent outline-none transition-all text-gray-900 placeholder:text-gray-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="text-xs text-red-600 font-medium bg-red-50 p-3 rounded-xl border border-red-100 leading-relaxed">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full py-3.5 px-6 bg-mars-accent text-white font-bold rounded-xl hover:bg-mars-accent-hover transition-all shadow-lg shadow-mars-accent/25 flex items-center justify-center gap-3 group mt-2 disabled:opacity-50"
              >
                {isAuthLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    Sign In
                  </>
                )}
                {!isAuthLoading && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
              </button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-gray-400 font-bold tracking-widest">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isAuthLoading}
              className="w-full py-3.5 px-6 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isAuthLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-mars-accent" />
              ) : (
                <>
                  <Chrome className="w-5 h-5 text-[#4285F4]" />
                  Sign in with Google
                </>
              )}
            </button>

            <p className="text-xs text-gray-500 text-center mt-8 leading-relaxed">
              New user? Please contact your administrator to register your account.
            </p>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest text-center mt-4">
              Authorized Organisational Access Only
            </p>
          </div>
        </div>
        <Toaster position="top-right" richColors />
      </div>
    );
  }

  return (
    <>
      <DashboardLayout 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'claims') setClaimsView('list');
        }} 
        user={user} 
        userRole={userRole}
        onLogout={handleLogout}
        onProcessNotification={(cs, id) => {
          setPrefillCallSheet({ cs, id });
          setClaimsView('intake');
          setActiveTab('claims');
        }}
      >
        {activeTab === 'dashboard' && <ClaimDashboard />}
        {activeTab === 'claims' && claimsView === 'list' && (
          <ClaimsList onManualIntake={() => setClaimsView('intake')} />
        )}
        {activeTab === 'claims' && claimsView === 'intake' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setClaimsView('list')}
              className="text-sm font-bold text-mars-accent hover:underline"
            >
              ← Back to claims list
            </button>
            <ClaimIntakeForm
              prefillCallSheet={prefillCallSheet?.cs}
              notificationId={prefillCallSheet?.id}
              onPrefillHandled={() => setPrefillCallSheet(null)}
            />
          </div>
        )}
        {activeTab === 'users' && userRole === 'admin' && <UserManagement />}
        {activeTab === 'members' && <MemberManagement />}
        {activeTab === 'settings' && (
          <SettingsManager 
            user={user} 
            onUpdateUser={(updatedUser) => {
              setUser(updatedUser);
              setUserRole(updatedUser.role);
            }} 
          />
        )}
      </DashboardLayout>
      <Toaster position="top-right" richColors />
    </>
  );
}
