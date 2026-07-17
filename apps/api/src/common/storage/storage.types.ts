export interface StorageUploadFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

export interface UploadResult {
  storageKey: string;
  secureUrl: string;
  mimeType: string;
  provider: string;
}

export interface DeleteUploadResult {
  result: string;
}
