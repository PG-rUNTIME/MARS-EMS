import React, { useState, useEffect } from 'react';
import { 
  User, 
  Shield, 
  Building2, 
  Calculator, 
  Link2, 
  History, 
  Stamp, 
  Save, 
  Plus, 
  Trash2, 
  Download, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle,
  Lock,
  Mail,
  MapPin,
  Phone,
  Globe,
  PenTool,
  Upload,
  Camera
} from 'lucide-react';
import SignatureCanvas from 'react-signature-canvas';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';

interface SettingsManagerProps {
  user: {
    id: string;
    email: string;
    displayName?: string;
    role: string;
    signature?: string;
    avatar?: string;
  };
  onUpdateUser: (user: any) => void;
}

export default function SettingsManager({ user, onUpdateUser }: SettingsManagerProps) {
  const [activeSection, setActiveSection] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Profile State
  const [profileData, setProfileData] = useState({
    displayName: user.displayName || '',
    password: '',
    confirmPassword: '',
    signature: user.signature || '',
    avatar: user.avatar || ''
  });

  const sigCanvas = React.useRef<SignatureCanvas>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  // Admin Settings State
  const [settings, setSettings] = useState<any>(null);
  const [tariffs, setTariffs] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const isAdmin = user.role === 'admin' || 
                  ['admin@mars.co.zw', 'cuthbertmuseng@gmail.com', 'cuthbert.musengi@reseller.liquidc2.com'].includes(user.email);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminData();
    }
  }, [isAdmin]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [settingsData, tariffsData, logsData] = await Promise.all([
        api.getSettings(),
        api.getTariffs(),
        api.getAuditLogs()
      ]);
      setSettings(settingsData);
      setTariffs(tariffsData);
      setAuditLogs(logsData);
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileData.password && profileData.password !== profileData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const updatedUser = await api.updateProfile({
        displayName: profileData.displayName,
        password: profileData.password || undefined,
        signature: profileData.signature,
        avatar: profileData.avatar
      });
      onUpdateUser(updatedUser);
      toast.success('Profile updated successfully');
      setProfileData(prev => ({ ...prev, password: '', confirmPassword: '' }));
      
      // Log action
      await api.logAction('Profile Update', { userId: user.id });
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSettings = async (key: string, value: any) => {
    setSaving(true);
    try {
      await api.updateSettings(key, value);
      setSettings((prev: any) => ({ ...prev, [key]: value }));
      toast.success('Settings saved');
      
      await api.logAction('Settings Update', { key });
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTariff = async (tariff: any) => {
    setSaving(true);
    try {
      await api.saveTariff(tariff);
      const updatedTariffs = await api.getTariffs();
      setTariffs(updatedTariffs);
      toast.success('Tariff saved');
      
      await api.logAction('Tariff Update', { code: tariff.code });
    } catch (error) {
      toast.error('Failed to save tariff');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTariff = async (code: string) => {
    if (!confirm('Are you sure you want to delete this tariff?')) return;
    
    setSaving(true);
    try {
      await api.deleteTariff(code);
      setTariffs(prev => prev.filter(t => t.code !== code));
      toast.success('Tariff deleted');
      
      await api.logAction('Tariff Delete', { code });
    } catch (error) {
      toast.error('Failed to delete tariff');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = () => {
    api.getClaims().then(claims => {
      if (claims.length === 0) {
        toast.error('No claims found to export');
        return;
      }

      // Define CSV headers
      const headers = [
        'Claim Number',
        'Call Sheet',
        'Incident ID',
        'Patient Name',
        'Medical Aid',
        'Suffix',
        'Treatment Date',
        'Diagnostic Codes',
        'Procedures',
        'Equipment',
        'Distance (km)',
        'Amount ($)',
        'Status',
        'Created At'
      ];

      // Convert claims to CSV rows
      const rows = claims.map(claim => [
        claim.claimNumber,
        claim.callSheetNumber,
        claim.incidentId,
        claim.patientName,
        claim.medicalAidNumber,
        claim.medicalAidSuffix,
        claim.treatmentDate,
        Array.isArray(claim.diagnosticCodes) ? claim.diagnosticCodes.join('; ') : claim.diagnosticCodes,
        Array.isArray(claim.procedures) ? claim.procedures.join('; ') : '',
        Array.isArray(claim.equipmentUsed) ? claim.equipmentUsed.join('; ') : '',
        claim.distanceKm,
        claim.totalAmount,
        claim.status,
        claim.createdAt
      ]);

      // Combine headers and rows
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => {
          const content = cell === null || cell === undefined ? '' : String(cell);
          // Escape quotes and wrap in quotes if contains comma
          return content.includes(',') ? `"${content.replace(/"/g, '""')}"` : content;
        }).join(','))
      ].join('\n');

      const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent);
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `mars_claims_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(downloadAnchorNode);
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      toast.success('Claims exported to CSV successfully');
    });
  };

  const sections = [
    { id: 'profile', label: 'My Profile', icon: User, adminOnly: false },
    { id: 'org', label: 'Organization', icon: Building2, adminOnly: true },
    { id: 'tariffs', label: 'Tariffs & Rates', icon: Calculator, adminOnly: true },
    { id: 'integrations', label: 'Integrations', icon: Link2, adminOnly: true },
    { id: 'stamp', label: 'Digital Stamp', icon: Stamp, adminOnly: true },
    { id: 'audit', label: 'Audit Logs', icon: History, adminOnly: true },
  ];

  const filteredSections = sections.filter(s => !s.adminOnly || isAdmin);

  return (
    <div className="max-w-6xl mx-auto flex gap-8">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 space-y-1">
        {filteredSections.map(section => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-bold",
              activeSection === section.id 
                ? "bg-[#0a1d37] text-white shadow-lg shadow-black/10" 
                : "text-gray-500 hover:bg-gray-100"
            )}
          >
            <section.icon className="w-4 h-4" />
            {section.label}
          </button>
        ))}
      </aside>

      {/* Content */}
      <main className="flex-1 bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#c4263a]" />
            <p className="mt-4 text-sm text-gray-500 font-medium">Loading settings...</p>
          </div>
        ) : (
          <div className="p-8">
            {activeSection === 'profile' && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-gray-900">My Profile</h3>
                  <p className="text-sm text-gray-500">Manage your personal information and security</p>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-6 max-w-md">
                  <div className="flex flex-col items-center gap-4 pb-6 border-b border-gray-100">
                    <div className="relative group">
                      <div className="w-24 h-24 rounded-full bg-gray-100 border-4 border-white shadow-md overflow-hidden flex items-center justify-center">
                        {profileData.avatar ? (
                          <img src={profileData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-12 h-12 text-gray-300" />
                        )}
                      </div>
                      <button 
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="absolute bottom-0 right-0 p-2 bg-[#c4263a] text-white rounded-full shadow-lg hover:scale-110 transition-all"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <input 
                        type="file"
                        ref={avatarInputRef}
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setProfileData(prev => ({ ...prev, avatar: reader.result as string }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-gray-900">Profile Picture</p>
                      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">JPG, PNG or GIF</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Email Address</label>
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-400">
                      <Mail className="w-4 h-4" />
                      <span className="text-sm font-medium">{user.email}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Display Name</label>
                    <input 
                      type="text"
                      value={profileData.displayName}
                      onChange={e => setProfileData(prev => ({ ...prev, displayName: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <h4 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-gray-400" />
                      Change Password
                    </h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">New Password</label>
                        <input 
                          type="password"
                          placeholder="Leave blank to keep current"
                          value={profileData.password}
                          onChange={e => setProfileData(prev => ({ ...prev, password: e.target.value }))}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Confirm New Password</label>
                        <input 
                          type="password"
                          value={profileData.confirmPassword}
                          onChange={e => setProfileData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={saving}
                    className="w-full py-4 bg-[#0a1d37] text-white font-bold rounded-xl hover:bg-black transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Profile Changes
                  </button>
                </form>

                <div className="pt-8 border-t border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Digital Signature</h3>
                  <p className="text-sm text-gray-500 mb-6">Save your signature to quickly sign claims</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Draw Signature</label>
                        <button 
                          onClick={() => sigCanvas.current?.clear()}
                          className="text-[10px] font-bold text-red-500 uppercase hover:underline"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 overflow-hidden h-40 relative group">
                        <SignatureCanvas 
                          ref={sigCanvas}
                          penColor="#0a1d37"
                          canvasProps={{ className: "w-full h-full cursor-crosshair" }}
                          onEnd={() => {
                            const dataUrl = sigCanvas.current?.toDataURL('image/png');
                            setProfileData(prev => ({ ...prev, signature: dataUrl || '' }));
                          }}
                        />
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-10 flex flex-col items-center gap-1">
                          <PenTool className="w-8 h-8" />
                          <p className="text-[10px] font-bold uppercase tracking-widest">Sign Here</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex-1 h-px bg-gray-100"></div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">OR</span>
                        <div className="flex-1 h-px bg-gray-100"></div>
                      </div>

                      <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-50 hover:border-[#c4263a]/30 transition-all flex items-center justify-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        Upload PNG Signature
                      </button>
                      <input 
                        type="file"
                        ref={fileInputRef}
                        accept="image/png"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setProfileData(prev => ({ ...prev, signature: reader.result as string }));
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>

                    <div className="space-y-4">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Current Signature Preview</label>
                      <div className="border-2 border-gray-100 rounded-2xl bg-white h-40 flex items-center justify-center p-4 relative">
                        {profileData.signature ? (
                          <img src={profileData.signature} alt="Signature Preview" className="max-w-full max-h-full object-contain" />
                        ) : (
                          <div className="text-center space-y-2">
                            <AlertTriangle className="w-8 h-8 text-gray-300 mx-auto" />
                            <p className="text-xs text-gray-400 font-medium">No signature saved</p>
                          </div>
                        )}
                        {profileData.signature && (
                          <div className="absolute top-3 right-3">
                            <CheckCircle2 className="w-5 h-5 text-green-500" />
                          </div>
                        )}
                      </div>
                      {profileData.signature && (
                        <p className="text-[10px] text-gray-400 text-center italic">This signature will be used automatically for your claims</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'org' && settings && (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-gray-900">Organization Profile</h3>
                    <p className="text-sm text-gray-500">Customize branding and contact information</p>
                  </div>
                  <div className="w-12 h-12 bg-[#c4263a]/10 rounded-xl flex items-center justify-center text-[#c4263a]">
                    <Building2 className="w-6 h-6" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Organization Name</label>
                      <input 
                        type="text"
                        value={settings.org_profile.name}
                        onChange={e => handleUpdateSettings('org_profile', { ...settings.org_profile, name: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Station / Branch</label>
                      <input 
                        type="text"
                        value={settings.org_profile.station}
                        onChange={e => handleUpdateSettings('org_profile', { ...settings.org_profile, station: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input 
                          type="text"
                          value={settings.org_profile.phone}
                          onChange={e => handleUpdateSettings('org_profile', { ...settings.org_profile, phone: e.target.value })}
                          className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Physical Address</label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-3 w-4 h-4 text-gray-400" />
                        <textarea 
                          rows={4}
                          value={settings.org_profile.address}
                          onChange={e => handleUpdateSettings('org_profile', { ...settings.org_profile, address: e.target.value })}
                          className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                    <Download className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-blue-900">System Data Export</p>
                    <p className="text-xs text-blue-700">Download all claims data in JSON format for external reporting</p>
                  </div>
                  <button 
                    onClick={handleExportData}
                    className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Export Claims
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'tariffs' && (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-gray-900">Tariffs & Rates</h3>
                    <p className="text-sm text-gray-500">Manage diagnostic codes and claim pricing</p>
                  </div>
                  <button 
                    onClick={() => {
                      const code = prompt('Enter Tariff Code (e.g. H37):');
                      if (code) handleSaveTariff({ code, description: 'New Tariff', baseRate: 0, perKmRate: 0 });
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#c4263a] text-white text-xs font-bold rounded-xl hover:bg-[#c4263a]/90 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Tariff
                  </button>
                </div>

                <div className="overflow-hidden border border-gray-100 rounded-2xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Code</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Description</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Base Rate</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Per KM</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {tariffs.map(tariff => (
                        <tr key={tariff.code} className="hover:bg-gray-50/50 transition-colors group">
                          <td className="px-6 py-4">
                            <span className="text-sm font-black text-gray-900">{tariff.code}</span>
                          </td>
                          <td className="px-6 py-4">
                            <input 
                              type="text"
                              value={tariff.description}
                              onChange={e => {
                                const newTariffs = tariffs.map(t => t.code === tariff.code ? { ...t, description: e.target.value } : t);
                                setTariffs(newTariffs);
                              }}
                              onBlur={() => handleSaveTariff(tariff)}
                              className="bg-transparent text-sm text-gray-600 focus:outline-none focus:text-gray-900 w-full"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-gray-400">$</span>
                              <input 
                                type="number"
                                value={tariff.baseRate}
                                onChange={e => {
                                  const newTariffs = tariffs.map(t => t.code === tariff.code ? { ...t, baseRate: parseFloat(e.target.value) } : t);
                                  setTariffs(newTariffs);
                                }}
                                onBlur={() => handleSaveTariff(tariff)}
                                className="bg-transparent text-sm font-bold text-gray-900 focus:outline-none w-16"
                              />
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-gray-400">$</span>
                              <input 
                                type="number"
                                value={tariff.perKmRate}
                                onChange={e => {
                                  const newTariffs = tariffs.map(t => t.code === tariff.code ? { ...t, perKmRate: parseFloat(e.target.value) } : t);
                                  setTariffs(newTariffs);
                                }}
                                onBlur={() => handleSaveTariff(tariff)}
                                className="bg-transparent text-sm font-bold text-gray-900 focus:outline-none w-16"
                              />
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              onClick={() => handleDeleteTariff(tariff.code)}
                              className="p-2 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeSection === 'integrations' && settings && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-gray-900">Integrations</h3>
                  <p className="text-sm text-gray-500">Manage external API keys and module endpoints</p>
                </div>

                <div className="space-y-6">
                  <div className="p-6 bg-gray-50 rounded-2xl border border-gray-200 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center text-green-600">
                        <Globe className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-gray-900">Health263 Central System</h4>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">API Key</label>
                      <input 
                        type="password"
                        value={settings.integration.health263_api_key}
                        onChange={e => handleUpdateSettings('integration', { ...settings.integration, health263_api_key: e.target.value })}
                        className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-gray-50 rounded-2xl border border-gray-200 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                        <Link2 className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-bold text-gray-900">Internal Module Endpoints</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Dispatch URL</label>
                        <input 
                          type="text"
                          value={settings.integration.dispatch_url}
                          onChange={e => handleUpdateSettings('integration', { ...settings.integration, dispatch_url: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Inventory URL</label>
                        <input 
                          type="text"
                          value={settings.integration.inventory_url}
                          onChange={e => handleUpdateSettings('integration', { ...settings.integration, inventory_url: e.target.value })}
                          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'stamp' && settings && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-gray-900">Digital Stamp</h3>
                  <p className="text-sm text-gray-500">Configure the appearance of the orchestration stamp</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Stamp Text</label>
                      <input 
                        type="text"
                        value={settings.stamp.text}
                        onChange={e => handleUpdateSettings('stamp', { ...settings.stamp, text: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Stamp Color</label>
                      <div className="flex gap-4">
                        <input 
                          type="color"
                          value={settings.stamp.color}
                          onChange={e => handleUpdateSettings('stamp', { ...settings.stamp, color: e.target.value })}
                          className="w-12 h-12 rounded-xl border border-gray-200 cursor-pointer"
                        />
                        <input 
                          type="text"
                          value={settings.stamp.color}
                          onChange={e => handleUpdateSettings('stamp', { ...settings.stamp, color: e.target.value })}
                          className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Live Preview</label>
                    <div className="aspect-video bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-center p-8">
                      <div 
                        className="border-4 px-6 py-3 rounded-2xl font-black text-3xl uppercase tracking-tighter transform -rotate-12"
                        style={{ borderColor: settings.stamp.color, color: settings.stamp.color }}
                      >
                        {settings.stamp.text}
                        <div className="text-[10px] mt-1 font-mono opacity-60">2024-03-20T12:00:00Z</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'audit' && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-black text-gray-900">Audit Logs</h3>
                  <p className="text-sm text-gray-500">Track all administrative actions across the system</p>
                </div>

                <div className="space-y-4">
                  {auditLogs.map(log => (
                    <div key={log.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between group hover:bg-white hover:shadow-md transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white rounded-xl border border-gray-100 flex items-center justify-center text-gray-400 group-hover:text-[#c4263a] transition-colors">
                          <History className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{log.action}</p>
                          <p className="text-xs text-gray-500">by {log.userName} ({log.userEmail})</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{new Date(log.timestamp).toLocaleDateString()}</p>
                        <p className="text-[10px] text-gray-400">{new Date(log.timestamp).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                  {auditLogs.length === 0 && (
                    <div className="py-20 text-center text-gray-400 italic">
                      No audit logs found.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
