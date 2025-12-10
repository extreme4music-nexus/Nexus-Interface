

import { Message, SystemLogEntry, ProtocolState, NexusProfile, GovernorState, NexusModel, Attachment } from '../types';
import { INITIAL_PROTOCOLS } from '../constants';
import { AudioUtils } from '../utils/audioUtils';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

const uuid = () => Math.random().toString(36).substring(2, 9);

// Helper to get AI client (re-instantiate for fresh key)
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- AUTO-ROUTER LOGIC ---

type IntentType = 'TEXT_FAST' | 'TEXT_COMPLEX' | 'IMAGE_GEN' | 'IMAGE_EDIT' | 'VIDEO_GEN' | 'AUDIO_SPEECH';

const determineIntent = (input: string, attachments: Attachment[]): IntentType => {
    const text = input.toLowerCase();
    const hasImage = attachments.some(a => a.type === 'image');
    
    // Video Triggers
    if (text.match(/\b(video|movie|film|animate|veo)\b/)) return 'VIDEO_GEN';
    
    // Image Triggers
    if (text.match(/\b(image|draw|sketch|paint|picture|photo|generate)\b/) && !hasImage) return 'IMAGE_GEN';
    if (hasImage && text.match(/\b(change|modify|edit|transform|add|remove|replace|make it)\b/)) return 'IMAGE_EDIT';
    if (hasImage && !text.match(/\b(describe|what is|analyze)\b/)) return 'IMAGE_EDIT'; // Default to edit if image + random text
    
    // Audio Triggers
    if (text.match(/\b(speak|say|tts|audio|voice)\b/)) return 'AUDIO_SPEECH';

    // Complex Text Triggers
    if (text.match(/\b(analyze|reason|code|program|math|complex|think|why|how)\b/) || input.length > 200) return 'TEXT_COMPLEX';

    return 'TEXT_FAST';
};

// --- MAIN PROCESSOR ---

