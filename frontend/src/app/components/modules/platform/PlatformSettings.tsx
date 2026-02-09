import { 
  Settings, 
  Save, 
  RefreshCw,
  Shield,
  Bell,
  Mail,
  Database,
  Cloud,
  Lock,
  Key,
  Zap,
  Globe,
  Server,
  CheckCircle2,
  AlertCircle,
  Clock,
  Users,
  FileText,
  Download,
} from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Switch } from '@/app/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Badge } from '@/app/components/ui/badge';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Separator } from '@/app/components/ui/separator';

export function PlatformSettings() {
  const [isSaving, setIsSaving] = useState(false);
  
  // General Settings
  const [platformName, setPlatformName] = useState('MARS EMS Management Platform');
  const [platformUrl, setPlatformUrl] = useState('https://ems.mars.co.zw');
  const [supportEmail, setSupportEmail] = useState('support@mars.co.zw');
  const [maxTenantsPerPlan, setMaxTenantsPerPlan] = useState('100');
  
  // Security Settings
  const [enableMfa, setEnableMfa] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [passwordMinLength, setPasswordMinLength] = useState('8');
  const [enableIpWhitelist, setEnableIpWhitelist] = useState(false);
  const [allowedIps, setAllowedIps] = useState('');
  
  // Email Settings
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smtpHost, setSmtpHost] = useState('smtp.sendgrid.net');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUsername, setSmtpUsername] = useState('apikey');
  const [smtpFromEmail, setSmtpFromEmail] = useState('noreply@mars.co.zw');
  
  // Notification Settings
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [notifyOnNewTenant, setNotifyOnNewTenant] = useState(true);
  const [notifyOnPaymentFailure, setNotifyOnPaymentFailure] = useState(true);
  const [notifyOnSecurityAlert, setNotifyOnSecurityAlert] = useState(true);
  
  // Backup Settings
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(true);
  const [backupFrequency, setBackupFrequency] = useState('daily');
  const [backupRetention, setBackupRetention] = useState('30');
  const [backupLocation, setBackupLocation] = useState('s3://mars-ems-backups');
  
  // API Settings
  const [apiRateLimit, setApiRateLimit] = useState('1000');
  const [apiKeyRotation, setApiKeyRotation] = useState('90');
  const [enableApiLogging, setEnableApiLogging] = useState(true);
  
  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      console.log('Settings saved successfully');
    }, 1500);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Platform Settings</h1>
            <p className="text-gray-600 mt-1">Configure platform-wide settings and preferences</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reset to Defaults
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">System Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="font-semibold text-green-600">Operational</span>
                  </div>
                </div>
                <Server className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Last Backup</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span className="font-semibold text-blue-600">2 hours ago</span>
                  </div>
                </div>
                <Database className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Security Score</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Shield className="h-4 w-4 text-green-600" />
                    <span className="font-semibold text-green-600">98/100</span>
                  </div>
                </div>
                <Lock className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">API Health</p>
                  <div className="flex items-center gap-2 mt-1">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="font-semibold text-green-600">99.9% Uptime</span>
                  </div>
                </div>
                <Zap className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Settings Tabs */}
      <div className="flex-1 overflow-auto p-6">
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="general">
              <Globe className="h-4 w-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
            <TabsTrigger value="email">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="backup">
              <Database className="h-4 w-4 mr-2" />
              Backup & Recovery
            </TabsTrigger>
            <TabsTrigger value="api">
              <Key className="h-4 w-4 mr-2" />
              API
            </TabsTrigger>
          </TabsList>

          {/* General Tab */}
          <TabsContent value="general">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>General Configuration</CardTitle>
                  <CardDescription>
                    Basic platform information and settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="platformName">Platform Name</Label>
                      <Input
                        id="platformName"
                        value={platformName}
                        onChange={(e) => setPlatformName(e.target.value)}
                        placeholder="Enter platform name"
                      />
                      <p className="text-sm text-gray-500">
                        This name will appear in emails and throughout the platform
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="platformUrl">Platform URL</Label>
                      <Input
                        id="platformUrl"
                        value={platformUrl}
                        onChange={(e) => setPlatformUrl(e.target.value)}
                        placeholder="https://example.com"
                      />
                      <p className="text-sm text-gray-500">
                        The primary URL for accessing the platform
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="supportEmail">Support Email</Label>
                      <Input
                        id="supportEmail"
                        type="email"
                        value={supportEmail}
                        onChange={(e) => setSupportEmail(e.target.value)}
                        placeholder="support@example.com"
                      />
                      <p className="text-sm text-gray-500">
                        Email address for customer support inquiries
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maxTenants">Max Tenants per Plan</Label>
                      <Input
                        id="maxTenants"
                        type="number"
                        value={maxTenantsPerPlan}
                        onChange={(e) => setMaxTenantsPerPlan(e.target.value)}
                        placeholder="100"
                      />
                      <p className="text-sm text-gray-500">
                        Maximum number of tenant organizations allowed
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Platform Features</CardTitle>
                  <CardDescription>
                    Enable or disable platform-wide features
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Multi-Tenancy</Label>
                      <p className="text-sm text-gray-500">
                        Allow multiple organizations on the platform
                      </p>
                    </div>
                    <Switch checked={true} disabled />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>White-Labeling</Label>
                      <p className="text-sm text-gray-500">
                        Enable custom branding for tenants
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Tenant Relationships</Label>
                      <p className="text-sm text-gray-500">
                        Allow mutual-aid agreements between organizations
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Analytics & Reporting</Label>
                      <p className="text-sm text-gray-500">
                        Enable advanced analytics and reporting features
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Authentication & Access</CardTitle>
                  <CardDescription>
                    Configure security and authentication settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Multi-Factor Authentication (MFA)</Label>
                      <p className="text-sm text-gray-500">
                        Require MFA for all platform administrators
                      </p>
                    </div>
                    <Switch checked={enableMfa} onCheckedChange={setEnableMfa} />
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                    <Input
                      id="sessionTimeout"
                      type="number"
                      value={sessionTimeout}
                      onChange={(e) => setSessionTimeout(e.target.value)}
                      placeholder="30"
                    />
                    <p className="text-sm text-gray-500">
                      Automatically log out inactive users after this period
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="passwordMinLength">Minimum Password Length</Label>
                    <Input
                      id="passwordMinLength"
                      type="number"
                      value={passwordMinLength}
                      onChange={(e) => setPasswordMinLength(e.target.value)}
                      placeholder="8"
                    />
                    <p className="text-sm text-gray-500">
                      Minimum number of characters required for passwords
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>IP Whitelisting</CardTitle>
                  <CardDescription>
                    Restrict access to specific IP addresses
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable IP Whitelisting</Label>
                      <p className="text-sm text-gray-500">
                        Only allow access from approved IP addresses
                      </p>
                    </div>
                    <Switch checked={enableIpWhitelist} onCheckedChange={setEnableIpWhitelist} />
                  </div>

                  {enableIpWhitelist && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <Label htmlFor="allowedIps">Allowed IP Addresses</Label>
                        <Textarea
                          id="allowedIps"
                          value={allowedIps}
                          onChange={(e) => setAllowedIps(e.target.value)}
                          placeholder="Enter one IP address per line&#10;192.168.1.1&#10;10.0.0.0/24"
                          rows={5}
                        />
                        <p className="text-sm text-gray-500">
                          Enter one IP address or CIDR range per line
                        </p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Security Monitoring</CardTitle>
                  <CardDescription>
                    Monitor and log security events
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Login Attempt Monitoring</Label>
                      <p className="text-sm text-gray-500">
                        Track and alert on suspicious login attempts
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Data Access Auditing</Label>
                      <p className="text-sm text-gray-500">
                        Log all sensitive data access
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Anomaly Detection</Label>
                      <p className="text-sm text-gray-500">
                        Use AI to detect unusual patterns and potential threats
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Email Tab */}
          <TabsContent value="email">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>SMTP Configuration</CardTitle>
                  <CardDescription>
                    Configure email delivery settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="space-y-0.5">
                      <Label>Email Service Enabled</Label>
                      <p className="text-sm text-gray-500">
                        Enable or disable email functionality
                      </p>
                    </div>
                    <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
                  </div>

                  {emailEnabled && (
                    <>
                      <Separator />
                      
                      <div className="grid gap-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="smtpHost">SMTP Host</Label>
                            <Input
                              id="smtpHost"
                              value={smtpHost}
                              onChange={(e) => setSmtpHost(e.target.value)}
                              placeholder="smtp.example.com"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="smtpPort">SMTP Port</Label>
                            <Input
                              id="smtpPort"
                              value={smtpPort}
                              onChange={(e) => setSmtpPort(e.target.value)}
                              placeholder="587"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpUsername">SMTP Username</Label>
                          <Input
                            id="smtpUsername"
                            value={smtpUsername}
                            onChange={(e) => setSmtpUsername(e.target.value)}
                            placeholder="username"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpPassword">SMTP Password</Label>
                          <Input
                            id="smtpPassword"
                            type="password"
                            placeholder="••••••••"
                          />
                          <p className="text-sm text-gray-500">
                            Password is encrypted and stored securely
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="smtpFromEmail">From Email Address</Label>
                          <Input
                            id="smtpFromEmail"
                            type="email"
                            value={smtpFromEmail}
                            onChange={(e) => setSmtpFromEmail(e.target.value)}
                            placeholder="noreply@example.com"
                          />
                        </div>
                      </div>

                      <div className="pt-4">
                        <Button variant="outline">
                          <Mail className="h-4 w-4 mr-2" />
                          Send Test Email
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Email Templates</CardTitle>
                  <CardDescription>
                    Customize email templates for different events
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Welcome Email</p>
                        <p className="text-sm text-gray-500">Sent when a new tenant is created</p>
                      </div>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Edit Template
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Invoice Email</p>
                        <p className="text-sm text-gray-500">Sent when an invoice is generated</p>
                      </div>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Edit Template
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Password Reset</p>
                        <p className="text-sm text-gray-500">Sent when user requests password reset</p>
                      </div>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Edit Template
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">Security Alert</p>
                        <p className="text-sm text-gray-500">Sent when suspicious activity is detected</p>
                      </div>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Edit Template
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Channels</CardTitle>
                  <CardDescription>
                    Configure notification delivery methods
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Email Notifications</Label>
                      <p className="text-sm text-gray-500">
                        Send notifications via email
                      </p>
                    </div>
                    <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>SMS Notifications</Label>
                      <p className="text-sm text-gray-500">
                        Send critical alerts via SMS
                      </p>
                    </div>
                    <Switch checked={smsNotifications} onCheckedChange={setSmsNotifications} />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Push Notifications</Label>
                      <p className="text-sm text-gray-500">
                        Send real-time push notifications
                      </p>
                    </div>
                    <Switch checked={pushNotifications} onCheckedChange={setPushNotifications} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Platform Admin Notifications</CardTitle>
                  <CardDescription>
                    Choose which events trigger notifications
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>New Tenant Registration</Label>
                      <p className="text-sm text-gray-500">
                        Alert when a new organization signs up
                      </p>
                    </div>
                    <Switch checked={notifyOnNewTenant} onCheckedChange={setNotifyOnNewTenant} />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Payment Failures</Label>
                      <p className="text-sm text-gray-500">
                        Alert when a payment fails or subscription expires
                      </p>
                    </div>
                    <Switch checked={notifyOnPaymentFailure} onCheckedChange={setNotifyOnPaymentFailure} />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Security Alerts</Label>
                      <p className="text-sm text-gray-500">
                        Alert on suspicious activity or security threats
                      </p>
                    </div>
                    <Switch checked={notifyOnSecurityAlert} onCheckedChange={setNotifyOnSecurityAlert} />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>System Health Issues</Label>
                      <p className="text-sm text-gray-500">
                        Alert when system performance degrades
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Backup Status</Label>
                      <p className="text-sm text-gray-500">
                        Alert on backup success or failure
                      </p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Backup Tab */}
          <TabsContent value="backup">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Automated Backups</CardTitle>
                  <CardDescription>
                    Configure automatic backup settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable Automated Backups</Label>
                      <p className="text-sm text-gray-500">
                        Automatically backup platform data on a schedule
                      </p>
                    </div>
                    <Switch checked={autoBackupEnabled} onCheckedChange={setAutoBackupEnabled} />
                  </div>

                  {autoBackupEnabled && (
                    <>
                      <Separator />

                      <div className="space-y-2">
                        <Label htmlFor="backupFrequency">Backup Frequency</Label>
                        <Select value={backupFrequency} onValueChange={setBackupFrequency}>
                          <SelectTrigger id="backupFrequency">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="hourly">Hourly</SelectItem>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="backupRetention">Retention Period (days)</Label>
                        <Input
                          id="backupRetention"
                          type="number"
                          value={backupRetention}
                          onChange={(e) => setBackupRetention(e.target.value)}
                          placeholder="30"
                        />
                        <p className="text-sm text-gray-500">
                          How long to keep backup files before deletion
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="backupLocation">Backup Location</Label>
                        <Input
                          id="backupLocation"
                          value={backupLocation}
                          onChange={(e) => setBackupLocation(e.target.value)}
                          placeholder="s3://bucket-name"
                        />
                        <p className="text-sm text-gray-500">
                          Cloud storage location for backups (S3, Azure Blob, etc.)
                        </p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Backup History</CardTitle>
                  <CardDescription>
                    Recent backup operations
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { date: '2026-01-19 02:00 AM', size: '2.4 GB', status: 'success' },
                      { date: '2026-01-18 02:00 AM', size: '2.3 GB', status: 'success' },
                      { date: '2026-01-17 02:00 AM', size: '2.2 GB', status: 'success' },
                      { date: '2026-01-16 02:00 AM', size: '2.1 GB', status: 'success' },
                    ].map((backup, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          <div>
                            <p className="font-medium">{backup.date}</p>
                            <p className="text-sm text-gray-500">Size: {backup.size}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">
                            <Cloud className="h-4 w-4 mr-2" />
                            Restore
                          </Button>
                          <Button variant="outline" size="sm">
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Manual Backup</CardTitle>
                  <CardDescription>
                    Create an immediate backup of all platform data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button>
                    <Database className="h-4 w-4 mr-2" />
                    Create Backup Now
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* API Tab */}
          <TabsContent value="api">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>API Configuration</CardTitle>
                  <CardDescription>
                    Manage API access and rate limiting
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="apiRateLimit">Rate Limit (requests/hour)</Label>
                    <Input
                      id="apiRateLimit"
                      type="number"
                      value={apiRateLimit}
                      onChange={(e) => setApiRateLimit(e.target.value)}
                      placeholder="1000"
                    />
                    <p className="text-sm text-gray-500">
                      Maximum API requests per hour per tenant
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="apiKeyRotation">API Key Rotation (days)</Label>
                    <Input
                      id="apiKeyRotation"
                      type="number"
                      value={apiKeyRotation}
                      onChange={(e) => setApiKeyRotation(e.target.value)}
                      placeholder="90"
                    />
                    <p className="text-sm text-gray-500">
                      Automatically rotate API keys after this period
                    </p>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>API Request Logging</Label>
                      <p className="text-sm text-gray-500">
                        Log all API requests for debugging and analytics
                      </p>
                    </div>
                    <Switch checked={enableApiLogging} onCheckedChange={setEnableApiLogging} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>API Documentation</CardTitle>
                  <CardDescription>
                    Access and manage API documentation
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">REST API Documentation</p>
                      <p className="text-sm text-gray-500">Complete API reference and examples</p>
                    </div>
                    <Button variant="outline" size="sm">
                      <FileText className="h-4 w-4 mr-2" />
                      View Docs
                    </Button>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">Webhook Documentation</p>
                      <p className="text-sm text-gray-500">Configure webhooks for event notifications</p>
                    </div>
                    <Button variant="outline" size="sm">
                      <FileText className="h-4 w-4 mr-2" />
                      View Docs
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>API Usage Statistics</CardTitle>
                  <CardDescription>
                    Monitor API usage across all tenants
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600">Total Requests (24h)</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">45,234</p>
                      <p className="text-xs text-green-600 mt-1">+12% from yesterday</p>
                    </div>

                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600">Average Response Time</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">124ms</p>
                      <p className="text-xs text-green-600 mt-1">-8ms from yesterday</p>
                    </div>

                    <div className="p-4 border rounded-lg">
                      <p className="text-sm text-gray-600">Error Rate</p>
                      <p className="text-2xl font-bold text-gray-900 mt-1">0.12%</p>
                      <p className="text-xs text-green-600 mt-1">Within normal range</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}