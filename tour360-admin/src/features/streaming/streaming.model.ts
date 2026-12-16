export interface BranchSessionOption {
  id: string;
  sessionType: string;
  language: string;
  startAtUtc: string;
  capacityTotal: number;
  capacityBooked: number;
  status: string;
  tourPackage?: { id: string; title: string };
  destination?: { id: string; name: string };
  guide?: { id: string; fullName: string } | null;
}

export interface StartSessionResult {
  tourSessionId: string;
  status: string;
  streamTopology: string;
  mediamtx: {
    streamPath: string;
    streamPublishKey: string;
    rtmpIngestUrl: string;
    srtIngestUrl: string;
    hlsPlaybackUrl: string;
  };
  livekit: {
    url: string;
    roomName: string;
    publisherToken: string;
  };
}

export interface ParticipantsResult {
  sessionId: string;
  capacityTotal: number;
  capacityBooked: number;
  connectedCount: number;
  participants: Array<{ fullName: string; role: string }>;
}
