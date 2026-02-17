
import React, { useState } from 'react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
}

const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ isOpen, onClose, onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      await onLogin(email, password);
      setEmail('');
      setPassword('');
    } catch (error: any) {
      setErrorMsg(error.message || "Identifiants incorrects.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-100 animate-[fade-in-up_0.3s_ease-out]">
        <div className="p-8">
            <div className="text-center mb-6">
                <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600 shadow-sm border border-amber-100">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                </div>
                <h3 className="text-xl font-serif font-bold text-slate-900">Connexion</h3>
                <p className="text-slate-500 text-xs mt-2 leading-relaxed">
                    Connectez-vous pour accéder à votre espace.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <input 
                        type="email" 
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setErrorMsg(null); }}
                        placeholder="Email"
                        className="w-full px-4 py-2.5 text-sm rounded-lg border border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 focus:outline-none transition-all bg-white text-slate-900 placeholder:text-slate-400 mb-3 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black"
                        autoFocus
                        required
                    />
                    <input 
                        type="password" 
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setErrorMsg(null); }}
                        placeholder="Mot de passe"
                        className={`w-full px-4 py-2.5 text-sm rounded-lg border ${errorMsg ? 'border-red-300 focus:ring-red-200' : 'border-slate-200 focus:border-amber-500 focus:ring-amber-200'} focus:outline-none focus:ring-4 transition-all bg-white text-slate-900 placeholder:text-slate-400 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black`}
                        required
                    />
                    {errorMsg && <p className="text-red-500 text-[10px] mt-1.5 ml-1 font-medium flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                        {errorMsg}
                    </p>}
                </div>
                
                <div className="flex gap-3 pt-2">
                    <button 
                        type="button" 
                        onClick={onClose}
                        className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors"
                    >
                        Annuler
                    </button>
                    <button 
                        type="submit"
                        disabled={isLoading}
                        className="flex-1 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 shadow-md shadow-amber-600/20 hover:shadow-lg transition-all flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                             <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : "Connexion"}
                    </button>
                </div>
            </form>
        </div>
    
      </div>
    </div>
  );
};

export default AdminLoginModal;
