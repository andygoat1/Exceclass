
import React, { useState, useRef, useEffect } from 'react';
import { getAiTeacherResponse } from '../services/geminiService';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface AiTeacherProps {
  context: string;
}

const DAILY_LIMIT = 3;

const AiTeacher: React.FC<AiTeacherProps> = ({ context }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Bonjour ! Je suis votre assistant pédagogique. Posez-moi une question sur votre cours. (Mwen disponib tou pou explikasyon an Kreyòl)" }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [remainingRequests, setRemainingRequests] = useState(DAILY_LIMIT);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // Initialize and check quota on load
  useEffect(() => {
    const checkQuota = () => {
        const today = new Date().toDateString();
        const stored = localStorage.getItem('exceclass_ai_quota');
        
        if (stored) {
            const { date, count } = JSON.parse(stored);
            if (date === today) {
                setRemainingRequests(Math.max(0, DAILY_LIMIT - count));
            } else {
                // New day, reset
                localStorage.setItem('exceclass_ai_quota', JSON.stringify({ date: today, count: 0 }));
                setRemainingRequests(DAILY_LIMIT);
            }
        } else {
            // First time
            localStorage.setItem('exceclass_ai_quota', JSON.stringify({ date: today, count: 0 }));
            setRemainingRequests(DAILY_LIMIT);
        }
    };
    
    checkQuota();
  }, [isOpen]); // Re-check when opening chat

  // Reset conversation when context changes significantly, or just notify user
  useEffect(() => {
     if (context && context !== "Général") {
         setMessages(prev => [
             ...prev, 
             { role: 'model', text: `Je vois que vous étudiez : ${context}. Comment puis-je vous aider sur ce sujet ?` }
         ]);
     }
  }, [context]);

  const handleClear = () => {
    setMessages([{ 
        role: 'model', 
        text: "Conversation effacée. Je suis prêt pour une nouvelle question ! (Mwen pare pou yon lòt kesyon)" 
    }]);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    // 1. Quota Check Logic
    const today = new Date().toDateString();
    const stored = JSON.parse(localStorage.getItem('exceclass_ai_quota') || JSON.stringify({ date: today, count: 0 }));
    
    // If date mismatch (new day since last load), reset immediately
    let currentCount = stored.count;
    if (stored.date !== today) {
        currentCount = 0;
    }

    if (currentCount >= DAILY_LIMIT) {
        setRemainingRequests(0); // Ensure UI sync
        return; // Stop execution if limit reached (Safety check)
    }

    const userMsg = inputText.trim();
    setInputText("");
    
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    // Prepare history for API
    const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
    }));

    try {
        const response = await getAiTeacherResponse(userMsg, context, history);
        setMessages(prev => [...prev, { role: 'model', text: response }]);
        
        // 2. Increment Quota on Success
        const newCount = currentCount + 1;
        localStorage.setItem('exceclass_ai_quota', JSON.stringify({ date: today, count: newCount }));
        setRemainingRequests(Math.max(0, DAILY_LIMIT - newCount));

    } catch (error) {
        setMessages(prev => [...prev, { role: 'model', text: "Erreur de connexion. Veuillez réessayer." }]);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-24 md:bottom-6 right-6 z-[60] flex flex-col items-end transition-all duration-300">
      
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 w-[calc(100vw-3rem)] sm:w-96 h-[500px] max-h-[calc(100vh-12rem)] md:max-h-[calc(100vh-7rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col animate-[fade-in-up_0.2s_ease-out] origin-bottom-right font-sans">
          {/* Header - Styled to match site Header (Dark Glass) */}
          <div className="bg-slate-900 dark:bg-slate-950 p-4 flex justify-between items-center text-white border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-3">
               <div className="w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center shadow-lg shadow-amber-600/20">
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-white">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.499 5.516 51.55 51.55 0 01-2.658.813m-15.482 0A50.923 50.923 0 0112 13.489a50.92 50.92 0 0110.499-3.342m-13.353 3.473l.031.062a22.138 22.138 0 005.963 5.96a22.133 22.133 0 005.963-5.96l.031-.061" />
                 </svg>
               </div>
               <div>
                   <h3 className="font-serif font-bold text-sm tracking-wide text-white">Professeur IA</h3>
                   <div className="flex items-center gap-2">
                       <span className={`w-2 h-2 rounded-full ${remainingRequests > 0 ? 'bg-green-500' : 'bg-red-500'}`}></span>
                       <p className="text-[10px] text-slate-300 font-medium uppercase tracking-wider">
                           Crédits: {remainingRequests}/{DAILY_LIMIT}
                       </p>
                   </div>
               </div>
            </div>
            
            <div className="flex items-center gap-2">
                <button 
                    onClick={handleClear} 
                    className="text-slate-400 hover:text-red-400 transition-colors bg-white/5 hover:bg-white/10 p-1.5 rounded-full"
                    title="Effacer la conversation"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
                <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 p-1.5 rounded-full">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50 dark:bg-slate-900 space-y-3 min-h-0">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`max-w-[85%] p-3 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-amber-600 text-white rounded-br-none' 
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                 <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-2xl rounded-bl-none shadow-sm flex gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce delay-75"></span>
                    <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce delay-150"></span>
                 </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex gap-2 flex-shrink-0">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={remainingRequests > 0 ? "Posez une question..." : "Limite atteinte pour aujourd'hui"}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all text-slate-700 dark:text-slate-200 dark:placeholder:text-slate-500 disabled:opacity-50"
              disabled={isLoading || remainingRequests <= 0}
            />
            <button 
              type="submit" 
              disabled={!inputText.trim() || isLoading || remainingRequests <= 0}
              className="bg-amber-600 text-white p-2 rounded-full hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-amber-600/20"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A2.21 2.21 0 005.986 9.808L16.2 10l-10.214.192a2.21 2.21 0 00-2.291 1.644L2.28 16.76a.75.75 0 00.826.95l14-7a.75.75 0 000-1.34l-14-7z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="h-14 w-14 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white shadow-lg shadow-slate-900/30 dark:shadow-amber-600/30 flex items-center justify-center transition-all hover:scale-105 active:scale-95 group relative border border-white/10"
      >
        {isOpen ? (
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
             <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
           </svg>
        ) : (
           <>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7">
               <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.499 5.516 51.55 51.55 0 01-2.658.813m-15.482 0A50.923 50.923 0 0112 13.489a50.92 50.92 0 0110.499-3.342m-13.353 3.473l.031.062a22.138 22.138 0 005.963 5.96a22.133 22.133 0 005.963-5.96l.031-.061" />
            </svg>
            <span className="absolute top-0 right-0 -mt-1 -mr-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500 border-2 border-slate-900"></span>
            </span>
           </>
        )}
      </button>
    </div>
  );
};

export default AiTeacher;
