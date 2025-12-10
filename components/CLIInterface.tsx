
import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Send } from 'lucide-react';
import { Message } from '../types';

interface CLIInterfaceProps {
  onSendMessage: (text: string) => void;
  logs: string[];
  isOpen: boolean;
  onClose: () => void;
}

const CLIInterface: React.FC<CLIInterfaceProps> = ({ onSendMessage, logs, isOpen, onClose }) => {
    const [input, setInput] = useState('');
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            endRef.current?.scrollIntoView();
        }
    }, [logs, isOpen]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;
        onSendMessage(input);
        setInput('');
    };

    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-50 bg-black/90 font-mono text-green-500 p-4 flex flex-col backdrop-blur-md animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center border-b border-green-500/30 pb-2 mb-2">
                <div className="flex items-center gap-2">
                    <Terminal size={16} />
                    <span className="font-bold">NEXUS_CLI_TERMINAL_V5.0</span>
                </div>
                <button onClick={onClose} className="text-red-500 hover:text-red-400">[EXIT]</button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-1 p-2 custom-scrollbar">
                <div className="text-gray-500">Welcome to Nexus Command Line Interface.</div>
                <div className="text-gray-500">Type 'help' for commands.</div>
                <div className="my-4 border-t border-dashed border-gray-700"></div>
                
                {logs.map((log, i) => (
                    <div key={i} className="break-all whitespace-pre-wrap">
                        <span className="opacity-50 mr-2">{new Date().toLocaleTimeString()}</span>
                        {log}
                    </div>
                ))}
                <div ref={endRef} />
            </div>

            <form onSubmit={handleSubmit} className="mt-2 flex gap-2 border-t border-green-500/30 pt-4">
                <span className="text-green-500 font-bold">{'>'}</span>
                <input 
                    type="text" 
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    className="flex-1 bg-transparent border-none outline-none text-green-400 placeholder-green-800"
                    placeholder="Enter system command..."
                    autoFocus
                />
                <button type="submit" className="text-green-500 hover:text-white"><Send size={16} /></button>
            </form>
        </div>
    );
};

export default CLIInterface;
