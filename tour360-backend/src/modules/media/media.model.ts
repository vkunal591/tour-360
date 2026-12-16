import { MediaAssetType, MediaOwnerType, StereoLayout } from '@prisma/client';

export type MediaStereoLayout = StereoLayout;

export interface CreatePresignedUploadInput {
  ownerType: MediaOwnerType;
  ownerId: string;
  assetType: MediaAssetType;
  fileName: string;
  contentType: string;
  fileSize: number;
  stereoLayout?: StereoLayout;
}
