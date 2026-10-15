import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadApiResponse } from 'cloudinary';

import { cloudinary, configureCloudinary } from 'src/config/cloudinary.config';

import {
  DeleteUploadResult,
  StorageUploadFile,
  UploadResult,
} from './storage.types';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(config: ConfigService) {
    const keys = {
      cloudName: config.get<string>('CLOUDINARY_CLOUD_NAME'),
      apiKey: config.get<string>('CLOUDINARY_API_KEY'),
      apiSecret: config.get<string>('CLOUDINARY_API_SECRET'),
    };

    if (!keys.cloudName || !keys.apiKey || !keys.apiSecret) {
      this.logger.warn('Cloudinary keys are missing; photo uploads will fail');
    }

    configureCloudinary(keys);
  }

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
            width: result.width ?? null,
            height: result.height ?? null,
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
