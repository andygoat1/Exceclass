
import React from 'react';
import { ViewState } from '../App';
import { CONTACT_WHATSAPP_URL } from '../constants';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: ViewState) => void;
  onAdminClick: () => void;
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onLogoutClick: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  darkMode: boolean;
  toggleTheme: () => void;
}

const MobileMenu: React.FC<MobileMenuProps> = ({ 
    isOpen, 
    onClose, 
    onNavigate, 
    onAdminClick, 
    onLoginClick,
    onRegisterClick,
    onLogoutClick,
    isAuthenticated,
    isAdmin,
    darkMode, 
    toggleTheme 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] md:hidden">
        {/* Backdrop */}
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md transition-opacity" onClick={onClose}></div>
        
        {/* Menu Content */}
        <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-[2rem] p-6 pb-24 animate-[fade-in-up_0.3s_ease-out] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] dark:shadow-black/50 border-t border-slate-100 dark:border-slate-800 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 px-2">
                <span className="text-2xl font-serif font-bold text-slate-900 dark:text-white">Menu</span>
                <button onClick={onClose} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            <div className="space-y-3">
                <button onClick={() => { onNavigate('home'); onClose(); }} className="w-full p-4 flex items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors group">
                    <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-sm group-hover:text-amber-600 group-hover:shadow-md transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path d="M11.47 3.84a.75.75 0 011.06 0l8.635 8.635a.75.75 0 11-1.06 1.06l-.315-.315v6.69a2.25 2.25 0 01-2.25 2.25H6.465a2.25 2.25 0 01-2.25-2.25v-6.69l-.315.315a.75.75 0 01-1.06-1.06l8.635-8.635z" />
                        </svg>
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-lg group-hover:text-amber-800 dark:group-hover:text-amber-400">Accueil</span>
                </button>

                <button onClick={() => { onNavigate('courses'); onClose(); }} className="w-full p-4 flex items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors group">
                     <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 text-amber-500 flex items-center justify-center shadow-sm group-hover:text-amber-600 group-hover:shadow-md transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path d="M11.25 4.533A9.707 9.707 0 006 3.75a9.706 9.706 0 01-6 3.75V16.575a11.215 11.215 0 006-3.75 11.215 11.215 0 006 3.75V4.533zM12.75 4.533V16.575a11.215 11.215 0 006-3.75 11.215 11.215 0 006 3.75V3.75a9.706 9.706 0 01-6 3.75 9.707 9.707 0 00-6-3.75z" />
                        </svg>
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-lg group-hover:text-amber-800 dark:group-hover:text-amber-400">Cours</span>
                </button>

                <a 
                    href={CONTACT_WHATSAPP_URL}
                    target="_blank" 
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="w-full p-4 flex items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors group"
                >
                     <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 text-green-500 flex items-center justify-center shadow-sm group-hover:text-green-600 group-hover:shadow-md transition-all">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M1.5 4.5a3 3 0 013-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 01-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 006.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 011.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 01-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-lg group-hover:text-green-700 dark:group-hover:text-green-400">Contact (WhatsApp)</span>
                </a>

                <button 
                    onClick={toggleTheme} 
                    className="w-full p-4 flex items-center gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors group"
                >
                     <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shadow-sm group-hover:text-slate-800 group-hover:shadow-md transition-all">
                        {darkMode ? (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                            </svg>
                        )}
                    </div>
                    <span className="font-bold text-slate-700 dark:text-slate-200 text-lg">{darkMode ? "Mode Clair" : "Mode Sombre"}</span>
                </button>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4">
                    {!isAuthenticated ? (
                        <>
                            <button onClick={() => { onRegisterClick(); onClose(); }} className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors flex flex-col items-center justify-center gap-2 group">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-amber-800 text-amber-600 dark:text-amber-100 flex items-center justify-center shadow-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                        <path d="M6.25 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM3.25 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM19.75 7.5a.75.75 0 00-1.5 0v2.25H16a.75.75 0 000 1.5h2.25v2.25a.75.75 0 001.5 0v-2.25H22a.75.75 0 000-1.5h-2.25V7.5z" />
                                    </svg>
                                </div>
                                <span className="font-bold text-amber-700 dark:text-amber-400 text-sm">Inscription</span>
                            </button>

                            <button onClick={() => { onLoginClick(); onClose(); }} className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex flex-col items-center justify-center gap-2 group">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center shadow-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <span className="font-bold text-slate-600 dark:text-slate-300 text-sm">Connexion</span>
                            </button>
                        </>
                    ) : (
                        <>
                             {isAdmin && (
                                <button onClick={() => { onAdminClick(); onClose(); }} className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors flex flex-col items-center justify-center gap-2 group">
                                    <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-sm">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <span className="font-bold text-amber-700 dark:text-amber-400 text-sm">Admin</span>
                                </button>
                             )}
                             <button onClick={() => { onLogoutClick(); onClose(); }} className="p-4 rounded-2xl bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors flex flex-col items-center justify-center gap-2 group col-span-2">
                                <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 text-red-500 dark:text-red-400 flex items-center justify-center shadow-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M7.5 3.75A1.5 1.5 0 006 5.25v13.5a1.5 1.5 0 001.5 1.5h6a1.5 1.5 0 001.5-1.5V15a.75.75 0 011.5 0v3.75a3 3 0 01-3 3h-6a3 3 0 01-3-3V5.25a3 3 0 013-3h6a3 3 0 013 3V9A.75.75 0 0115 9V5.25a1.5 1.5 0 00-1.5-1.5h-6zm10.72 4.72a.75.75 0 011.06 0l3 3a.75.75 0 010 1.06l-3 3a.75.75 0 11-1.06-1.06l1.72-1.72H9a.75.75 0 010-1.5h10.94l-1.72-1.72a.75.75 0 010-1.06z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <span className="font-bold text-red-600 dark:text-red-400 text-sm">Déconnexion</span>
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    </div>
  );
};
export default MobileMenu;
