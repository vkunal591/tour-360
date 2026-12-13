'use client';

import { ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';

export type MediaUploadAssetType = 'image' | 'video_2d' | 'video_360' | 'model_3d' | 'document';

export const PUBLIC_SITE_HERO_MEDIA_OWNER_ID = '00000000-0000-4000-8000-000000000001';
export const WHY_TOUR360_MEDIA_OWNER_ID = '00000000-0000-4000-8000-000000000002';

interface UploadMediaOptions {
  file: File;
  ownerType: string;
  ownerId: string;
  assetType: MediaUploadAssetType;
  stereoLayout?: 'mono' | 'top_bottom' | 'side_by_side';
  scope?: 'admin' | 'branch';
  onProgress?: (percent: number) => void;
}

interface PresignedMediaUpload {
  assetId: string;
  uploadUrl: string;
  storageKey: string;
  cdnUrl: string;
  expiresInSeconds: number;
}

function resolveContentType(file: File): string {
  if (file.type) return file.type.toLowerCase();
  const extension = file.name.split('.').pop()?.toLowerCase();
  const contentTypes: Record<string, string> = {
    avif: 'image/avif',
    glb: 'model/gltf-binary',
    gltf: 'model/gltf+json',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    mp4: 'video/mp4',
    pdf: 'application/pdf',
    png: 'image/png',
    webp: 'image/webp',
  };
  return contentTypes[extension ?? ''] ?? 'application/octet-stream';
}

export async function uploadMediaFile({
  file,
  ownerType,
  ownerId,
  assetType,
  stereoLayout = 'mono',
  scope = 'admin',
  onProgress,
}: UploadMediaOptions): Promise<PresignedMediaUpload> {
  const contentType = resolveContentType(file);
  const endpoints = scope === 'branch' ? ENDPOINTS.BRANCH : ENDPOINTS.ADMIN;
  const { data: upload } = await apiClient.post<PresignedMediaUpload>(
    endpoints.MEDIA_PRESIGN,
    {
      ownerType,
      ownerId,
      assetType,
      fileName: file.name,
      contentType,
      fileSize: file.size,
      stereoLayout,
    },
  );

  try {
    await putFileWithProgress(upload.uploadUrl, file, contentType, onProgress);

    await apiClient.post(endpoints.MEDIA_COMPLETE(upload.assetId), {});
    return upload;
  } catch (error) {
    await apiClient.delete(endpoints.MEDIA_DETAIL(upload.assetId)).catch(() => undefined);
    throw error;
  }
}

function putFileWithProgress(
  url: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    request.setRequestHeader('Content-Type', contentType);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error(`R2 rejected ${file.name} (${request.status}). Check the bucket CORS policy and upload URL.`));
      }
    };
    request.onerror = () => reject(new Error(
      `Could not upload ${file.name} to R2. This usually means the R2 bucket CORS policy does not allow the current admin origin and PUT/Content-Type headers, or the presigned URL is unreachable.`,
    ));
    request.onabort = () => reject(new Error(`Upload cancelled for ${file.name}.`));
    request.send(file);
  });
}
