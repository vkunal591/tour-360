import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { PrismaService } from '../../prisma/prisma.service';

const ALLOWED_ASSET_TYPES = new Set([
  'image',
  'video_2d',
  'video_360',
  'model_3d',
  'document',
]);

const configuredLimit = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
};

const maxFileSizeBytes = (assetType: string) => ({
  image: configuredLimit('R2_MAX_IMAGE_BYTES', 25 * 1024 * 1024),
  video_2d: configuredLimit('R2_MAX_VIDEO_BYTES', 1024 * 1024 * 1024),
  video_360: configuredLimit('R2_MAX_VIDEO_BYTES', 1024 * 1024 * 1024),
  model_3d: configuredLimit('R2_MAX_MODEL_BYTES', 250 * 1024 * 1024),
  document: configuredLimit('R2_MAX_DOCUMENT_BYTES', 25 * 1024 * 1024),
}[assetType] ?? 0);

const ALLOWED_CONTENT_TYPES: Record<string, ReadonlySet<string>> = {
  image: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  video_2d: new Set(['video/mp4']),
  video_360: new Set(['video/mp4']),
  model_3d: new Set(['model/gltf-binary', 'model/gltf+json']),
  document: new Set(['application/pdf']),
};

const ALLOWED_OWNER_TYPES = new Set([
  'destination',
  'tour_package',
  'site_hero',
  'site_why_tour360',
]);

@Injectable()
export class MediaService {
  private s3: S3Client | null = null;

  constructor(private readonly prisma: PrismaService) {
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

    if (endpoint && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({
        region: 'auto',
        endpoint,
        credentials: { accessKeyId, secretAccessKey },
      });
    }
  }

  async listMedia(ownerType?: string, ownerId?: string) {
    return this.prisma.mediaAsset.findMany({ where: { ...(ownerType ? { ownerType } : {}), ...(ownerId ? { ownerId } : {}) }, orderBy: { createdAtUtc: 'desc' }, take: 500 });
  }

  async updateMedia(id: string, body: { metadata?: unknown }) {
    if (body.metadata === undefined) return this.prisma.mediaAsset.findUnique({ where: { id } });
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Media asset not found');
    const current = asset.metadata && typeof asset.metadata === 'object' && !Array.isArray(asset.metadata)
      ? (asset.metadata as Record<string, unknown>)
      : {};
    const requested = body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
      ? (body.metadata as Record<string, unknown>)
      : {};
    const protectedKeys = ['uploadProvider', 'uploadStatus', 'contentType', 'fileSizeBytes', 'completedAtUtc'];
    const editable = Object.fromEntries(Object.entries(requested).filter(([key]) => !protectedKeys.includes(key)));
    return this.prisma.mediaAsset.update({
      where: { id },
      data: { metadata: { ...current, ...editable } as any },
    });
  }

  async deleteMedia(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Media asset not found');

    const cdnBase = process.env.R2_PUBLIC_CDN_URL?.replace(/\/$/, '');
    const isR2Asset = Boolean(cdnBase && asset.cdnUrl.startsWith(`${cdnBase}/`));
    if (isR2Asset) {
      if (!this.s3) {
        throw new ServiceUnavailableException({
          code: ERROR_CODES.SERVER_ERROR,
          message: 'Cloudflare R2 is not configured; media storage was not deleted.',
        });
      }
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.R2_BUCKET ?? 'tour360-media',
          Key: asset.storageKey,
        }),
      );
    }

    return this.prisma.mediaAsset.delete({ where: { id } });
  }

  async createPresignedUpload(input: {
    ownerType: string;
    ownerId: string;
    assetType: string;
    fileName: string;
    contentType: string;
    fileSize: number;
    stereoLayout?: 'mono' | 'top_bottom' | 'side_by_side';
  }) {
    if (!this.s3 || !process.env.R2_PUBLIC_CDN_URL) {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.SERVER_ERROR,
        message: 'Cloudflare R2 upload is not configured. Set R2 endpoint, credentials, bucket, and public CDN URL.',
      });
    }
    if (!ALLOWED_ASSET_TYPES.has(input.assetType)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Unsupported assetType',
      });
    }
    if (!ALLOWED_OWNER_TYPES.has(input.ownerType) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.ownerId)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Unsupported media owner or invalid owner ID.',
      });
    }

    const allowedContentTypes = ALLOWED_CONTENT_TYPES[input.assetType];
    if (!allowedContentTypes.has(input.contentType)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: `Unsupported content type for ${input.assetType}`,
      });
    }
    const maxSize = maxFileSizeBytes(input.assetType);
    if (
      !Number.isSafeInteger(input.fileSize) ||
      input.fileSize < 1 ||
      input.fileSize > maxSize
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: `File size must be between 1 byte and ${maxSize} bytes`,
      });
    }

    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120) || 'upload';
    const storageKey = `${input.ownerType}/${input.ownerId}/${crypto.randomUUID()}-${safeName}`;
    const bucket = process.env.R2_BUCKET ?? 'tour360-media';
    const cdnBase = process.env.R2_PUBLIC_CDN_URL.replace(/\/$/, '');
    const cdnUrl = `${cdnBase}/${storageKey}`;

    const cmd = new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      ContentType: input.contentType,
      ContentLength: input.fileSize,
    });
    const configuredTtl = Number(process.env.R2_PRESIGNED_URL_TTL_SECONDS ?? 900);
    const expiresIn = Number.isSafeInteger(configuredTtl)
      ? Math.min(3600, Math.max(60, configuredTtl))
      : 900;
    const uploadUrl = await getSignedUrl(this.s3, cmd, { expiresIn });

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

    return {
      assetId: asset.id,
      uploadUrl,
      storageKey,
      cdnUrl,
      expiresInSeconds: expiresIn,
    };
  }

  async completePresignedUpload(id: string) {
    if (!this.s3) {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.SERVER_ERROR,
        message: 'Cloudflare R2 upload is not configured.',
      });
    }

    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('Media asset not found');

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

    const bucket = process.env.R2_BUCKET ?? 'tour360-media';
    let head;
    try {
      head = await this.s3.send(new HeadObjectCommand({ Bucket: bucket, Key: asset.storageKey }));
    } catch {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'The uploaded object was not found in media storage.',
      });
    }
    const contentType = String(metadata.contentType ?? '');
    const expectedSize = Number(metadata.fileSizeBytes);
    if (head.ContentLength !== expectedSize || head.ContentType !== contentType) {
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
