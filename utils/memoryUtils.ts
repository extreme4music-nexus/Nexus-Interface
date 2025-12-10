import { SystemLogEntry } from '../types';

export const parseLatentMemory = (rawMemory: string): SystemLogEntry[] => {
  if (!rawMemory) return [];
  const lines = rawMemory.split('\n');
  const logs: SystemLogEntry[] = [];
  let currentEntry: Partial<SystemLogEntry> | null = null;
  let buffer = '';

  const finalizeEntry = () => {
    if (currentEntry && (currentEntry.message || buffer)) {
        logs.push({
            id: `mem-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: currentEntry.timestamp || new Date().toISOString(),
            level: 'info',
            message: currentEntry.message || buffer.trim(),
            source: 'LatentMemory'
        });
        currentEntry = null;
        buffer = '';
    }
  };

  lines.forEach(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('#Dynamic Memory Log') || trimmed.startsWith('# Mandated Architect') || trimmed.startsWith('#Mandated Architect')) {
        finalizeEntry();
        currentEntry = { source: 'LatentMemory' };
    } else if (trimmed.startsWith('Session:')) {
        // Start of a new logical block often
        if (currentEntry && buffer) finalizeEntry(); 
        currentEntry = { source: 'LatentMemory' };
        buffer += trimmed + ' ';
    } else if (trimmed.startsWith('Time:')) {
         // Prefer Time field for timestamp
         const timeStr = trimmed.replace('Time:', '').trim();
         if (currentEntry) currentEntry.timestamp = timeStr;
         buffer += trimmed + ' ';
    } else if (trimmed.startsWith('Date:')) {
        // Use Date if no timestamp yet
        const dateStr = trimmed.replace('Date:', '').trim();
        if (currentEntry && !currentEntry.timestamp) currentEntry.timestamp = dateStr; 
        buffer += trimmed + ' ';
    } else if (trimmed.startsWith('Fact:') || trimmed.startsWith('Ω_FACT:')) {
        buffer += '\n' + trimmed;
    } else if (trimmed !== '') {
        buffer += trimmed + ' ';
    }
  });
  
  finalizeEntry();
  
  // Filter out empty logs and limit initial load if necessary
  return logs.filter(l => l.message && l.message.length > 5);
};