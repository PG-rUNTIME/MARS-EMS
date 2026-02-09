import { ScanLine, Upload, CheckCircle2, AlertCircle, FileText, X } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Progress } from '@/app/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import type { Document as DocumentType, DocumentType as DocType } from '@/app/utils/mockData';

interface DigitizationProps {
  onDocumentUploaded?: (document: DocumentType) => void;
}

interface UploadingFile {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'processing' | 'completed' | 'error';
}

export function Digitization({ onDocumentUploaded }: DigitizationProps) {
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [recentScans, setRecentScans] = useState<DocumentType[]>([]);
  
  // Form state
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentType, setDocumentType] = useState<DocType>('patient_care_report');
  const [incidentId, setIncidentId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Auto-populate title if empty
      if (!documentTitle) {
        setDocumentTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUpload = () => {
    if (!selectedFile || !documentTitle) return;

    // Create uploading file entry
    const uploadingFile: UploadingFile = {
      id: `UPLOAD-${Date.now()}`,
      name: selectedFile.name,
      progress: 0,
      status: 'uploading'
    };

    setUploadingFiles([uploadingFile, ...uploadingFiles]);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadingFiles(prev => 
        prev.map(f => {
          if (f.id === uploadingFile.id) {
            const newProgress = Math.min(f.progress + 20, 100);
            const newStatus = newProgress === 100 ? 'processing' : 'uploading';
            return { ...f, progress: newProgress, status: newStatus };
          }
          return f;
        })
      );
    }, 200);

    // Simulate processing complete after upload
    setTimeout(() => {
      clearInterval(progressInterval);
      
      setUploadingFiles(prev => 
        prev.map(f => 
          f.id === uploadingFile.id 
            ? { ...f, status: 'completed' }
            : f
        )
      );

      // Create document entry
      const newDocument: DocumentType = {
        id: `DOC${Date.now()}`,
        type: documentType,
        title: documentTitle,
        incidentId: incidentId || undefined,
        patientName: patientName || undefined,
        createdDate: new Date().toISOString(),
        createdBy: 'Current User',
        status: 'completed',
        tags: tags ? tags.split(',').map(t => t.trim()) : ['digitized'],
        fileUrl: URL.createObjectURL(selectedFile)
      };

      // Add to recent scans
      setRecentScans([newDocument, ...recentScans]);

      // Notify parent component
      if (onDocumentUploaded) {
        onDocumentUploaded(newDocument);
      }

      // Reset form and close dialog
      setTimeout(() => {
        setShowUploadDialog(false);
        resetForm();
      }, 1000);
    }, 1500);
  };

  const resetForm = () => {
    setDocumentTitle('');
    setDocumentType('patient_care_report');
    setIncidentId('');
    setPatientName('');
    setTags('');
    setNotes('');
    setSelectedFile(null);
  };

  const getStatusIcon = (status: UploadingFile['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      default:
        return <ScanLine className="h-5 w-5 text-blue-600" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Digitization</h1>
        <p className="text-gray-500 mt-1">Convert paper documents to digital format</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Scanned Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recentScans.filter(d => {
              const today = new Date().toDateString();
              return new Date(d.createdDate).toDateString() === today;
            }).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {uploadingFiles.filter(f => f.status === 'uploading' || f.status === 'processing').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{recentScans.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload & Scan</CardTitle>
          <CardDescription>Upload scanned documents or use OCR scanning</CardDescription>
        </CardHeader>
        <CardContent>
          <div 
            className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-red-400 transition-colors cursor-pointer"
            onClick={() => setShowUploadDialog(true)}
          >
            <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-lg font-medium mb-2">Drop files here or click to upload</p>
            <p className="text-sm text-gray-500 mb-4">PDF, JPG, PNG up to 10MB</p>
            <Button className="bg-red-600 hover:bg-red-700">Select Files</Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Uploads */}
      {uploadingFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Uploads</CardTitle>
            <CardDescription>Files currently being processed</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {uploadingFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3 flex-1">
                    {getStatusIcon(file.status)}
                    <div className="flex-1">
                      <p className="font-medium text-sm">{file.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Progress value={file.progress} className="w-48 h-1" />
                        <span className="text-xs text-gray-500">
                          {file.status === 'completed' ? 'Complete' : `${file.progress}%`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge variant={file.status === 'completed' ? 'default' : 'outline'}>
                    {file.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Scans */}
      {recentScans.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Scans</CardTitle>
            <CardDescription>Recently digitized documents - available in Documents module</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentScans.slice(0, 5).map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-red-600" />
                    <div>
                      <p className="font-medium text-sm">{doc.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{doc.type.replace('_', ' ')}</Badge>
                        {doc.patientName && (
                          <span className="text-xs text-gray-500">{doc.patientName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
            <DialogDescription>
              Digitize and upload a document with metadata
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* File Input */}
            <div className="space-y-2">
              <Label htmlFor="file">Select File</Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center">
                <input
                  id="file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {selectedFile ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-red-600" />
                      <span className="text-sm font-medium">{selectedFile.name}</span>
                    </div>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => setSelectedFile(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <label htmlFor="file" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-600">Click to select file</p>
                    <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG up to 10MB</p>
                  </label>
                )}
              </div>
            </div>

            {/* Document Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Document Title *</Label>
              <Input
                id="title"
                value={documentTitle}
                onChange={(e) => setDocumentTitle(e.target.value)}
                placeholder="Enter document title"
              />
            </div>

            {/* Document Type */}
            <div className="space-y-2">
              <Label htmlFor="type">Document Type *</Label>
              <Select value={documentType} onValueChange={(value: DocType) => setDocumentType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient_care_report">Patient Care Report</SelectItem>
                  <SelectItem value="call_sheet">Call Sheet</SelectItem>
                  <SelectItem value="transfer_form">Transfer Form</SelectItem>
                  <SelectItem value="claim_form">Claim Form</SelectItem>
                  <SelectItem value="inventory_form">Inventory Form</SelectItem>
                  <SelectItem value="incident_report">Incident Report</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Incident ID */}
            <div className="space-y-2">
              <Label htmlFor="incidentId">Incident ID (Optional)</Label>
              <Input
                id="incidentId"
                value={incidentId}
                onChange={(e) => setIncidentId(e.target.value)}
                placeholder="e.g., INC001"
              />
            </div>

            {/* Patient Name */}
            <div className="space-y-2">
              <Label htmlFor="patientName">Patient Name (Optional)</Label>
              <Input
                id="patientName"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name"
              />
            </div>

            {/* Tags */}
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (Optional)</Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Enter tags separated by commas"
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes about this document"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowUploadDialog(false);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpload}
              disabled={!selectedFile || !documentTitle}
              className="bg-red-600 hover:bg-red-700"
            >
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}