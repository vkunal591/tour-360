import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { MediaOwnerType, Prisma } from '@prisma/client';
import { z } from 'zod';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../core/base/base.service';
import { PrismaService } from '../../core/database/prisma.service';
import {
  createR2Client,
  deleteR2Object,
  getPresignedPutUrl,
  headR2Object,
} from './helpers/media-r2.helper';
import { CreatePresignedUploadInput } from './media.model';
import { validatePresignedUploadInput } from './media.schema';

@Injectable()
export class MediaService extends BaseService {
  private s3: S3Client | null;

  constructor(prisma: PrismaService) {
    super(prisma, prisma.mediaAsset, 'Media asset');
    this.s3 = createR2Client();
  }

  listMedia(ownerType?: string, ownerId?: string) {
    const validOwnerType = ownerType
      ? this.parse(z.nativeEnum(MediaOwnerType), ownerType, 'Invalid ownerType')
      : undefined;
    return this.prisma.mediaAsset.findMany({
      where: {
        ...(validOwnerType ? { ownerType: validOwnerType } : {}),
        ...(ownerId ? { ownerId } : {}),
      },
      orderBy: { createdAtUtc: 'desc' },
      take: 500,
    });
  }

  async updateMedia(id: string, body: { metadata?: unknown }) {
    if (body.metadata === undefined) {
      return this.prisma.mediaAsset.findUnique({ where: { id } });
    }
    const asset = await this.findByIdOrThrow(id, {
      notFoundMessage: 'Media asset not found',
    });
    const current =
      asset.metadata && typeof asset.metadata === 'object' && !Array.isArray(asset.metadata)
        ? (asset.metadata as Record<string, unknown>)
        : {};
    const requested =
      body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
        ? (body.metadata as Record<string, unknown>)
        : {};
    const protectedKeys = new Set([
      'uploadProvider',
      'uploadStatus',
      'contentType',
      'fileSizeBytes',
      'completedAtUtc',
    ]);
    const editable = Object.fromEntries(
      Object.entries(requested).filter(([key]) => !protectedKeys.has(key)),
    );
    return this.prisma.mediaAsset.update({
      where: { id },
      data: { metadata: { ...current, ...editable } as Prisma.InputJsonValue },
    });
  }

  async deleteMedia(id: string) {
    const asset = await this.findByIdOrThrow(id, {
      notFoundMessage: 'Media asset not found',
    });

    const cdnBase = process.env.R2_PUBLIC_CDN_URL?.replace(/\/$/, '');
    const isR2Asset = Boolean(cdnBase && asset.cdnUrl.startsWith(`${cdnBase}/`));
    if (isR2Asset) {
      if (!this.s3) {
        throw new ServiceUnavailableException({
          code: ERROR_CODES.SERVER_ERROR,
          message: 'Cloudflare R2 is not configured; media storage was not deleted.',
        });
      }
      await deleteR2Object(
        this.s3,
        process.env.R2_BUCKET ?? 'tour360-media',
        asset.storageKey,
      );
    }

    return this.prisma.mediaAsset.delete({ where: { id } });
  }

  async createPresignedUpload(input: CreatePresignedUploadInput) {
    if (!this.s3 || !process.env.R2_PUBLIC_CDN_URL) {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.SERVER_ERROR,
        message: 'Cloudflare R2 upload is not configured. Set R2 endpoint, credentials, bucket, and public CDN URL.',
      });
    }
    validatePresignedUploadInput(input);

    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120) || 'upload';
    const storageKey = `${input.ownerType}/${input.ownerId}/${crypto.randomUUID()}-${safeName}`;
    const bucket = process.env.R2_BUCKET ?? 'tour360-media';
    const cdnUrl = `${process.env.R2_PUBLIC_CDN_URL.replace(/\/$/, '')}/${storageKey}`;
    const configuredTtl = Number(process.env.R2_PRESIGNED_URL_TTL_SECONDS ?? 900);
    const expiresIn = Number.isSafeInteger(configuredTtl)
      ? Math.min(3600, Math.max(60, configuredTtl))
      : 900;

    const uploadUrl = await getPresignedPutUrl(
      this.s3,
      bucket,
      storageKey,
      input.contentType,
      input.fileSize,
      expiresIn,
    );

    const asset = await this.prisma.mediaAsset.create({
      data: {
        ownerType: input.ownerType,
        ownerId: input.ownerId,
        assetType: input.assetType,
        stereoLayout: input.stereoLayout ?? 'mono',
        storageKey,
        cdnUrl,
        metadata: {
          uploadProvider: 'cloudflare-r2',
          uploadStatus: 'pending',
          contentType: input.contentType,
          fileSizeBytes: input.fileSize,
        },
      },
    });

    return { assetId: asset.id, uploadUrl, storageKey, cdnUrl, expiresInSeconds: expiresIn };
  }

  async completePresignedUpload(id: string) {
    if (!this.s3) {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.SERVER_ERROR,
        message: 'Cloudflare R2 upload is not configured.',
      });
    }

    const asset = await this.findByIdOrThrow(id, { notFoundMessage: 'Media asset not found' });
    const metadata =
      asset.metadata && typeof asset.metadata === 'object' && !Array.isArray(asset.metadata)
        ? (asset.metadata as Record<string, unknown>)
        : {};
    if (metadata.uploadProvider !== 'cloudflare-r2' || metadata.uploadStatus !== 'pending') {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Media asset is not awaiting an R2 upload.',
      });
    }

    let head;
    try {
      head = await headR2Object(this.s3, process.env.R2_BUCKET ?? 'tour360-media', asset.storageKey);
    } catch {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'The uploaded object was not found in media storage.',
      });
    }
    if (head.ContentLength !== Number(metadata.fileSizeBytes) || head.ContentType !== String(metadata.contentType ?? '')) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Uploaded file size or content type did not match the presigned request.',
      });
    }

    return this.prisma.mediaAsset.update({
      where: { id },
      data: {
        metadata: {
          ...metadata,
          uploadStatus: 'complete',
          completedAtUtc: new Date().toISOString(),
        },
      },
    });
  }
}
