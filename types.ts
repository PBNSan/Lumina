
export interface LandmarkIdentity {
  name: string;
  location: string;
  confidence: number;
}

export interface LandmarkHistory {
  description: string;
  funFacts: string[];
  sources: Array<{ title: string; uri: string }>;
  narrativeScript: string;
}

export interface TourState {
  step: 'idle' | 'analyzing' | 'searching' | 'presenting';
  imagePreview: string | null;
  identity: LandmarkIdentity | null;
  history: LandmarkHistory | null;
  audioBlob: Blob | null;
  error: string | null;
}

export enum VoiceName {
  Kore = 'Kore',
  Puck = 'Puck',
  Charon = 'Charon',
  Fenrir = 'Fenrir',
  Zephyr = 'Zephyr'
}
