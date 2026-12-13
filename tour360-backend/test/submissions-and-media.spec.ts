import { BadRequestException, ConflictException } from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import { MediaService } from '../src/modules/media/media.service';
import { SubmissionsService } from '../src/modules/submissions/submissions.service';

describe('Sprint 2 Submissions & Media Services', () => {
  it('SubmissionsService enforces state transitions and writes approval logs', async () => {
    const mockTx: any = {
      destination: {
        update: jest.fn().mockResolvedValue({
          id: 'd-1',
          approvalStatus: ApprovalStatus.approved,
        }),
      },
      approvalLog: { create: jest.fn().mockResolvedValue({}) },
    };

    const mockPrisma: any = {
      destination: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'd-1',
          createdByBranchId: 'b-1',
          approvalStatus: ApprovalStatus.pending_approval,
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new SubmissionsService(mockPrisma);
    const principal: any = {
      userId: 'admin-1',
      resolved: { roles: [{ slug: 'branch_administrator' }] },
    };

    // Reject without reason must fail
    await expect(
      service.transitionSubmission('destination', 'd-1', 'reject', principal, ''),
    ).rejects.toThrow(BadRequestException);

    // Approve pending_approval succeeds and records approvalLog
    const res = await service.transitionSubmission(
      'destination',
      'd-1',
      'approve',
      principal,
      'Verified historical details',
    );
    expect(res.approvalStatus).toBe(ApprovalStatus.approved);
    expect(mockTx.approvalLog.create).toHaveBeenCalledTimes(1);

    // Approving an already-published item must throw ConflictException
    mockPrisma.destination.findUnique.mockResolvedValueOnce({
      id: 'd-1',
      createdByBranchId: 'b-1',
      approvalStatus: ApprovalStatus.published,
    });
    await expect(
      service.transitionSubmission('destination', 'd-1', 'approve', principal),
    ).rejects.toThrow(ConflictException);
  });

  it('MediaService generates Cloudflare R2 storage key and CDN URL without storing binary in DB', async () => {
    const r2EnvKeys = ['R2_ENDPOINT', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_PUBLIC_CDN_URL', 'R2_BUCKET'] as const;
    const previousR2Env = Object.fromEntries(r2EnvKeys.map((key) => [key, process.env[key]]));
    process.env.R2_ENDPOINT = 'https://account.r2.example.test';
    process.env.R2_ACCESS_KEY_ID = 'test-access-key';
    process.env.R2_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.R2_PUBLIC_CDN_URL = 'https://cdn.example.test';
    process.env.R2_BUCKET = 'tour360-test-media';

    const storedAssets = new Map<string, any>();
    const mockPrisma: any = {
      mediaAsset: {
        create: jest.fn().mockImplementation(({ data }: any) => {
          const asset = { id: 'asset-1', ...data };
          storedAssets.set(asset.id, asset);
          return Promise.resolve(asset);
        }),
        findUnique: jest.fn().mockImplementation(({ where }: any) => Promise.resolve(storedAssets.get(where.id) ?? null)),
        update: jest.fn().mockImplementation(({ where, data }: any) => {
          const asset = { ...storedAssets.get(where.id), ...data };
          storedAssets.set(where.id, asset);
          return Promise.resolve(asset);
        }),
        delete: jest.fn().mockImplementation(({ where }: any) => Promise.resolve(storedAssets.get(where.id))),
      },
    };
    try {
      const media = new MediaService(mockPrisma);
      const result = await media.createPresignedUpload({
        ownerType: 'destination',
        ownerId: '11111111-1111-4111-8111-111111111111',
        assetType: 'video_360',
        fileName: 'taj sunrise.mp4',
        contentType: 'video/mp4',
        fileSize: 1024,
        stereoLayout: 'mono',
      });

      expect(result.assetId).toBe('asset-1');
      expect(result.storageKey).toContain('destination/11111111-1111-4111-8111-111111111111/');
      expect(result.cdnUrl).toContain(result.storageKey);
      expect(result.uploadUrl).toContain('account.r2.example.test');
      expect(storedAssets.get('asset-1').metadata).toMatchObject({
        uploadProvider: 'cloudflare-r2',
        uploadStatus: 'pending',
        contentType: 'video/mp4',
        fileSizeBytes: 1024,
      });

      const mediaClient = (media as any).s3;
      jest.spyOn(mediaClient, 'send').mockResolvedValue({ ContentLength: 1024, ContentType: 'video/mp4' });
      const completed = await media.completePresignedUpload('asset-1');
      expect(completed.metadata).toMatchObject({ uploadStatus: 'complete', fileSizeBytes: 1024 });
      expect(mediaClient.send).toHaveBeenCalledTimes(1);

      await media.deleteMedia('asset-1');
      expect(mediaClient.send).toHaveBeenCalledTimes(2);
      expect(mockPrisma.mediaAsset.delete).toHaveBeenCalledWith({ where: { id: 'asset-1' } });
    } finally {
      for (const key of r2EnvKeys) {
        const previousValue = previousR2Env[key];
        if (previousValue === undefined) delete process.env[key];
        else process.env[key] = previousValue;
      }
    }
  });

  it('MediaService rejects unsupported MIME types and oversized files before creating records', async () => {
    const r2EnvKeys = ['R2_ENDPOINT', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_PUBLIC_CDN_URL'] as const;
    const previousR2Env = Object.fromEntries(r2EnvKeys.map((key) => [key, process.env[key]]));
    process.env.R2_ENDPOINT = 'https://account.r2.example.test';
    process.env.R2_ACCESS_KEY_ID = 'test-access-key';
    process.env.R2_SECRET_ACCESS_KEY = 'test-secret-key';
    process.env.R2_PUBLIC_CDN_URL = 'https://cdn.example.test';
    const create = jest.fn();
    const media = new MediaService({ mediaAsset: { create } } as any);

    try {
      await expect(media.createPresignedUpload({
        ownerType: 'destination',
        ownerId: '11111111-1111-4111-8111-111111111111',
        assetType: 'image',
        fileName: 'bad.svg',
        contentType: 'image/svg+xml',
        fileSize: 100,
      })).rejects.toThrow(BadRequestException);

      await expect(media.createPresignedUpload({
        ownerType: 'destination',
        ownerId: '11111111-1111-4111-8111-111111111111',
        assetType: 'image',
        fileName: 'too-large.png',
        contentType: 'image/png',
        fileSize: 26 * 1024 * 1024,
      })).rejects.toThrow(BadRequestException);

      expect(create).not.toHaveBeenCalled();
    } finally {
      for (const key of r2EnvKeys) {
        const previousValue = previousR2Env[key];
        if (previousValue === undefined) delete process.env[key];
        else process.env[key] = previousValue;
      }
    }
  });
});
