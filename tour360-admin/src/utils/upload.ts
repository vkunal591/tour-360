export interface UploadOptions {
  file: File;
  ownerType: 'destination' | 'package' | 'hero' | 'branch' | 'why_tour';
  ownerId?: string;
  assetType: 'image' | 'video_2d' | 'video_360';
}

export async function uploadToR2(options: UploadOptions): Promise<string> {
  const { file, ownerType, ownerId, assetType } = options;

  // 1. Request presigned URL from backend
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/media/presign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType: file.type || 'application/octet-stream', // Fallback for consistency
      ownerType,
      ownerId,
      assetType,
    }),
  });

  if (!response.ok) throw new Error('Failed to get upload URL');
  const { uploadUrl, cdnUrl } = await response.json();

  // 2. Upload directly to R2 using the presigned PUT URL
  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
  });

  if (!uploadResponse.ok) {
    // Optional: Call backend to cleanup the failed media record
    throw new Error('Cloudflare R2 upload failed');
  }

  return cdnUrl;
}