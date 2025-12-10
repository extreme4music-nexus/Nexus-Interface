let sharedAudioContext: AudioContext | null = null;

const getAudioContext = (sampleRate: number) => {
  if (!sharedAudioContext) {
    sharedAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume();
  }
  return sharedAudioContext;
};

export const AudioUtils = {
  // Convert Float32Array (AudioContext) to Int16Array (Gemini PCM)
  floatTo16BitPCM: (float32Array: Float32Array): ArrayBuffer => {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const view = new DataView(buffer);
    let offset = 0;
    for (let i = 0; i < float32Array.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, float32Array[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return buffer;
  },

  // Base64 Encode ArrayBuffer
  arrayBufferToBase64: (buffer: ArrayBuffer): string => {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  },

  // Decode Base64 string to ArrayBuffer
  base64ToArrayBuffer: (base64: string): ArrayBuffer => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  },

  // Play raw PCM audio (Int16)
  playRawAudio: async (base64Audio: string, sampleRate = 24000) => {
    try {
      const audioContext = getAudioContext(sampleRate);
      const arrayBuffer = AudioUtils.base64ToArrayBuffer(base64Audio);
      
      const dataView = new DataView(arrayBuffer);
      const float32Data = new Float32Array(arrayBuffer.byteLength / 2);
      
      for (let i = 0; i < float32Data.length; i++) {
          const int16 = dataView.getInt16(i * 2, true);
          // Convert Int16 to Float32 [-1.0, 1.0]
          float32Data[i] = int16 < 0 ? int16 / 32768 : int16 / 32767;
      }
  
      const buffer = audioContext.createBuffer(1, float32Data.length, sampleRate);
      buffer.getChannelData(0).set(float32Data);
  
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start(0);
      
      return source;
    } catch (e) {
      console.error("Audio playback error:", e);
    }
  }
};