export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
}

export enum MediaStatus {
  UPLOADING = 'uploading',
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  ANALYZED = 'analyzed',
  FAILED = 'failed',
  ARCHIVED = 'archived',
}

export enum StorageProvider {
  CLOUDINARY = 'cloudinary',
  AWS_S3 = 'aws_s3',
  GOOGLE_CLOUD_STORAGE = 'google_cloud_storage',
  AZURE_BLOB = 'azure_blob',
  OTHER = 'other',
}
