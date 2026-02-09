import { useState } from 'react';
import { AlertCircle, Radio, Shield, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import type { UserRole } from '@/app/contexts/RoleContext';
import { defaultUsers } from '@/app/contexts/RoleContext';

interface LoginPageProps {
  onLogin: (role: UserRole) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Basic validation
    if (!email || !password) {
      setError('Please enter both email and password');
      setIsLoading(false);
      return;
    }

    // For demo purposes, accept any email/password
    // In production, this would validate against backend
    try {
      onLogin(selectedRole);
    } catch (err) {
      setError('Login failed. Please try again.');
      setIsLoading(false);
    }
  };

  const quickLogin = (role: UserRole) => {
    const user = defaultUsers[role];
    setEmail(user.email);
    setSelectedRole(role);
    setPassword('demo123');
  };

  const roleOptions = [
    { value: 'platform-admin' as UserRole, label: 'Platform Administrator', description: 'Multi-tenant platform management' },
    { value: 'admin' as UserRole, label: 'System Administrator', description: 'Full system access' },
    { value: 'inventory' as UserRole, label: 'Inventory Officer', description: 'Inventory management' },
    { value: 'claims' as UserRole, label: 'Claims Officer', description: 'Claims processing' },
    { value: 'claims-supervisor' as UserRole, label: 'Claims Supervisor', description: 'Claims oversight' },
    { value: 'dispatcher' as UserRole, label: 'Emergency Dispatcher', description: 'Dispatch operations' },
    { value: 'driver' as UserRole, label: 'Ambulance Driver', description: 'Field operations' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-12 flex-col justify-between text-white relative overflow-hidden">
        {/* Subtle Pattern Background */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
            backgroundSize: '32px 32px'
          }}></div>
        </div>

        {/* Red Accent Gradient */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-red-600 rounded-full filter blur-3xl opacity-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-600 rounded-full filter blur-3xl opacity-10"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-red-600 rounded-xl shadow-lg shadow-red-600/50">
              <Radio className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">MARS EMS</h1>
              <p className="text-slate-300 text-sm">Management Platform</p>
            </div>
          </div>

          <div className="space-y-6 max-w-md">
            <h2 className="text-4xl font-bold leading-tight">
              Enterprise Emergency Medical Services Platform
            </h2>
            <p className="text-lg text-slate-300">
              Comprehensive EMS digitization and operations management system for national ambulance and emergency response organizations.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-6">
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-4">
                <p className="text-3xl font-bold text-red-400">24/7</p>
                <p className="text-sm text-slate-300">Emergency Coverage</p>
              </div>
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-4">
                <p className="text-3xl font-bold text-blue-400">100%</p>
                <p className="text-sm text-slate-300">Uptime SLA</p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-sm text-slate-400 relative z-10">
          <p>&copy; 2026 MARS EMS. All rights reserved.</p>
          <p className="mt-1">Secure • Compliant • Mission-Critical</p>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="p-3 bg-red-600 rounded-xl">
              <Radio className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">MARS EMS</h1>
              <p className="text-sm text-gray-600">Management Platform</p>
            </div>
          </div>

          <Card className="shadow-xl border-0">
            <CardHeader className="space-y-1">
              <div className="flex items-center gap-2 text-red-600 mb-2">
                <Shield className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-wide">Secure Access</span>
              </div>
              <CardTitle className="text-2xl">Sign in to your account</CardTitle>
              <CardDescription>
                Enter your credentials to access the EMS platform
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                    <AlertCircle className="h-4 w-4" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your.email@mars.co.zw"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                      className="h-11 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">Role (Demo)</Label>
                  <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as UserRole)}>
                    <SelectTrigger id="role" className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roleOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div>
                            <p className="font-medium">{option.label}</p>
                            <p className="text-xs text-gray-500">{option.description}</p>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    In production, role is determined by your account
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-red-600 hover:bg-red-700"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Signing in...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </Button>

                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">Demo Quick Access</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => quickLogin('platform-admin')}
                    disabled={isLoading}
                  >
                    Platform Admin
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => quickLogin('admin')}
                    disabled={isLoading}
                  >
                    Admin
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => quickLogin('dispatcher')}
                    disabled={isLoading}
                  >
                    Dispatcher
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => quickLogin('driver')}
                    disabled={isLoading}
                  >
                    Driver
                  </Button>
                </div>

                <div className="pt-4 border-t">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-900 font-semibold mb-2">Demo Credentials</p>
                    <div className="space-y-1 text-xs text-blue-800">
                      <p>• Email: Any email format</p>
                      <p>• Password: Any password</p>
                      <p>• Select a role and click Sign In</p>
                      <p>• Or use Quick Access buttons</p>
                    </div>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="mt-6 text-center text-sm text-gray-600">
            <p>Need help? Contact <a href="mailto:support@mars.co.zw" className="text-red-600 hover:underline">support@mars.co.zw</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}