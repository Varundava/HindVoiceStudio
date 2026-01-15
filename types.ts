
export interface VoiceClip {
  id: string;
  text: string;
  timestamp: number;
  audioBlob: Blob;
  audioUrl: string;
  duration: number;
  voiceName: VoiceName;
  pacing: string;
}

export enum VoiceName {
  Puck = 'Puck', // Male
  Charon = 'Charon', // Male
  Kore = 'Kore', // Female
  Fenrir = 'Fenrir', // Male
  Zephyr = 'Zephyr' // Female
}

export const VoiceMetadata: Record<VoiceName, { gender: 'male' | 'female', label: string }> = {
  [VoiceName.Puck]: { gender: 'male', label: 'Puck (Natural Male)' },
  [VoiceName.Charon]: { gender: 'male', label: 'Charon (Deep Male)' },
  [VoiceName.Fenrir]: { gender: 'male', label: 'Fenrir (Strong Male)' },
  [VoiceName.Kore]: { gender: 'female', label: 'Kore (Natural Female)' },
  [VoiceName.Zephyr]: { gender: 'female', label: 'Zephyr (Soft Female)' }
};

export interface GenerationSettings {
  voiceName: VoiceName;
  pacing: 'slow' | 'medium-slow' | 'medium' | 'fast';
  tone: string;
}

export interface TranscriptionResult {
  id: string;
  text: string;
  timestamp: number;
  fileName: string;
  mimeType: string;
}

export type AppTab = 'studio' | 'transcribe';
