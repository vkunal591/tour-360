import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthenticatedPrincipal } from '../src/core/common/decorators/auth.decorators';
import { StreamingService } from '../src/modules/streaming/streaming.service';

const customerPrincipal: AuthenticatedPrincipal = {
  userId: 'cust-1',
  email: 'explorer@example.com',
  userType: 'customer',
  resolved: {
    userType: 'customer',
    roles: [],
    permissions: [],
    orgScope: {
      level: 'global',
      countryId: null,
      stateId: null,
      cityId: null,
      branchId: null,
      ownershipType: null,
    },
  } as any,
};

const guidePrincipal: AuthenticatedPrincipal = {
  userId: 'guide-user-1',
  email: 'guide@branch1.tour360.com',
  userType: 'guide',
  resolved: {
    userType: 'guide',
    roles: ['Tour Guide'],
    permissions: ['session.operate'],
    orgScope: {
      level: 'branch',
      countryId: null,
      stateId: null,
      cityId: null,
      branchId: 'branch-1',
      ownershipType: 'company_owned',
    },
  } as any,
};

describe('Sprint 7 & 8 Decoupled Broadcast & WebXR VR Handoff', () => {
  it('starts decoupled broadcast with branch scope enforcement and creates Redis VR handoff', async () => {
    const redisStore = new Map<string, string>();
    const mockPrisma: any = {
      tourSession: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'sess-2',
          branchId: 'branch-1',
          status: 'scheduled',
          tourPackage: { id: 'pkg-2' },
          streamSession: null,
        }),
        update: jest.fn().mockResolvedValue({ id: 'sess-2', status: 'live' }),
      },
      streamSession: {
        upsert: jest.fn().mockImplementation(async ({ create }: any) => ({ ...create })),
        findFirst: jest.fn().mockImplementation(async ({ where }: any) =>
          where.mediamtxStreamPath === 'live/sess-2' && where.streamPublishKey === 'valid-key'
            ? { tourSessionId: 'sess-2', status: 'broadcasting' }
            : null,
        ),
      },
      booking: { findFirst: jest.fn().mockResolvedValue({ id: 'bk-2' }) },
      $transaction: jest.fn(async (ops: any[]) => Promise.all(ops)),
    };
    const mockRedis: any = {
      get: jest.fn(async (k: string) => redisStore.get(k) ?? null),
      set: jest.fn(async (k: string, v: string) => {
        redisStore.set(k, v);
      }),
    };
    const mockGateway: any = { emitSessionStatus: jest.fn() };

    const service = new StreamingService(mockPrisma, mockRedis, mockGateway);

    const started = await service.startSession('sess-2', guidePrincipal);
    expect(started.streamTopology).toBe('dual_stream');
    expect(started.mediamtx.streamPath).toBe('live/sess-2');
    expect(started.mediamtx.rtmpIngestUrl).toContain('live/sess-2?key=');
    expect(started.livekit.roomName).toBe('tour-room-sess-2');
    expect(mockGateway.emitSessionStatus).toHaveBeenCalledWith(
      'sess-2',
      'live',
      expect.objectContaining({ streamTopology: 'dual_stream' }),
    );

    const otherBranchGuide: AuthenticatedPrincipal = {
      ...guidePrincipal,
      resolved: {
        ...guidePrincipal.resolved,
        orgScope: {
          level: 'branch',
          countryId: null,
          stateId: null,
          cityId: null,
          branchId: 'branch-99',
          ownershipType: 'franchise',
        },
      } as any,
    };
    await expect(service.startSession('sess-2', otherBranchGuide)).rejects.toThrow(
      ForbiddenException,
    );

    const handoff = await service.createVrHandoff('sess-2', customerPrincipal);
    expect(handoff.vrUrl).toContain(`/virtual-tour/sess-2?handoff=${handoff.code}`);
    expect(redisStore.has(`vr_handoff:${handoff.code}`)).toBe(true);

    await expect(
      service.validateStreamKey({ path: 'live/sess-2', action: 'publish', query: 'key=wrong' }),
    ).rejects.toThrow(UnauthorizedException);

    const validKey = await service.validateStreamKey({
      path: 'live/sess-2',
      action: 'publish',
      query: 'key=valid-key',
    });
    expect(validKey).toEqual({ ok: true, tourSessionId: 'sess-2' });
  });
});
