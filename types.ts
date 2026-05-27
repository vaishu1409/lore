
export interface Source {
  title: string;
  uri: string;
}

export interface MediaLore {
  description: string;
  context: string;
  url?: string;
}

export interface DecodeResult {
  term: string;
  interpretation: string[];
  originSignal: string[];
  howUsed: string[];
  socialSignal: string[];
  competingReads: string[];
  lifecycleStatus: string;
  systemNote: string;
  mediaLore: MediaLore[];
  sources: Source[];
  rawResponse: string;
}

export interface HistoryItem {
  id: string;
  input: string;
  timestamp: number;
  result: DecodeResult;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
