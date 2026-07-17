import type * as multer from 'multer';

declare global {
  namespace Express {
    namespace Multer {
      // Safely grab the File interface from the loaded type definitions
      // eslint-disable-next-line @typescript-eslint/no-empty-object-type
      interface File extends multer.global.Express.Multer.File {}
    }
  }
}
