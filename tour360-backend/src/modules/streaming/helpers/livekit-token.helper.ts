import * as crypto from 'crypto';
import { LiveKitTokenParams } from '../streaming.model';

export function signLiveKitJwt(params: LiveKitTokenParams): string {
  const apiKey = process.env.LIVEKIT_API_KEY ?? 'devkey';
  const apiSecret = process.env.LIVEKIT_API_SECRET ?? 'devsecret';
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
    'base64url',
  );
  const payload = Buffer.from(
    JSON.stringify({
      iss: apiKey,
      sub: params.identity,
      name: params.name,
      nbf: now - 5,
      iat: now,
      exp: now + 6 * 3600,
      video: {
        roomJoin: true,
        room: params.roomName,
        canPublish: params.canPublish,
        canSubscribe: params.canSubscribe,
        canPublishData: true,
      },
    }),
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return `${header}.${payload}.${signature}`;
}

export function buildMediaMtxUrls(streamPath: string, publishKey: string, hlsPlaybackUrl: string) {
  const rtmpBase = (
    process.env.MEDIAMTX_RTMP_URL ?? 'rtmp://stream.tour360.example.com:1935'
  ).replace(/\/$/, '');
  const srtBase = (
    process.env.MEDIAMTX_SRT_URL ?? 'srt://stream.tour360.example.com:8890'
  ).replace(/\/$/, '');

  return {
    streamPath,
    streamPublishKey: publishKey,
    rtmpIngestUrl: `${rtmpBase}/${streamPath}?key=${publishKey}`,
    srtIngestUrl: `${srtBase}?streamid=publish:${streamPath}::key=${publishKey}`,
    hlsPlaybackUrl,
  };
}
