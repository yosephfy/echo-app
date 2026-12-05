import { Controller, Get, NotFoundException, Put, Query, Req, Res, ForbiddenException, PayloadTooLargeException } from '@nestjs/common';
import { Request, Response } from 'express';
import { DiskObjectStore } from './object-store';
import { StorageService } from './storage.service';

/**
 * Stands in for the bucket when STORAGE_DRIVER=disk (local development): the phone uploads
 * to and loads from the signed links DiskObjectStore hands out. 404 with any other driver.
 */
@Controller('storage/local')
export class LocalStorageController {
  constructor(private readonly storage: StorageService) {}

  private disk() {
    const s = this.storage.store;
    if (!(s instanceof DiskObjectStore)) throw new NotFoundException();
    return s;
  }
  private key(req: Request) {
    return decodeURIComponent(req.path.replace(/^\/storage\/local\//, ''));
  }

  @Put('*path')
  async put(@Req() req: Request, @Query('exp') exp: string, @Query('size') size: string, @Query('sig') sig: string) {
    const disk = this.disk();
    const key = this.key(req);
    const max = Number(size);
    if (!disk.verify('PUT', key, Number(exp), max, sig)) throw new ForbiddenException('This upload link is not valid');
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const c of req) {
      total += (c as Buffer).length;
      if (total > max) throw new PayloadTooLargeException();
      chunks.push(c as Buffer);
    }
    await disk.put(key, Buffer.concat(chunks), String(req.headers['content-type'] || 'application/octet-stream'));
    return { ok: true };
  }

  @Get('*path')
  async get(@Req() req: Request, @Query('exp') exp: string, @Query('sig') sig: string, @Res() res: Response) {
    const disk = this.disk();
    const key = this.key(req);
    if (!disk.verify('GET', key, Number(exp), 0, sig)) throw new ForbiddenException('This link is not valid');
    const obj = await disk.stream(key);
    if (!obj) throw new NotFoundException();
    res.setHeader('Content-Type', obj.contentType);
    obj.body.pipe(res);
  }
}
