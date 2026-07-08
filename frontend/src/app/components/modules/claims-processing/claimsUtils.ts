import type { Claim, ClaimStatus } from '@/app/services/claims';

export function formatClaimStatus(status: ClaimStatus | string): string {
  const labels: Record<string, string> = {
    draft: 'Draft',
    submitted: 'Submitted',
    pending: 'Pending',
    approved: 'Approved',
    paid: 'Paid',
    disputed: 'Disputed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  };
  return labels[status] || status;
}

export function formatProvider(provider: string): string {
  if (provider === 'health263') return 'Health 263';
  if (provider === 'ecosure') return 'Ecosure';
  if (provider === 'corporate') return 'Corporate';
  if (provider === 'self_pay') return 'Self-Pay';
  return provider;
}

export function claimStatusStyle(status: ClaimStatus | string): string {
  switch (status) {
    case 'approved':
    case 'paid':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'submitted':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'rejected':
    case 'disputed':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'cancelled':
      return 'bg-gray-100 text-gray-600 border-gray-200';
    case 'pending':
    case 'draft':
    default:
      return 'bg-orange-100 text-orange-700 border-orange-200';
  }
}

export function getClaimAmount(claim: Claim): number {
  return claim.amount ?? 0;
}

export function getClaimDate(claim: Claim): string {
  return (claim.updatedAt || claim.createdAt || claim.submittedDate || '').split('T')[0] || '—';
}
