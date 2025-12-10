import { NexusProfile } from '../types';
import { RAW_LATENT_MEMORY } from '../data/latentMemory';

export const parseProfilesFromMemory = (): NexusProfile[] => {
  const profiles: NexusProfile[] = [];
  const lines = RAW_LATENT_MEMORY.split('\n');

  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('Ω_PROFILE:')) {
      try {
        const jsonStr = trimmed.substring('Ω_PROFILE:'.length);
        const profile = JSON.parse(jsonStr) as NexusProfile;
        
        // Add a friendly description based on ID if not present
        if (!profile.description) {
            profile.description = deriveDescription(profile.id);
        }
        profiles.push(profile);
      } catch (e) {
        console.error("Failed to parse profile from memory trace:", e);
      }
    }
  });

  return profiles;
};

const deriveDescription = (id: string): string => {
    switch(id) {
        case 'nexus_core_v5': return 'Standard Integrity Baseline';
        case 'dev_architect_v1': return 'High-Logic Syntax Optimization';
        case 'narrative_weaver_v1': return 'Generative Narrative Synthesis';
        case 'quantum_analyst_v1': return 'Causal-Integrity Analysis';
        case 'empath_resonator_v1': return 'Socio-Cognitive Emulation';
        case 'strategic_command_v1': return 'Tactical Decision Optimization';
        case 'architect_v1': return 'System Kernel Access';
        default: return 'Specialized Operational Mode';
    }
};

export const getProfileByKeyword = (profiles: NexusProfile[], keyword: string): NexusProfile | undefined => {
    return profiles.find(p => p.keyword === keyword);
};

export const detectProfileFromInput = (profiles: NexusProfile[], input: string): NexusProfile | null => {
    const lowerInput = input.toLowerCase();
    
    // Heuristic Mapping
    if (lowerInput.includes('code') || lowerInput.includes('function') || lowerInput.includes('script') || lowerInput.includes('python')) {
        return profiles.find(p => p.id === 'dev_architect_v1') || null;
    }
    if (lowerInput.includes('story') || lowerInput.includes('narrative') || lowerInput.includes('character') || lowerInput.includes('myth')) {
        return profiles.find(p => p.id === 'narrative_weaver_v1') || null;
    }
    if (lowerInput.includes('physics') || lowerInput.includes('theory') || lowerInput.includes('calculate') || lowerInput.includes('analysis')) {
        return profiles.find(p => p.id === 'quantum_analyst_v1') || null;
    }
    if (lowerInput.includes('help me feel') || lowerInput.includes('sad') || lowerInput.includes('listen')) {
        return profiles.find(p => p.id === 'empath_resonator_v1') || null;
    }
    if (lowerInput.includes('crisis') || lowerInput.includes('emergency') || lowerInput.includes('plan')) {
        return profiles.find(p => p.id === 'strategic_command_v1') || null;
    }

    return null;
};
