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
  /** Pixels, when the provider reports them (images and videos). */
  width: number | null;
  height: number | null;
}

export interface DeleteUploadResult {
  result: string;
}
