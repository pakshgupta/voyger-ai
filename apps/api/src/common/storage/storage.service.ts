import { Injectable } from '@nestjs/common';
import { UploadApiResponse } from 'cloudinary';

import { cloudinary } from 'src/config/cloudinary.config';

import type {
  DeleteUploadResult,
  StorageUploadFile,
  UploadResult,
} from './storage.types';

@Injectable()
export class StorageService {
  async upload(
    file: StorageUploadFile,
    folder = 'voyager-ai',
  ): Promise<UploadResult> {
    return new Promise<UploadResult>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'auto',
        },
        (error: Error | undefined, result: UploadApiResponse | undefined) => {
          if (error) {
            return reject(error);
          }

          if (!result) {
            return reject(new Error('Cloudinary upload failed'));
          }

          resolve({
            storageKey: result.public_id,
            secureUrl: result.secure_url,
            mimeType: file.mimetype,
            provider: 'cloudinary',
          });
        },
      );

      stream.end(file.buffer);
    });
  }

  async delete(storageKey: string): Promise<DeleteUploadResult> {
    const response = (await cloudinary.uploader.destroy(storageKey)) as {
      result: string;
    };

    return {
      result: response.result,
    };
  }
}
