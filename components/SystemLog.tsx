import React, { useEffect, useRef } from 'react';
import { SystemLogEntry } from '../types';
import { Terminal } from 'lucide-react';

interface SystemLogProps {
  logs: SystemLogEntry[];
}

const SystemLog: React.FC<SystemLogProps> = ({ logs }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getLogColor = (level: string) => {
    switch (level) {
      case 'error': return 'text-nexus-alert';
      case 'warning': return 'text-orange-400';
      case 'success': return 'text-nexus-success';
      default: return 'text-gray-400';
    }
  };

  const formatTimestamp = (ts: string) => {
    if (!ts) return '00:00:00';
    if (ts.includes('T')) {
        const parts = ts.split('T');
        if (parts[1]) {
            return parts[1].split('.')[0];
        }
    }
    if (ts.includes(':') && ts.length < 20) {
        return ts.split(' ')[0];
    }
    return 'LOG'; 
  };

  return (
    <div className="bg-nexus-900 rounded-lg border border-nexus-700 h-full flex flex-col font-mono text-xs overflow-hidden">
      <div className="p-2 border-b border-nexus-700 bg-nexus-800 flex items-center gap-2">
        <Terminal className="w-3 h-3 text-gray-400" />
        <span className="text-gray-400 font-bold">DYNAMICMEMORY.LOG</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {logs.map((log) => (
          <div key={log.id} className="flex flex-col sm:flex-row sm:gap-2 leading-tight border-b border-gray-800/50 pb-1 last:border-0 sm:border-0">
            <div className="flex gap-2 text-[10px] opacity-70">
                <span className="text-gray-500 min-w-[50px]">[{formatTimestamp(log.timestamp)}]</span>
                <span className="text-nexus-primary min-w-[80px]">[{log.source}]</span>
            </div>
            <span className={`${getLogColor(log.level)} break-words sm:break-all`}>
              {log.level === 'error' ? '>> ' : '> '}
              {log.message}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
};

export default SystemLog;