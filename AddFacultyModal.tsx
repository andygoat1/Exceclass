
import React, { useState, useEffect } from 'react';

interface AddFacultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (name: string, coverUrl?: string) => void;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  initialName?: string;
  initialCoverUrl?: string;
  actionLabel?: string;
}

const AddFacultyModal: React.FC<AddFacultyModalProps> = ({ 
    isOpen, 
    onClose, 
    onAdd,
    title = "Nouvelle Faculté",
    subtitle = "Ajoutez un nouveau département ou une option d'étude.",
    placeholder = "Nom (ex: Médecine)",
    initialName = "",
    initialCoverUrl = "",
    actionLabel = "Ajouter"
}) => {
  const [name, setName] = useState(initialName);
  const [coverUrl, setCoverUrl] = useState(initialCoverUrl);

  useEffect(() => {
    if (isOpen) {
        setName(initialName);
        setCoverUrl(initialCoverUrl);
    }
  }, [isOpen, initialName, initialCoverUrl]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onAdd(name.trim(), coverUrl.trim());
      // Only reset if we are essentially adding new (no initial name provided), otherwise keep for smoother UX or close
      if (!initialName) {
        setName('');
        setCoverUrl('');
      }
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-[fade-in-up_0.3s_ease-out] border border-slate-100 dark:border-slate-800">
        <div className="p-8">
            <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-6">{subtitle}</p>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Nom</label>
                  <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:border-amber-500 dark:focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                      autoFocus
                      required
                  />
                </div>

                <div>
                   <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Image de couverture (Optionnel)</label>
                   <input 
                      type="url" 
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      placeholder="https://exemple.com/image.jpg"
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 focus:border-amber-500 dark:focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Lien direct vers une image (Unsplash, etc.)</p>
                </div>
                
                <div className="flex gap-3 pt-2">
                    <button 
                        type="button" 
                        onClick={onClose}
                        className="flex-1 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors"
                    >
                        Annuler
                    </button>
                    <button 
                        type="submit"
                        className="flex-1 px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 shadow-md transition-all"
                    >
                        {actionLabel}
                    </button>
                </div>
            </form>
        </div>
      </div>
    </div>
  );
};

export default AddFacultyModal;
