
import React from 'react';
import { ProtocolState, UserRole } from '../types';
import { Activity, Shield, Cpu, Zap, Radio, Database, Lock } from 'lucide-react';

interface ProtocolMonitorProps {
  protocols: ProtocolState[];
  fusionIndex: number;
  onToggleProtocol?: (name: string) => void;
  userRole?: UserRole;
}

const getIcon = (name: string) => {
  switch (name) {
    case 'EPP': return <Shield className="w-4 h-4" />;
    case 'APP': return <Cpu className="w-4 h-4" />;
    case 'GMP': return <Zap className="w-4 h-4" />;
    case 'RBP': return <Radio className="w-4 h-4" />;
    case 'CIF': return <Database className="w-4 h-4" />;
    default: return <Activity className="w-4 h-4" />;
  }
};

const getColor = (status: string) => {
  switch (status) {
    case 'active': return 'text-nexus-primary border-nexus-primary shadow-[0_0_10px_rgba(6,182,212,0.3)] bg-nexus-primary/10';
    case 'alert': return 'text-nexus-alert border-nexus-alert shadow-[0_0_10px_rgba(239,68,68,0.3)] bg-nexus-alert/10';
    case 'complete': return 'text-nexus-success border-nexus-success bg-nexus-success/10';
    default: return 'text-gray-500 border-gray-800 bg-gray-900/50';
  }
};

const ProtocolMonitor: React.FC<ProtocolMonitorProps> = ({ protocols, fusionIndex, onToggleProtocol, userRole = 'user' }) => {
  const isAdmin = userRole === 'admin';

  return (
    <div className="bg-nexus-800 rounded-lg p-4 border border-nexus-700 h-full flex flex-col">
      <h3 className="text-nexus-primary font-mono text-sm mb-4 flex items-center gap-2 justify-between">
        <span className="flex items-center gap-2"><Activity className="w-4 h-4" /> SYSTEM_VITALITY & FUSION</span>
        {!isAdmin && <Lock size={12} className="text-gray-500" />}
      </h3>

      <div className="mb-6">
        <div className="flex justify-between text-xs font-mono text-gray-400 mb-2">
          <span>STANDARD</span>
          <span>FUSION_INDEX</span>
          <span>CREATIVE</span>
        </div>
        <div className="h-2 bg-gray-900 rounded-full overflow-hidden relative border border-gray-700">
            {/* The bar */}
            <div 
                className="h-full bg-gradient-to-r from-nexus-primary to-nexus-secondary transition-all duration-1000 ease-in-out relative"
                style={{ width: `${fusionIndex * 100}%` }}
            >
                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white opacity-50 shadow-[0_0_10px_white]"></div>
            </div>
        </div>
        <div className="mt-1 flex justify-between font-mono text-xs">
            <span className="text-nexus-primary">STABILITY</span>
            <span className="text-nexus-secondary">{(fusionIndex * 100).toFixed(0)}%</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 overflow-y-auto pr-1 custom-scrollbar">
        {protocols.map((p) => (
          <button 
            key={p.name}
            onClick={() => isAdmin && onToggleProtocol && onToggleProtocol(p.name)}
            disabled={!isAdmin}
            className={`p-3 rounded border transition-all duration-500 text-left relative group ${getColor(p.status)} ${isAdmin ? 'hover:brightness-110 active:scale-95' : 'cursor-not-allowed opacity-80'}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold font-mono text-xs">{p.name}</span>
              {getIcon(p.name)}
            </div>
            <div className="text-[10px] opacity-80 font-mono leading-tight">
                {p.status.toUpperCase()}
            </div>
          </button>
        ))}
      </div>
      
      {!isAdmin && (
        <div className="mt-2 text-[10px] text-gray-500 font-mono text-center border-t border-gray-700 pt-2">
            CORE_ADJUSTMENTS_RESTRICTED
        </div>
      )}
    </div>
  );
};

export default ProtocolMonitor;
