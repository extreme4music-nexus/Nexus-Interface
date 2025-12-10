
import React, { useState, useEffect } from 'react';
import { NexusProfile, GovernorState, UserRole, ProtocolState } from '../types';
import { Sliders, Cpu, Lock, Zap, Brain, Shield, ChevronDown, Save, Trash2, FileJson, FolderOpen, Plus, RefreshCw } from 'lucide-react';

interface GovernorPreset {
    id: string;
    name: string;
    weights: {
        creativeDivergence: number;
        emotionalResonance: number;
        rigor: number;
    };
    activeProtocols: Record<string, string>; // name -> status
    activeProfileId: string;
}

interface ProfileGovernorProps {
  governor: GovernorState;
  profiles: NexusProfile[];
  currentProtocols: ProtocolState[];
  onManualWeightChange: (key: keyof GovernorState['weights'], value: number) => void;
  onGovernorModeToggle: () => void;
  onProfileSelect: (id: string) => void;
  onPresetLoad: (weights: GovernorPreset['weights'], protocols: Record<string, string>, profileId: string) => void;
  isArchitectMode: boolean;
  userRole?: UserRole;
}

const ProfileGovernor: React.FC<ProfileGovernorProps> = ({ 
    governor, 
    profiles, 
    currentProtocols,
    onManualWeightChange, 
    onGovernorModeToggle,
    onProfileSelect,
    onPresetLoad,
    isArchitectMode,
    userRole = 'user'
}) => {
  const activeProfile = profiles.find(p => p.id === governor.activeProfileId) || profiles[0];
  const isAdmin = userRole === 'admin';
  
  const [presets, setPresets] = useState<GovernorPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [activeTab, setActiveTab] = useState<'tuner' | 'presets'>('tuner');

  // Load presets from local storage on mount
  useEffect(() => {
      try {
          const saved = localStorage.getItem('nexus_governor_presets');
          if (saved) {
              setPresets(JSON.parse(saved));
          }
      } catch (e) {
          console.error("Failed to load presets", e);
      }
  }, []);

  const handleSavePreset = () => {
      if (!newPresetName.trim()) return;
      
      // Map current protocols to simple object
      const protocolMap: Record<string, string> = {};
      currentProtocols.forEach(p => {
          protocolMap[p.name] = p.status;
      });

      const newPreset: GovernorPreset = {
          id: Date.now().toString(),
          name: newPresetName.trim(),
          weights: { ...governor.weights },
          activeProtocols: protocolMap,
          activeProfileId: governor.activeProfileId
      };
      
      const updatedPresets = [...presets, newPreset];
      setPresets(updatedPresets);
      localStorage.setItem('nexus_governor_presets', JSON.stringify(updatedPresets));
      setNewPresetName('');
  };

  const handleLoadPreset = (preset: GovernorPreset) => {
      onPresetLoad(preset.weights, preset.activeProtocols, preset.activeProfileId);
  };

  const handleDeletePreset = (id: string) => {
      const updatedPresets = presets.filter(p => p.id !== id);
      setPresets(updatedPresets);
      localStorage.setItem('nexus_governor_presets', JSON.stringify(updatedPresets));
  };

  const slidersDisabled = !isAdmin;

  return (
    <div className="bg-nexus-800 rounded-lg p-4 border border-nexus-700 h-full flex flex-col relative overflow-hidden">
      {/* Header with Mode Toggle */}
      <div className="flex items-center justify-between mb-4 z-10">
        <h3 className="text-nexus-primary font-mono text-sm flex items-center gap-2">
          <Brain className="w-4 h-4" /> PROFILE_GOVERNOR
        </h3>
        <button 
            onClick={onGovernorModeToggle}
            className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all uppercase tracking-wider ${
            governor.mode === 'AUTOMATIC' 
            ? 'bg-nexus-success/10 text-nexus-success border-nexus-success/30 hover:bg-nexus-success/20' 
            : 'bg-nexus-alert/10 text-nexus-alert border-nexus-alert/30 hover:bg-nexus-alert/20'
        }`}>
            {governor.mode}
        </button>
      </div>

      {/* Active Profile Card / Selector */}
      <div className="bg-nexus-900/50 border border-nexus-700 rounded p-3 mb-4 relative z-10 group shrink-0">
          <div className="absolute top-2 right-2 opacity-20 group-hover:opacity-40 transition-opacity">
              <Cpu className="w-12 h-12 text-nexus-primary" />
          </div>
          
          <div className="text-[10px] text-gray-400 font-mono mb-1 flex justify-between">
              <span>ACTIVE CONFIGURATION</span>
              {isArchitectMode && <Lock size={10} className="text-nexus-alert" />}
          </div>

          <div className="relative">
              <select 
                value={governor.activeProfileId}
                onChange={(e) => onProfileSelect(e.target.value)}
                disabled={governor.mode === 'AUTOMATIC' && !isArchitectMode}
                className="w-full bg-transparent text-lg font-bold text-gray-100 font-mono tracking-wide appearance-none focus:outline-none disabled:cursor-not-allowed py-1 pr-6 cursor-pointer"
              >
                  {profiles.map(p => (
                      <option key={p.id} value={p.id} className="bg-nexus-900 text-sm">
                          {p.keyword}
                      </option>
                  ))}
              </select>
              <ChevronDown className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" size={14} />
          </div>

          <div className="text-xs text-nexus-secondary mb-2 font-mono">
              ID: {activeProfile?.id}
          </div>
          
          {/* Protocol Indicators (Mini) */}
          <div className="flex gap-1 mt-2 flex-wrap">
              {currentProtocols.filter(p => p.status === 'active').map(p => (
                  <span key={p.name} className="px-1.5 py-0.5 rounded-sm bg-nexus-primary/20 text-nexus-primary text-[9px] font-mono border border-nexus-primary/30">
                      {p.name}
                  </span>
              ))}
          </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-nexus-700 mb-4 z-10">
          <button 
            onClick={() => setActiveTab('tuner')}
            className={`flex-1 pb-2 text-[10px] font-mono font-bold tracking-wider transition-colors ${activeTab === 'tuner' ? 'text-nexus-primary border-b-2 border-nexus-primary' : 'text-gray-500 hover:text-gray-300'}`}
          >
              <span className="flex items-center justify-center gap-2">
                 <Sliders size={12}/> TUNER {!isAdmin && <Lock size={8} className="text-gray-500 ml-1"/>}
              </span>
          </button>
          <button 
            onClick={() => setActiveTab('presets')}
            className={`flex-1 pb-2 text-[10px] font-mono font-bold tracking-wider transition-colors ${activeTab === 'presets' ? 'text-nexus-primary border-b-2 border-nexus-primary' : 'text-gray-500 hover:text-gray-300'}`}
          >
              <span className="flex items-center justify-center gap-2"><FolderOpen size={12}/> PRESETS</span>
          </button>
      </div>

      {/* Dynamic Content */}
      <div className="z-10 flex-1 overflow-y-auto custom-scrollbar relative">
          {activeTab === 'tuner' ? (
             <div className="space-y-4 animate-in slide-in-from-left-2 fade-in duration-300">
                <WeightSlider 
                    label="CREATIVE_DIVERGENCE" 
                    value={governor.weights.creativeDivergence} 
                    color="bg-nexus-secondary"
                    icon={<Zap size={10} />}
                    onChange={(val) => onManualWeightChange('creativeDivergence', val)}
                    disabled={slidersDisabled}
                />
                
                <WeightSlider 
                    label="EMOTIONAL_RESONANCE" 
                    value={governor.weights.emotionalResonance} 
                    color="bg-pink-500"
                    icon={<Brain size={10} />}
                    onChange={(val) => onManualWeightChange('emotionalResonance', val)}
                    disabled={slidersDisabled}
                />

                <WeightSlider 
                    label="ANALYTICAL_RIGOR" 
                    value={governor.weights.rigor} 
                    color="bg-blue-500"
                    icon={<Shield size={10} />}
                    onChange={(val) => onManualWeightChange('rigor', val)}
                    disabled={slidersDisabled}
                />
                {!isAdmin && (
                    <div className="text-[10px] text-gray-500 font-mono text-center italic mt-2 border border-gray-700/50 p-2 rounded">
                        TUNER_CONTROLS_LOCKED_BY_ADMIN
                    </div>
                )}
             </div>
          ) : (
             <div className="space-y-3 animate-in slide-in-from-right-2 fade-in duration-300">
                 {/* Create Preset */}
                 <div className={`bg-nexus-900/40 p-2 rounded border border-nexus-700/50 ${!isAdmin ? 'opacity-50 pointer-events-none' : ''}`}>
                    <label className="text-[10px] text-gray-500 font-mono block mb-1">SAVE CURRENT CONFIG</label>
                    <div className="flex gap-2">
                        <input 
                                type="text"
                                value={newPresetName}
                                onChange={(e) => setNewPresetName(e.target.value)}
                                placeholder="Preset Name..."
                                className="flex-1 bg-nexus-900 border border-nexus-700 rounded px-2 py-1.5 text-xs text-gray-200 focus:border-nexus-primary focus:outline-none placeholder-gray-600 font-mono"
                                disabled={!isAdmin}
                        />
                        <button 
                                onClick={handleSavePreset}
                                disabled={!newPresetName.trim() || !isAdmin}
                                className="bg-nexus-700 hover:bg-nexus-600 disabled:opacity-50 disabled:cursor-not-allowed text-nexus-primary px-3 rounded border border-nexus-600 flex items-center justify-center"
                                title="Save Configuration"
                        >
                            <Plus size={14} />
                        </button>
                    </div>
                    <div className="text-[9px] text-gray-600 font-mono mt-1">
                        Saves Weights + Active Protocols + Profile Link
                    </div>
                 </div>

                 {/* List Presets */}
                 <div className="space-y-1.5">
                     {presets.length === 0 ? (
                         <div className="text-center py-8 text-gray-600 font-mono text-xs border border-dashed border-gray-800 rounded">
                             NO_PRESETS_FOUND
                         </div>
                     ) : (
                         presets.map(preset => (
                             <div key={preset.id} className="flex items-center justify-between bg-nexus-900/40 border border-nexus-700/30 hover:border-nexus-500/50 rounded p-2 group transition-all">
                                 <div className="flex-1 min-w-0">
                                    <div className="text-xs font-mono text-gray-200 truncate">{preset.name}</div>
                                    <div className="flex gap-1 mt-1">
                                        <div className="h-1 w-8 bg-gray-700 rounded-full overflow-hidden">
                                            <div className="h-full bg-nexus-secondary" style={{width: `${preset.weights.creativeDivergence * 100}%`}}></div>
                                        </div>
                                        <div className="h-1 w-8 bg-gray-700 rounded-full overflow-hidden">
                                            <div className="h-full bg-pink-500" style={{width: `${preset.weights.emotionalResonance * 100}%`}}></div>
                                        </div>
                                        <div className="h-1 w-8 bg-gray-700 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500" style={{width: `${preset.weights.rigor * 100}%`}}></div>
                                        </div>
                                    </div>
                                    <div className="text-[9px] text-gray-500 mt-1 flex gap-1">
                                        {Object.entries(preset.activeProtocols || {}).filter(([_, s]) => s === 'active').slice(0, 3).map(([n]) => (
                                            <span key={n} className="opacity-70">{n}</span>
                                        ))}
                                        {(Object.keys(preset.activeProtocols || {}).length > 3) && <span>...</span>}
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-1 ml-2">
                                     <button 
                                          onClick={() => handleLoadPreset(preset)}
                                          disabled={!isAdmin}
                                          className={`p-1.5 text-gray-400 hover:text-nexus-primary hover:bg-nexus-800 rounded transition-colors ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
                                          title="Load Preset"
                                     >
                                         <RefreshCw size={14} />
                                     </button>
                                     {isAdmin && (
                                        <button 
                                            onClick={() => handleDeletePreset(preset.id)}
                                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-nexus-800 rounded transition-colors"
                                            title="Delete Preset"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                     )}
                                 </div>
                             </div>
                         ))
                     )}
                 </div>
             </div>
          )}
      </div>

      {/* Background Decor */}
      <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-nexus-primary/5 rounded-full blur-xl pointer-events-none"></div>
    </div>
  );
};

const WeightSlider: React.FC<{
    label: string;
    value: number;
    color: string;
    icon: React.ReactNode;
    onChange: (val: number) => void;
    disabled: boolean;
}> = ({ label, value, color, icon, onChange, disabled }) => {
    return (
        <div className={disabled ? 'opacity-50' : ''}>
            <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-1.5 text-xs font-mono text-gray-300">
                    {icon} {label}
                </div>
                <span className="text-[10px] font-mono text-gray-500">{(value * 100).toFixed(0)}%</span>
            </div>
            <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05"
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-gray-900 accent-nexus-primary ${disabled ? 'cursor-not-allowed' : ''}`}
                style={{
                    backgroundImage: `linear-gradient(to right, ${disabled ? '#4b5563' : getComputedColor(color)} ${value * 100}%, #111827 ${value * 100}%)` 
                }}
            />
        </div>
    );
}

const getComputedColor = (twClass: string) => {
    if (twClass.includes('secondary')) return '#8b5cf6';
    if (twClass.includes('pink')) return '#ec4899';
    if (twClass.includes('blue')) return '#3b82f6';
    return '#06b6d4';
};

export default ProfileGovernor;
