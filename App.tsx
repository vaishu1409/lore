
import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Loader2, 
  X, 
  ArrowRight,
  Zap,
  Info,
  Sun,
  Moon,
  MessageSquare,
  Send,
  ExternalLink,
  Globe,
  FileText,
  AlertCircle
} from 'lucide-react';
import { decodeCulture, parseDecodeResponse, createChatSession, getApiKeyStatus } from './services/geminiService';
import { DecodeResult, HistoryItem, ChatMessage } from './types';

const THEME_COLORS = [
  '#FF0055', // Vivid Pink
  '#00FF88', // Spring Green
  '#0066FF', // Bright Blue
  '#FFCC00', // Warning Yellow
  '#7B2CBF', // Electric Purple
  '#FF5C00', // Safety Orange
];

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DecodeResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [bgColor, setBgColor] = useState('#000000');
  const [error, setError] = useState<string | null>(null);
  
  // Chat State
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatSessionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('lore_history');
    if (savedHistory) {
      try { setHistory(JSON.parse(savedHistory)); } catch (e) { console.error(e); }
    }
    const savedTheme = localStorage.getItem('lore_theme');
    if (savedTheme) setIsDarkMode(savedTheme === 'dark');
  }, []);

  useEffect(() => {
    localStorage.setItem('lore_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('lore_theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    if (!result) {
      const defaultColor = isDarkMode ? '#000000' : '#FFFFFF';
      setBgColor(defaultColor);
      document.body.style.backgroundColor = defaultColor;
    } else {
      document.body.style.backgroundColor = bgColor;
    }
    document.body.style.color = isDarkMode ? '#FFFFFF' : '#000000';
  }, [isDarkMode, result, bgColor]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleDecode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input) return;

    setLoading(true);
    setError(null);
    setResult(null);

    const apiStatus = getApiKeyStatus();
    if (apiStatus !== 'present') {
      setLoading(false);
      if (apiStatus === 'placeholder') {
        setError("API CONFIGURATION MISSING. PLEASE CONFIGURE A WORKING 'GEMINI_API_KEY' IN THE SETTINGS > SECRETS PLATFORM PANEL to replace the default static placeholder token.");
      } else {
        setError("API KEY INVALID OR MISSING. PLEASE ACTIVATE AND DEFINE 'GEMINI_API_KEY' IN THE SETTINGS > SECRETS PLATFORM PANEL.");
      }
      return;
    }

    try {
      const response = await decodeCulture(input);
      const parsed = parseDecodeResponse(response);
      
      const randomColor = THEME_COLORS[Math.floor(Math.random() * THEME_COLORS.length)];
      setBgColor(randomColor);
      setResult(parsed);
      
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        input: input,
        timestamp: Date.now(),
        result: parsed
      };
      setHistory(prev => [newHistoryItem, ...prev].slice(0, 20));
    } catch (err: any) {
      console.error(err);
      setError("ANALYSIS FAILED. COULD NOT SYNC WITH CULTURAL GROUNDING DATA.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setChatLoading(true);

    const apiStatus = getApiKeyStatus();
    if (apiStatus !== 'present') {
      setChatLoading(false);
      const errText = apiStatus === 'placeholder'
        ? "ERROR: The system is using a PLACEHOLDER API key. Please configure a valid key under Settings > Secrets."
        : "ERROR: Missing GEMINI_API_KEY environment variable. Please configure it in Settings > Secrets.";
      setChatMessages(prev => [...prev, { role: 'model', text: errText }]);
      return;
    }

    try {
      if (!chatSessionRef.current) {
        chatSessionRef.current = createChatSession();
      }
      const response = await chatSessionRef.current.sendMessage({ message: userMessage });
      setChatMessages(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'model', text: "ERROR: Intelligence stream interrupted." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const selectHistoryItem = (item: HistoryItem) => {
    setResult(item.result);
    setShowHistory(false);
    const randomColor = THEME_COLORS[Math.floor(Math.random() * THEME_COLORS.length)];
    setBgColor(randomColor);
  };

  const reset = () => {
    setInput('');
    setResult(null);
    setError(null);
  };

  const toggleTheme = () => setIsDarkMode(prev => !prev);

  const textColor = result ? 'text-black' : (isDarkMode ? 'text-white' : 'text-black');
  const borderColor = result ? 'border-black/20' : (isDarkMode ? 'border-white/20' : 'border-black/20');
  const contrastBg = isDarkMode ? 'bg-white text-black' : 'bg-black text-white';

  return (
    <div className={`min-h-screen flex flex-col font-display selection:bg-white selection:text-black ${textColor}`}>
      <nav className="p-6 flex justify-between items-center z-40 fixed top-0 w-full mix-blend-difference">
        <button onClick={reset} className="font-black text-2xl tracking-tighter uppercase text-white">Lore</button>
        <div className="flex gap-4 items-center">
          {/* Key status pill */}
          <div className="flex items-center gap-2 px-4 py-2 border-2 border-white/20 rounded-full text-white bg-white/5 text-[10px] sm:text-xs font-black tracking-widest uppercase">
            <span className={`w-2 h-2 rounded-full ${getApiKeyStatus() === 'present' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-rose-500 animate-pulse'}`} />
            <span>Engine: {getApiKeyStatus() === 'present' ? 'Online' : (getApiKeyStatus() === 'placeholder' ? 'Placeholder' : 'Offline')}</span>
          </div>
          <button onClick={() => setShowChat(true)} className="p-2 border-2 border-white/20 hover:border-white transition-all rounded-full text-white bg-white/5">
            <MessageSquare className="w-5 h-5" />
          </button>
          <button onClick={toggleTheme} className="p-2 border-2 border-white/20 hover:border-white transition-all rounded-full text-white bg-white/5">
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button onClick={() => setShowHistory(true)} className="flex items-center gap-2 font-bold uppercase text-sm tracking-widest px-4 py-2 border-2 border-white/20 hover:border-white transition-all rounded-full text-white bg-white/5">
            History
          </button>
        </div>
      </nav>

      <main className="flex-1 flex flex-col pt-24 pb-12 px-6 lg:px-24">
        {!result && !loading && (
          <div className="flex-1 flex flex-col justify-center animate-in fade-in duration-700">
            <h1 className="massive-text mb-12 max-w-4xl uppercase">Actual <br/>Context.</h1>
            
            {error && (
              <div className="mb-8 p-6 bg-red-500/10 border-2 border-red-500/50 text-red-500 rounded-[2.5rem] max-w-3xl flex items-start gap-4">
                <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h4 className="font-black text-sm uppercase tracking-wider text-red-500">System Exception</h4>
                  <p className="font-bold text-xs leading-normal uppercase opacity-80 text-black/80">{error}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleDecode} className="max-w-3xl space-y-8">
              <div className={`group relative border-b-8 ${result ? 'border-black' : (isDarkMode ? 'border-white' : 'border-black')} pb-4 transition-all focus-within:border-opacity-50`}>
                <input type="text" placeholder="SIGNAL..." value={input} onChange={(e) => setInput(e.target.value)} className="w-full bg-transparent outline-none text-4xl md:text-6xl font-black uppercase placeholder:opacity-10" />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <button type="submit" disabled={!input} className={`group flex items-center gap-4 ${contrastBg} px-8 py-5 rounded-full font-black text-xl hover:scale-105 transition-all disabled:opacity-30`}>
                  GROUND SIGNAL <Globe className="w-6 h-6" />
                </button>
              </div>
            </form>

            {/* API Status Notice */}
            {getApiKeyStatus() !== 'present' && (
              <div className={`mt-12 max-w-3xl border-2 border-dashed p-6 rounded-[2.5rem] flex items-start gap-4 ${isDarkMode ? 'border-white/10 bg-white/5 text-white/80' : 'border-black/10 bg-black/5 text-black/80'}`}>
                <Zap className="w-5 h-5 text-yellow-400 shrink-0 mt-1" />
                <div className="space-y-1">
                  <h4 className="font-black text-xs uppercase tracking-wider opacity-90">Gemini Engine Notification</h4>
                  <p className={`text-[10px] font-bold leading-relaxed uppercase ${isDarkMode ? 'text-white/40' : 'text-black/40'}`}>
                    {getApiKeyStatus() === 'placeholder' 
                      ? "The system detected placeholder credentials ('PLACEHOLDER_API_KEY'). Please replace it with your actual Gemini API key in Settings > Secrets to unlock live grounding."
                      : "The environment variable GEMINI_API_KEY is currently empty. Please configure your key in Settings > Secrets to run analyses."
                    }
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="flex-1 flex flex-col justify-center items-center text-center space-y-8 animate-pulse">
            <h2 className="massive-text uppercase opacity-20">Grounding<br/>Evidence...</h2>
            <div className="flex items-center gap-4 font-black uppercase tracking-tighter text-2xl">
              <Loader2 className="w-8 h-8 animate-spin" /> Live Cultural Search
            </div>
          </div>
        )}

        {result && (
          <div className="flex-1 flex flex-col pt-12 animate-in slide-in-from-bottom-12 duration-700">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
              <h2 className="massive-text uppercase break-words text-black">{result.term || "Signal Decode"}</h2>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-black uppercase tracking-widest text-black/40">Grounded Intelligence Status</span>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="font-bold text-black uppercase">Active Analysis</span>
                </div>
              </div>
            </div>

            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-12 border-t-4 ${borderColor} pt-12`}>
              <div className="lg:col-span-8 space-y-16">
                <section>
                  <h3 className="uppercase font-black text-4xl mb-6 text-black/40">Interpretation</h3>
                  <div className="space-y-4">
                    {result.interpretation.map((p, i) => (
                      <p key={i} className="text-2xl md:text-4xl font-black leading-tight text-black">{p}</p>
                    ))}
                  </div>
                </section>

                {/* Media Section Removed */}

                <section>
                  <h3 className="uppercase font-black text-2xl mb-4 text-black/40">Nuance Matrix</h3>
                  <ul className="space-y-4">
                    {result.howUsed.map((item, i) => (
                      <li key={i} className="text-xl md:text-2xl font-bold text-black flex gap-4">
                        <span className="opacity-30">/</span> {item}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="lg:col-span-4 space-y-12">
                <div className="bg-black text-white p-8 rounded-[3.5rem] space-y-8 shadow-2xl sticky top-24 border-4 border-white/5">
                  <section>
                    <div className="flex items-center gap-2 mb-4 text-yellow-400"><Zap className="w-5 h-5" /><h4 className="uppercase font-black text-sm tracking-widest opacity-60">Origin Signal</h4></div>
                    {result.originSignal.map((s, i) => <p key={i} className="text-xl font-bold leading-tight">{s}</p>)}
                  </section>

                  {result.sources.length > 0 && (
                    <section className="pt-8 border-t border-white/10">
                      <div className="flex items-center gap-2 mb-4 text-green-400"><FileText className="w-5 h-5" /><h4 className="uppercase font-black text-xs tracking-widest text-white">Verified Grounding</h4></div>
                      <div className="space-y-3">
                        {result.sources.map((s, i) => (
                          <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all group">
                            <span className="text-xs font-bold truncate pr-4 opacity-70 group-hover:opacity-100">{s.title}</span>
                            <ExternalLink className="w-3 h-3 opacity-30 group-hover:opacity-100" />
                          </a>
                        ))}
                      </div>
                    </section>
                  )}

                  <div className="pt-8 border-t border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h4 className="uppercase font-black text-[10px] tracking-widest opacity-40">Lifecycle</h4>
                        <p className="font-black uppercase tracking-tighter text-xl">{result.lifecycleStatus.split('|')[0]}</p>
                      </div>
                      <div className="w-12 h-12 rounded-full border-2 border-white/20 flex items-center justify-center font-black text-[10px]">
                        LORE
                      </div>
                    </div>
                  </div>

                  <div className="pt-8 border-t border-white/10 space-y-4">
                    <div className="flex items-center gap-2 text-white/30"><Info className="w-4 h-4" /><h4 className="uppercase font-black text-xs tracking-widest">Model Foresight</h4></div>
                    <p className="text-white/80 font-bold text-sm leading-relaxed italic">{result.systemNote}</p>
                  </div>
                </div>
              </div>
            </div>
            <button onClick={reset} className="mt-24 w-full py-12 border-8 border-black text-black font-black text-4xl uppercase hover:bg-black hover:text-white transition-all rounded-[4rem]">Flush System Archive</button>
          </div>
        )}
      </main>

      {/* Sidebar Chat */}
      {showChat && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowChat(false)} />
          <div className="relative w-full max-w-xl bg-black border-l-8 border-white h-full flex flex-col p-6 md:p-10 overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center mb-8 shrink-0">
              <div>
                <h2 className="text-3xl font-black uppercase tracking-tighter text-white">Lore Intel</h2>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Direct Stream</p>
              </div>
              <button onClick={() => setShowChat(false)} className="text-white hover:rotate-90 transition-transform"><X className="w-10 h-10" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 no-scrollbar pb-12">
              {chatMessages.length === 0 && (
                <div className="h-full flex flex-col justify-center items-center text-center opacity-10 uppercase font-black space-y-2">
                  <MessageSquare className="w-8 h-8" />
                  <p className="text-sm tracking-widest">Idle Signal</p>
                </div>
              )}
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[90%] p-4 md:p-5 rounded-[1.5rem] font-bold text-sm leading-snug ${msg.role === 'user' ? 'bg-white text-black rounded-tr-none' : 'bg-white/10 text-white rounded-tl-none border border-white/5'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white/5 p-4 rounded-[1.5rem] rounded-tl-none border border-white/5 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-white/40" />
                    <span className="text-[10px] uppercase font-black text-white/40">Grounding Response</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="mt-auto pt-6 border-t border-white/10 shrink-0">
              <div className="relative">
                <input 
                  type="text" 
                  value={chatInput} 
                  onChange={(e) => setChatInput(e.target.value)} 
                  placeholder="Ask a focused question..." 
                  className="w-full bg-white/5 text-white border-2 border-white/10 focus:border-white outline-none rounded-2xl py-4 px-6 pr-14 text-sm font-bold transition-all"
                />
                <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-white text-black rounded-xl hover:scale-105 transition-transform">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowHistory(false)} />
          <div className="relative w-full max-w-xl bg-black border-l-8 border-white h-full flex flex-col p-12 overflow-y-auto no-scrollbar">
            <div className="flex justify-between items-center mb-12">
              <h2 className="text-5xl font-black uppercase tracking-tighter text-white">Archives</h2>
              <button onClick={() => setShowHistory(false)} className="text-white hover:rotate-90 transition-transform"><X className="w-12 h-12" /></button>
            </div>
            <div className="space-y-8">
              {history.map((item) => (
                <button key={item.id} onClick={() => selectHistoryItem(item)} className="w-full text-left group">
                  <div className="flex justify-between items-end border-b-2 border-white/20 pb-4 group-hover:border-white transition-all text-white">
                    <div>
                      <h4 className="text-3xl font-black uppercase group-hover:translate-x-4 transition-transform">{item.result.term || item.input}</h4>
                      <p className="text-xs font-bold uppercase opacity-40 mt-1">RECORDED {new Date(item.timestamp).toLocaleDateString()}</p>
                    </div>
                    <ArrowRight className="w-6 h-6 opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0" />
                  </div>
                </button>
              ))}
              {history.length === 0 && <p className="text-white/20 font-black uppercase text-2xl text-center py-24">Archive Empty</p>}
            </div>
          </div>
        </div>
      )}

      {/* Background kinetic typography */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none opacity-[0.03] mix-blend-difference overflow-hidden -z-10">
        <div className="absolute top-0 -left-20 text-[25vw] font-black uppercase leading-none select-none whitespace-nowrap">LORE GROUNDED</div>
        <div className="absolute bottom-0 -right-20 text-[25vw] font-black uppercase leading-none select-none whitespace-nowrap">INTEL STREAM</div>
      </div>
    </div>
  );
};

// MediaLoreCard component removed as media capabilities are disabled.

export default App;
