
import React, { useState, useEffect } from 'react';
import { Palette, Check, Sliders, RefreshCw, Save } from 'lucide-react';
import { NexusTheme } from '../types';
import { PREDEFINED_THEMES } from '../constants';

// Helper to convert hex to space-separated RGB
const hexToRgb = (hex: string): string | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}` : null;
};

const ThemeSelector: React.FC = () => {
  const [activeThemeId, setActiveThemeId] = useState<string>('nexus_core');
  const [customColors, setCustomColors] = useState<NexusTheme['colors']>(PREDEFINED_THEMES[0].colors);
  const [isCustomMode, setIsCustomMode] = useState(false);

  // Apply theme to CSS variables
  const applyTheme = (colors: NexusTheme['colors']) => {
    const root = document.documentElement;
    const vars = {
      '--nexus-900': hexToRgb(colors.bg900),
      '--nexus-800': hexToRgb(colors.bg800),
      '--nexus-700': hexToRgb(colors.bg700),
      '--nexus-primary': hexToRgb(colors.primary),
      '--nexus-secondary': hexToRgb(colors.secondary),
    };

    Object.entries(vars).forEach(([key, val]) => {
      if (val) root.style.setProperty(key, val);
    });
  };

  // Load Saved Theme
  useEffect(() => {
    const saved = localStorage.getItem('nexus_theme_preference');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.id === 'custom') {
            setIsCustomMode(true);
            setCustomColors(parsed.colors);
            applyTheme(parsed.colors);
            setActiveThemeId('custom');
        } else {
            const preset = PREDEFINED_THEMES.find(t => t.id === parsed.id);
            if (preset) {
                setActiveThemeId(preset.id);
                applyTheme(preset.colors);
            }
        }
      } catch (e) {
        console.error("Failed to load theme preference");
      }
    }
  }, []);

  const handleSelectPreset = (theme: NexusTheme) => {
    setActiveThemeId(theme.id);
    setIsCustomMode(false);
    setCustomColors(theme.colors); // Sync custom editor to this preset
    applyTheme(theme.colors);
    localStorage.setItem('nexus_theme_preference', JSON.stringify({ id: theme.id, colors: theme.colors }));
  };

  const handleCustomChange = (key: keyof NexusTheme['colors'], value: string) => {
    const newColors = { ...customColors, [key]: value };
    setCustomColors(newColors);
    setActiveThemeId('custom');
    setIsCustomMode(true);
    applyTheme(newColors);
    localStorage.setItem('nexus_theme_preference', JSON.stringify({ id: 'custom', colors: newColors }));
  };

  return (
    <div className="bg-nexus-800 rounded-lg border border-nexus-700 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-3 border-b border-nexus-700 bg-nexus-900/50 flex items-center justify-between">
            <h3 className="text-nexus-primary font-mono text-sm flex items-center gap-2">
                <Palette className="w-4 h-4" /> VISUAL_CORTEX
            </h3>
            <div className="flex gap-1">
                 <button 
                    onClick={() => setIsCustomMode(!isCustomMode)}
                    className={`p-1.5 rounded transition-colors ${isCustomMode ? 'bg-nexus-primary text-nexus-900' : 'text-gray-400 hover:bg-nexus-700'}`}
                    title="Toggle Custom Synthesis"
                 >
                     <Sliders size={14} />
                 </button>
            </div>
        </div>

        <div className="p-4 space-y-4">
            {/* Presets Grid */}
            {!isCustomMode ? (
                <div className="grid grid-cols-2 gap-2">
                    {PREDEFINED_THEMES.map(theme => (
                        <button
                            key={theme.id}
                            onClick={() => handleSelectPreset(theme)}
                            className={`relative p-2 rounded border text-left transition-all group overflow-hidden ${
                                activeThemeId === theme.id 
                                ? 'border-nexus-primary bg-nexus-primary/10' 
                                : 'border-nexus-700 bg-nexus-900/50 hover:border-nexus-500'
                            }`}
                        >
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-3 h-3 rounded-full" style={{ background: theme.colors.primary }}></div>
                                <div className="w-3 h-3 rounded-full" style={{ background: theme.colors.secondary }}></div>
                            </div>
                            <div className="text-[10px] font-mono font-bold text-gray-300 group-hover:text-white">
                                {theme.name}
                            </div>
                            {activeThemeId === theme.id && (
                                <div className="absolute top-1 right-1 text-nexus-primary">
                                    <Check size={12} />
                                </div>
                            )}
                            {/* Bg Preview */}
                            <div className="absolute bottom-0 right-0 w-8 h-8 opacity-20 transform translate-y-1/2 translate-x-1/2 rotate-45" style={{ background: theme.colors.primary }}></div>
                        </button>
                    ))}
                </div>
            ) : (
                /* Custom Editor */
                <div className="space-y-3 animate-in fade-in duration-300">
                     <div className="text-[10px] text-gray-500 font-mono mb-2 uppercase tracking-wider flex items-center gap-2">
                        <Sliders size={10} /> MANUAL_SYNTHESIS
                     </div>
                     
                     <ColorInput label="PRIMARY_CORE" value={customColors.primary} onChange={v => handleCustomChange('primary', v)} />
                     <ColorInput label="SECONDARY_FLOW" value={customColors.secondary} onChange={v => handleCustomChange('secondary', v)} />
                     <div className="h-px bg-nexus-700 my-2"></div>
                     <ColorInput label="VOID_DEPTH (BG-900)" value={customColors.bg900} onChange={v => handleCustomChange('bg900', v)} />
                     <ColorInput label="SUBSTRATE (BG-800)" value={customColors.bg800} onChange={v => handleCustomChange('bg800', v)} />
                     
                     <button 
                        onClick={() => handleSelectPreset(PREDEFINED_THEMES[0])}
                        className="w-full mt-4 py-2 border border-nexus-700 hover:bg-nexus-700 text-gray-400 text-xs font-mono rounded flex items-center justify-center gap-2 transition-colors"
                     >
                         <RefreshCw size={12} /> RESTORE_DEFAULT
                     </button>
                </div>
            )}
        </div>
    </div>
  );
};

const ColorInput: React.FC<{ label: string, value: string, onChange: (val: string) => void }> = ({ label, value, onChange }) => (
    <div className="flex items-center justify-between">
        <label className="text-xs font-mono text-gray-400">{label}</label>
        <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-gray-600 uppercase">{value}</span>
            <input 
                type="color" 
                value={value}
                onChange={e => onChange(e.target.value)}
                className="w-8 h-6 bg-transparent border-none cursor-pointer rounded overflow-hidden" 
            />
        </div>
    </div>
);

export default ThemeSelector;