export const processNexusRequest = async (
    input: string, 
    isArchitectMode: boolean, 
    currentGovernor: GovernorState,
    forcedModel: NexusModel | 'AUTO', // 'AUTO' is now the default
    inputAttachments: Attachment[] = [],
    abortSignal?: AbortSignal
): Promise<{ response: Message; logs: SystemLogEntry[] }> => {
    
    const logs: SystemLogEntry[] = [];
    const timestamp = new Date().toISOString();
    const intent = determineIntent(input, inputAttachments);

    // Auto-Selection Logic
    let selectedModel = forcedModel;
    if (selectedModel === 'AUTO' || !selectedModel) {
        switch (intent) {
            case 'VIDEO_GEN': selectedModel = 'veo-3.1-fast-generate-preview'; break;
            case 'IMAGE_GEN': 
            case 'IMAGE_EDIT': selectedModel = 'gemini-2.5-flash-image'; break;
            case 'TEXT_COMPLEX': selectedModel = 'gemini-3-pro-preview'; break;
            case 'AUDIO_SPEECH': selectedModel = 'gemini-2.5-flash'; break; // TTS is handled separately, but model base
            default: selectedModel = 'gemini-2.5-flash'; break;
        }
        logs.push({
            id: uuid(),
            timestamp,
            level: 'success',
            message: `Auto-Router: Intent detected as [${intent}]. Selected Core: [${selectedModel}]`,
            source: 'Orchestrator'
        });
    }

    logs.push({
      id: uuid(),
      timestamp,
      level: 'info',
      message: `Input: "${input.substring(0, 30)}..." [${inputAttachments.length} attachments]`,
      source: 'InputHandler'
    });

    try {
        // --- ROUTING EXECUTION ---
        
        if (intent === 'VIDEO_GEN' || selectedModel === 'veo-3.1-fast-generate-preview') {
             return await generateNexusVideo(input, inputAttachments, logs);
        }

        if (intent === 'IMAGE_GEN' || intent === 'IMAGE_EDIT') {
            return await generateNexusImage(input, inputAttachments, logs, intent === 'IMAGE_EDIT');
        }
        
        if (intent === 'AUDIO_SPEECH') {
            // Treat as TTS request
            const cleanText = input.replace(/\b(speak|say|tts|audio|voice)\b/gi, '').trim();
            const audioData = await synthesizeSpeech(cleanText);
            if (audioData) {
                return {
                    response: {
                        id: uuid(),
                        role: 'nexus',
                        content: "Audio synthesis complete.",
                        timestamp: Date.now(),
                        attachments: [{ type: 'audio', mimeType: 'audio/mp3', data: audioData }]
                    },
                    logs
                };
            }
        }

        // Search Grounding Logic
        let useSearch = input.toLowerCase().includes("search") || input.toLowerCase().includes("find") || input.toLowerCase().includes("latest");
        let cleanInput = input;
        
        // --- STANDARD / MULTIMODAL CHAT ---

        const ai = getAiClient();
        const systemInstruction = `
          You are Nexus. 
          MODE: ${isArchitectMode ? 'ARCHITECT (Privileged)' : 'STANDARD (Restricted)'}.
          PROFILE_ID: ${currentGovernor.activeProfileId}.
          DIVERGENCE: ${currentGovernor.weights.creativeDivergence}.
          
          Response Style:
          - If Standard: Concise, helpful, slightly synthesized tone.
          - If Creative: Evocative, metaphorical.
          - If Architect: Technical, raw, no-nonsense.
        `;

        const parts: any[] = [];
        
        // Handle Attachments (Images/Audio)
        for (const att of inputAttachments) {
            if (att.data && att.mimeType) {
                parts.push({
                    inlineData: {
                        mimeType: att.mimeType,
                        data: att.data
                    }
                });
            }
        }

        parts.push({ text: cleanInput });

        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: `Dispatching to ${selectedModel}...`, source: 'NetworkBridge' });

        const requestConfig: any = {
            systemInstruction: systemInstruction,
            temperature: currentGovernor.weights.creativeDivergence
        };

        // Add Thinking Config if Pro model is selected automatically or manually
        if (selectedModel === 'gemini-3-pro-preview') {
             requestConfig.thinkingConfig = { thinkingBudget: 1024 }; // Enable thinking
        }

        if (useSearch && selectedModel !== 'gemini-2.5-flash-image') {
            requestConfig.tools = [{ googleSearch: {} }];
            // Ensure search is used with compatible models. 
            // If pro is selected, it supports search. If flash, it supports search.
        }

        const apiPromise = ai.models.generateContent({
            model: selectedModel as string,
            contents: { parts },
            config: requestConfig
        });

        const result = await (abortSignal 
            ? Promise.race([
                apiPromise,
                new Promise<never>((_, reject) => {
                    if (abortSignal.aborted) reject(new DOMException('Aborted', 'AbortError'));
                    abortSignal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
                })
            ])
            : apiPromise
        );

        // Process Search Grounding
        let groundingInfo = "";
        if (result.candidates?.[0]?.groundingMetadata?.groundingChunks) {
            const chunks = result.candidates[0].groundingMetadata.groundingChunks;
            const links = chunks
                .map((c: any) => c.web?.uri ? `[${c.web.title || 'Source'}](${c.web.uri})` : null)
                .filter(Boolean)
                .join(', ');
            if (links) groundingInfo = `\n\nSOURCES: ${links}`;
        }

        const text = (result.text || "No response generated.") + groundingInfo;

        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: text,
                timestamp: Date.now(),
                mode: 'Standard'
            },
            logs
        };

    } catch (e: any) {
        if (e.name === 'AbortError' || e.message?.includes('Aborted')) {
            throw e;
        }

        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'error', message: `API Error: ${e.message}`, source: 'NetworkBridge' });
        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: `Error: Neural Substrate Unresponsive. ${e.message}`,
                timestamp: Date.now(),
                mode: 'Standard'
            },
            logs
        };
    }
};

