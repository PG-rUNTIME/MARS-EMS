import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  ScanLine,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Progress } from '@/app/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { DOCUMENT_TYPE_LABELS, uploadDocument, type Document, type DocumentType } from '@/app/services/documents';
import { API_BASE_URL } from '@/app/services/api';

interface UploadEntry {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  ocrText?: string;
}

export function Digitization() {
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploads, setUploads] = useState<UploadEntry[]>([]);
  const [recentDocs, setRecentDocs] = useState<Document[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<DocumentType>('patient_care_report');
  const [incidentId, setIncidentId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File must be under 10 MB');
      return;
    }
    setSelectedFile(file);
    setUploadError(null);
    if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleUpload = async () => {
    if (!selectedFile || !title) return;
    setUploading(true);
    setUploadError(null);

    const entryId = `UPLOAD-${Date.now()}`;
    const entry: UploadEntry = {
      id: entryId,
      name: selectedFile.name,
      progress: 0,
      status: 'uploading',
    };
    setUploads((prev) => [entry, ...prev]);

    // Simulate upload progress visually while the real request is in flight
    let fakeProgress = 0;
    const progressTimer = setInterval(() => {
      fakeProgress = Math.min(fakeProgress + 15, 85);
      setUploads((prev) =>
        prev.map((u) => (u.id === entryId ? { ...u, progress: fakeProgress } : u))
      );
    }, 200);

    try {
      setUploads((prev) =>
        prev.map((u) => (u.id === entryId ? { ...u, status: 'processing', progress: 90 } : u))
      );

      const doc = await uploadDocument({
        file: selectedFile,
        title,
        documentType: docType,
        incidentId: incidentId || undefined,
        patientName: patientName || undefined,
        tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : undefined,
        notes: notes || undefined,
      });

      clearInterval(progressTimer);
      setUploads((prev) =>
        prev.map((u) =>
          u.id === entryId
            ? { ...u, status: 'completed', progress: 100, ocrText: doc.ocrText }
            : u
        )
      );
      setRecentDocs((prev) => [doc, ...prev]);
      setTimeout(() => {
        setShowUploadDialog(false);
        resetForm();
      }, 1200);
    } catch (err: unknown) {
      clearInterval(progressTimer);
      setUploadError(err instanceof Error ? err.message : 'Upload failed — please try again');
      setUploads((prev) =>
        prev.map((u) => (u.id === entryId ? { ...u, status: 'error', progress: 0 } : u))
      );
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDocType('patient_care_report');
    setIncidentId('');
    setPatientName('');
    setTags('');
    setNotes('');
    setSelectedFile(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const activeCount = uploads.filter((u) => u.status === 'uploading' || u.status === 'processing').length;
  const completedToday = recentDocs.filter((d) => {
    return new Date(d.createdAt).toDateString() === new Date().toDateString();
  }).length;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Digitization</h1>
        <p className="text-gray-500 mt-1">Upload and digitize paper documents with automatic text extraction</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Uploaded Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedToday}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{activeCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Completed This Session</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{recentDocs.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Upload Drop Zone */}
      <Card>
        <CardHeader>
          <CardTitle>Upload & Digitize</CardTitle>
          <CardDescription>PDF documents are automatically scanned for text. Images are processed with OCR.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-red-400 transition-colors cursor-pointer"
            onClick={() => setShowUploadDialog(true)}
          >
            <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg font-medium mb-2">Drop files here or click to upload</p>
            <p className="text-sm text-gray-500 mb-4">PDF, JPG, PNG up to 10 MB</p>
            <Button className="bg-red-600 hover:bg-red-700">Select Files</Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Uploads */}
      {uploads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Queue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {uploads.map((u) => (
                <div key={u.id} className="flex items-start justify-between p-4 bg-gray-50 rounded-lg gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {u.status === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    ) : u.status === 'error' ? (
                      <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    ) : (
                      <ScanLine className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5 animate-pulse" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{u.name}</p>
                      {u.status !== 'completed' && u.status !== 'error' && (
                        <div className="flex items-center gap-2 mt-1">
                          <Progress value={u.progress} className="h-1.5 w-48" />
                          <span className="text-xs text-gray-500">{u.progress}%</span>
                        </div>
                      )}
                      {u.status === 'completed' && u.ocrText && (
                        <div className="mt-2 text-xs text-gray-500 bg-green-50 rounded p-2 max-h-16 overflow-hidden">
                          <Search className="h-3 w-3 inline mr-1 text-green-600" />
                          <span className="text-green-700 font-medium">Text extracted: </span>
                          {u.ocrText.slice(0, 120)}{u.ocrText.length > 120 ? '…' : ''}
                        </div>
                      )}
                      {u.status === 'completed' && !u.ocrText && (
                        <p className="text-xs text-gray-400 mt-1">No searchable text extracted</p>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant={u.status === 'completed' ? 'default' : u.status === 'error' ? 'destructive' : 'outline'}
                    className={u.status === 'completed' ? 'bg-green-600' : ''}
                  >
                    {u.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Documents */}
      {recentDocs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Uploaded This Session</CardTitle>
            <CardDescription>Documents are now available in the Documents module</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentDocs.slice(0, 8).map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 text-red-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{doc.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {DOCUMENT_TYPE_LABELS[doc.documentType as DocumentType]}
                        </Badge>
                        {doc.ocrStatus === 'done' && (
                          <span className="text-xs text-green-600 flex items-center gap-1">
                            <Search className="h-3 w-3" />Searchable
                          </span>
                        )}
                        {doc.patientName && (
                          <span className="text-xs text-gray-500">{doc.patientName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={(open) => { if (!open && !uploading) { setShowUploadDialog(false); resetForm(); } }}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>
              Digitize and upload a document. Text will be extracted automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* File Picker */}
            <div className="space-y-2">
              <Label>Select File *</Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="dig-file-input"
                />
                {selectedFile ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-5 w-5 text-red-600 flex-shrink-0" />
                      <span className="text-sm font-medium truncate">{selectedFile.name}</span>
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        ({(selectedFile.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <label htmlFor="dig-file-input" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Click to select file</p>
                    <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG — max 10 MB</p>
                  </label>
                )}
              </div>
              {uploadError && (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />{uploadError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dig-title">Document Title *</Label>
              <Input
                id="dig-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter document title"
              />
            </div>

            <div className="space-y-2">
              <Label>Document Type *</Label>
              <Select value={docType} onValueChange={(v) => setDocType(v as DocumentType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.entries(DOCUMENT_TYPE_LABELS) as [DocumentType, string][]).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dig-incident">Incident ID (optional)</Label>
              <Input
                id="dig-incident"
                value={incidentId}
                onChange={(e) => setIncidentId(e.target.value)}
                placeholder="e.g. INC001"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dig-patient">Patient Name (optional)</Label>
              <Input
                id="dig-patient"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dig-tags">Tags (optional)</Label>
              <Input
                id="dig-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Comma-separated: legacy, scanned, 2024"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dig-notes">Notes (optional)</Label>
              <Textarea
                id="dig-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes about this document"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" disabled={uploading} onClick={() => { setShowUploadDialog(false); resetForm(); }}>
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || !title || uploading}
              className="bg-red-600 hover:bg-red-700"
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Document
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
