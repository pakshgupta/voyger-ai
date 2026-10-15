import { v2 as cloudinary } from 'cloudinary';

/**
 * Cloudinary is configured when the storage service starts, not when this
 * file is imported: at import time Nest hasn't loaded `.env` yet, so the
 * keys would be empty and every upload would fail with "Must supply api_key".
 */
export function configureCloudinary(keys: {
  cloudName?: string;
  apiKey?: string;
  apiSecret?: string;
}) {
  cloudinary.config({
    cloud_name: keys.cloudName,
    api_key: keys.apiKey,
    api_secret: keys.apiSecret,
    secure: true,
  });
}

export { cloudinary };
