import React from 'react';
import { ViewState } from '../App';

interface MobileBottomNavProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  onMenuClick?: () => void;
}

const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ currentView, onNavigate, onMenuClick }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-slate-900/95 backdrop-blur-xl border-t border-white/10 pb-safe pt-2 px-6 shadow-2xl">
      <div className="flex justify-between items-end h-16 pb-2">
        
        <button 
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center gap-1.5 w-16 transition-all duration-300 group ${currentView === 'home' ? 'text-amber-500' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <div className={`p-1 rounded-xl transition-all ${currentView === 'home' ? 'bg-amber-500/10' : ''}`}>
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path d="M11.47 3.84a.75.75 0 011.06 0l8.635 8.635a.75.75 0 11-1.06 1.06l-.315-.315v6.69a2.25 2.25 0 01-2.25 2.25H6.465a2.25 2.25 0 01-2.25-2.25v-6.69l-.315.315a.75.75 0 01-1.06-1.06l8.635-8.635z" />
             </svg>
          </div>
          <span className="text-[10px] font-medium tracking-wide">Accueil</span>
        </button>

        <button 
          onClick={() => onNavigate('courses')}
          className={`flex flex-col items-center gap-1.5 w-16 transition-all duration-300 group ${currentView === 'courses' ? 'text-amber-500' : 'text-slate-400 hover:text-slate-200'}`}
        >
           <div className={`p-1 rounded-xl transition-all ${currentView === 'courses' ? 'bg-amber-500/10' : ''}`}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path d="M11.25 4.533A9.707 9.707 0 006 3.75a9.706 9.706 0 01-6 3.75V16.575a11.215 11.215 0 006-3.75 11.215 11.215 0 006 3.75V4.533zM12.75 4.533V16.575a11.215 11.215 0 006-3.75 11.215 11.215 0 006 3.75V3.75a9.706 9.706 0 01-6 3.75 9.707 9.707 0 00-6-3.75z" />
             </svg>
           </div>
          <span className="text-[10px] font-medium tracking-wide">Cours</span>
        </button>

        <button 
           onClick={onMenuClick}
           className="flex flex-col items-center gap-1.5 w-16 text-slate-400 hover:text-slate-200 transition-colors group"
        >
           <div className="p-1">
             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                <path fillRule="evenodd" d="M3 6.75A.75.75 0 013.75 6h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 6.75zM3 12a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75A.75.75 0 013 12zm0 5.25a.75.75 0 01.75-.75h16.5a.75.75 0 010 1.5H3.75a.75.75 0 01-.75-.75z" clipRule="evenodd" />
             </svg>
           </div>
          <span className="text-[10px] font-medium tracking-wide">Menu</span>
        </button>

      </div>
    </div>
  );
};

export default MobileBottomNav;