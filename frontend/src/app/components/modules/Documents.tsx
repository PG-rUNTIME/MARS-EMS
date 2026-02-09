import { FolderOpen, FileText, Download, Search, Filter, Eye } from 'lucide-react';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { documents as initialDocuments, type Document } from '@/app/utils/mockData';

interface DocumentsProps {
  uploadedDocuments?: Document[];
}

export function Documents({ uploadedDocuments = [] }: DocumentsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  // Combine initial documents with uploaded documents
  const allDocuments = [...uploadedDocuments, ...initialDocuments];

  const filteredDocs = allDocuments.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Management</h1>
        <p className="text-gray-500 mt-1">Secure storage and management of EMS documents</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Documents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold">{allDocuments.length}</div>
              {uploadedDocuments.length > 0 && (
                <Badge className="bg-green-600 text-white">
                  +{uploadedDocuments.length} new
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Patient Care Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allDocuments.filter(d => d.type === 'patient_care_report').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Call Sheets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {allDocuments.filter(d => d.type === 'call_sheet').length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">This Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allDocuments.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search documents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-64">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="call_sheet">Call Sheets</SelectItem>
                <SelectItem value="patient_care_report">Patient Care Reports</SelectItem>
                <SelectItem value="transfer_form">Transfer Forms</SelectItem>
                <SelectItem value="claim_form">Claim Forms</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.map((doc) => (
          <Card key={doc.id} className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-start justify-between">
                <FileText className="h-8 w-8 text-red-600" />
                <Badge variant={doc.status === 'completed' ? 'default' : 'outline'}>
                  {doc.status}
                </Badge>
              </div>
              <CardTitle className="text-base mt-2">{doc.title}</CardTitle>
              <CardDescription className="capitalize">{doc.type.replace('_', ' ')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {doc.patientName && (
                  <p className="text-gray-600">Patient: {doc.patientName}</p>
                )}
                <p className="text-gray-500">Created: {new Date(doc.createdDate).toLocaleDateString()}</p>
                <p className="text-gray-500">By: {doc.createdBy}</p>
                <div className="flex gap-2 mt-3">
                  {doc.tags.map((tag, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">{tag}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" className="flex-1">View</Button>
                <Button size="sm" variant="outline">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}