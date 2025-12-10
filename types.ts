
export type MessageRole = 'user' | 'nexus';

export interface Attachment {
  type: 'image' | 'video' | 'audio';
  url?: string;
  data?: string; // base64
  mimeType?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  protocolsTriggered?: string[];
  mode?: 'Standard' | 'Creative' | 'EthicalRefusal';
  technicalDetails?: string;
  attachments?: Attachment[];
}

export interface ProtocolState {
  name: string;
  status: 'idle' | 'active' | 'alert' | 'complete';
  description: string;
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  source: string;
}

export interface TPFConfig {
  tone: string;
  verbosity: string;
  creative_divergence: number;
}

export interface NexusProfile {
  id: string;
  keyword: string;
  tpf_config: TPFConfig;
  description?: string;
  protocols: string[]; // Added to link profiles to protocol activation
}

export interface GovernorState {
  mode: 'AUTOMATIC' | 'MANUAL_OVERRIDE';
  activeProfileId: string;
  weights: {
    creativeDivergence: number;
    emotionalResonance: number;
    rigor: number;
  };
}

export interface NexusTheme {
  id: string;
  name: string;
  colors: {
    primary: string; // hex
    secondary: string; // hex
    bg900: string; // hex
    bg800: string; // hex
    bg700: string; // hex
  }
}

export type NexusModel = 
  | 'gemini-2.5-flash' 
  | 'gemini-3-pro-preview'
  | 'gemini-2.5-flash-image'
  | 'veo-3.1-fast-generate-preview';

export type UserRole = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash?: string; // Simulated hash
  provider: 'email' | 'google';
}

export interface NexusState {
  currentUser: User | null;
  isArchitectMode: boolean;
  isLiveActive: boolean;
  audioOutputEnabled: boolean;
  selectedModel: NexusModel;
  activeProtocols: ProtocolState[];
  systemHealth: number;
  governor: GovernorState;
  availableProfiles: NexusProfile[];
}
