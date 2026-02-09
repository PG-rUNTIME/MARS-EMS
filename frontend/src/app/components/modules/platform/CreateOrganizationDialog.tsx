import { useState } from 'react';
import { Building2, Globe, Mail, Phone, MapPin, User, Key, Palette } from 'lucide-react';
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

interface CreateOrganizationDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (orgData: any) => void;
}

export function CreateOrganizationDialog({ open, onClose, onCreate }: CreateOrganizationDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    country: '',
    timezone: '',
    language: 'en',
    primaryColor: '#DC2626',
    secondaryColor: '#991B1B',
    adminName: '',
    adminEmail: '',
    phone: '',
    address: '',
    plan: 'professional',
    maxUsers: 100,
    maxAmbulances: 30,
    storageLimit: 50,
    enabledModules: ['dispatch', 'inventory', 'claims'] as string[],
  });

  const handleSubmit = () => {
    onCreate(formData);
    // Reset form
    setFormData({
      name: '',
      country: '',
      timezone: '',
      language: 'en',
      primaryColor: '#DC2626',
      secondaryColor: '#991B1B',
      adminName: '',
      adminEmail: '',
      phone: '',
      address: '',
      plan: 'professional',
      maxUsers: 100,
      maxAmbulances: 30,
      storageLimit: 50,
      enabledModules: ['dispatch', 'inventory', 'claims'],
    });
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
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-blue-600" />
            Create New Organization
          </DialogTitle>
          <DialogDescription>
            Set up a new tenant organization with isolated data and configuration
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="admin">Admin</TabsTrigger>
            <TabsTrigger value="branding">Branding</TabsTrigger>
            <TabsTrigger value="plan">Plan & Limits</TabsTrigger>
          </TabsList>

          {/* Basic Information */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div>
              <Label htmlFor="name">Organization Name *</Label>
              <Input
                id="name"
                placeholder="e.g., MARS EMS Zimbabwe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="country">Country *</Label>
                <Select
                  value={formData.country}
                  onValueChange={(value) => setFormData({ ...formData, country: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Zimbabwe">Zimbabwe</SelectItem>
                    <SelectItem value="Kenya">Kenya</SelectItem>
                    <SelectItem value="South Africa">South Africa</SelectItem>
                    <SelectItem value="Nigeria">Nigeria</SelectItem>
                    <SelectItem value="Ghana">Ghana</SelectItem>
                    <SelectItem value="Tanzania">Tanzania</SelectItem>
                    <SelectItem value="Uganda">Uganda</SelectItem>
                    <SelectItem value="Rwanda">Rwanda</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="timezone">Timezone *</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(value) => setFormData({ ...formData, timezone: value })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Select timezone" />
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
                <Label htmlFor="language">Default Language *</Label>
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

              <div>
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+263 ..."
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                placeholder="Organization address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="mt-1.5"
              />
            </div>
          </TabsContent>

          {/* Admin Information */}
          <TabsContent value="admin" className="space-y-4 mt-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <User className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900">Organization Admin</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    This person will have full administrative access to the organization
                  </p>
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="adminName">Admin Full Name *</Label>
              <Input
                id="adminName"
                placeholder="e.g., Sarah Moyo"
                value={formData.adminName}
                onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="adminEmail">Admin Email *</Label>
              <Input
                id="adminEmail"
                type="email"
                placeholder="admin@organization.com"
                value={formData.adminEmail}
                onChange={(e) => setFormData({ ...formData, adminEmail: e.target.value })}
                className="mt-1.5"
              />
              <p className="text-xs text-gray-500 mt-1">
                A temporary password will be sent to this email
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <Key className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-yellow-900">Security Notice</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    The admin will be required to change their password on first login
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Branding */}
          <TabsContent value="branding" className="space-y-4 mt-4">
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-2">
                <Palette className="h-5 w-5 text-purple-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-purple-900">White-Label Branding</h4>
                  <p className="text-sm text-purple-700 mt-1">
                    Customize the organization's brand colors and appearance
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="primaryColor">Primary Color *</Label>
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
                    placeholder="#DC2626"
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="secondaryColor">Secondary Color *</Label>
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
                    placeholder="#991B1B"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div>
              <Label>Brand Preview</Label>
              <div className="mt-2 p-6 rounded-lg border border-gray-200 bg-white">
                <div
                  className="h-24 rounded-lg flex items-center justify-center text-white font-bold text-2xl"
                  style={{
                    background: `linear-gradient(135deg, ${formData.primaryColor}, ${formData.secondaryColor})`,
                  }}
                >
                  {formData.name || 'Organization Name'}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Plan & Limits */}
          <TabsContent value="plan" className="space-y-4 mt-4">
            <div>
              <Label htmlFor="plan">Subscription Plan *</Label>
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

            <div>
              <Label className="mb-3 block">Enabled Modules *</Label>
              <div className="space-y-2">
                {['dispatch', 'inventory', 'claims', 'digitization'].map((module) => (
                  <div key={module} className="flex items-center space-x-2">
                    <Checkbox
                      id={module}
                      checked={formData.enabledModules.includes(module)}
                      onCheckedChange={() => toggleModule(module)}
                    />
                    <label
                      htmlFor={module}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                    >
                      {module}
                    </label>
                  </div>
                ))}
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
            disabled={!formData.name || !formData.country || !formData.adminName || !formData.adminEmail}
          >
            Create Organization
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
