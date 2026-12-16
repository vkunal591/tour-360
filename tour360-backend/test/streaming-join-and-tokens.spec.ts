import { ForbiddenException } from '@nestjs/common';
import * as crypto from 'crypto';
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

describe('Sprint 7 & 8 Streaming Join & LiveKit Token Verification', () => {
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
      booking: { findFirst: jest.fn().mockResolvedValue(null) },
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
      booking: { findFirst: jest.fn().mockResolvedValue({ id: 'bk-1' }) },
      mediaAsset: { findFirst: jest.fn().mockResolvedValue({ stereoLayout: 'top_bottom' }) },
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
});
