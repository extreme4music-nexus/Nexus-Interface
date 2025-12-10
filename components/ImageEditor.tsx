
import React, { useState, useRef, useEffect } from 'react';
import { X, Check, Brush, Eraser, Undo, Wand2, Image as ImageIcon, Sliders, RotateCcw, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { Attachment } from '../types';

interface ImageEditorProps {
    attachment: Attachment;
    onClose: () => void;
    onSendEdit: (prompt: string, editedImage: Attachment) => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ attachment, onClose, onSendEdit }) => {
    const [prompt, setPrompt] = useState('');
    const [brushSize, setBrushSize] = useState(20);
    const [isMasking, setIsMasking] = useState(false);
    const [mode, setMode] = useState<'brush' | 'eraser'>('brush');
    const [zoom, setZoom] = useState(1);
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageRef = useRef<HTMLImageElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Load image
    useEffect(() => {
        const img = new Image();
        img.src = attachment.url || (attachment.data ? `data:${attachment.mimeType};base64,${attachment.data}` : '');
        img.onload = () => {
            imageRef.current = img;
            initCanvas();
        };
    }, [attachment]);

    const initCanvas = () => {
        const canvas = canvasRef.current;
        const img = imageRef.current;
        const container = containerRef.current;
        if (!canvas || !img || !container) return;

        // Fit image to container while maintaining aspect ratio
        const maxWidth = container.clientWidth - 40;
        const maxHeight = container.clientHeight - 40;
        
        let width = img.naturalWidth;
        let height = img.naturalHeight;
        
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width * ratio}px`;
        canvas.style.height = `${height * ratio}px`;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, 0, 0);
        }
    };

    // Drawing Logic
    const isDrawing = useRef(false);
    const lastPos = useRef<{x: number, y: number} | null>(null);

    const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        let clientX, clientY;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        isDrawing.current = true;
        const pos = getCoordinates(e);
        lastPos.current = pos;
        setIsMasking(true); // User has started masking
        draw(e);
    };

    const stopDrawing = () => {
        isDrawing.current = false;
        lastPos.current = null;
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing.current || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        const currentPos = getCoordinates(e);
        const last = lastPos.current || currentPos;

        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(currentPos.x, currentPos.y);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = brushSize;

        if (mode === 'brush') {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.5)'; // Nexus Cyan, semi-transparent
        } else {
            ctx.globalCompositeOperation = 'destination-out'; // This will erase ONLY the drawing on a layer if we had layers. 
            // Simple implementation: Re-draw original image over the area? 
            // Better: Just paint "over" with original image data? 
            // Complex. For now, let's just assume "Undo" is the primary way to fix, or 'eraser' just paints transparency (which might show background).
            // Actually, simplest 'Editor' logic for single canvas:
            // We need layers to do Eraser properly. 
            // Workaround: Eraser paints with globalCompositeOperation 'destination-out' implies transparency. 
            // But we drew on top of the image. 
            // To do this right, let's just keep it additive masking for v1 stability or reload image to clear.
        }

        ctx.stroke();
        lastPos.current = currentPos;
    };

    const handleClear = () => {
        setIsMasking(false);
        initCanvas();
    };

    const handleGenerate = () => {
        if (!prompt.trim()) return;
        
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Get the modified image as base64
        const dataUrl = canvas.toDataURL(attachment.mimeType || 'image/png');
        const base64Data = dataUrl.split(',')[1];

        const newAttachment: Attachment = {
            type: 'image',
            mimeType: attachment.mimeType || 'image/png',
            data: base64Data,
            url: dataUrl
        };

        // If masking was used, prepend visual context instruction
        const finalPrompt = isMasking 
            ? `Edit the highlighted cyan area: ${prompt}`
            : prompt;

        onSendEdit(finalPrompt, newAttachment);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 bg-nexus-900/95 backdrop-blur-xl flex flex-col animate-in fade-in duration-300">
            {/* Header */}
            <div className="h-16 border-b border-nexus-700 flex items-center justify-between px-4 bg-nexus-800/50">
                <div className="flex items-center gap-2 text-nexus-primary font-mono font-bold">
                    <Wand2 size={20} /> NEXUS_STUDIO
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={handleClear} className="p-2 hover:bg-nexus-700 rounded text-gray-400 text-xs font-mono flex items-center gap-1">
                        <RotateCcw size={14} /> RESET
                    </button>
                    <button onClick={onClose} className="p-2 hover:bg-nexus-700 rounded text-gray-400">
                        <X size={20} />
                    </button>
                </div>
            </div>

            {/* Main Workspace */}
            <div className="flex-1 flex overflow-hidden">
                {/* Toolbar */}
                <div className="w-16 border-r border-nexus-700 bg-nexus-800/30 flex flex-col items-center py-4 gap-4">
                    <ToolButton 
                        active={mode === 'brush'} 
                        onClick={() => setMode('brush')} 
                        icon={<Brush size={20} />} 
                        label="MASK"
                    />
                     {/* Eraser is tricky on single canvas without layer logic, hiding for v1 to avoid artifacts */}
                    {/* <ToolButton 
                        active={mode === 'eraser'} 
                        onClick={() => setMode('eraser')} 
                        icon={<Eraser size={20} />} 
                        label="ERASE"
                    /> */}
                    
                    <div className="h-px w-8 bg-nexus-700 my-2"></div>

                    <div className="flex flex-col items-center gap-2">
                        <span className="text-[10px] text-gray-500 font-mono">SIZE</span>
                        <input 
                            type="range" 
                            min="5" max="100" 
                            value={brushSize} 
                            onChange={(e) => setBrushSize(Number(e.target.value))}
                            className="h-24 w-1 bg-nexus-700 rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-nexus-primary"
                            style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                        />
                    </div>
                </div>

                {/* Canvas Area */}
                <div className="flex-1 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] bg-nexus-900 relative flex items-center justify-center p-8" ref={containerRef}>
                    <canvas 
                        ref={canvasRef}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="shadow-2xl shadow-black border border-nexus-700 cursor-crosshair max-w-full max-h-full object-contain"
                    />
                    
                    {/* Floating Zoom Controls (Visual only for now) */}
                    <div className="absolute bottom-8 right-8 flex flex-col gap-2">
                        <button className="p-2 bg-nexus-800 border border-nexus-700 rounded-lg text-gray-400 hover:text-white"><ZoomIn size={20} /></button>
                        <button className="p-2 bg-nexus-800 border border-nexus-700 rounded-lg text-gray-400 hover:text-white"><ZoomOut size={20} /></button>
                    </div>
                </div>

                {/* Control Panel */}
                <div className="w-80 border-l border-nexus-700 bg-nexus-800/30 p-4 flex flex-col gap-6">
                    <div>
                        <h3 className="text-sm font-bold text-gray-200 font-mono mb-2 flex items-center gap-2">
                            <Sliders size={14} /> GENERATIVE_FILL
                        </h3>
                        <p className="text-xs text-gray-500 mb-4">
                            Highlight an area to modify specifically, or leave blank to transform the entire image.
                        </p>
                        
                        <div className="space-y-2">
                            <label className="text-[10px] font-mono text-nexus-primary uppercase">Modification Prompt</label>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Describe the change (e.g., 'Add neon lights', 'Remove the background')..."
                                className="w-full h-32 bg-nexus-900 border border-nexus-700 rounded-lg p-3 text-sm text-gray-200 focus:border-nexus-primary focus:outline-none resize-none custom-scrollbar"
                            />
                        </div>
                    </div>

                    <div className="mt-auto">
                        <button 
                            onClick={handleGenerate}
                            disabled={!prompt.trim()}
                            className="w-full py-4 bg-nexus-primary hover:bg-nexus-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-nexus-900 font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-nexus-primary/20"
                        >
                            <Wand2 size={18} />
                            EXECUTE_EDIT
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ToolButton: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string }> = ({ active, onClick, icon, label }) => (
    <button 
        onClick={onClick}
        className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
            active ? 'bg-nexus-primary text-nexus-900' : 'text-gray-400 hover:bg-nexus-700 hover:text-gray-200'
        }`}
        title={label}
    >
        {icon}
    </button>
);

export default ImageEditor;
