
import React, { useState } from 'react';
import { VIDEO_URL } from '../constants';
import { Logo } from './Logo';

interface HomeProps {
  onNavigate: (view: 'courses') => void;
  onAdminAccess: () => void;
}

const Home: React.FC<HomeProps> = ({ onNavigate, onAdminAccess }) => {
  const [videoError, setVideoError] = useState(false);
  
  return (
    <div className="relative w-full h-[100dvh] flex flex-col items-center justify-center overflow-hidden bg-slate-900">
      
      {/* Background Layer */}
      <div className="absolute inset-0 z-0 select-none overflow-hidden">
        
        {!videoError ? (
            <video 
                src={VIDEO_URL}
                // Optimized poster: smaller dimensions (w=1080) and lower quality (q=60) for faster FCP
                poster="https://images.unsplash.com/photo-1639322537228-f710d846310a?q=60&w=1080&auto=format&fit=crop"
                autoPlay 
                muted 
                loop
                playsInline
                preload="auto"
                crossOrigin="anonymous"
                className="absolute inset-0 w-full h-full object-cover opacity-100 brightness-[0.3]"
                onError={(e) => {
                    console.warn("Video playback error. Falling back to gradient.");
                    setVideoError(true);
                }}
            />
        ) : (
            // Fallback Background if Video Fails
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-900 via-slate-900 to-black"></div>
        )}

        {/* Overlays */}
        <div className="absolute inset-0 bg-blue-950/30 z-10 mix-blend-multiply pointer-events-none"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/60 via-transparent to-slate-900/90 z-10 pointer-events-none"></div>
        
        {/* Texture */}
        <div className="absolute inset-0 opacity-[0.05] z-10 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] pointer-events-none"></div>
      </div>
      
      {/* Main Content */}
      <div className="relative z-20 flex flex-col items-center text-center px-6 w-full max-w-4xl mx-auto -mt-12">
        
        {/* Large Logo with Sweeping Glow */}
        <div className="mb-6 animate-fade-in-up relative flex justify-center group">
             {/* Background Glow Effect */}
             <div className="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full scale-75 opacity-0 group-hover:opacity-40 transition-opacity duration-1000"></div>
             
             {/* Logo Wrapper */}
             <div className="relative inline-block z-10 hover:scale-105 transition-transform duration-700 ease-in-out">
                 <Logo 
                     className="drop-shadow-2xl" 
                     style={{ height: '220px', width: 'auto' }}
                 />
                 
                 {/* Sweeping Shine Overlay */}
                 <div className="absolute inset-0 z-20 pointer-events-none mix-blend-overlay"
                      style={{
                        maskImage: 'url("https://i.ibb.co/3mqW33Yb/1771222434677-removebg-preview.png")',
                        WebkitMaskImage: 'url("https://i.ibb.co/3mqW33Yb/1771222434677-removebg-preview.png")',
                        maskSize: 'contain',
                        WebkitMaskSize: 'contain',
                        maskRepeat: 'no-repeat',
                        WebkitMaskRepeat: 'no-repeat',
                        maskPosition: 'center',
                        WebkitMaskPosition: 'center'
                      }}
                 >
                    <div className="absolute inset-0 w-[50%] h-full bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-25deg] animate-logo-shine blur-sm"></div>
                 </div>
             </div>
        </div>

        {/* Tagline */}
        <h1 className="font-serif italic text-2xl md:text-4xl text-white leading-tight md:leading-snug mb-8 drop-shadow-xl animate-fade-in-up delay-100 font-medium">
            Ici, l'excellence est la<br />
            <span className="text-white">norme.</span>
        </h1>

        {/* Golden Separator */}
        <div className="flex items-center justify-center gap-4 w-full mb-12 animate-fade-in-scale delay-200 opacity-80">
            <div className="h-[1px] w-12 md:w-24 bg-gradient-to-r from-transparent to-amber-400"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]"></div>
            <div className="h-[1px] w-12 md:w-24 bg-gradient-to-l from-transparent to-amber-400"></div>
        </div>

        {/* Primary Action Button */}
        <button 
            onClick={() => onNavigate('courses')}
            className="group relative px-8 py-4 bg-gradient-to-r from-amber-500 to-amber-600 rounded-full font-bold text-white shadow-[0_10px_30px_-10px_rgba(245,158,11,0.5)] hover:shadow-[0_20px_40px_-10px_rgba(245,158,11,0.6)] hover:scale-105 transition-all duration-300 border border-white/10 overflow-hidden animate-fade-in-up delay-300"
        >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:animate-[shimmer_1s_infinite] w-[200%]"></div>
            <span className="relative z-10 flex items-center gap-3 text-lg md:text-xl tracking-wide">
                Accéder au Portail
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
            </span>
        </button>

      </div>

       {/* Footer Info */}
       <div className="absolute bottom-24 md:bottom-12 z-20 flex justify-center items-center gap-4 md:gap-6 text-slate-300/70 text-[10px] md:text-xs tracking-[0.3em] font-bold uppercase font-sans animate-fade-in-up delay-500">
           <span>Excellence</span>
           <span className="text-amber-500">•</span>
           <button 
                onClick={onAdminAccess}
                className="hover:text-amber-400 transition-colors duration-300 cursor-pointer uppercase tracking-[0.3em] font-bold focus:outline-none"
           >
                Innovation
           </button>
           <span className="text-amber-500">•</span>
           <span>Savoir</span>
      </div>
    </div>
  );
};

export default Home;
