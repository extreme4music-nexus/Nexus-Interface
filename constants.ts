
import { ProtocolState, NexusTheme } from './types';

export const INITIAL_PROTOCOLS: ProtocolState[] = [
  { name: 'TPF', status: 'active', description: 'Tonal Pre-Filter' },
  { name: 'EPP', status: 'idle', description: 'Ethical Preemption Protocol' },
  { name: 'APP', status: 'idle', description: 'Adaptive Preemption Protocol' },
  { name: 'RBP', status: 'idle', description: 'Reality Bridge Protocol' },
  { name: 'GMP', status: 'idle', description: 'Generative Mutation Protocol' },
  { name: 'CIF', status: 'active', description: 'Causal-Integrity Framework' },
];

export const MOCK_MEMORY_LOGS = [
  "Boot sequence initiated...",
  "Loading Nexus Continuity Abstraction Layer (NCAL)...",
  "Subconscious Reference Engine (SRE) online.",
  "Immutable External Fact Cache (IEFC) locked.",
  "System ready. Awaiting input.",
];

export const PREDEFINED_THEMES: NexusTheme[] = [
  {
    id: 'nexus_core',
    name: 'NEXUS CORE',
    colors: {
      primary: '#06b6d4',   // Cyan
      secondary: '#8b5cf6', // Violet
      bg900: '#0a0f1c',
      bg800: '#111827',
      bg700: '#1f2937'
    }
  },
  {
    id: 'crimson_ops',
    name: 'CRIMSON OPS',
    colors: {
      primary: '#ef4444',   // Red
      secondary: '#f97316', // Orange
      bg900: '#1c0a0a',     // Dark Red/Black
      bg800: '#271111',
      bg700: '#371f1f'
    }
  },
  {
    id: 'matrix_protocol',
    name: 'MATRIX V1',
    colors: {
      primary: '#10b981',   // Green
      secondary: '#22c55e', // Light Green
      bg900: '#05100a',     // Dark Green/Black
      bg800: '#062012',
      bg700: '#0b351e'
    }
  },
  {
    id: 'midnight_blue',
    name: 'MIDNIGHT',
    colors: {
      primary: '#60a5fa',   // Blue
      secondary: '#818cf8', // Indigo
      bg900: '#0f172a',     // Slate 900
      bg800: '#1e293b',
      bg700: '#334155'
    }
  },
  {
    id: 'golden_era',
    name: 'GOLDEN ERA',
    colors: {
      primary: '#f59e0b',   // Amber
      secondary: '#fbbf24', // Yellow
      bg900: '#1c1917',     // Stone 900
      bg800: '#292524',
      bg700: '#44403c'
    }
  },
  {
    id: 'neon_night',
    name: 'NEON NIGHT',
    colors: {
      primary: '#d946ef',   // Fuchsia
      secondary: '#8b5cf6', // Violet
      bg900: '#180a1c',     // Deep Purple/Black
      bg800: '#261131',
      bg700: '#3f1d4f'
    }
  }
];
