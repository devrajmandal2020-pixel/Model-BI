import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, CheckCircle, XCircle, Loader2 } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export default function CsvUploader({ onUploadSuccess }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragIn = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOut = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const uploadFile = async (file) => {
    if (!file.name.endsWith('.csv')) {
      setError('Only CSV files are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10MB.');
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE}/upload_csv`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Upload failed');
      }

      const result = await response.json();
      setUploadResult(result);
      if (onUploadSuccess) onUploadSuccess(result);
    } catch (err) {
      setError(err.message || 'Failed to upload file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      uploadFile(files[0]);
    }
  };

  const handleFileSelect = (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadFile(files[0]);
    }
  };

  return (
    <div className="csv-uploader glass-panel fade-in">
      <div
        className={`dropzone ${isDragging ? 'dropzone-active' : ''} ${isUploading ? 'dropzone-uploading' : ''}`}
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />

        {isUploading ? (
          <div className="dropzone-content">
            <Loader2 size={36} className="loader" />
            <p>Uploading and analyzing...</p>
          </div>
        ) : (
          <div className="dropzone-content">
            <Upload size={36} strokeWidth={1.5} />
            <p><strong>Drop a CSV file here</strong> or click to browse</p>
            <span className="dropzone-hint">Max 10MB • .csv files only</span>
          </div>
        )}
      </div>

      {error && (
        <div className="upload-error">
          <XCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {uploadResult && (
        <div className="upload-success">
          <div className="upload-success-header">
            <CheckCircle size={18} />
            <span>Uploaded: <strong>{uploadResult.table_name}</strong></span>
          </div>
          <div className="upload-schema-info">
            <FileSpreadsheet size={14} />
            <span>{uploadResult.row_count} rows • {uploadResult.columns?.length || 0} columns</span>
          </div>
          <div className="upload-columns">
            {uploadResult.columns?.map((col, i) => (
              <span key={i} className="column-badge">
                {col.column || col.name} <small>({col.type})</small>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
