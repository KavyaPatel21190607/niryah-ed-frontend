import { useState, useRef } from 'react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Upload, Video, X, CheckCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';

interface VideoUploadProps {
  onVideoUploaded: (videoUrl: string) => void;
  currentVideoUrl?: string;
  maxSizeMB?: number;
  courseName?: string;
  moduleName?: string;
  lessonName?: string;
}

export default function VideoUpload({ 
  onVideoUploaded, 
  currentVideoUrl,
  maxSizeMB = 2048, // Default 2GB
  courseName = 'untitled-course',
  moduleName = 'untitled-module',
  lessonName = 'untitled-lesson'
}: VideoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [videoUrl, setVideoUrl] = useState(currentVideoUrl || '');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file');
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    const fileSizeGB = fileSizeMB / 1024;
    
    if (fileSizeMB > maxSizeMB) {
      const maxGB = (maxSizeMB / 1024).toFixed(1);
      const currentSize = fileSizeGB >= 1 
        ? `${fileSizeGB.toFixed(2)}GB` 
        : `${fileSizeMB.toFixed(2)}MB`;
      setError(`File size must be less than ${maxGB}GB. Your file is ${currentSize}`);
      return;
    }

    setVideoFile(file);
    setError('');
    handleUpload(file);
  };

  const handleUpload = async (file: File) => {
    try {
      setUploading(true);
      setError('');
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('video', file);
      
      // Add folder structure information
      formData.append('courseName', courseName);
      formData.append('moduleName', moduleName);
      formData.append('lessonName', lessonName);

      // Get token from multiple possible storage keys
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token') ||
                    localStorage.getItem('accessToken');
      
      if (!token) {
        setError('Not authenticated. Please login again.');
        setUploading(false);
        return;
      }

      console.log('Uploading video to:', { courseName, moduleName, lessonName });

      const response = await axios.post('http://localhost:5000/api/upload/video', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total 
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(progress);
        },
        timeout: 300000 // 5 minutes timeout for large files
      });

      console.log('Upload response:', response.data);

      if (response.data.success) {
        // Handle both possible response formats
        const uploadedUrl = response.data.video?.publicUrl || 
                          response.data.video?.url || 
                          response.data.url ||
                          response.data.publicUrl;
        
        if (!uploadedUrl) {
          console.error('No URL in response:', response.data);
          throw new Error('Upload completed but no URL was returned');
        }

        setVideoUrl(uploadedUrl);
        onVideoUploaded(uploadedUrl);
        setUploadProgress(100);
      } else {
        throw new Error(response.data.message || 'Upload failed: No URL returned');
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      console.error('Error response:', err.response?.data);
      
      // Handle specific error cases
      if (err.response?.status === 401) {
        const errorCode = err.response?.data?.code;
        const errorMessage = err.response?.data?.message;
        
        if (errorCode === 'TOKEN_EXPIRED') {
          setError('Your session has expired. Please refresh the page and login again.');
        } else if (errorCode === 'INVALID_TOKEN') {
          setError('Invalid authentication. Please logout and login again.');
        } else {
          setError(errorMessage || 'Session expired. Please refresh the page and login again.');
        }
        
        // Clear invalid tokens
        localStorage.removeItem('niryah_token');
        localStorage.removeItem('token');
        localStorage.removeItem('access_token');
        localStorage.removeItem('accessToken');
      } else if (err.response?.status === 413) {
        setError('File too large. Maximum size is 2GB.');
      } else if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
        setError('Upload timeout. Please check your internet connection and try again with a smaller file.');
      } else {
        const backendError = err.response?.data?.error;
        const backendMessage = err.response?.data?.message;
        setError(backendMessage || backendError || err.message || 'Failed to upload video. Please try again.');
      }
      
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setVideoUrl('');
    setVideoFile(null);
    setUploadProgress(0);
    onVideoUploaded('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!videoUrl ? (
        <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors bg-gray-50">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-primary/10 rounded-full">
              <Upload className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-lg mb-2">Upload Video</h4>
              <p className="text-sm text-muted-foreground mb-1">
                Click to browse or drag and drop
              </p>
              <p className="text-sm font-semibold text-primary mb-4">
                Max file size: {maxSizeMB >= 1024 ? `${(maxSizeMB / 1024).toFixed(1)}GB` : `${maxSizeMB}MB`}
              </p>
              <Button 
                type="button"
                onClick={handleBrowseClick}
                disabled={uploading}
                variant="outline"
                className="border-2 border-primary text-primary hover:bg-primary hover:text-white"
              >
                {uploading ? 'Uploading...' : 'Choose Video File'}
              </Button>
            </div>
          </div>

          {uploading && (
            <div className="mt-6 space-y-2">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-sm text-muted-foreground font-semibold">{uploadProgress}% uploaded</p>
            </div>
          )}
        </div>
      ) : (
        <div className="border rounded-lg p-4 bg-muted/30">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-green-100 rounded">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold flex items-center gap-2">
                  <Video className="h-4 w-4" />
                  Video Uploaded Successfully
                </h4>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemove}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <X className="h-4 w-4 mr-1" />
                  Remove
                </Button>
              </div>
              {videoFile && (
                <p className="text-sm text-muted-foreground mb-3 font-medium">
                  {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
              <video 
                src={videoUrl} 
                controls 
                crossOrigin="anonymous"
                className="w-full rounded max-h-64 bg-black"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
