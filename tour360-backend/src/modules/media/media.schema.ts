import { BadRequestException } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { CreatePresignedUploadInput } from './media.model';

export const ALLOWED_ASSET_TYPES = new Set([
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

export const maxFileSizeBytes = (assetType: string) =>
  ({
    image: configuredLimit('R2_MAX_IMAGE_BYTES', 25 * 1024 * 1024),
    video_2d: configuredLimit('R2_MAX_VIDEO_BYTES', 1024 * 1024 * 1024),
    video_360: configuredLimit('R2_MAX_VIDEO_BYTES', 1024 * 1024 * 1024),
    model_3d: configuredLimit('R2_MAX_MODEL_BYTES', 250 * 1024 * 1024),
    document: configuredLimit('R2_MAX_DOCUMENT_BYTES', 25 * 1024 * 1024),
  })[assetType] ?? 0;

export const ALLOWED_CONTENT_TYPES: Record<string, ReadonlySet<string>> = {
  image: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  video_2d: new Set(['video/mp4']),
  video_360: new Set(['video/mp4']),
  model_3d: new Set(['model/gltf-binary', 'model/gltf+json']),
  document: new Set(['application/pdf']),
};

export const ALLOWED_OWNER_TYPES = new Set([
  'destination',
  'tour_package',
  'site_hero',
  'site_why_tour360',
]);

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePresignedUploadInput(input: CreatePresignedUploadInput): void {
  if (!ALLOWED_ASSET_TYPES.has(input.assetType)) {
    throw new BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Unsupported assetType' });
  }
  if (!ALLOWED_OWNER_TYPES.has(input.ownerType) || !UUID_REGEX.test(input.ownerId)) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'Unsupported media owner or invalid owner ID.',
    });
  }
  if (!ALLOWED_CONTENT_TYPES[input.assetType].has(input.contentType)) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: `Unsupported content type for ${input.assetType}`,
    });
  }
  const maxSize = maxFileSizeBytes(input.assetType);
  if (!Number.isSafeInteger(input.fileSize) || input.fileSize < 1 || input.fileSize > maxSize) {
    throw new BadRequestException({
      code: ERROR_CODES.VALIDATION_FAILED,
      message: `File size must be between 1 byte and ${maxSize} bytes`,
    });
  }
}
