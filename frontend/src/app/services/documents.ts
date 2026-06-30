import { apiDelete, apiGet, apiGetBlob, apiPostForm, apiPut } from './api';

export type DocumentType =
  | 'call_sheet'
  | 'patient_care_report'
  | 'transfer_form'
  | 'assessment_form'
  | 'claim_form'
  | 'roadside_assistance'
  | 'inventory_form'
  | 'incident_report'
  | 'staff_document'
  | 'other';

export type OcrStatus = 'pending' | 'processing' | 'done' | 'failed' | 'skipped';

export interface Document {
  id: string;
  title: string;
  documentType: DocumentType;
  fileName: string;
  mimeType: string;
  fileSize: number;
  incidentId?: string;
  patientName?: string;
  tags: string[];
  notes?: string;
  status: 'active' | 'archived';
  ocrText?: string;
  ocrStatus: OcrStatus;
  uploadedBy?: string;
  tenantId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentStats {
  total: number;
  byType: Record<string, number>;
  uploadedThisWeek: number;
  archived: number;
}

export interface UploadDocumentParams {
  file: File;
  title: string;
  documentType: DocumentType;
  incidentId?: string;
  patientName?: string;
  tags?: string[];
  notes?: string;
}

export interface DocumentFilters {
  type?: DocumentType;
  incidentId?: string;
  status?: 'active' | 'archived';
  search?: string;
  page?: number;
  limit?: number;
}

export async function getDocuments(filters: DocumentFilters = {}): Promise<Document[]> {
  const params = new URLSearchParams();
  if (filters.type) params.set('type', filters.type);
  if (filters.incidentId) params.set('incident_id', filters.incidentId);
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  const qs = params.toString();
  return apiGet<Document[]>(`/documents${qs ? `?${qs}` : ''}`);
}

export async function getDocumentStats(): Promise<DocumentStats> {
  return apiGet<DocumentStats>('/documents/stats');
}

export async function getDocument(id: string): Promise<Document> {
  return apiGet<Document>(`/documents/${id}`);
}

export async function uploadDocument(params: UploadDocumentParams): Promise<Document> {
  const form = new FormData();
  form.append('file', params.file);
  form.append('title', params.title);
  form.append('documentType', params.documentType);
  if (params.incidentId) form.append('incidentId', params.incidentId);
  if (params.patientName) form.append('patientName', params.patientName);
  if (params.tags?.length) form.append('tags', params.tags.join(','));
  if (params.notes) form.append('notes', params.notes);
  return apiPostForm<Document>('/documents/upload', form);
}

export async function downloadDocument(id: string): Promise<Blob> {
  return apiGetBlob(`/documents/${id}/download`);
}

export async function updateDocument(
  id: string,
  data: { title?: string; tags?: string[]; notes?: string; status?: 'active' | 'archived' }
): Promise<Document> {
  return apiPut<Document>(`/documents/${id}`, data);
}

export async function deleteDocument(id: string): Promise<void> {
  return apiDelete(`/documents/${id}`);
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  call_sheet: 'Call Sheet',
  patient_care_report: 'Patient Care Report',
  transfer_form: 'Transfer Form',
  assessment_form: 'Assessment Form',
  claim_form: 'Claim Form',
  roadside_assistance: 'Roadside Assistance',
  inventory_form: 'Inventory Form',
  incident_report: 'Incident Report',
  staff_document: 'Staff Document',
  other: 'Other',
};
