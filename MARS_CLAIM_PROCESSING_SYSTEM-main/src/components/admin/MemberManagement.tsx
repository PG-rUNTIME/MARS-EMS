import React, { useState, useEffect, useMemo } from 'react';
import { Search, User, CreditCard, Calendar, CheckCircle2, XCircle, Loader2, Filter, Download, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { Member } from '../../types';
import { cn } from '../../lib/utils';

export default function MemberManagement() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchMembers = async () => {
    try {
      const data = await api.getMembers();
      setMembers(data);
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    const interval = setInterval(fetchMembers, 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
      const medAid = member.medicalAidNumber.toLowerCase();
      const matchesSearch = fullName.includes(searchQuery.toLowerCase()) || 
                           medAid.includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || member.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [members, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Processed Members</h2>
          <p className="text-sm text-gray-500 font-medium">History of claimants verified via Health263 central system</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl flex items-center gap-2">
            <ExternalLink className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Health263 Integrated</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or medical aid number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
            />
          </div>
          
          <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
            <Filter className="w-4 h-4 text-gray-400" />
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-[#c4263a]" />
            <p className="mt-4 text-gray-500 font-medium">Loading member history...</p>
          </div>
        ) : filteredMembers.length > 0 ? (
          filteredMembers.map((member) => (
            <div key={member.id} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-[#c4263a]/10 group-hover:text-[#c4263a] transition-colors">
                  <User className="w-6 h-6" />
                </div>
                <span className={cn(
                  "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                  member.status === 'Active' ? "bg-green-50 text-green-700 border-green-100" : "bg-red-50 text-red-700 border-red-100"
                )}>
                  {member.status}
                </span>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-bold text-gray-900 leading-tight">{member.firstName} {member.lastName}</h4>
                  <p className="text-xs text-gray-500 font-medium">{member.phone || 'No phone recorded'}</p>
                </div>

                <div className="pt-4 border-t border-gray-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-400">
                      <CreditCard className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Medical Aid</span>
                    </div>
                    <span className="text-sm font-bold text-gray-900">{member.medicalAidNumber} / {member.medicalAidSuffix}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Provider</span>
                    </div>
                    <span className="text-xs font-medium text-gray-700">{member.medicalAidName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">Last Processed</span>
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      {(member as any).lastClaimDate ? new Date((member as any).lastClaimDate).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-20 bg-white rounded-2xl border border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 opacity-20" />
            </div>
            <p className="font-medium italic">No processed members found</p>
            <p className="text-xs mt-1">Members appear here once their claims are processed via Health263.</p>
          </div>
        )}
      </div>
    </div>
  );
}
