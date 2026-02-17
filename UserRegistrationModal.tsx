
import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';

interface UserRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
}

const UserRegistrationModal: React.FC<UserRegistrationModalProps> = ({ isOpen, onClose, onSwitchToLogin }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  if (!isOpen) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    first_name: firstName,
                    last_name: lastName,
                }
            }
        });

        if (error) throw error;

        if (data.user) {
            const { error: profileError } = await supabase
                .from('profiles')
                .insert([
                    { 
                        id: data.user.id, 
                        email: email, 
                        is_admin: false 
                    }
                ]);

            if (profileError) {
                if (profileError.code !== '23505') {
                    console.warn("Profile creation warning:", profileError);
                }
            }

            setStatus({ type: 'success', message: 'Compte créé avec succès !' });
            
            setTimeout(() => {
                onClose();
                setFirstName('');
                setLastName('');
                setEmail('');
                setPassword('');
                setStatus(null);
            }, 2000);
        }

    } catch (error: any) {
        setStatus({ type: 'error', message: error.message || "Une erreur s'est produite lors de l'inscription." });
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-[fade-in-up_0.3s_ease-out]">
        <div className="p-8">
            <div className="flex justify-between items-start mb-6">
                 <div>
                    <h2 className="text-2xl font-serif font-bold text-slate-900">Inscription Étudiant</h2>
                    <p className="text-slate-500 text-sm mt-1">Rejoignez la communauté ExceClass.</p>
                 </div>
                 <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-100 text-slate-400">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                        <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z" clipRule="evenodd" />
                    </svg>
                 </button>
            </div>
            
            <form className="space-y-4" onSubmit={handleRegister}>
                <div className="grid grid-cols-2 gap-4">
                     <input 
                        type="text" 
                        placeholder="Prénom" 
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white text-slate-900 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black" 
                        required 
                     />
                     <input 
                        type="text" 
                        placeholder="Nom" 
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white text-slate-900 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black" 
                        required 
                     />
                </div>
                <input 
                    type="email" 
                    placeholder="Email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white text-slate-900 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black" 
                    required 
                />
                <input 
                    type="password" 
                    placeholder="Mot de passe" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white text-slate-900 [&:-webkit-autofill]:shadow-[0_0_0_1000px_white_inset] [&:-webkit-autofill]:-webkit-text-fill-color:black" 
                    required 
                />
                
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <input type="checkbox" id="terms" className="rounded border-slate-300 text-amber-600 focus:ring-amber-500" required />
                    <label htmlFor="terms">J'accepte les conditions d'utilisation.</label>
                </div>

                {status && (
                    <div className={`text-sm p-3 rounded-lg ${status.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                        {status.message}
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-bold rounded-lg hover:shadow-lg hover:shadow-amber-500/30 hover:scale-[1.02] transition-all duration-300 disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center"
                >
                    {loading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                        "Créer mon compte"
                    )}
                </button>
            </form>
            
            <div className="mt-6 text-center pt-6 border-t border-slate-100">
                <p className="text-xs text-slate-400">Déjà inscrit ? <button type="button" onClick={onSwitchToLogin} className="text-amber-600 font-bold hover:underline">Se connecter</button></p>
            </div>
        </div>
      </div>
    </div>
  );
};
export default UserRegistrationModal;