// --- IMAGE GENERATION / EDITING ---
const generateNexusImage = async (prompt: string, attachments: Attachment[], logs: SystemLogEntry[], isEditing: boolean): Promise<{ response: Message; logs: SystemLogEntry[] }> => {
    try {
        const ai = getAiClient();
        
        const parts: any[] = [];
        
        // If editing, we MUST include the image
        if (isEditing) {
             const imageAtt = attachments.find(a => a.mimeType?.startsWith('image/'));
             if (imageAtt && imageAtt.data) {
                 parts.push({
                     inlineData: { mimeType: imageAtt.mimeType, data: imageAtt.data }
                 });
                 logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: "Attached Source Image for Editing.", source: 'CreativeCore' });
             }
        }
        
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts },
            config: {
                 // No responseMimeType for image models
            }
        });

        const responseAttachments: Attachment[] = [];
        let textContent = "";

        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    responseAttachments.push({
                        type: 'image',
                        mimeType: part.inlineData.mimeType,
                        data: part.inlineData.data
                    });
                } else if (part.text) {
                    textContent += part.text;
                }
            }
        }

        if (responseAttachments.length === 0) {
             throw new Error("No image data returned from model.");
        }

        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: textContent || (isEditing ? "Image modification complete." : "Visual synthesis complete."),
                timestamp: Date.now(),
                mode: 'Creative',
                attachments: responseAttachments
            },
            logs
        };
    } catch (e: any) {
        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'error', message: `Image Op Failed: ${e.message}`, source: 'CreativeCore' });
        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: `Visual synthesis failed: ${e.message}`,
                timestamp: Date.now(),
                mode: 'Standard'
            },
            logs
        };
    }
};

// --- VIDEO GENERATION (Veo) ---
const generateNexusVideo = async (prompt: string, attachments: Attachment[], logs: SystemLogEntry[]): Promise<{ response: Message; logs: SystemLogEntry[] }> => {
    try {
        const win = window as any;
        if (typeof win !== 'undefined' && win.aistudio) {
             const hasKey = await win.aistudio.hasSelectedApiKey();
             if (!hasKey) {
                 await win.aistudio.openSelectKey();
             }
        }

        const ai = getAiClient();
        
        const veoConfig: any = {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: '16:9'
        };

        let operation;
        
        // Check for image-to-video
        const imageAtt = attachments.find(a => a.mimeType?.startsWith('image/'));

        if (imageAtt && imageAtt.data) {
             logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: "Initializing Veo (Image-to-Video)...", source: 'VeoCore' });
             operation = await ai.models.generateVideos({
                model: 'veo-3.1-fast-generate-preview',
                prompt: prompt || "Animate this image", 
                image: {
                    imageBytes: imageAtt.data,
                    mimeType: imageAtt.mimeType || 'image/png'
                },
                config: veoConfig
             });
        } else {
             logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: "Initializing Veo (Text-to-Video)...", source: 'VeoCore' });
             operation = await ai.models.generateVideos({
                model: 'veo-3.1-fast-generate-preview',
                prompt: prompt,
                config: veoConfig
             });
        }

        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: "Rendering video frames...", source: 'VeoCore' });
        
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!videoUri) throw new Error("No video URI returned.");

        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'success', message: "Video render complete.", source: 'VeoCore' });
        const videoResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
        const videoBlob = await videoResponse.blob();
        const videoUrl = URL.createObjectURL(videoBlob);

        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: "Video sequence rendered successfully.",
                timestamp: Date.now(),
                mode: 'Creative',
                attachments: [{
                    type: 'video',
                    url: videoUrl,
                    mimeType: 'video/mp4'
                }]
            },
            logs
        };

    } catch (e: any) {
        logs.push({ id: uuid(), timestamp: new Date().toISOString(), level: 'error', message: `Veo Gen Failed: ${e.message}`, source: 'VeoCore' });
        return {
            response: {
                id: uuid(),
                role: 'nexus',
                content: `Video synthesis failed: ${e.message}`,
                timestamp: Date.now(),
                mode: 'Standard'
            },
            logs
        };
    }
};

export const synthesizeSpeech = async (text: string): Promise<string | null> => {
    try {
        const ai = getAiClient();
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-tts',
            contents: { parts: [{ text }] },
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' }
                    }
                }
            }
        });
        
        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    } catch (e) {
        console.error("TTS generation failed", e);
        return null;
    }
};

// --- LIVE SERVICE (WebSocket) ---

export class NexusLiveManager {
    // ... [Previous LiveManager code remains unchanged, it is already robust]
    private inputContext: AudioContext | null = null;
    private outputContext: AudioContext | null = null;
    private stream: MediaStream | null = null;
    private processor: ScriptProcessorNode | null = null;
    private outputNode: GainNode | null = null;
    private analyser: AnalyserNode | null = null;
    private nextStartTime = 0;
    private isConnected = false;
    private onLog: (log: SystemLogEntry) => void;
    private onVisualizerData: (data: Uint8Array) => void;

