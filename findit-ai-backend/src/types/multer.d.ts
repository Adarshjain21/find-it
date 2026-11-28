// Minimal ambient declaration for Express.Multer.File.
// @nestjs/platform-express wraps multer at runtime but does not pull its types.
// Avoids a devDep on @types/multer for a surface this project doesn't otherwise need.
import 'express';

declare global {
  namespace Express {
    namespace Multer {
      interface File {
        fieldname: string;
        originalname: string;
        encoding: string;
        mimetype: string;
        size: number;
        buffer: Buffer;
        destination?: string;
        filename?: string;
        path?: string;
        stream?: NodeJS.ReadableStream;
      }
    }
  }
}

export {};
