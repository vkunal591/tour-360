import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { AuthenticatedPrincipal } from '../src/common/decorators/auth.decorators';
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

describe('Sprint 7 & 8 Decoupled Streaming, Socket.IO & WebXR VR Handoff', () => {
  it('blocks unbooked customer from joining a live tour session', async () => {
    const mockPrisma: any = {
      tourSession: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'sess-1',
          branchId: 'branch-1',
          tourPackageId: 'pkg-1',
          status: 'live',
          sessionType: 'live_public',
          language: 'en',
          destination: { id: 'dest-1', name: 'Jaipur', slug: 'jaipur', country: 'IN' },
          tourPackage: { id: 'pkg-1', title: 'Amber Fort 360', deliveryMode: 'live', hotspots: [] },
          streamSession: null,
        }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    const mockRedis: any = { get: jest.fn(), set: jest.fn() };
    const mockGateway: any = { emitSessionStatus: jest.fn(), listParticipants: jest.fn() };

    const service = new StreamingService(mockPrisma, mockRedis, mockGateway);

    await expect(service.joinSession('sess-1', customerPrincipal)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('returns decoupled HLS playback URL, valid HS256 LiveKit token, and hotspots for confirmed booking', async () => {
    process.env.LIVEKIT_API_KEY = 'test-lk-key';
    process.env.LIVEKIT_API_SECRET = 'test-lk-secret-32-chars-minimum';

    const mockPrisma: any = {
      tourSession: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'sess-1',
          branchId: 'branch-1',
          tourPackageId: 'pkg-1',
          status: 'live',
          sessionType: 'live_public',
          language: 'en',
          destination: { id: 'dest-1', name: 'Jaipur', slug: 'jaipur', country: 'IN' },
          tourPackage: {
            id: 'pkg-1',
            title: 'Amber Fort 360',
            deliveryMode: 'live',
            hotspots: [
              {
                id: 'hs-1',
                pitch: 10,
                yaw: 120,
                title: 'Sheesh Mahal',
                description: 'Hall of Mirrors architectural view',
                historicalFact: 'Built in 17th century',
              },
            ],
          },
          streamSession: {
            streamTopology: 'dual_stream',
            hlsPlaybackUrl: 'https://cdn.tour360.example.com/hls/live/sess-1/index.m3u8',
            livekitRoomName: 'tour-room-sess-1',
          },
        }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue({ id: 'bk-1' }),
      },
      mediaAsset: {
        findFirst: jest.fn().mockResolvedValue({ stereoLayout: 'top_bottom' }),
      },
    };
    const mockRedis: any = { get: jest.fn(), set: jest.fn() };
    const mockGateway: any = { emitSessionStatus: jest.fn(), listParticipants: jest.fn() };

    const service = new StreamingService(mockPrisma, mockRedis, mockGateway);
    const result = await service.joinSession('sess-1', customerPrincipal);

    expect(result.streamTopology).toBe('dual_stream');
    expect(result.stereoLayout).toBe('top_bottom');
    expect(result.hlsPlaybackUrl).toBe('https://cdn.tour360.example.com/hls/live/sess-1/index.m3u8');
    expect(result.hotspots).toHaveLength(1);
    expect(result.livekit.roomName).toBe('tour-room-sess-1');

    const [headerB64, payloadB64, sigB64] = result.livekit.subscriberToken.split('.');
    const expectedSig = crypto
      .createHmac('sha256', process.env.LIVEKIT_API_SECRET)
      .update(`${headerB64}.${payloadB64}`)
      .digest('base64url');
    expect(sigB64).toBe(expectedSig);

    const decodedPayload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    expect(decodedPayload.iss).toBe('test-lk-key');
    expect(decodedPayload.sub).toBe('cust-1');
    expect(decodedPayload.video.room).toBe('tour-room-sess-1');
    expect(decodedPayload.video.canPublish).toBe(false);
    expect(decodedPayload.video.canSubscribe).toBe(true);
  });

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
        upsert: jest.fn().mockImplementation(async ({ create }: any) => ({
          ...create,
        })),
        findFirst: jest.fn().mockImplementation(async ({ where }: any) =>
          where.mediamtxStreamPath === 'live/sess-2' && where.streamPublishKey === 'valid-key'
            ? { tourSessionId: 'sess-2', status: 'broadcasting' }
            : null,
        ),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue({ id: 'bk-2' }),
      },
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

    // Cross-branch guide cannot start branch-1 session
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

    // VR handoff code stored in Redis
    const handoff = await service.createVrHandoff('sess-2', customerPrincipal);
    expect(handoff.vrUrl).toContain(`/virtual-tour/sess-2?handoff=${handoff.code}`);
    expect(redisStore.has(`vr_handoff:${handoff.code}`)).toBe(true);

    // MediaMTX stream key validation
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