    constructor(onLog: (log: SystemLogEntry) => void, onVisualizerData: (data: Uint8Array) => void) {
        this.onLog = onLog;
        this.onVisualizerData = onVisualizerData;
    }

    async connect() {
        if (this.isConnected) return;
        const ai = getAiClient();
        try {
            this.inputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            this.outputContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            this.analyser = this.outputContext.createAnalyser();
            this.analyser.fftSize = 64; 
            this.outputNode = this.outputContext.createGain();
            this.outputNode.connect(this.analyser);
            this.analyser.connect(this.outputContext.destination);
            this.startVisualizerLoop();
            this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.onLog({ id: uuid(), timestamp: new Date().toISOString(), level: 'info', message: "Establishing Live Uplink...", source: 'LiveCore' });

            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    systemInstruction: "You are Nexus. Respond concisely.",
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
                },
                callbacks: {
                    onopen: () => {
                        this.isConnected = true;
                        this.onLog({ id: uuid(), timestamp: new Date().toISOString(), level: 'success', message: "Live Uplink Active.", source: 'LiveCore' });
                        this.startAudioInput(sessionPromise);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (audioData) await this.playAudioChunk(audioData);
                    },
                    onclose: () => {
                        this.onLog({ id: uuid(), timestamp: new Date().toISOString(), level: 'warning', message: "Live Uplink Closed.", source: 'LiveCore' });
                        this.disconnect();
                    },
                    onerror: (e) => {
                        console.error(e);
                        this.onLog({ id: uuid(), timestamp: new Date().toISOString(), level: 'error', message: "Live Uplink Error.", source: 'LiveCore' });
                    }
                }
            });
        } catch (e) {
            console.error(e);
            this.onLog({ id: uuid(), timestamp: new Date().toISOString(), level: 'error', message: "Hardware Access Failed.", source: 'LiveCore' });
        }
    }

    private startAudioInput(sessionPromise: Promise<any>) {
        if (!this.inputContext || !this.stream) return;
        const source = this.inputContext.createMediaStreamSource(this.stream);
        this.processor = this.inputContext.createScriptProcessor(4096, 1, 1);
        this.processor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmData = AudioUtils.floatTo16BitPCM(inputData);
            const base64Str = AudioUtils.arrayBufferToBase64(pcmData);
            sessionPromise.then(session => {
                session.sendRealtimeInput({ media: { mimeType: 'audio/pcm;rate=16000', data: base64Str } });
            });
        };
        source.connect(this.processor);
        this.processor.connect(this.inputContext.destination);
    }

    private async playAudioChunk(base64Audio: string) {
        if (!this.outputContext || !this.outputNode) return;
        const arrayBuffer = AudioUtils.base64ToArrayBuffer(base64Audio);
        const float32Data = new Float32Array(arrayBuffer.byteLength / 2);
        const view = new DataView(arrayBuffer);
        for (let i = 0; i < float32Data.length; i++) {
            float32Data[i] = view.getInt16(i * 2, true) / 32768.0;
        }
        const audioBuffer = this.outputContext.createBuffer(1, float32Data.length, 24000);
        audioBuffer.getChannelData(0).set(float32Data);
        const source = this.outputContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.outputNode);
        const currentTime = this.outputContext.currentTime;
        if (this.nextStartTime < currentTime) this.nextStartTime = currentTime;
        source.start(this.nextStartTime);
        this.nextStartTime += audioBuffer.duration;
    }

    private startVisualizerLoop() {
        const loop = () => {
            if (!this.analyser || !this.isConnected) return;
            const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
            this.analyser.getByteFrequencyData(dataArray);
            this.onVisualizerData(dataArray);
            requestAnimationFrame(loop);
        };
        loop();
    }

    disconnect() {
        this.isConnected = false;
        this.processor?.disconnect();
        this.stream?.getTracks().forEach(t => t.stop());
        this.inputContext?.close();
        this.outputContext?.close();
        this.inputContext = null;
        this.outputContext = null;
    }
}