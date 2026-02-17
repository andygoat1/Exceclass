
import React, { useEffect, useState } from 'react';
import { ViewState } from '../App';
import { CONTACT_WHATSAPP_URL } from '../constants';
import { Logo } from './Logo';

interface HeaderProps {
    currentView: ViewState;
    onNavigate: (view: ViewState) => void;
    isAdmin: boolean;
    isAuthenticated: boolean;
    onRegister: () => void;
    onLogin: () => void;
    onLogout: () => void;
    onAdminAccess: () => void;
    darkMode: boolean;
    toggleTheme: () => void;
}

const Header: React.FC<HeaderProps> = ({ 
    currentView, 
    onNavigate, 
    isAdmin, 
    isAuthenticated,
    onRegister, 
    onLogin,
    onLogout,
    onAdminAccess, 
    darkMode, 
    toggleTheme 
}) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Safeguard: Do not render header in admin view
  if (currentView === 'admin') return null;

  // Home specific header style (Reference Image Style)
  if (currentView === 'home') {
      return (
        <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 transition-all duration-300">
            {/* Logo Left */}
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onNavigate('home')}>
                <div className="transform group-hover:scale-110 transition-transform duration-300">
                    <Logo className="h-10 w-10 md:h-12 md:w-12 drop-shadow-md" style={{ height: '45px' }} />
                </div>
                <span className="text-white font-serif font-bold text-2xl md:text-3xl hidden md:block tracking-tight drop-shadow-md">ExceClass</span>
            </div>

            {/* Nav Right */}
            <nav className="flex items-center gap-3 md:gap-5">
                <button 
                    onClick={() => onNavigate('home')}
                    className="hidden md:block text-slate-300 hover:text-white text-sm font-bold uppercase tracking-wide transition-colors"
                >
                    Accueil
                </button>
                <button 
                    onClick={() => onNavigate('courses')}
                    className="text-slate-300 hover:text-white text-xs md:text-sm font-bold uppercase tracking-wide transition-colors"
                >
                    Cours
                </button>
                <a 
                    href={CONTACT_WHATSAPP_URL}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hidden md:block text-slate-300 hover:text-white text-xs md:text-sm font-bold uppercase tracking-wide transition-colors"
                >
                    Contact (WhatsApp)
                </a>
                
                <div className="h-6 w-px bg-white/20 mx-2 hidden md:block"></div>

                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
                    title={darkMode ? "Mode Clair" : "Mode Sombre"}
                >
                    {darkMode ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                        </svg>
                    )}
                </button>

                {!isAuthenticated ? (
                    <>
                         <button 
                            onClick={onLogin}
                            className="hidden sm:block text-white hover:text-amber-400 text-xs md:text-sm font-bold uppercase tracking-wide transition-colors"
                        >
                            Connexion
                        </button>
                        <button 
                            onClick={onRegister}
                            className="px-5 py-2 bg-white/10 backdrop-blur-md border border-white/30 text-white text-xs md:text-sm font-bold rounded-full hover:bg-white hover:text-slate-900 transition-all uppercase tracking-wide hidden sm:block"
                        >
                            S'inscrire
                        </button>
                    </>
                ) : (
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={onLogout}
                            className="hidden sm:block text-slate-300 hover:text-white text-xs md:text-sm font-bold uppercase tracking-wide transition-colors"
                        >
                            Déconnexion
                        </button>
                         {isAdmin && (
                            <button 
                                onClick={onAdminAccess}
                                className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-amber-500 hover:bg-amber-400 text-white transition-colors shadow-lg shadow-amber-500/30"
                                title="Administration"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                    <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                                </svg>
                            </button>
                        )}
                    </div>
                )}
            </nav>
        </header>
      );
  }

  // Default Header for other views (Floating Glass)
  const getLinkClass = (view: ViewState) => {
      const isActive = currentView === view;
      return `relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
          isActive 
          ? 'text-slate-900 dark:text-slate-900 bg-slate-100 dark:bg-slate-200 shadow-sm' 
          : 'text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
      }`;
  };
  
  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-2 px-4 pointer-events-none">
        <header 
            className={`pointer-events-auto transition-all duration-500 ease-out flex items-center justify-between px-4 md:px-6 py-2 rounded-full ${
                scrolled 
                ? 'w-full max-w-5xl glass-nav shadow-lg shadow-slate-200/20 dark:shadow-black/20' 
                : 'w-full max-w-7xl bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800'
            }`}
        >
            <div className="flex items-center cursor-pointer group gap-3" onClick={() => onNavigate('home')}>
                <Logo className="h-8 w-8 md:h-9 md:w-9 drop-shadow-sm" style={{ height: '35px' }} />
                <span className="font-serif font-bold text-xl md:text-2xl tracking-tight text-slate-900 dark:text-slate-100">
                    ExceClass
                </span>
            </div>

            <nav className="flex items-center gap-1 p-1">
                <button onClick={() => onNavigate('home')} className={getLinkClass('home')}>
                    Accueil
                </button>
                <button onClick={() => onNavigate('courses')} className={getLinkClass('courses')}>
                    Cours
                </button>
                <a 
                    href={CONTACT_WHATSAPP_URL}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 hidden sm:block"
                >
                    Contact (WhatsApp)
                </a>

                <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block"></div>

                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors"
                    title={darkMode ? "Mode Clair" : "Mode Sombre"}
                >
                    {darkMode ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                        </svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                        </svg>
                    )}
                </button>

                {!isAuthenticated ? (
                    <>
                        <button 
                            onClick={onLogin}
                            className="hidden sm:block px-4 py-2 text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                        >
                            Connexion
                        </button>
                        <button 
                            onClick={onRegister}
                            className="hidden sm:block px-5 py-2 rounded-full text-sm font-bold text-white bg-slate-900 dark:bg-amber-600 hover:bg-amber-600 dark:hover:bg-amber-500 transition-colors shadow-lg shadow-amber-600/10"
                        >
                            Inscription
                        </button>
                    </>
                ) : (
                     <>
                        <button 
                            onClick={onLogout}
                            className="hidden sm:block px-4 py-2 text-sm font-bold text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                        >
                            Déconnexion
                        </button>
                        {isAdmin && (
                            <button 
                                onClick={onAdminAccess}
                                className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-amber-900/30 text-slate-400 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-500 transition-colors"
                                title="Administration"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                    <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                                </svg>
                            </button>
                        )}
                     </>
                )}
            </nav>
        </header>
    </div>
  );
};

export default Header;
