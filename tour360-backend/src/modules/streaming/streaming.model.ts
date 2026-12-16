export type {
  CreateHotspotInput,
  TriggerHotspotSpotlightInput,
  UpdateHotspotInput,
} from './streaming.schema';

export interface LiveKitTokenParams {
  roomName: string;
  identity: string;
  name: string;
  canPublish: boolean;
  canSubscribe: boolean;
}

export interface ValidateStreamKeyInput {
  path?: string;
  action?: string;
  query?: string;
  password?: string;
}
