import React, { useState, useMemo, useEffect } from 'react';
import { FileText, CheckCircle2, AlertCircle, Clock, ArrowUpRight, ArrowDownRight, Camera, Search, Calculator, Filter, Calendar, X, Edit2, Save, XCircle as XCircleIcon, Loader2, PenTool, Download, History, Check, RotateCcw } from 'lucide-react';
import { api } from '../../lib/api';
import { Claim, AuditLog } from '../../types';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';
import { generateClaimPDF } from '../../services/pdfService';

export default function ClaimDashboard() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Claim>>({});
  const [selectedHistoryClaim, setSelectedHistoryClaim] = useState<Claim | null>(null);
  const [claimToSave, setClaimToSave] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchClaims = async () => {
    try {
      const data = await api.getClaims();
      setClaims(data);
    } catch (error) {
      console.error('Error fetching claims:', error);
      toast.error('Failed to load claims');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClaims();
    // In a real app, we might use WebSockets or polling for real-time updates
    const interval = setInterval(fetchClaims, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const filteredClaims = useMemo(() => {
    const source = claims.length > 0 ? claims : [];
    return source.filter(claim => {
      const patient = claim.patientName || '';
      const claimNum = claim.claimNumber || '';
      const matchesSearch = patient.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           claimNum.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || claim.status === statusFilter;
      
      const claimDate = claim.treatmentDate ? new Date(claim.treatmentDate) : new Date();
      const matchesStartDate = !startDate || claimDate >= new Date(startDate);
      const matchesEndDate = !endDate || claimDate <= new Date(endDate);

      return matchesSearch && matchesStatus && matchesStartDate && matchesEndDate;
    });
  }, [claims, searchQuery, statusFilter, startDate, endDate]);

  const handleEdit = (claim: Claim) => {
    setEditingId(claim.id);
    setEditForm({ ...claim });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleSaveEdit = async (id: string) => {
    setIsSaving(true);
    try {
      const originalClaim = claims.find(c => c.id === id);
      if (!originalClaim) return;

      const changes: any[] = [];
      Object.keys(editForm).forEach(key => {
        const k = key as keyof Claim;
        if (editForm[k] !== originalClaim[k] && k !== 'history' && k !== 'updatedAt') {
          changes.push({
            field: k,
            oldValue: originalClaim[k] === undefined || originalClaim[k] === null ? 'N/A' : originalClaim[k],
            newValue: editForm[k]
          });
        }
      });

      if (changes.length === 0) {
        setEditingId(null);
        setClaimToSave(null);
        return;
      }

      const currentUser = api.getCurrentUser();
      const auditLog: AuditLog = {
        action: 'Claim Updated',
        timestamp: new Date().toISOString(),
        userId: currentUser?.id || 'admin',
        userEmail: currentUser?.email || 'admin@mars.com',
        userName: currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Admin',
        changes
      };

      await api.updateClaim(id, {
        ...editForm,
        history: [...(originalClaim.history || []), auditLog]
      });
      
      await fetchClaims();
      setEditingId(null);
      setEditForm({});
      setClaimToSave(null);
      toast.success('Claim updated successfully');
    } catch (error) {
      console.error('Error updating claim:', error);
      toast.error('Failed to update claim');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = (claim: Claim) => {
    try {
      console.log('Generating PDF for claim:', claim);
      generateClaimPDF(claim);
      toast.success('Claim PDF generated successfully');
    } catch (error) {
      console.error('PDF generation error details:', error);
      toast.error('Failed to generate PDF. Check console for details.');
    }
  };

  const stats = useMemo(() => {
    const pending = claims.filter((c) => c.status === 'Pending').length;
    const verified = claims.filter((c) => ['Verified', 'Settled'].includes(c.status)).length;
    const rejected = claims.filter((c) => c.status === 'Rejected').length;
    return [
      { label: 'Total Claims', value: String(claims.length), icon: FileText, color: 'blue', trend: '' },
      { label: 'Verified', value: String(verified), icon: CheckCircle2, color: 'green', trend: '' },
      { label: 'Rejected', value: String(rejected), icon: AlertCircle, color: 'red', trend: '' },
      { label: 'Pending', value: String(pending), icon: Clock, color: 'orange', trend: '' },
    ];
  }, [claims]);

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center",
                stat.color === 'blue' ? "bg-blue-50 text-blue-600" :
                stat.color === 'green' ? "bg-green-50 text-green-600" :
                stat.color === 'red' ? "bg-red-50 text-red-600" : "bg-orange-50 text-orange-600"
              )}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className={cn(
                "flex items-center text-xs font-bold px-2 py-1 rounded-lg",
                stat.trend && stat.trend.startsWith('+') ? "bg-green-50 text-green-600" :
                stat.trend && stat.trend.startsWith('-') ? "bg-red-50 text-red-600" : "hidden"
              )}>
                {stat.trend?.startsWith('+') ? <ArrowUpRight className="w-3 h-3 mr-1" /> : stat.trend ? <ArrowDownRight className="w-3 h-3 mr-1" /> : null}
                {stat.trend}
              </div>
            </div>
            <p className="text-sm font-medium text-gray-500">{stat.label}</p>
            <p className="text-2xl font-black text-gray-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Workflow Status */}
      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Process Orchestration</h3>
        <div className="flex items-center justify-between relative">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-100 -translate-y-1/2 z-0"></div>
          {[
            { label: 'Capture', status: 'completed', icon: Camera },
            { label: 'Verify', status: 'completed', icon: Search },
            { label: 'Calculate', status: 'completed', icon: Calculator },
            { label: 'Stamp & Sign', status: 'current', icon: PenTool },
            { label: 'Submit', status: 'upcoming', icon: CheckCircle2 },
          ].map((step, i) => (
            <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center border-4 border-white shadow-sm transition-all duration-500",
                step.status === 'completed' ? "bg-green-500 text-white" :
                step.status === 'current' ? "bg-[#c4263a] text-white animate-pulse" : "bg-gray-100 text-gray-400"
              )}>
                <step.icon className="w-5 h-5" />
              </div>
              <span className={cn(
                "text-xs font-bold uppercase tracking-wider",
                step.status === 'upcoming' ? "text-gray-400" : "text-gray-900"
              )}>{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by patient or claim number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#c4263a] focus:border-transparent outline-none transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
              <Filter className="w-4 h-4 text-gray-400" />
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Submitted">Submitted</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
              <Calendar className="w-4 h-4 text-gray-400" />
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
                />
                <span className="text-gray-300">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
                />
              </div>
              {(startDate || endDate) && (
                <button 
                  onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="ml-2 p-1 hover:bg-gray-200 rounded-full transition-colors"
                >
                  <X className="w-3 h-3 text-gray-500" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Claims Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Recent Claims</h3>
          <button className="text-sm font-bold text-[#c4263a] hover:underline">View All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Claim No.</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Patient</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Signature</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#c4263a]" />
                    <p className="mt-2 text-sm text-gray-500">Loading claims...</p>
                  </td>
                </tr>
              ) : filteredClaims.length > 0 ? (
                filteredClaims.map((claim) => (
                  <tr 
                    key={claim.id} 
                    className={cn(
                      "hover:bg-gray-50 transition-colors group border-l-4",
                      claim.status === 'Rejected' ? "border-l-red-500 bg-red-50/10" :
                      claim.status === 'Pending' ? "border-l-orange-500 bg-orange-50/10" :
                      "border-l-transparent"
                    )}
                  >
                    <td className="px-6 py-4">
                      {editingId === claim.id ? (
                        <input
                          type="text"
                          value={editForm.claimNumber || ''}
                          onChange={(e) => setEditForm({ ...editForm, claimNumber: e.target.value })}
                          className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none focus:ring-1 focus:ring-[#c4263a]"
                        />
                      ) : (
                        <span className="text-sm font-bold text-gray-900">{claim.claimNumber || claim.incidentId || '—'}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === claim.id ? (
                        <input
                          type="text"
                          value={editForm.patientName || ''}
                          onChange={(e) => setEditForm({ ...editForm, patientName: e.target.value })}
                          className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none focus:ring-1 focus:ring-[#c4263a]"
                        />
                      ) : (
                        <span className="text-sm text-gray-600">{claim.patientName}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === claim.id ? (
                        <input
                          type="number"
                          step="any"
                          value={editForm.totalAmount || 0}
                          onChange={(e) => setEditForm({ ...editForm, totalAmount: parseFloat(e.target.value) })}
                          className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none focus:ring-1 focus:ring-[#c4263a]"
                        />
                      ) : (
                        <span className="text-sm font-black text-gray-900">${claim.totalAmount?.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === claim.id ? (
                        <select
                          value={editForm.status || ''}
                          onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                          className="w-full px-2 py-1 text-sm border border-gray-200 rounded outline-none focus:ring-1 focus:ring-[#c4263a]"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Verified">Verified</option>
                          <option value="Rejected">Rejected</option>
                          <option value="Settled">Settled</option>
                          <option value="Reversed">Reversed</option>
                        </select>
                      ) : (
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm transition-all",
                          claim.status === 'Verified' ? "bg-green-100 text-green-700 border border-green-200" :
                          claim.status === 'Rejected' ? "bg-red-100 text-red-700 border border-red-200" :
                          claim.status === 'Pending' ? "bg-orange-100 text-orange-700 border border-orange-200" : 
                          claim.status === 'Settled' ? "bg-blue-100 text-blue-700 border border-blue-200" :
                          claim.status === 'Reversed' ? "bg-purple-100 text-purple-700 border border-purple-200" :
                          "bg-gray-100 text-gray-700 border border-gray-200"
                        )}>
                          {claim.status === 'Verified' && <CheckCircle2 className="w-3 h-3" />}
                          {claim.status === 'Rejected' && <AlertCircle className="w-3 h-3" />}
                          {claim.status === 'Pending' && <Clock className="w-3 h-3" />}
                          {claim.status === 'Settled' && <Check className="w-3 h-3" />}
                          {claim.status === 'Reversed' && <RotateCcw className="w-3 h-3" />}
                          {claim.status}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {claim.signature ? (
                        <div className="w-10 h-6 bg-gray-50 border border-gray-100 rounded p-0.5 group relative">
                          <img src={claim.signature} alt="Sig" className="w-full h-full object-contain" />
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50">
                            <div className="bg-[#0a1d37] text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-xl">
                              Digitally Signed & Stamped
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-[10px] text-gray-400 italic">No Sig</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">{claim.treatmentDate?.split('T')[0]}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleDownload(claim)}
                          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Download Claim PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setSelectedHistoryClaim(claim)}
                          className="p-1 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors"
                          title="View Audit Trail"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        {editingId === claim.id ? (
                          <>
                            <button 
                              onClick={() => setClaimToSave(claim.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                              title="Save Changes"
                            >
                              <Save className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={handleCancelEdit}
                              className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                              title="Cancel Edit"
                            >
                              <XCircleIcon className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <button 
                            onClick={() => handleEdit(claim)}
                            className="p-1 text-gray-400 hover:text-[#c4263a] hover:bg-gray-100 rounded transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Search className="w-8 h-8 opacity-20" />
                      <p className="font-medium italic">No claims found matching your criteria</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Modal */}
      {selectedHistoryClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Audit Trail</h3>
                <p className="text-xs text-gray-500 font-medium">History for Claim #{selectedHistoryClaim.claimNumber || selectedHistoryClaim.callSheetNumber}</p>
              </div>
              <button 
                onClick={() => setSelectedHistoryClaim(null)}
                className="p-2 hover:bg-gray-200 rounded-xl transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {selectedHistoryClaim.history && selectedHistoryClaim.history.length > 0 ? (
                <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                  {selectedHistoryClaim.history.map((log, idx) => (
                    <div key={idx} className="relative flex items-start gap-6 group">
                      <div className="absolute left-0 w-10 h-10 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center z-10 group-hover:border-[#c4263a] transition-colors">
                        <div className="w-2 h-2 bg-gray-400 rounded-full group-hover:bg-[#c4263a] transition-colors"></div>
                      </div>
                      <div className="flex-1 pt-1 ml-12">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-bold text-gray-900">{log.action}</h4>
                          <span className="text-[10px] font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">
                            {new Date(log.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500">
                              {log.userName[0]}
                            </div>
                            <span className="text-xs font-bold text-gray-700">{log.userName}</span>
                            <span className="text-[10px] text-gray-400 italic">({log.userEmail})</span>
                          </div>
                          
                          {log.changes && log.changes.length > 0 && (
                            <div className="space-y-2 mt-2 pt-2 border-t border-gray-200/50">
                              {log.changes.map((change, cIdx) => (
                                <div key={cIdx} className="text-[11px] grid grid-cols-3 gap-2">
                                  <span className="font-bold text-gray-500 uppercase tracking-wider">{change.field}:</span>
                                  <span className="text-red-500 line-through opacity-60 truncate">{String(change.oldValue)}</span>
                                  <span className="text-green-600 font-bold truncate">→ {String(change.newValue)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 space-y-3">
                  <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                    <History className="w-6 h-6 text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-400 italic">No history recorded for this claim</p>
                </div>
              )}
            </div>
            
            <div className="p-4 bg-gray-50 border-t border-gray-100 text-right">
              <button 
                onClick={() => setSelectedHistoryClaim(null)}
                className="px-6 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-black transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Confirmation Modal */}
      {claimToSave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Save className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-gray-900 tracking-tight mb-2">Save Changes?</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Are you sure you want to save the modifications to this claim? This action will be recorded in the audit trail.
              </p>
            </div>
            <div className="p-6 bg-gray-50 flex gap-3">
              <button
                onClick={() => setClaimToSave(null)}
                className="flex-1 py-3 px-4 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all"
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                onClick={() => handleSaveEdit(claimToSave)}
                disabled={isSaving}
                className="flex-1 py-3 px-4 bg-[#c4263a] text-white font-bold rounded-xl hover:bg-[#a01e2f] transition-all shadow-lg shadow-[#c4263a]/20 flex items-center justify-center gap-2"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
