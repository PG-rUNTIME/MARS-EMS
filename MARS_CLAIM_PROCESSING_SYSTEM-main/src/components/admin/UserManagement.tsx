import React, { useState, useEffect, useMemo } from 'react';
import { Users, UserPlus, Trash2, Search, Shield, Mail, Calendar, FileText, CheckCircle2, XCircle, Clock, BarChart3, ChevronRight, Loader2, Filter } from 'lucide-react';
import { api } from '../../lib/api';
import { Claim } from '../../types';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ClaimsOfficer {
  id: string;
  email: string;
  displayName?: string;
  role: string;
  createdAt?: string;
}

export default function UserManagement() {
  const [users, setUsers] = useState<ClaimsOfficer[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOfficer, setSelectedOfficer] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUserInfo, setNewUserInfo] = useState({ email: '', password: '', displayName: '', role: 'officer' });
  const [isCreating, setIsCreating] = useState(false);
  const [userToDelete, setUserToDelete] = useState<ClaimsOfficer | null>(null);

  const fetchData = async () => {
    try {
      const [usersData, claimsData] = await Promise.all([
        api.getUsers(),
        api.getClaims()
      ]);
      setUsers(usersData);
      setClaims(claimsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load management data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredUsers = users.filter(u => 
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const officerStats = useMemo(() => {
    const stats: Record<string, any> = {};
    
    // Initialize stats for all officers
    users.forEach(u => {
      stats[u.id] = {
        id: u.id,
        email: u.email,
        name: u.displayName || u.email.split('@')[0],
        total: 0,
        verified: 0,
        rejected: 0,
        pending: 0
      };
    });

    // Aggregate claims
    claims.forEach(c => {
      const officerId = c.claimsOfficerId;
      if (stats[officerId]) {
        stats[officerId].total++;
        if (c.status === 'Verified') stats[officerId].verified++;
        else if (c.status === 'Rejected') stats[officerId].rejected++;
        else if (c.status === 'Pending') stats[officerId].pending++;
      } else if (c.claimsOfficerName) {
        // Handle cases where officer might not be in the users list yet (e.g. deleted but claims remain)
        const name = c.claimsOfficerName;
        if (!stats[name]) {
          stats[name] = { id: name, email: c.claimsOfficerEmail || '', name: name, total: 0, verified: 0, rejected: 0, pending: 0 };
        }
        stats[name].total++;
        if (c.status === 'Verified') stats[name].verified++;
        else if (c.status === 'Rejected') stats[name].rejected++;
        else if (c.status === 'Pending') stats[name].pending++;
      }
    });

    return Object.values(stats);
  }, [users, claims]);

  const chartData = useMemo(() => {
    return officerStats.map(s => ({
      name: s.name,
      total: s.total,
      verified: s.verified,
      rejected: s.rejected,
      pending: s.pending
    }));
  }, [officerStats]);

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    
    try {
      await api.deleteUser(userToDelete.id);
      toast.success('User deleted successfully');
      setUserToDelete(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    }
  };

  const selectedOfficerClaims = useMemo(() => {
    if (!selectedOfficer) return [];
    return claims.filter(c => c.claimsOfficerId === selectedOfficer);
  }, [selectedOfficer, claims]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserInfo.email || !newUserInfo.password) {
      toast.error('Email and password are required');
      return;
    }

    setIsCreating(true);
    try {
      await api.createUser(newUserInfo);
      toast.success('User created successfully');
      setIsAddModalOpen(false);
      setNewUserInfo({ email: '', password: '', displayName: '', role: 'officer' });
      fetchData();
    } catch (error: any) {
      console.error('Error creating user:', error);
      toast.error(error.message || 'Failed to create user');
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#c4263a]" />
        <p className="mt-2 text-sm text-gray-500 font-medium">Loading User Management...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Officers</span>
          </div>
          <p className="text-2xl font-black text-gray-900">{users.filter(u => u.role !== 'admin').length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Verified</span>
          </div>
          <p className="text-2xl font-black text-gray-900">{claims.filter(c => c.status === 'Verified').length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600">
              <Clock className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Pending</span>
          </div>
          <p className="text-2xl font-black text-gray-900">{claims.filter(c => c.status === 'Pending').length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-600">
              <XCircle className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium text-gray-500">Total Rejected</span>
          </div>
          <p className="text-2xl font-black text-gray-900">{claims.filter(c => c.status === 'Rejected').length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* User List */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Claims Officers</h3>
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="p-2 bg-[#c4263a] text-white rounded-lg hover:bg-[#a01e2f] transition-colors"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search officers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-[#c4263a]/20"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-50 max-h-[500px] overflow-y-auto">
              {filteredUsers.map((u) => (
                <div
                  key={u.id}
                  onClick={() => setSelectedOfficer(u.id)}
                  className={cn(
                    "w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors group cursor-pointer",
                    selectedOfficer === u.id ? "bg-orange-50/50" : ""
                  )}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedOfficer(u.id);
                    }
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm",
                      u.role === 'admin' ? "bg-purple-100 text-purple-600" : "bg-gray-100 text-gray-600"
                    )}>
                      {u.email[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 truncate max-w-[120px]">
                        {u.displayName || u.email.split('@')[0]}
                      </p>
                      <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">{u.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {u.role !== 'admin' && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); setUserToDelete(u); }}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        title="Delete User"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <ChevronRight className={cn("w-4 h-4 transition-colors", selectedOfficer === u.id ? "text-[#c4263a]" : "text-gray-300")} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Performance Visualization & Officer Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Performance Chart */}
          <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Performance Overview</h3>
                <p className="text-xs text-gray-500 font-medium">Claims distribution per officer</p>
              </div>
              <BarChart3 className="w-6 h-6 text-gray-300" />
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#9ca3af' }} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#9ca3af' }} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f9fafb' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="verified" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} barSize={40} />
                  <Bar dataKey="pending" stackId="a" fill="#f97316" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="rejected" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-6">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#22c55e] rounded-full"></div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Verified</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#f97316] rounded-full"></div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Pending</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[#ef4444] rounded-full"></div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Rejected</span>
              </div>
            </div>
          </div>

          {/* Selected Officer Claims */}
          {selectedOfficer && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Claims by {users.find(u => u.id === selectedOfficer)?.displayName || users.find(u => u.id === selectedOfficer)?.email.split('@')[0]}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">{selectedOfficerClaims.length} total claims submitted</p>
                </div>
                <button 
                  onClick={() => setSelectedOfficer(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <XCircle className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-50/50">
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Call Sheet</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Patient</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {selectedOfficerClaims.length > 0 ? (
                      selectedOfficerClaims.map((claim) => (
                        <tr key={claim.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <span className="text-sm font-bold text-gray-900">{claim.callSheetNumber}</span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{claim.patientName}</td>
                          <td className="px-6 py-4 text-sm font-black text-gray-900">${claim.totalAmount?.toFixed(2)}</td>
                          <td className="px-6 py-4">
                            <span className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold",
                              claim.status === 'Verified' ? "bg-green-100 text-green-700" :
                              claim.status === 'Rejected' ? "bg-red-100 text-red-700" :
                              claim.status === 'Pending' ? "bg-orange-100 text-orange-700" : "bg-gray-100 text-gray-700"
                            )}>
                              {claim.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">{claim.createdAt.split('T')[0]}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-400 italic text-sm">
                          No claims found for this officer
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#c4263a] rounded-xl flex items-center justify-center text-white">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900 tracking-tight">Add New Officer</h3>
                  <p className="text-xs text-gray-500 font-medium">Create a new claims officer account</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 hover:bg-white rounded-lg transition-colors shadow-sm"
              >
                <XCircle className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <form onSubmit={handleAddUser} className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Full Name</label>
                  <div className="relative">
                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="John Doe"
                      value={newUserInfo.displayName}
                      onChange={(e) => setNewUserInfo({ ...newUserInfo, displayName: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="email"
                      required
                      placeholder="officer@organisation.com"
                      value={newUserInfo.email}
                      onChange={(e) => setNewUserInfo({ ...newUserInfo, email: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Initial Password</label>
                  <div className="relative">
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={newUserInfo.password}
                      onChange={(e) => setNewUserInfo({ ...newUserInfo, password: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">System Role</label>
                  <select
                    value={newUserInfo.role}
                    onChange={(e) => setNewUserInfo({ ...newUserInfo, role: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all appearance-none"
                  >
                    <option value="officer">Claims Officer</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-[2] py-3 px-4 bg-[#0a1d37] text-white font-bold rounded-xl hover:bg-black transition-all shadow-lg shadow-black/10 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isCreating ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5" />
                      Create Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-gray-900 tracking-tight mb-2">Delete User?</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Are you sure you want to delete <span className="font-bold text-gray-900">{userToDelete.displayName || userToDelete.email}</span>? 
                This will revoke their access to the system immediately.
              </p>
            </div>
            <div className="p-6 bg-gray-50 flex gap-3">
              <button
                onClick={() => setUserToDelete(null)}
                className="flex-1 py-3 px-4 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                className="flex-1 py-3 px-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-600/20"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
