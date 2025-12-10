
import React, { useState, useEffect, useRef } from 'react';
import { Message, NexusState, SystemLogEntry, GovernorState, Attachment, NexusModel, User, ProtocolState, NexusProfile } from './types';
import { INITIAL_PROTOCOLS } from './constants';
import { processNexusRequest, NexusLiveManager, synthesizeSpeech } from './services/nexusService';
import { AuthService } from './services/authService';
import { AudioUtils } from './utils/audioUtils';
import { parseLatentMemory } from './utils/memoryUtils';
import { parseProfilesFromMemory, detectProfileFromInput } from './utils/profileUtils';
import { RAW_LATENT_MEMORY } from './data/latentMemory';
import ProtocolMonitor from './components/ProtocolMonitor';
import ProfileGovernor from './components/ProfileGovernor';
import ChatInterface from './components/ChatInterface';
import LiveInterface from './components/LiveInterface';
import CLIInterface from './components/CLIInterface';
import SystemLog from './components/SystemLog';
import AuthPage from './components/AuthPage';
import ThemeSelector from './components/ThemeSelector';
import { LayoutGrid, Menu, X, Zap, BrainCircuit, Activity, Trash2, Lock, Unlock, Terminal, LogOut, UserCircle } from 'lucide-react';

const App: React.FC = () => {
  // Auth State
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('nexus_chat_history');
        return saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error("Failed to load chat history", e);
        return [];
      }
    }
    return [];
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCLIOpen, setIsCLIOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState<SystemLogEntry[]>([]);
  const [liveData, setLiveData] = useState<Uint8Array | null>(null);

  const [nexusState, setNexusState] = useState<NexusState>({
    currentUser: null,
    isArchitectMode: false,
    isLiveActive: false,
    audioOutputEnabled: true,
    selectedModel: 'gemini-2.5-flash',
    activeProtocols: JSON.parse(JSON.stringify(INITIAL_PROTOCOLS)),
    systemHealth: 98.4,
    governor: {
        mode: 'AUTOMATIC',
        activeProfileId: 'nexus_core_v5',
        weights: { creativeDivergence: 0.5, emotionalResonance: 0.5, rigor: 0.5 }
    },
    availableProfiles: []
  });

  const liveManager = useRef<NexusLiveManager | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize
  useEffect(() => {
    // Check for existing session
    const user = AuthService.getCurrentUser();
    if (user) {
        setCurrentUser(user);
        // Ensure Architect Mode is OFF by default on session restore
        setNexusState(prev => ({ ...prev, isArchitectMode: false }));
        if (user.role === 'admin') {
             setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'info', message: "Architect Mode: STANDBY (Manual Activation Required)", source: 'SecurityProtocol' }]);
        }
    }

    setNexusState(prev => ({
        ...prev,
        // Ensure it's false here too (redundant but safe)
        isArchitectMode: false,
        availableProfiles: parseProfilesFromMemory()
    }));
    
    // Boot Logs
    const latentLogs = parseLatentMemory(RAW_LATENT_MEMORY);
    setLogs([
        { id: 'b1', timestamp: new Date().toISOString(), level: 'info', message: "Boot sequence initiated...", source: 'SystemBoot' },
        { id: 'b2', timestamp: new Date().toISOString(), level: 'success', message: `Memory loaded: ${latentLogs.length} entries.`, source: 'MemoryCore' },
        { id: 'b3', timestamp: new Date().toISOString(), level: 'success', message: "System ready. Auto-Pilot engaged.", source: 'SystemBoot' }
    ]);

    liveManager.current = new NexusLiveManager(
        (log) => setLogs(p => [...p, log]),
        (data) => setLiveData(data)
    );

    return () => liveManager.current?.disconnect();
  }, []);

  // Persist messages
  useEffect(() => {
    localStorage.setItem('nexus_chat_history', JSON.stringify(messages));
  }, [messages]);

  const handleLoginSuccess = (user: User) => {
      setCurrentUser(user);
      // Ensure Architect Mode starts as OFF
      setNexusState(prev => ({ ...prev, isArchitectMode: false }));
      
      setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'success', message: `Identity Confirmed: ${user.email} [${user.role.toUpperCase()}]`, source: 'AuthCore' }]);
      
      if (user.role === 'admin') {
          setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'info', message: "Architect Mode: STANDBY (Manual Activation Required)", source: 'SecurityProtocol' }]);
      }
  };

  const handleLogout = () => {
      AuthService.logout();
      setCurrentUser(null);
      setNexusState(p => ({ ...p, isArchitectMode: false })); // Reset architect mode on logout
  };

  const handleClearHistory = () => {
    if (window.confirm("Confirm: Purge all local conversation history?")) {
        setMessages([]);
        localStorage.removeItem('nexus_chat_history');
        setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'warning', message: "History purged.", source: 'System' }]);
    }
  };

  const handleToggleArchitectMode = () => {
    if (currentUser?.role !== 'admin') {
         setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'error', message: "Access Denied: Architect Mode requires ADMIN privileges.", source: 'AuthCore' }]);
         return;
    }
    setNexusState(prev => {
        const newMode = !prev.isArchitectMode;
        setLogs(p => [...p, { id: 'auth', timestamp: new Date().toISOString(), level: newMode ? 'warning' : 'info', message: `ARCHITECT_MODE ${newMode ? 'ENABLED' : 'DISABLED'}`, source: 'AuthCore' }]);
        return {
            ...prev,
            isArchitectMode: newMode,
            governor: { ...prev.governor, mode: newMode ? 'MANUAL_OVERRIDE' : prev.governor.mode }
        };
    });
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsProcessing(false);
        setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'warning', message: "Terminated by user.", source: 'System' }]);
    }
  };

  // Helper to map complex profile protocols to standard UI protocols
  const resolveProtocolsForProfile = (profile: NexusProfile, currentProtocols: ProtocolState[]): ProtocolState[] => {
      const activeKeys = new Set<string>();
      
      // Heuristic mapping based on string keywords in profile.protocols
      if (profile.protocols) {
          profile.protocols.forEach(p => {
              const pLower = p.toLowerCase();
              if (pLower.includes('mutation') || pLower.includes('generative')) activeKeys.add('GMP');
              if (pLower.includes('causal') || pLower.includes('integrity')) activeKeys.add('CIF');
              if (pLower.includes('ethical') || pLower.includes('safe')) activeKeys.add('EPP');
              if (pLower.includes('adaptive') || pLower.includes('utility')) activeKeys.add('APP');
              if (pLower.includes('reality') || pLower.includes('socio') || pLower.includes('fusion')) activeKeys.add('RBP');
              if (pLower.includes('tonal') || pLower.includes('syntax') || pLower.includes('logic')) activeKeys.add('TPF');
          });
      }

      // Default fallback if none mapped
      if (activeKeys.size === 0) activeKeys.add('TPF');

      return currentProtocols.map(p => ({
          ...p,
          status: activeKeys.has(p.name) ? 'active' : 'idle'
      }));
  };

  const updateProfileAndProtocols = (profileId: string) => {
      setNexusState(prev => {
          const profile = prev.availableProfiles.find(p => p.id === profileId);
          if (!profile) return prev;
          
          const newProtocols = resolveProtocolsForProfile(profile, prev.activeProtocols);
          
          return {
              ...prev,
              governor: { ...prev.governor, activeProfileId: profileId },
              activeProtocols: newProtocols
          };
      });
  };

  const handleSendMessage = async (text: string, attachments?: Attachment[]) => {
    if (text.trim() === '/cli') {
        setIsCLIOpen(true);
        return;
    }

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const ac = new AbortController();
    abortControllerRef.current = ac;

    const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: text || (attachments?.length ? "" : "[Data Transmitted]"),
        timestamp: Date.now(),
        attachments: attachments
    };
    setMessages(p => [...p, userMsg]);
    setIsProcessing(true);

    let effectiveIsArchitectMode = nexusState.isArchitectMode;
    let effectiveGovernor = { ...nexusState.governor };

    // Auto-Switch Logic
    if (effectiveGovernor.mode === 'AUTOMATIC' && text) {
        const detectedProfile = detectProfileFromInput(nexusState.availableProfiles, text);
        if (detectedProfile && detectedProfile.id !== effectiveGovernor.activeProfileId) {
            effectiveGovernor.activeProfileId = detectedProfile.id;
            
            // Apply protocol updates for detected profile
            const updatedProtocols = resolveProtocolsForProfile(detectedProfile, nexusState.activeProtocols);
            
            // Adjust weights for visual feedback
            if (detectedProfile.id === 'narrative_weaver_v1') effectiveGovernor.weights.creativeDivergence = 0.9;
            if (detectedProfile.id === 'quantum_analyst_v1') effectiveGovernor.weights.rigor = 0.9;

            setNexusState(p => ({ 
                ...p, 
                governor: effectiveGovernor,
                activeProtocols: updatedProtocols
            }));
            
            setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'info', message: `Auto-Switch: ${detectedProfile.keyword} + Protocol Sync`, source: 'Governor' }]);
        }
    }

    try {
        const result = await processNexusRequest(
            text,
            effectiveIsArchitectMode,
            effectiveGovernor,
            'AUTO', 
            attachments,
            ac.signal
        );

        if (ac.signal.aborted) return;

        setLogs(p => [...p, ...result.logs]);
        setMessages(p => [...p, result.response]);
        setIsProcessing(false);

        if (nexusState.audioOutputEnabled && !nexusState.isLiveActive && result.response.content && !result.response.attachments?.some(a=>a.type==='audio')) {
            const cleanText = result.response.content.replace(/```[\s\S]*?```/g, "").substring(0, 300); 
            if (cleanText.trim()) {
                const ttsAudio = await synthesizeSpeech(cleanText);
                if (ttsAudio && !ac.signal.aborted) await AudioUtils.playRawAudio(ttsAudio);
            }
        }
    } catch (e: any) {
        if (e.name !== 'AbortError') {
             console.error(e);
             setLogs(p => [...p, { id: 'err', timestamp: new Date().toISOString(), level: 'error', message: `Error: ${e.message}`, source: 'Core' }]);
        }
    } finally {
        if (abortControllerRef.current === ac) {
            setIsProcessing(false);
            abortControllerRef.current = null;
        }
    }
  };

  const handleEditMessage = (id: string, newContent: string) => {
      const msgIndex = messages.findIndex(m => m.id === id);
      if (msgIndex === -1) return;
      if (abortControllerRef.current) abortControllerRef.current.abort();
      const newHistory = messages.slice(0, msgIndex);
      setMessages(newHistory);
      handleSendMessage(newContent);
  };
  
  const handleDeleteMessage = (id: string) => {
      setMessages(prev => prev.filter(m => m.id !== id));
      setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'warning', message: `Message trace [${id.substring(0,8)}] expunged.`, source: 'MemoryCore' }]);
  };

  const toggleLive = async () => {
    if (nexusState.isLiveActive) {
        liveManager.current?.disconnect();
        setNexusState(p => ({ ...p, isLiveActive: false }));
        setLiveData(null);
    } else {
        setNexusState(p => ({ ...p, isLiveActive: true }));
        await liveManager.current?.connect();
    }
  };

  const handleManualWeightChange = (key: keyof GovernorState['weights'], value: number) => {
      if (currentUser?.role !== 'admin') return; 
      setNexusState(prev => ({
          ...prev,
          governor: { ...prev.governor, weights: { ...prev.governor.weights, [key]: value } }
      }));
  };

  const handlePresetLoad = (weights: any, protocolsMap: Record<string, string>, profileId: string) => {
      setNexusState(prev => {
          const newProtocols = prev.activeProtocols.map(p => ({
              ...p,
              status: protocolsMap[p.name] as any || 'idle'
          }));
          return {
              ...prev,
              activeProtocols: newProtocols,
              governor: { ...prev.governor, weights, activeProfileId: profileId }
          };
      });
      setLogs(p => [...p, { id: Date.now().toString(), timestamp: new Date().toISOString(), level: 'success', message: `User Preset Loaded. System Reconfigured.`, source: 'Governor' }]);
  };

  // If no user, show auth page
  if (!currentUser) {
      return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="h-screen bg-nexus-900 text-gray-200 font-sans overflow-hidden flex flex-col relative">
      
      {/* CLI Overlay - Only useful if you know commands, but available via toggle if admin */}
      <CLIInterface 
         isOpen={isCLIOpen} 
         onClose={() => setIsCLIOpen(false)} 
         logs={logs.map(l => `[${l.level.toUpperCase()}] ${l.source}: ${l.message}`)}
         onSendMessage={handleSendMessage}
      />

      {/* Live Mode Overlay */}
      {nexusState.isLiveActive && (
          <LiveInterface visualizerData={liveData} onClose={toggleLive} />
      )}

      {/* Header */}
      <header className="h-16 shrink-0 border-b border-nexus-700 bg-nexus-900/95 backdrop-blur z-30 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-nexus-primary to-nexus-secondary flex items-center justify-center shadow-lg shadow-nexus-primary/20">
            <LayoutGrid className="text-white w-6 h-6" />
          </div>
          <div className="flex flex-col">
              <h1 className="font-mono font-bold text-lg text-gray-100 leading-none">NEXUS</h1>
              <span className="text-[10px] text-nexus-primary font-mono tracking-widest flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${currentUser.role === 'admin' ? 'bg-red-500' : 'bg-green-500'}`}></span>
                  {currentUser.role === 'admin' ? 'ARCHITECT_ACCESS' : 'USER_ACCESS'}
              </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
            <button 
                onClick={() => setIsCLIOpen(true)}
                className="p-2.5 rounded-xl border border-nexus-700 hover:border-nexus-primary text-gray-400 hover:text-nexus-primary bg-nexus-800 transition-all hidden sm:block"
                title="Open CLI"
            >
                <Terminal size={18} />
            </button>

            {/* Lock button only for Admin */}
            {currentUser.role === 'admin' && (
                <button 
                    onClick={handleToggleArchitectMode}
                    className={`p-2.5 rounded-xl border transition-all ${
                        nexusState.isArchitectMode 
                        ? 'bg-nexus-alert/10 text-nexus-alert border-nexus-alert/30 hover:bg-nexus-alert/20' 
                        : 'bg-nexus-800 text-gray-500 border-nexus-700 hover:text-gray-300'
                    }`}
                    title="Toggle Architect Mode"
                >
                    {nexusState.isArchitectMode ? <Unlock size={18} /> : <Lock size={18} />}
                </button>
            )}

            <button 
                onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                className="p-2.5 rounded-xl border border-transparent hover:bg-nexus-800 text-gray-400 relative"
            >
                {isDrawerOpen ? <X size={22} /> : <Menu size={22} />}
                <div className="absolute top-2 right-2 w-2 h-2 bg-nexus-primary rounded-full animate-pulse"></div>
            </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 relative flex overflow-hidden">
        
        {/* Chat Area */}
        <div className={`flex-1 h-full w-full transition-all duration-300 relative z-10 ${isDrawerOpen ? 'lg:mr-96' : ''}`}>
            <ChatInterface 
                messages={messages} 
                onSendMessage={handleSendMessage}
                onEditMessage={handleEditMessage}
                onDeleteMessage={handleDeleteMessage}
                onToggleLive={toggleLive}
                onStop={handleStopGeneration}
                isProcessing={isProcessing}
                isLiveActive={nexusState.isLiveActive}
                audioOutputEnabled={nexusState.audioOutputEnabled}
                onToggleAudioOutput={() => setNexusState(p => ({ ...p, audioOutputEnabled: !p.audioOutputEnabled }))}
            />
        </div>

        {/* Mobile Backdrop */}
        <div 
            className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden transition-opacity ${isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setIsDrawerOpen(false)}
        />

        {/* System Drawer */}
        <div className={`fixed lg:absolute right-0 top-0 bottom-0 w-[85vw] sm:w-96 bg-nexus-900/95 border-l border-nexus-700 shadow-2xl transition-transform duration-300 z-50 pt-16 lg:pt-0 flex flex-col gap-4 p-4 overflow-y-auto ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            
            {/* User Profile Card */}
            <div className="bg-nexus-800 border border-nexus-700 rounded-lg p-3 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                    <div className="bg-nexus-900 p-2 rounded-full border border-nexus-700">
                        <UserCircle className="w-5 h-5 text-nexus-primary" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-xs font-bold text-gray-200">{currentUser.name}</span>
                        <span className="text-[10px] text-gray-500 font-mono">{currentUser.email}</span>
                    </div>
                </div>
                <button 
                    onClick={handleLogout}
                    className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded-lg text-gray-500 transition-colors"
                    title="Logout"
                >
                    <LogOut size={16} />
                </button>
            </div>

            <div className="bg-nexus-800 border border-nexus-700 rounded-lg p-3 flex items-center gap-3 shrink-0">
                <div className="relative">
                    <Activity className={`w-6 h-6 ${nexusState.systemHealth > 90 ? 'text-nexus-success' : 'text-nexus-alert'}`} />
                </div>
                <div className="flex-1">
                    <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                        <span>SYSTEM_VITALITY</span>
                        <span>{nexusState.systemHealth}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-nexus-900 rounded-full overflow-hidden">
                        <div className={`h-full ${nexusState.systemHealth > 90 ? 'bg-nexus-success' : 'bg-nexus-alert'}`} style={{ width: `${nexusState.systemHealth}%` }} />
                    </div>
                </div>
            </div>

            <div className="shrink-0">
                <ThemeSelector />
            </div>

            <button 
                onClick={handleClearHistory}
                className="w-full bg-nexus-800 hover:bg-red-900/20 border border-nexus-700 hover:border-red-500/30 text-gray-400 hover:text-red-400 rounded-lg p-3 flex items-center justify-center gap-2 transition-all group shrink-0"
            >
                <Trash2 className="w-4 h-4 group-hover:animate-bounce" />
                <span className="text-xs font-mono font-bold tracking-wider">PURGE_CHAT_HISTORY</span>
            </button>

            <div className="shrink-0">
                <ProfileGovernor 
                    governor={nexusState.governor} 
                    profiles={nexusState.availableProfiles}
                    currentProtocols={nexusState.activeProtocols}
                    onManualWeightChange={handleManualWeightChange}
                    onGovernorModeToggle={() => setNexusState(p => ({ ...p, governor: { ...p.governor, mode: p.governor.mode === 'AUTOMATIC' ? 'MANUAL_OVERRIDE' : 'AUTOMATIC' } }))}
                    onProfileSelect={(id) => updateProfileAndProtocols(id)}
                    onPresetLoad={handlePresetLoad}
                    isArchitectMode={nexusState.isArchitectMode}
                    userRole={currentUser.role}
                />
            </div>
            <div className="shrink-0">
                <ProtocolMonitor 
                    protocols={nexusState.activeProtocols} 
                    fusionIndex={nexusState.governor.weights.creativeDivergence} 
                    onToggleProtocol={(name) => {
                        // Protocol toggling only allowed for admin
                        if (currentUser.role !== 'admin') return;
                        setNexusState(prev => ({
                            ...prev,
                            activeProtocols: prev.activeProtocols.map(p => p.name === name ? { ...p, status: p.status === 'active' ? 'idle' : 'active' } : p)
                        }));
                    }} 
                    userRole={currentUser.role}
                />
            </div>
            <div className="flex-1 min-h-[200px]">
                <SystemLog logs={logs} />
            </div>
        </div>

      </main>
    </div>
  );
};

export default App;
