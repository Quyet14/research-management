import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { FileScanStatus, Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { createConnection } from 'net';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { extname, resolve, sep } from 'path';
import { env } from '../../config/env';
import { readableFilename } from './filename';
import { AuditService } from '../../common/audit.service';
import { AuthUser } from '../../common/auth.types';
import { PrismaService } from '../../common/prisma.service';
import { containsFileReference } from './file-reference';

export interface ProjectUploadedFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.xls': ['application/vnd.ms-excel'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
};

function zipContains(bytes: Buffer, wanted: string[]): boolean {
  const min = Math.max(0, bytes.length - 65_557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= min; i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return false;
  const entries = bytes.readUInt16LE(eocd + 10);
  let offset = bytes.readUInt32LE(eocd + 16);
  const names = new Set<string>();
  for (let i = 0; i < entries; i++) {
    if (offset + 46 > bytes.length || bytes.readUInt32LE(offset) !== 0x02014b50) return false;
    const nameLength = bytes.readUInt16LE(offset + 28);
    const extraLength = bytes.readUInt16LE(offset + 30);
    const commentLength = bytes.readUInt16LE(offset + 32);
    const end = offset + 46 + nameLength + extraLength + commentLength;
    if (end > bytes.length) return false;
    names.add(bytes.toString('utf8', offset + 46, offset + 46 + nameLength));
    offset = end;
  }
  return wanted.every((name) => names.has(name));
}

function matchesFileSignature(extension: string, bytes: Buffer): boolean {
  if (extension === '.pdf') return bytes.subarray(0, 5).equals(Buffer.from('%PDF-'));
  if (extension === '.png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (extension === '.jpg' || extension === '.jpeg') return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (extension === '.doc' || extension === '.xls') return bytes.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (extension === '.docx') return zipContains(bytes, ['[Content_Types].xml', 'word/document.xml']);
  if (extension === '.xlsx') return zipContains(bytes, ['[Content_Types].xml', 'xl/workbook.xml']);
  return false;
}

@Injectable()
export class ProjectFilesService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async scanUploadedFile(bytes: Buffer) {
    await this.scan(bytes);
  }

  async list(projectId: string) {
    const files = await this.prisma.projectFile.findMany({
      where: { projectId, scanStatus: 'CLEAN', removedAt: null },
      select: { id: true, originalName: true, mimeType: true, size: true, sha256: true, uploadedById: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return files.map(file => ({ ...file, originalName: readableFilename(file.originalName) }));
  }

  async validateFile(file: ProjectUploadedFile | undefined) {
    if (!file) throw new BadRequestException({ error_code: 'FILE_REQUIRED', message: 'Chọn tệp cần tải lên' });
    if (!file.size || file.size > env.FILE_MAX_BYTES) {
      throw new BadRequestException({ error_code: 'FILE_SIZE_INVALID', message: `Tệp phải nhỏ hơn ${Math.floor(env.FILE_MAX_BYTES / 1_000_000)} MB` });
    }
    const name = readableFilename(file.originalname).replace(/[\\/\r\n\0]/g, '').trim().slice(0, 255);
    const extension = extname(name).toLowerCase();
    if (!name || !ALLOWED[extension]?.includes(file.mimetype) || !matchesFileSignature(extension, file.buffer)) {
      throw new BadRequestException({ error_code: 'FILE_TYPE_NOT_ALLOWED', message: 'Chỉ chấp nhận PDF, Word, Excel, PNG hoặc JPEG đúng định dạng' });
    }
    await this.scan(file.buffer);

    return { file, name };
  }

  async storeForm<T>(input: ProjectUploadedFile, save: (doc: { filename: string; storageKey: string; mimeType: string }) => Promise<T>) {
    const { file, name } = await this.validateFile(input);
    const storageKey = randomUUID();
    const root = resolve(env.FILE_STORAGE_PATH);
    await mkdir(root, { recursive: true });
    const target = resolve(root, storageKey);
    await writeFile(target, file.buffer, { flag: 'wx', mode: 0o600 });
    try {
      return await save({ storageKey, filename: name, mimeType: file.mimetype });
    } catch (error) {
      await unlink(target).catch(() => undefined);
      throw error;
    }
  }

  async readForm(storageKey: string) {
    if (!/^[a-f0-9-]{36}$/.test(storageKey)) throw new NotFoundException();
    return readFile(resolve(env.FILE_STORAGE_PATH, storageKey)).catch(() => { throw new NotFoundException('Không tìm thấy tệp'); });
  }

  async upload(projectId: string, user: AuthUser, input: ProjectUploadedFile | undefined, ip?: string) {
    const { file, name } = await this.validateFile(input);
    const storageKey = randomUUID();
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu trữ tệp không hợp lệ');
    await mkdir(root, { recursive: true });
    await writeFile(target, file.buffer, { flag: 'wx', mode: 0o600 });
    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const saved = await tx.projectFile.create({
          data: {
            projectId, storageKey, originalName: name, mimeType: file.mimetype, size: file.size,
            sha256: createHash('sha256').update(file.buffer).digest('hex'),
            scanStatus: FileScanStatus.CLEAN, uploadedById: user.id,
          },
          select: { id: true, originalName: true, mimeType: true, size: true, sha256: true, uploadedById: true, createdAt: true },
        });
        await this.audit.log({ actorId: user.id, action: 'project.file.upload', entityType: 'ProjectFile', entityId: saved.id, meta: { projectId, size: file.size, sha256: saved.sha256 }, ip }, tx);
        return saved;
      });
      return row;
    } catch (error) {
      await unlink(target).catch(() => undefined);
      if (error instanceof Prisma.PrismaClientKnownRequestError) throw error;
      throw error;
    }
  }

  async remove(projectId: string, fileId: string, user: AuthUser, expectedVersion: number, ip?: string) {
    await this.prisma.$transaction(async (tx) => {
      const project = await tx.researchProject.findUnique({
        where: { id: projectId },
        include: { members: true },
      });
      if (!project) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy đề tài' });
      if (!project.members.some((member) => member.userId === user.id && member.role === 'PI')) {
        throw new ForbiddenException({ error_code: 'FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được gỡ tệp' });
      }
      if (!['DRAFT', 'RETURNED'].includes(project.status)) {
        throw new ConflictException({ error_code: 'NOT_EDITABLE', message: 'Sau khi nộp hồ sơ, tệp được giữ để bảo toàn lịch sử' });
      }
      const file = await tx.projectFile.findFirst({
        where: { id: fileId, projectId, scanStatus: 'CLEAN', removedAt: null },
        select: { id: true, sha256: true },
      });
      if (!file) throw new NotFoundException({ error_code: 'FILE_NOT_FOUND', message: 'Không tìm thấy tệp trong đề tài' });

      const [submissions, proposals] = await Promise.all([
        tx.submission.findMany({
          where: { ownerType: 'RESEARCH_PROJECT', ownerId: projectId },
          select: { documentIds: true, snapshot: true },
        }),
        tx.researchProposal.findMany({ where: { projectId }, select: { snapshot: true } }),
      ]);
      const hasHistoryReference = !!await tx.formRevision.findUnique({ where: { projectFileId: fileId }, select: { id: true } }) ||
        !!await tx.projectProgressReport.findFirst({ where: { projectId, fileId }, select: { id: true } }) ||
        containsFileReference(project.ethicsRecord, fileId) ||
        submissions.some((submission) => containsFileReference(submission.documentIds, fileId) || containsFileReference(submission.snapshot, fileId)) ||
        proposals.some((proposal) => containsFileReference(proposal.snapshot, fileId));
      if (hasHistoryReference) {
        throw new ConflictException({ error_code: 'FILE_IN_HISTORY', message: 'Tệp đã được dùng trong hồ sơ đã lưu và không thể gỡ' });
      }

      const updatedProject = await tx.researchProject.updateMany({
        where: { id: projectId, version: expectedVersion, status: project.status },
        data: { version: { increment: 1 } },
      });
      if (updatedProject.count !== 1) {
        throw new ConflictException({ error_code: 'VERSION_CONFLICT', message: 'Hồ sơ vừa được cập nhật. Hãy tải lại trang và thử lại.' });
      }
      await tx.projectFile.update({
        where: { id: fileId },
        data: { removedAt: new Date(), removedById: user.id },
      });
      await this.audit.log({
        actorId: user.id,
        action: 'project.file.remove',
        entityType: 'ProjectFile',
        entityId: fileId,
        meta: { projectId, sha256: file.sha256 },
        ip,
      }, tx);
    });
    return { removed: true };
  }

  async findForDownload(fileId: string) {
    const row = await this.prisma.projectFile.findUnique({ where: { id: fileId } });
    if (!row || row.removedAt) throw new NotFoundException({ error_code: 'NOT_FOUND', message: 'Không tìm thấy tệp' });
    if (row.scanStatus !== FileScanStatus.CLEAN) {
      throw new ServiceUnavailableException({ error_code: 'FILE_NOT_CLEAN', message: 'Tệp chưa được xác nhận an toàn để tải xuống' });
    }
    return row;
  }

  async download(row: { storageKey: string; originalName: string; mimeType: string; id: string; projectId: string }, user: AuthUser, ip?: string) {
    const root = resolve(env.FILE_STORAGE_PATH);
    const target = resolve(root, row.storageKey);
    if (!target.startsWith(`${root}${sep}`)) throw new ServiceUnavailableException('Đường dẫn lưu trữ tệp không hợp lệ');
    try {
      const bytes = await readFile(target);
      await this.audit.log({ actorId: user.id, action: 'project.file.download', entityType: 'ProjectFile', entityId: row.id, meta: { projectId: row.projectId }, ip });
      return { row, bytes };
    } catch {
      throw new ServiceUnavailableException({ error_code: 'FILE_UNAVAILABLE', message: 'Không đọc được tệp lưu trữ' });
    }
  }

  private async scan(bytes: Buffer): Promise<void> {
    if (env.NODE_ENV === 'development' && process.platform === 'win32' && env.DEV_FILE_SCANNER === 'defender') {
      const root = resolve(env.FILE_STORAGE_PATH);
      await mkdir(root, { recursive: true });
      const path = resolve(root, randomUUID());
      await writeFile(path, bytes, { flag: 'wx', mode: 0o600 });
      try {
        await promisify(execFile)('C:/Program Files/Windows Defender/MpCmdRun.exe',
          ['-Scan', '-ScanType', '3', '-File', path, '-DisableRemediation'], { windowsHide: true, timeout: 30000 });
        return;
      } catch {
        throw new ServiceUnavailableException('Defender không xác nhận tệp an toàn. Không lưu tệp.');
      } finally {
        await unlink(path).catch(() => undefined);
      }
    }
    if (!env.CLAMAV_HOST) throw new ServiceUnavailableException({ error_code: 'FILE_SCANNER_NOT_CONFIGURED', message: 'Chưa cấu hình ClamAV; hệ thống đang chặn tải tệp để bảo đảm an toàn' });
    await new Promise<void>((resolveScan, reject) => {
      const socket = createConnection({ host: env.CLAMAV_HOST!, port: env.CLAMAV_PORT });
      let response = Buffer.alloc(0);
      let finished = false;
      const finish = (error?: Error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        socket.destroy();
        error ? reject(error) : resolveScan();
      };
      const timer = setTimeout(() => finish(new ServiceUnavailableException({ error_code: 'FILE_SCAN_TIMEOUT', message: 'Quá thời gian quét virus; hãy thử lại' })), 15_000);
      socket.once('connect', () => {
        socket.write(Buffer.from('zINSTREAM\0'));
        const chunkSize = 64 * 1024;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
          const chunk = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
          const length = Buffer.alloc(4);
          length.writeUInt32BE(chunk.length);
          socket.write(length);
          socket.write(chunk);
        }
        socket.write(Buffer.alloc(4));
      });
      socket.on('data', (chunk) => {
        response = Buffer.concat([response, chunk]);
        if (response.length > 4096) return finish(new ServiceUnavailableException('Phản hồi ClamAV không hợp lệ'));
        if (!response.includes(0)) return;
        const result = response.toString('utf8').replace(/\0.*$/s, '').trim();
        if (result === 'stream: OK') finish();
        else if (result.includes(' FOUND')) finish(new BadRequestException({ error_code: 'MALWARE_DETECTED', message: 'ClamAV phát hiện nội dung không an toàn; tệp không được lưu' }));
        else finish(new ServiceUnavailableException({ error_code: 'FILE_SCAN_FAILED', message: 'ClamAV không trả kết quả xác thực hợp lệ' }));
      });
      socket.once('error', () => finish(new ServiceUnavailableException({ error_code: 'FILE_SCANNER_UNAVAILABLE', message: 'Không kết nối được ClamAV; hệ thống không lưu tệp chưa quét' })));
    });
  }
}
