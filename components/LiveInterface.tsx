import React, { useEffect, useRef } from 'react';

interface LiveInterfaceProps {
  visualizerData: Uint8Array | null;
  onClose: () => void;
}

const LiveInterface: React.FC<LiveInterfaceProps> = ({ visualizerData, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions to match display size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    if (!visualizerData) return;

    // Calculate bar dimensions
    // We limit the number of bars to visualizerData length
    const barWidth = (width / visualizerData.length) * 0.8; 
    
    // Center the visualizer
    let x = (width - (visualizerData.length * barWidth)) / 2;

    for (let i = 0; i < visualizerData.length; i++) {
      // Scale bar height: value is 0-255, scale to 60% of canvas height
      const value = visualizerData[i];
      const barHeight = (value / 255) * (height * 0.6);
      
      // Create Gradient: Nexus Primary (#06b6d4) to Nexus Secondary (#8b5cf6)
      const gradient = ctx.createLinearGradient(0, height/2 - barHeight/2, 0, height/2 + barHeight/2);
      gradient.addColorStop(0, '#06b6d4');
      gradient.addColorStop(1, '#8b5cf6');
      
      ctx.fillStyle = gradient;
      
      // Draw bar centered vertically
      ctx.fillRect(x, (height / 2) - (barHeight / 2), barWidth - 2, barHeight);
      
      x += barWidth;
    }
  }, [visualizerData]);

  return (
    <div className="absolute inset-0 z-50 bg-nexus-900/95 flex flex-col items-center justify-center backdrop-blur-md animate-in fade-in duration-300">
      <div className="text-nexus-primary font-mono text-xl tracking-widest mb-10 animate-pulse">
        NEXUS_LIVE_UPLINK
      </div>
      
      <div className="w-full h-64 relative flex items-center justify-center px-4">
        {/* Spinner rings */}
        <div className="absolute w-64 h-64 border border-nexus-primary/20 rounded-full animate-spin-slow"></div>
        <div className="absolute w-48 h-48 border border-nexus-secondary/20 rounded-full animate-reverse-spin"></div>
        
        {/* Visualizer Canvas */}
        <canvas ref={canvasRef} className="w-full h-full max-w-3xl z-10" />
      </div>

      <button 
        onClick={onClose}
        className="mt-16 px-8 py-3 bg-red-500/10 border border-red-500/50 text-red-500 rounded hover:bg-red-500/20 transition-all font-mono text-sm tracking-wider shadow-[0_0_20px_rgba(239,68,68,0.2)]"
      >
        TERMINATE_CONNECTION
      </button>
      
      <div className="absolute bottom-8 text-nexus-primary/40 text-[10px] font-mono">
         SECURE_CHANNEL_ESTABLISHED // LATENCY_OPTIMIZED
      </div>
    </div>
  );
};

export default LiveInterface;