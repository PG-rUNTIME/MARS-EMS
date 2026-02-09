import { useState, useEffect } from 'react';
import { Settings, Palette, Users, Shield, Database, Zap } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Badge } from '@/app/components/ui/badge';

interface Organization {
  id: string;
  name: string;
  status: string;
  plan: string;
  country: string;
  timezone: string;
  language: string;
  primaryColor: string;
  secondaryColor: string;
  adminEmail: string;
  adminName: string;
  phone: string;
  address: string;
  maxUsers: number;
  maxAmbulances: number;
  storageLimit: number;
  enabledModules: string[];
}

interface ConfigureOrganizationDialogProps {
  open: boolean;
  onClose: () => void;
  organization: Organization;
  onUpdate: (orgData: Partial<Organization>) => void;
}

export function ConfigureOrganizationDialog({
  open,
  onClose,
  organization,
  onUpdate,
}: ConfigureOrganizationDialogProps) {
  const [formData, setFormData] = useState(organization);

  useEffect(() => {
    setFormData(organization);
  }, [organization]);

  const handleSubmit = () => {
    onUpdate(formData);
  };

  const toggleModule = (module: string) => {
    setFormData(prev => ({
      ...prev,
      enabledModules: prev.enabledModules.includes(module)
        ? prev.enabledModules.filter(m => m !== module)
        : [...prev.enabledModules, module],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-600" />
                Configure Organization
              </DialogTitle>
              <DialogDescription>
                {organization.name} ({organization.id})
              </DialogDescription>
            </div>
            <div className="flex gap-2">
              <Badge
                className={
                  organization.status === 'active'
                    ? 'bg-green-100 text-green-800'
                    : organization.status === 'trial'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-red-100 text-red-800'
                }
              >
                {organization.status}
              </Badge>
              <Badge className="bg-purple-100 text-purple-800">{organization.plan}</Badge>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="general" className="mt-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
            <TabsTrigger value="limits">Limits</TabsTrigger>
            <TabsTrigger value="modules">Modules</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general" className="space-y-4 mt-4">
            <div>
              <Label htmlFor="name">Organization Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="country">Country</Label>
                <Select
                  value={formData.country}
                  onValueChange={(value) => setFormData({ ...formData, country: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Zimbabwe">Zimbabwe</SelectItem>
                    <SelectItem value="Kenya">Kenya</SelectItem>
                    <SelectItem value="South Africa">South Africa</SelectItem>
                    <SelectItem value="Nigeria">Nigeria</SelectItem>
                    <SelectItem value="Ghana">Ghana</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Africa/Harare">Africa/Harare (CAT)</SelectItem>
                    <SelectItem value="Africa/Nairobi">Africa/Nairobi (EAT)</SelectItem>
                    <SelectItem value="Africa/Johannesburg">Africa/Johannesburg (SAST)</SelectItem>
                    <SelectItem value="Africa/Lagos">Africa/Lagos (WAT)</SelectItem>
                    <SelectItem value="Africa/Accra">Africa/Accra (GMT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="language">Language</Label>
                <Select
                  value={formData.language}
                  onValueChange={(value) => setFormData({ ...formData, language: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="sw">Swahili</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </TabsContent>

          {/* Branding */}
          <TabsContent value="branding" className="space-y-4 mt-4">
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <Palette className="h-5 w-5 text-purple-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-purple-900">Brand Customization</h4>
                  <p className="text-sm text-purple-700 mt-1">
                    These colors will be used throughout the organization's interface
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input
                    id="primaryColor"
                    type="color"
                    value={formData.primaryColor}
                    onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.primaryColor}
                    onChange={(e) => setFormData({ ...formData, primaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={formData.secondaryColor}
                    onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                    className="w-20 h-10"
                  />
                  <Input
                    type="text"
                    value={formData.secondaryColor}
                    onChange={(e) => setFormData({ ...formData, secondaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            {/* Brand Preview */}
            <div>
              <Label>Preview</Label>
              <div className="mt-2 p-6 rounded-lg border border-gray-200 bg-white">
                <div
                  className="h-24 rounded-lg flex items-center justify-center text-white font-bold text-2xl mb-4"
                  style={{
                    background: `linear-gradient(135deg, ${formData.primaryColor}, ${formData.secondaryColor})`,
                  }}
                >
                  {formData.name}
                </div>
                <div className="flex gap-2">
                  <Button
                    style={{ backgroundColor: formData.primaryColor }}
                    className="text-white"
                  >
                    Primary Button
                  </Button>
                  <Button
                    variant="outline"
                    style={{ borderColor: formData.primaryColor, color: formData.primaryColor }}
                  >
                    Outline Button
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Limits */}
          <TabsContent value="limits" className="space-y-4 mt-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <Database className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900">Resource Limits</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Configure usage limits based on the subscription plan
                  </p>
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="plan">Subscription Plan</Label>
              <Select
                value={formData.plan}
                onValueChange={(value) => {
                  const limits = {
                    starter: { maxUsers: 50, maxAmbulances: 20, storageLimit: 25 },
                    professional: { maxUsers: 100, maxAmbulances: 30, storageLimit: 50 },
                    enterprise: { maxUsers: 200, maxAmbulances: 75, storageLimit: 150 },
                  };
                  setFormData({
                    ...formData,
                    plan: value,
                    ...limits[value as keyof typeof limits],
                  });
                }}
              >
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="starter">Starter - $299/month</SelectItem>
                  <SelectItem value="professional">Professional - $599/month</SelectItem>
                  <SelectItem value="enterprise">Enterprise - $1,499/month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="maxUsers">Max Users</Label>
                <Input
                  id="maxUsers"
                  type="number"
                  value={formData.maxUsers}
                  onChange={(e) => setFormData({ ...formData, maxUsers: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="maxAmbulances">Max Ambulances</Label>
                <Input
                  id="maxAmbulances"
                  type="number"
                  value={formData.maxAmbulances}
                  onChange={(e) => setFormData({ ...formData, maxAmbulances: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="storageLimit">Storage Limit (GB)</Label>
                <Input
                  id="storageLimit"
                  type="number"
                  value={formData.storageLimit}
                  onChange={(e) => setFormData({ ...formData, storageLimit: parseInt(e.target.value) })}
                  className="mt-1.5"
                />
              </div>
            </div>
          </TabsContent>

          {/* Modules */}
          <TabsContent value="modules" className="space-y-4 mt-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <Zap className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-900">Feature Modules</h4>
                  <p className="text-sm text-green-700 mt-1">
                    Enable or disable specific features for this organization
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="dispatch"
                    checked={formData.enabledModules.includes('dispatch')}
                    onCheckedChange={() => toggleModule('dispatch')}
                  />
                  <div>
                    <label htmlFor="dispatch" className="font-medium">
                      Dispatch Management
                    </label>
                    <p className="text-sm text-gray-600">
                      Emergency dispatch, incident tracking, and unit assignment
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="inventory"
                    checked={formData.enabledModules.includes('inventory')}
                    onCheckedChange={() => toggleModule('inventory')}
                  />
                  <div>
                    <label htmlFor="inventory" className="font-medium">
                      Inventory Management
                    </label>
                    <p className="text-sm text-gray-600">
                      Medical supplies, equipment tracking, and stock management
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="claims"
                    checked={formData.enabledModules.includes('claims')}
                    onCheckedChange={() => toggleModule('claims')}
                  />
                  <div>
                    <label htmlFor="claims" className="font-medium">
                      Claims Processing
                    </label>
                    <p className="text-sm text-gray-600">
                      Insurance claims, medical aid verification, and billing
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="digitization"
                    checked={formData.enabledModules.includes('digitization')}
                    onCheckedChange={() => toggleModule('digitization')}
                  />
                  <div>
                    <label htmlFor="digitization" className="font-medium">
                      Document Digitization
                    </label>
                    <p className="text-sm text-gray-600">
                      Scan and digitize patient records and documents
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Security */}
          <TabsContent value="security" className="space-y-4 mt-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <Shield className="h-5 w-5 text-red-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-red-900">Security Settings</h4>
                  <p className="text-sm text-red-700 mt-1">
                    Configure security policies for this organization
                  </p>
                </div>
              </div>
            </div>

            <div>
              <Label>Organization Admin</Label>
              <div className="mt-2 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium">{formData.adminName}</p>
                    <p className="text-sm text-gray-600">{formData.adminEmail}</p>
                  </div>
                  <Button variant="outline" size="sm">
                    Reset Password
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-600">Require 2FA for all users</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium">Session Timeout</p>
                  <p className="text-sm text-gray-600">Auto-logout after inactivity</p>
                </div>
                <Checkbox defaultChecked />
              </div>

              <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium">Audit Logging</p>
                  <p className="text-sm text-gray-600">Track all user actions</p>
                </div>
                <Checkbox defaultChecked />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
