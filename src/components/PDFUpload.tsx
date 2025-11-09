import { useState } from 'react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface PDFUploadProps {
  assignmentId: string;
  type: 'question' | 'solution';
  onUploadComplete: (url: string, filename: string) => void;
  maxSizeMB?: number;
  existingFileUrl?: string;
}

export const PDFUpload = ({ 
  assignmentId, 
  type, 
  onUploadComplete, 
  maxSizeMB = 10,
  existingFileUrl 
}: PDFUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fileUrl, setFileUrl] = useState(existingFileUrl || '');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      toast.error('Only PDF files are allowed');
      return;
    }

    // Validate file size
    const maxSize = maxSizeMB * 1024 * 1024;
    if (file.size > maxSize) {
      setError(`File size must be less than ${maxSizeMB}MB`);
      toast.error(`File size must be less than ${maxSizeMB}MB`);
      return;
    }

    setError('');
    await uploadPDF(file);
  };

  const uploadPDF = async (file: File) => {
    try {
      setUploading(true);
      setProgress(0);

      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');

      const formData = new FormData();
      formData.append('pdf', file);
      formData.append('assignmentId', assignmentId);
      formData.append('type', type);

      console.log(`📤 Uploading ${type} PDF:`, file.name);

      const response = await axios.post(`${API_URL}/upload/assignment-pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setProgress(percentCompleted);
        }
      });

      if (response.data.success) {
        setFileUrl(response.data.url);
        setFileName(file.name);
        toast.success('PDF uploaded successfully!');
        onUploadComplete(response.data.url, file.name);
      }
    } catch (error: any) {
      console.error('PDF upload error:', error);
      setError(error.response?.data?.message || 'Failed to upload PDF');
      toast.error(error.response?.data?.message || 'Failed to upload PDF');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemove = () => {
    setFileUrl('');
    setFileName('');
    onUploadComplete('', '');
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!fileUrl && !uploading && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors">
          <input
            type="file"
            accept=".pdf"
            onChange={handleFileSelect}
            className="hidden"
            id={`pdf-upload-${type}`}
          />
          <label htmlFor={`pdf-upload-${type}`} className="cursor-pointer">
            <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-sm font-medium mb-1">
              Click to upload {type === 'question' ? 'question' : 'solution'} PDF
            </p>
            <p className="text-xs text-gray-500">
              PDF file up to {maxSizeMB}MB
            </p>
          </label>
        </div>
      )}

      {uploading && (
        <div className="border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium">Uploading PDF...</span>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-gray-500 mt-2">{progress}% complete</p>
        </div>
      )}

      {fileUrl && !uploading && (
        <div className="border border-green-200 bg-green-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">
                  {fileName || 'PDF uploaded successfully'}
                </p>
                <a 
                  href={fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline"
                >
                  View PDF →
                </a>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
