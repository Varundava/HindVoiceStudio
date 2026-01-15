
import React, { useState, useCallback, useRef } from 'react';
import { VoiceClip, VoiceName, GenerationSettings, VoiceMetadata, TranscriptionResult, AppTab } from './types';
import { generateHindiVoice, transcribeMedia } from './services/geminiService';
import { decodeBase64, decodeAudioData, audioBufferToWav } from './services/audioService';

const DEFAULT_TEXT = "नमस्ते, इस वीडियो में हम बात करेंगे कि कैसे आप अपनी आवाज को और भी प्रभावशाली बना सकते हैं। यह बहुत सरल है।";

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  
  // TTS State
  const [text, setText] = useState(DEFAULT_TEXT);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [clips, setClips] = useState<VoiceClip[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<GenerationSettings>({
    voiceName: VoiceName.Puck,
    pacing: 'medium-slow',
    tone: 'calm'
  });

  // Transcription State
  const [transcribing, setTranscribing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [transcriptionResults, setTranscriptionResults] = useState<TranscriptionResult[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const audioContextRef = useRef<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    return audioContextRef.current;
  };

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsGenerating(true);
    setProgress(0);
    setError(null);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return prev;
        const increment = Math.floor(Math.random() * 10) + 5;
        return Math.min(prev + increment, 95);
      });
    }, 400);

    try {
      const currentVoice = settings.voiceName;
      const currentPacing = settings.pacing;
      const base64 = await generateHindiVoice(text, currentVoice, currentPacing);
      setProgress(100);
      const ctx = getAudioContext();
      const rawData = decodeBase64(base64);
      const audioBuffer = await decodeAudioData(rawData, ctx);
      const wavBlob = audioBufferToWav(audioBuffer);
      const audioUrl = URL.createObjectURL(wavBlob);

      const newClip: VoiceClip = {
        id: Math.random().toString(36).substring(7),
        text: text,
        timestamp: Date.now(),
        audioBlob: wavBlob,
        audioUrl: audioUrl,
        duration: audioBuffer.duration,
        voiceName: currentVoice,
        pacing: currentPacing
      };
      setClips(prev => [newClip, ...prev]);
    } catch (err: any) {
      setError(err.message || "Failed to generate voice.");
    } finally {
      clearInterval(progressInterval);
      setTimeout(() => { setIsGenerating(false); setProgress(0); }, 300);
    }
  };

  const handleTranscribe = async () => {
    if (!selectedFile) return;
    setTranscribing(true);
    setError(null);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });

      const text = await transcribeMedia(base64, selectedFile.type);
      
      const result: TranscriptionResult = {
        id: Math.random().toString(36).substring(7),
        text: text,
        timestamp: Date.now(),
        fileName: selectedFile.name,
        mimeType: selectedFile.type
      };
      setTranscriptionResults(prev => [result, ...prev]);
      setSelectedFile(null);
    } catch (err: any) {
      setError(err.message || "Transcription failed.");
    } finally {
      setTranscribing(false);
    }
  };

  const deleteClip = (id: string) => {
    setClips(prev => {
      const clip = prev.find(c => c.id === id);
      if (clip) URL.revokeObjectURL(clip.audioUrl);
      return prev.filter(c => c.id !== id);
    });
  };

  const deleteTranscription = (id: string) => {
    setTranscriptionResults(prev => prev.filter(t => t.id !== id));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-5xl mb-8 flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="bg-orange-500 p-2.5 rounded-xl shadow-lg shadow-orange-500/20">
            <i className="fa-solid fa-microphone-lines text-2xl text-white"></i>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Hindi Voice Studio</h1>
            <p className="text-slate-400 text-sm">Professional AI Narrations & Transcriptions</p>
          </div>
        </div>
        
        {/* Tab Selector */}
        <nav className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button 
            onClick={() => setActiveTab('studio')}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'studio' ? 'bg-orange-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            Voice Studio
          </button>
          <button 
            onClick={() => setActiveTab('transcribe')}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'transcribe' ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
          >
            Transcribe Media
          </button>
        </nav>
      </header>

      <main className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Workspace Area */}
        <div className="lg:col-span-8 space-y-6">
          {activeTab === 'studio' ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-in fade-in zoom-in-95">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Hindi Script</label>
                <textarea
                  className="w-full h-48 bg-slate-800 border border-slate-700/50 rounded-xl p-4 text-white placeholder-slate-600 focus:ring-2 focus:ring-orange-500 focus:outline-none transition-all resize-none"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-6 items-end justify-between">
                <div className="flex flex-wrap gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Voice Model</label>
                    <select 
                      className="bg-slate-800 text-sm text-white rounded-lg border border-slate-700 px-3 py-2 cursor-pointer focus:ring-1 focus:ring-orange-500"
                      value={settings.voiceName}
                      onChange={(e) => setSettings({...settings, voiceName: e.target.value as VoiceName})}
                    >
                      {Object.entries(VoiceMetadata).map(([key, meta]) => (
                        <option key={key} value={key}>{meta.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Pacing</label>
                    <select 
                      className="bg-slate-800 text-sm text-white rounded-lg border border-slate-700 px-3 py-2 cursor-pointer focus:ring-1 focus:ring-orange-500"
                      value={settings.pacing}
                      onChange={(e) => setSettings({...settings, pacing: e.target.value as any})}
                    >
                      <option value="slow">Slow</option>
                      <option value="medium-slow">Medium-Slow</option>
                      <option value="medium">Normal</option>
                      <option value="fast">Fast</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !text.trim()}
                  className={`relative overflow-hidden flex items-center justify-center min-w-[200px] gap-2 px-8 py-3 rounded-full font-bold transition-all shadow-lg shadow-orange-500/20 ${
                    isGenerating ? 'bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-400 text-white active:scale-95'
                  }`}
                >
                  {isGenerating ? (
                    <span className="flex items-center gap-2"><i className="fa-solid fa-spinner animate-spin"></i> Processing... {progress}%</span>
                  ) : (
                    <span className="flex items-center gap-2"><i className="fa-solid fa-wand-magic-sparkles"></i> Generate Audio</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-in fade-in zoom-in-95">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Media Transcription</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer transition-all ${
                    selectedFile ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800 hover:border-slate-700 bg-slate-900/50'
                  }`}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef} 
                    accept="audio/*,video/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <div className={`p-4 rounded-full mb-4 ${selectedFile ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-500'}`}>
                    <i className={`fa-solid ${selectedFile ? 'fa-file-circle-check' : 'fa-cloud-arrow-up'} text-2xl`}></i>
                  </div>
                  <p className="text-white font-semibold">
                    {selectedFile ? selectedFile.name : "Click or Drop Media File"}
                  </p>
                  <p className="text-slate-500 text-xs mt-1">Supports MP4, MOV, MP3, WAV (Any Language)</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleTranscribe}
                  disabled={transcribing || !selectedFile}
                  className={`flex items-center justify-center min-w-[200px] gap-2 px-8 py-3 rounded-full font-bold transition-all shadow-lg ${
                    transcribing || !selectedFile ? 'bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-indigo-500 hover:bg-indigo-400 text-white shadow-indigo-500/20 active:scale-95'
                  }`}
                >
                  {transcribing ? (
                    <span className="flex items-center gap-2"><i className="fa-solid fa-gear animate-spin"></i> Transcribing...</span>
                  ) : (
                    <span className="flex items-center gap-2"><i className="fa-solid fa-closed-captioning"></i> Start Transcription</span>
                  )}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-900/30 border border-red-800 rounded-xl text-red-400 text-sm flex items-start gap-2 animate-bounce-short">
              <i className="fa-solid fa-circle-exclamation mt-1"></i>
              {error}
            </div>
          )}

          {/* Quick Info Box */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-slate-300 font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wider">
              <i className="fa-solid fa-bolt text-yellow-500"></i>
              Studio Guide
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px] text-slate-400">
              <p>• Multi-language transcription powered by Gemini Flash 3.</p>
              <p>• Perfect for Reels, educational content, and subtitles.</p>
              <p>• Clean Indian Hindi voices for high conversion narrations.</p>
              <p>• Use proper punctuation for better speech flow.</p>
            </div>
          </div>
        </div>

        {/* Results Sidebar */}
        <div className="lg:col-span-4 flex flex-col h-full max-h-[80vh]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <i className="fa-solid fa-list-ul text-orange-500"></i>
              Recent Activity
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
            {activeTab === 'studio' ? (
              clips.length === 0 ? (
                <EmptyState icon="fa-music" text="No audio generated yet" />
              ) : (
                clips.map(clip => (
                  <div key={clip.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 group hover:border-slate-700 transition-all animate-in slide-in-from-right-4">
                    <div className="flex justify-between items-start">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500 font-mono">{new Date(clip.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <div className="flex gap-1">
                          <span className={`text-[9px] px-2 py-0.5 rounded border font-bold uppercase ${VoiceMetadata[clip.voiceName]?.gender === 'female' ? 'bg-pink-900/30 text-pink-400 border-pink-800/30' : 'bg-blue-900/30 text-blue-400 border-blue-800/30'}`}>
                            {clip.voiceName}
                          </span>
                          <span className="text-[9px] px-2 py-0.5 bg-slate-800 text-slate-400 rounded border border-slate-700 font-bold uppercase">{clip.pacing}</span>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => deleteClip(clip.id)} className="text-slate-500 hover:text-red-400 p-1.5 bg-slate-800 rounded-lg"><i className="fa-solid fa-trash-can text-[10px]"></i></button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2 italic">"{clip.text}"</p>
                    <audio src={clip.audioUrl} controls className="h-8 w-full invert filter brightness-110 opacity-70" />
                  </div>
                ))
              )
            ) : (
              transcriptionResults.length === 0 ? (
                <EmptyState icon="fa-closed-captioning" text="No transcriptions yet" />
              ) : (
                transcriptionResults.map(res => (
                  <div key={res.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 group hover:border-indigo-900/50 transition-all animate-in slide-in-from-right-4">
                    <div className="flex justify-between items-start">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500 font-mono">{new Date(res.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="text-[10px] text-indigo-400 font-bold truncate max-w-[150px]">{res.fileName}</span>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => copyToClipboard(res.text)} className="text-slate-500 hover:text-indigo-400 p-1.5 bg-slate-800 rounded-lg"><i className="fa-solid fa-copy text-[10px]"></i></button>
                        <button onClick={() => deleteTranscription(res.id)} className="text-slate-500 hover:text-red-400 p-1.5 bg-slate-800 rounded-lg"><i className="fa-solid fa-trash-can text-[10px]"></i></button>
                      </div>
                    </div>
                    <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-800">
                      <p className="text-[11px] text-slate-300 line-clamp-4 leading-relaxed whitespace-pre-wrap">{res.text}</p>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>
      </main>

      <footer className="mt-auto py-12 text-slate-600 text-[10px] font-bold uppercase tracking-widest text-center border-t border-slate-900 w-full max-w-5xl">
        AI Multimodal Studio &copy; 2024 • Professional Creator Toolkit
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
        .animate-bounce-short { animation: bounce 1s infinite; }
        @keyframes bounce { 0%, 100% { transform: translateY(-2%); } 50% { transform: translateY(0); } }
      `}</style>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: string, text: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 border border-dashed border-slate-800 rounded-2xl opacity-30 grayscale">
      <i className={`fa-solid ${icon} text-3xl mb-3`}></i>
      <p className="text-[10px] uppercase font-bold tracking-widest">{text}</p>
    </div>
  );
}
