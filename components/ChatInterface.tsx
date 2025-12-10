
import React, { useState, useRef, useEffect } from 'react';
import { Message, Attachment } from '../types';
import { Send, Cpu, Mic, Radio, Pause, Volume2, VolumeX, Square, Edit2, X, Check, Paperclip, Image as ImageIcon, Video, Search, Wand2, Copy, Trash2, Download, RefreshCw } from 'lucide-react';
import Typewriter from './Typewriter';
import ImageEditor from './ImageEditor';
import ContextMenu from './ContextMenu';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string, attachments?: Attachment[]) => void;
  onEditMessage?: (id: string, newContent: string) => void;
  onDeleteMessage?: (id: string) => void;
  onToggleLive: () => void;
  onStop: () => void;
  isProcessing: boolean;
  isLiveActive: boolean;
  audioOutputEnabled: boolean;
  onToggleAudioOutput: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
    messages, 
    onSendMessage, 
    onEditMessage,
    onDeleteMessage,
    onToggleLive, 
    onStop,
    isProcessing, 
    isLiveActive,
    audioOutputEnabled,
    onToggleAudioOutput
}) => {
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  // Image Editor State
  const [editingAttachment, setEditingAttachment] = useState<Attachment | null>(null);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{
      x: number;
      y: number;
      target: { type: 'message' | 'attachment', message: Message, attachment?: Attachment };
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editing state for text messages
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing, attachments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !isRecording && attachments.length === 0) || isProcessing) return;
    onSendMessage(input, attachments);
    setInput('');
    setAttachments([]);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          const file = e.target.files[0];
          const reader = new FileReader();
          
          reader.onload = () => {
              const base64String = reader.result as string;
              if (base64String.includes(',')) {
                  const base64Data = base64String.split(',')[1];
                  const newAtt: Attachment = {
                      type: file.type.startsWith('image') ? 'image' : 'video',
                      mimeType: file.type,
                      data: base64Data,
                      url: URL.createObjectURL(file) // For preview
                  };
                  setAttachments(p => [...p, newAtt]);
              }
          };
          reader.readAsDataURL(file);
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
      setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) audioChunksRef.current.push(event.data);
        };

        mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = () => {
                const base64String = reader.result as string;
                if (base64String.includes(',')) {
                     const base64Data = base64String.split(',')[1];
                     // Send audio as attachment
                     const audioAtt: Attachment = {
                         type: 'audio',
                         mimeType: 'audio/wav',
                         data: base64Data
                     };
                     onSendMessage("", [audioAtt]);
                }
            };
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
    } catch (err) {
        console.error("Mic Error:", err);
    }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
      }
  };

  const handleMicClick = () => {
      if (isRecording) stopRecording();
      else startRecording();
  };

  const startEditing = (msg: Message) => {
      setEditingId(msg.id);
      setEditContent(msg.content);
  };

  const cancelEditing = () => {
      setEditingId(null);
      setEditContent('');
  };

  const saveEdit = () => {
      if (editingId && editContent.trim() && onEditMessage) {
          onEditMessage(editingId, editContent);
          setEditingId(null);
          setEditContent('');
      }
  };

  // Helper to insert command hints
  const insertCommand = (cmd: string) => {
      setInput(cmd + " ");
  };

  const handleEditorSend = (prompt: string, editedImage: Attachment) => {
      onSendMessage(prompt, [editedImage]);
  };

  // Context Menu Handlers
  const handleContextMenu = (e: React.MouseEvent, message: Message, attachment?: Attachment) => {
      e.preventDefault();
      setContextMenu({
          x: e.clientX,
          y: e.clientY,
          target: {
              type: attachment ? 'attachment' : 'message',
              message,
              attachment
          }
      });
  };

  const getContextMenuOptions = () => {
      if (!contextMenu) return [];
      const { target } = contextMenu;
      const options = [];

      if (target.type === 'message') {
          options.push({
              label: 'Copy Text',
              icon: <Copy size={14} />,
              action: () => navigator.clipboard.writeText(target.message.content)
          });

          if (target.message.role === 'user' && onEditMessage) {
              options.push({
                  label: 'Edit Message',
                  icon: <Edit2 size={14} />,
                  action: () => startEditing(target.message)
              });
          }
          
          if (onDeleteMessage) {
            options.push({
                label: 'Delete Message',
                icon: <Trash2 size={14} />,
                variant: 'danger' as const,
                action: () => onDeleteMessage(target.message.id)
            });
          }
      } else if (target.type === 'attachment' && target.attachment) {
          if (target.attachment.type === 'image') {
              options.push({
                  label: 'Edit Image',
                  icon: <Wand2 size={14} />,
                  action: () => setEditingAttachment(target.attachment!)
              });
              
              if (target.attachment.url) {
                  options.push({
                      label: 'Open Original',
                      icon: <ImageIcon size={14} />,
                      action: () => window.open(target.attachment!.url, '_blank')
                  });
              }
          }
          
          // Download option (if url exists or create one)
          options.push({
              label: 'Download',
              icon: <Download size={14} />,
              action: () => {
                  const link = document.createElement('a');
                  link.href = target.attachment!.url || `data:${target.attachment!.mimeType};base64,${target.attachment!.data}`;
                  link.download = `nexus_${Date.now()}.${target.attachment!.mimeType?.split('/')[1] || 'dat'}`;
                  link.click();
              }
          });

          if (onDeleteMessage) {
            options.push({
                label: 'Delete Message',
                icon: <Trash2 size={14} />,
                variant: 'danger' as const,
                action: () => onDeleteMessage(target.message.id)
            });
          }
      }

      return options;
  };

  return (
    <div className="flex flex-col h-full bg-nexus-900/30 relative">
      {/* Context Menu */}
      {contextMenu && (
          <ContextMenu 
            x={contextMenu.x} 
            y={contextMenu.y} 
            options={getContextMenuOptions()} 
            onClose={() => setContextMenu(null)} 
          />
      )}

      {/* Image Editor Overlay */}
      {editingAttachment && (
          <ImageEditor 
              attachment={editingAttachment} 
              onClose={() => setEditingAttachment(null)}
              onSendEdit={handleEditorSend}
          />
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar scroll-smooth">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-[60vh] text-gray-600 select-none px-4 text-center">
            <div className="w-20 h-20 rounded-2xl bg-nexus-800/50 flex items-center justify-center mb-6 border border-nexus-700/50 shadow-[0_0_30px_rgba(6,182,212,0.1)]">
                <Cpu className="w-10 h-10 text-nexus-primary opacity-50" />
            </div>
            <p className="font-mono text-sm tracking-widest text-nexus-primary/60">NEXUS_OS v3.5 ONLINE</p>
            <div className="mt-4 flex gap-2">
                <button onClick={() => insertCommand('/image')} className="text-[10px] bg-nexus-800 px-2 py-1 rounded text-gray-400 hover:text-nexus-primary border border-nexus-700">/image</button>
                <button onClick={() => insertCommand('/video')} className="text-[10px] bg-nexus-800 px-2 py-1 rounded text-gray-400 hover:text-nexus-primary border border-nexus-700">/video</button>
                <button onClick={() => insertCommand('/search')} className="text-[10px] bg-nexus-800 px-2 py-1 rounded text-gray-400 hover:text-nexus-primary border border-nexus-700">/search</button>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'user' ? (
                 <div className="flex justify-end group items-start gap-2 pl-10">
                     <div 
                        onContextMenu={(e) => handleContextMenu(e, msg)}
                        className={`rounded-2xl p-4 shadow-xl border bg-nexus-800 border-nexus-700 text-gray-100 rounded-br-none flex flex-col gap-2 cursor-context-menu`}
                     >
                         {/* Attachments (User) */}
                         {msg.attachments && msg.attachments.length > 0 && (
                             <div className="flex flex-wrap gap-2 mb-2">
                                 {msg.attachments.map((att, i) => (
                                     att.type === 'image' && att.data ? (
                                         <div 
                                            key={i} 
                                            className="relative group/img"
                                            onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, msg, att); }}
                                         >
                                            <img src={`data:${att.mimeType};base64,${att.data}`} alt="User attachment" className="max-w-[200px] rounded-lg border border-nexus-700 cursor-context-menu" />
                                            <button 
                                                onClick={() => setEditingAttachment(att)}
                                                className="absolute top-2 right-2 p-1.5 bg-nexus-900/80 hover:bg-nexus-primary text-nexus-primary hover:text-nexus-900 rounded opacity-0 group-hover/img:opacity-100 transition-all border border-nexus-primary/30"
                                                title="Edit Image"
                                            >
                                                <Wand2 size={12} />
                                            </button>
                                         </div>
                                     ) : null
                                 ))}
                             </div>
                         )}

                         {editingId === msg.id ? (
                             <div className="flex flex-col gap-2 min-w-[240px] max-w-full">
                                 <textarea 
                                     value={editContent} 
                                     onChange={e => setEditContent(e.target.value)}
                                     className="bg-nexus-900/50 border border-nexus-700 rounded p-2 text-sm focus:outline-none focus:border-nexus-primary w-full resize-none custom-scrollbar text-gray-200"
                                     rows={Math.min(10, Math.max(3, editContent.split('\n').length))}
                                     autoFocus
                                 />
                                 <div className="flex justify-end gap-2">
                                     <button onClick={cancelEditing} className="p-1.5 hover:bg-nexus-700 rounded text-gray-500 hover:text-gray-300 transition-colors"><X size={16}/></button>
                                     <button onClick={saveEdit} className="p-1.5 hover:bg-nexus-700 rounded text-nexus-primary hover:text-nexus-primary/80 transition-colors"><Check size={16}/></button>
                                 </div>
                             </div>
                         ) : (
                             <div className="text-base leading-relaxed font-sans whitespace-pre-wrap break-words max-w-full">
                                {msg.content || (msg.attachments?.length ? "Sent attachments." : "")}
                             </div>
                         )}
                     </div>
                 </div>
            ) : (
                <div 
                    onContextMenu={(e) => handleContextMenu(e, msg)}
                    className="max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 shadow-xl border bg-nexus-primary/10 border-nexus-primary/20 text-gray-100 rounded-bl-none cursor-context-menu"
                >
                    <div className="flex items-center gap-2 mb-2 text-[10px] font-mono uppercase tracking-wider opacity-60">
                       <Cpu size={12}/> NEXUS_CORE
                    </div>
                    {/* Attachments (Nexus) */}
                    {msg.attachments && msg.attachments.length > 0 && (
                         <div className="flex flex-col gap-3 mb-3">
                             {msg.attachments.map((att, i) => {
                                 if (att.type === 'image') {
                                     const src = att.url || (att.data ? `data:${att.mimeType};base64,${att.data}` : '');
                                     return (
                                        <div 
                                            key={i} 
                                            className="relative group/img"
                                            onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, msg, att); }}
                                        >
                                            <img src={src} alt="Nexus Generated" className="max-w-full rounded-lg border border-nexus-primary/30 cursor-context-menu" />
                                            <button 
                                                onClick={() => setEditingAttachment(att)}
                                                className="absolute top-2 right-2 p-2 bg-nexus-900/80 hover:bg-nexus-primary text-nexus-primary hover:text-nexus-900 rounded-lg opacity-0 group-hover/img:opacity-100 transition-all border border-nexus-primary/30 flex items-center gap-2"
                                                title="Edit Generated Image"
                                            >
                                                <Wand2 size={14} /> <span className="text-xs font-bold font-mono">EDIT</span>
                                            </button>
                                        </div>
                                     );
                                 } else if (att.type === 'video' && att.url) {
                                     return (
                                        <div key={i} className="relative rounded-lg overflow-hidden border border-nexus-primary/30" onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, msg, att); }}>
                                            <video src={att.url} controls className="w-full max-h-[400px]" />
                                        </div>
                                     );
                                 }
                                 return null;
                             })}
                         </div>
                    )}
                    <div className="text-base leading-relaxed font-sans whitespace-pre-wrap break-words">
                        <Typewriter text={msg.content} />
                    </div>
                </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Attachments Preview Area */}
      {attachments.length > 0 && (
          <div className="px-4 py-2 bg-nexus-900/80 border-t border-nexus-800 flex gap-2 overflow-x-auto">
              {attachments.map((att, i) => (
                  <div key={i} className="relative group shrink-0">
                      {att.type === 'image' ? (
                          <div className="relative">
                            <img src={att.url} alt="preview" className="h-16 w-16 object-cover rounded border border-nexus-700" />
                            <button 
                                onClick={() => setEditingAttachment(att)}
                                className="absolute bottom-0 right-0 p-1 bg-nexus-primary text-nexus-900 rounded-tl cursor-pointer"
                                title="Edit before sending"
                            >
                                <Wand2 size={10} />
                            </button>
                          </div>
                      ) : (
                          <div className="h-16 w-16 bg-nexus-800 rounded border border-nexus-700 flex items-center justify-center">
                              <Video size={20} className="text-gray-400"/>
                          </div>
                      )}
                      <button 
                        onClick={() => removeAttachment(i)}
                        className="absolute -top-1 -right-1 bg-nexus-alert text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                          <X size={10} />
                      </button>
                  </div>
              ))}
          </div>
      )}

      <div className="p-3 bg-nexus-900/80 backdrop-blur border-t border-nexus-700 pb-safe">
        <form onSubmit={handleSubmit} className="flex items-end gap-2 max-w-4xl mx-auto">
            {/* Audio Output Toggle */}
            <button
                type="button"
                onClick={onToggleAudioOutput}
                className={`p-3 rounded-xl transition-all h-[56px] w-[56px] flex items-center justify-center shrink-0 border ${
                    audioOutputEnabled 
                    ? 'bg-nexus-800 text-nexus-primary border-nexus-700 hover:bg-nexus-700' 
                    : 'bg-nexus-800 text-gray-500 border-nexus-700 hover:text-gray-300'
                }`}
            >
                {audioOutputEnabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
            </button>

            {/* Nexus Live Button */}
            <button
                type="button"
                onClick={onToggleLive}
                disabled={isRecording || isProcessing}
                className={`p-3 rounded-xl transition-all h-[56px] w-[56px] flex items-center justify-center shrink-0 border ${
                    isLiveActive 
                    ? 'bg-nexus-secondary/20 text-nexus-secondary border-nexus-secondary/50 animate-pulse' 
                    : 'bg-nexus-800 text-gray-400 border-nexus-700 hover:text-nexus-secondary hover:border-nexus-secondary/50'
                }`}
            >
                <Radio size={24} />
            </button>

            {/* Attach File Button */}
            <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
                accept="image/*"
            />
            <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLiveActive || isProcessing}
                className="p-3 rounded-xl bg-nexus-800 text-gray-400 border border-nexus-700 hover:text-nexus-primary transition-all h-[56px] w-[56px] flex items-center justify-center shrink-0"
                title="Attach Image"
            >
                <Paperclip size={24} />
            </button>

            {/* Text Input */}
            <div className="flex-1 relative">
                {/* Command Icons hint inside input */}
                {!input && attachments.length === 0 && (
                     <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1 pointer-events-none opacity-30">
                         <ImageIcon size={16} />
                         <Video size={16} />
                         <Search size={16} />
                     </div>
                )}
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); }
                    }}
                    placeholder={isRecording ? "Listening..." : (isLiveActive ? "Live Uplink Active..." : "Enter command or message...")}
                    className="w-full bg-nexus-900 border border-nexus-700 rounded-xl px-4 py-4 pr-12 text-gray-200 focus:outline-none focus:border-nexus-primary transition-all resize-none h-[56px] custom-scrollbar"
                    disabled={isProcessing || isRecording || isLiveActive}
                />
            </div>

            {/* Mic Button (if input empty) or Send Button */}
            {(!input.trim() && attachments.length === 0) ? (
                <button
                    type="button"
                    onClick={handleMicClick}
                    disabled={isLiveActive}
                    className={`p-3 rounded-xl transition-all h-[56px] w-[56px] flex items-center justify-center shrink-0 ${
                        isRecording 
                            ? 'bg-red-500/20 text-red-500 border border-red-500 animate-pulse'
                            : 'bg-nexus-800 text-gray-400 border border-nexus-700 hover:text-nexus-primary'
                    }`}
                >
                    {isRecording ? <Pause size={24} /> : <Mic size={24} />}
                </button>
            ) : (
                <button
                    type={isProcessing ? "button" : "submit"}
                    onClick={isProcessing ? onStop : undefined}
                    className={`p-3 rounded-xl transition-all h-[56px] w-[56px] flex items-center justify-center shrink-0 ${
                        isProcessing 
                        ? 'bg-nexus-alert text-nexus-900 hover:bg-nexus-alert/90' 
                        : 'bg-nexus-primary hover:bg-nexus-primary/90 text-nexus-900'
                    }`}
                >
                    {isProcessing ? <Square size={20} fill="currentColor" /> : <Send size={24} />}
                </button>
            )}
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
