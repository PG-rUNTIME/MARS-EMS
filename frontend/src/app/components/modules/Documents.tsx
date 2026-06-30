import {
  Archive,
  Download,
  Eye,
  FileText,
  Filter,
  FolderOpen,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Skeleton } from '@/app/components/ui/skeleton';
import {
  DOCUMENT_TYPE_LABELS,
  downloadDocument,
  getDocumentStats,
  getDocuments,
  type Document,
  type DocumentStats,
  type DocumentType,
} from '@/app/services/documents';

type OcrBadgeProps = { status: string };
function OcrBadge({ status }: OcrBadgeProps) {
  if (status === 'done') return <Badge className="bg-green-100 text-green-800 border-green-200">Searchable</Badge>;
  if (status === 'processing') return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Processing</Badge>;
  if (status === 'failed') return <Badge variant="outline" className="text-gray-500">No text</Badge>;
  if (status === 'skipped') return <Badge variant="outline" className="text-gray-400">No text</Badge>;
  return <Badge variant="outline" className="text-gray-400">Pending</Badge>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Documents() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('active');
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getDocuments({
        type: typeFilter === 'all' ? undefined : typeFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchTerm || undefined,
      });
      setDocs(data);
    } catch {
      // keep previous state on error
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, searchTerm]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const s = await getDocumentStats();
      setStats(s);
    } catch {
      // ignore
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadDocuments();
    }, searchTerm ? 400 : 0); // debounce search
    return () => clearTimeout(timeout);
  }, [loadDocuments, searchTerm]);

  const handlePreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewLoading(true);
    setPreviewUrl(null);
    try {
      const blob = await downloadDocument(doc.id);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch {
      // leave previewUrl null — show error state
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async (doc: Document) => {
    setDownloadingId(doc.id);
    try {
      const blob = await downloadDocument(doc.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    } finally {
      setDownloadingId(null);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewDoc(null);
    setPreviewUrl(null);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Management</h1>
        <p className="text-gray-500 mt-1">Secure storage and management of EMS documents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Documents', value: statsLoading ? null : stats?.total ?? 0 },
          { label: 'Patient Care Reports', value: statsLoading ? null : stats?.byType?.patient_care_report ?? 0 },
          { label: 'This Week', value: statsLoading ? null : stats?.uploadedThisWeek ?? 0 },
          { label: 'Archived', value: statsLoading ? null : stats?.archived ?? 0 },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              {value === null ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <div className="text-2xl font-bold">{value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by title or document text..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
              <SelectTrigger className="w-52">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {(Object.entries(DOCUMENT_TYPE_LABELS) as [DocumentType, string][]).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documents Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-8 w-8 mb-2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-3 w-full mb-2" />
                <Skeleton className="h-3 w-2/3 mb-4" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : docs.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <FolderOpen className="h-12 w-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">No documents found</p>
            <p className="text-gray-400 text-sm mt-1">
              {searchTerm ? 'Try a different search term' : 'Upload documents via the Digitization module'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.map((doc) => (
            <Card key={doc.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <FileText className="h-8 w-8 text-red-600 flex-shrink-0" />
                  <div className="flex flex-col items-end gap-1">
                    <OcrBadge status={doc.ocrStatus} />
                    {doc.status === 'archived' && (
                      <Badge variant="outline" className="text-gray-400 text-xs">
                        <Archive className="h-3 w-3 mr-1" />Archived
                      </Badge>
                    )}
                  </div>
                </div>
                <CardTitle className="text-base mt-2 leading-tight">{doc.title}</CardTitle>
                <CardDescription>{DOCUMENT_TYPE_LABELS[doc.documentType as DocumentType] ?? doc.documentType}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5 text-sm">
                  {doc.patientName && (
                    <p className="text-gray-600">Patient: {doc.patientName}</p>
                  )}
                  {doc.incidentId && (
                    <p className="text-gray-500">Incident: {doc.incidentId}</p>
                  )}
                  <p className="text-gray-500">{new Date(doc.createdAt).toLocaleDateString()}</p>
                  {doc.uploadedBy && <p className="text-gray-400 text-xs">By: {doc.uploadedBy}</p>}
                  <p className="text-gray-400 text-xs">{formatBytes(doc.fileSize)}</p>
                  {doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {doc.tags.slice(0, 3).map((tag, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button
                    size="sm"
                    className="flex-1 bg-red-600 hover:bg-red-700"
                    onClick={() => handlePreview(doc)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={downloadingId === doc.id}
                    onClick={() => handleDownload(doc)}
                  >
                    {downloadingId === doc.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <Dialog open={!!previewDoc} onOpenChange={() => closePreview()}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-start justify-between pr-8">
              <div>
                <DialogTitle>{previewDoc?.title}</DialogTitle>
                <p className="text-sm text-gray-500 mt-1">
                  {previewDoc && DOCUMENT_TYPE_LABELS[previewDoc.documentType as DocumentType]}
                  {previewDoc?.ocrStatus === 'done' && (
                    <span className="ml-2 text-green-600 text-xs">· Full text search available</span>
                  )}
                </p>
              </div>
            </div>
          </DialogHeader>
          <div className="flex-1 overflow-hidden min-h-0">
            {previewLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                <span className="ml-2 text-gray-500">Loading document...</span>
              </div>
            ) : !previewUrl ? (
              <div className="flex items-center justify-center h-64 text-gray-500">
                <X className="h-6 w-6 mr-2 text-red-400" />
                Could not load document preview
              </div>
            ) : previewDoc?.mimeType === 'application/pdf' ? (
              <iframe
                src={previewUrl}
                className="w-full h-[65vh] rounded border"
                title={previewDoc?.title}
              />
            ) : (
              <div className="overflow-auto max-h-[65vh] flex justify-center">
                <img
                  src={previewUrl}
                  alt={previewDoc?.title}
                  className="max-w-full object-contain rounded"
                />
              </div>
            )}
          </div>
          {previewDoc && (
            <div className="pt-3 border-t flex justify-between items-center">
              <div className="text-sm text-gray-500">
                {previewDoc.patientName && <span>Patient: {previewDoc.patientName} · </span>}
                {formatBytes(previewDoc.fileSize)}
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={downloadingId === previewDoc.id}
                onClick={() => handleDownload(previewDoc)}
              >
                <Download className="h-4 w-4 mr-1" />
                Download
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
