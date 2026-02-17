
import React, { useState, useEffect } from 'react';
import { ProcessedFile, ContentMetadata } from '../types';
import { translateMetadata } from '../services/geminiService';

interface ResultCardProps {
  item: ProcessedFile;
  onDelete?: () => void;
  onEdit?: (updates: { title: string, summary: string }) => void;
  onView?: (file: ProcessedFile) => void;
  isAdmin?: boolean;
  onSaveTranslation?: (type: 'metadata', data: ContentMetadata) => Promise<void>;
}

const ResultCard: React.FC<ResultCardProps> = ({ item, onDelete, onEdit, onView, isAdmin, onSaveTranslation }) => {
  const [currentMetadata, setCurrentMetadata] = useState<ContentMetadata | undefined>(item.metadata);
  const [isTranslated, setIsTranslated] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isUsingStored, setIsUsingStored] = useState(false);
  
  // Use translations from prop if available (persistent store)
  const storedTranslation = item.translatedMetadata;

  // Editing State
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  
  useEffect(() => {
    setCurrentMetadata(item.metadata);
    setIsTranslated(false);
    setIsUsingStored(false);
    if (item.metadata) {
        setEditTitle(item.metadata.officialTitle);
        setEditSummary(item.metadata.executiveSummary);
    }
  }, [item.metadata]);

  const handleTranslate = async (e: React.MouseEvent) => {
      e.stopPropagation();
      
      // Toggle logic
      if (isTranslated) {
          setCurrentMetadata(item.metadata);
          setIsTranslated(false);
          setIsUsingStored(false);
          return;
      }

      // 1. Check Stored Translation
      if (storedTranslation) {
          setCurrentMetadata(storedTranslation);
          setIsTranslated(true);
          setIsUsingStored(true);
          return;
      }

      // 2. Perform AI Translation
      setIsTranslating(true);
      try {
          if (item.metadata) {
            const translated = await translateMetadata(item.metadata);
            setCurrentMetadata(translated);
            setIsTranslated(true);
            
            // Persist translation if callback provided (Auto-save for Admin)
            if (onSaveTranslation) {
                await onSaveTranslation('metadata', translated);
                // After save, we can consider it stored for this session
                setIsUsingStored(true); 
            }
          }
      } catch (error) {
          alert("Erreur de traduction. Veuillez réessayer.");
          console.error(error);
      } finally {
          setIsTranslating(false);
      }
  };

  const startEditing = (e: React.MouseEvent) => {
      e.stopPropagation();
      // crucial: Initialize inputs with the CURRENTLY displayed metadata (Original OR Translated)
      if (currentMetadata) {
          setEditTitle(currentMetadata.officialTitle);
          setEditSummary(currentMetadata.executiveSummary);
      }
      setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.MouseEvent | React.FormEvent) => {
      e.stopPropagation();
      e.preventDefault();
      
      if (!editTitle.trim()) return;

      setIsSaving(true);

      try {
          // Scenario A: Saving a Translation (Admin Only)
          if (isTranslated && onSaveTranslation && currentMetadata) {
              const updatedTranslation: ContentMetadata = {
                  ...currentMetadata,
                  officialTitle: editTitle.trim(),
                  executiveSummary: editSummary.trim()
                  // Preserve classification and other fields
              };

              await onSaveTranslation('metadata', updatedTranslation);
              
              // Update local view
              setCurrentMetadata(updatedTranslation);
              setIsUsingStored(true); // Now it counts as a stored translation
              setIsEditing(false);
          } 
          // Scenario B: Saving Original Content
          else if (onEdit) {
              onEdit({ title: editTitle.trim(), summary: editSummary.trim() });
              setIsEditing(false);
          }
      } catch (error) {
          console.error("Save error:", error);
          alert("Erreur lors de la sauvegarde.");
      } finally {
          setIsSaving(false);
      }
  };

  const handleCancelEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      // Reset inputs to what is currently displayed
      if (currentMetadata) {
          setEditTitle(currentMetadata.officialTitle);
          setEditSummary(currentMetadata.executiveSummary);
      }
      setIsEditing(false);
  };

  const handleDeleteWithConfirmation = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onDelete) {
          if (window.confirm("Êtes-vous sûr de vouloir supprimer cet élément ? Cette action est irréversible.")) {
              onDelete();
          }
      }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleSaveEdit(e as any);
      }
      if (e.key === 'Escape') {
          e.preventDefault();
          handleCancelEdit(e as any);
      }
  };

  const handleClick = () => {
      if (isEditing) return;
      
      // Handle External Links
      if (item.mimeType === 'application/x-link') {
          if (item.previewUrl) {
              window.open(item.previewUrl, '_blank');
          } else {
              alert("Lien non disponible.");
          }
          return;
      }
      
      // Handle Internal Files (Audio, Video, PDF, Image) via Modal
      if (onView) {
          onView(item);
      }
  };
  
  // Determine Icon based on type
  const getIcon = () => {
      const type = item.mimeType;
      if (type === 'application/x-link') return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-blue-400">
            <path fillRule="evenodd" d="M19.902 4.098a3.75 3.75 0 00-5.304 0l-4.5 4.5a3.75 3.75 0 001.035 6.037.75.75 0 01-.646 1.353 5.25 5.25 0 01-1.449-8.45l4.5-4.5a5.25 5.25 0 117.424 7.424l-1.757 1.757a.75.75 0 11-1.06-1.06l1.757-1.757a3.75 3.75 0 000-5.304zm-7.389 4.291a3.75 3.75 0 005.304 0l4.5 4.5a3.75 3.75 0 00-1.035-6.037.75.75 0 01.646-1.353 5.25 5.25 0 011.449 8.45l-4.5 4.5a5.25 5.25 0 11-7.424-7.424l1.757-1.757a.75.75 0 111.06 1.06l-1.757 1.757a3.75 3.75 0 000 5.304z" clipRule="evenodd" />
        </svg>
      );
      if (type.includes('pdf')) return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-red-500">
          <path fillRule="evenodd" d="M5.625 1.5c-1.036 0-1.875.84-1.875 1.875v17.25c0 1.035.84 1.875 1.875 1.875h12.75c1.035 0 1.875-.84 1.875-1.875V12.75A3.75 3.75 0 0016.5 9h-1.875a1.875 1.875 0 01-1.875-1.875V5.25A3.75 3.75 0 009 1.5H5.625zM7.5 15a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5A.75.75 0 017.5 15zm.75 2.25a.75.75 0 000 1.5H12a.75.75 0 000-1.5H8.25z" clipRule="evenodd" />
          <path d="M12.971 1.816A5.23 5.23 0 0114.25 5.25v1.875c0 .207.168.375.375.375H16.5a5.23 5.23 0 013.434 1.279 9.768 9.768 0 00-6.963-6.963z" />
        </svg>
      );
      if (type.includes('image')) return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-purple-500">
          <path fillRule="evenodd" d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z" clipRule="evenodd" />
        </svg>
      );
       if (type.includes('video')) return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-blue-500">
          <path d="M4.5 4.5a3 3 0 00-3 3v9a3 3 0 003 3h8.25a3 3 0 003-3v-9a3 3 0 00-3-3H4.5zM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06z" />
        </svg>
      );
       if (type.includes('audio')) return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-amber-500">
          <path fillRule="evenodd" d="M19.952 1.651a.75.75 0 01.298.599V16.303a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.403-4.909l2.311-.66a1.5 1.5 0 001.088-1.442V6.994l-9 2.572v9.737a3 3 0 01-2.176 2.884l-1.32.377a2.553 2.553 0 11-1.402-4.909l2.31-.66a1.5 1.5 0 001.088-1.442V9.017c0-.568.423-1.048.981-1.12l8.943-2.555A.75.75 0 0119.952 1.651z" clipRule="evenodd" />
        </svg>
      );
      // Text/Other
      return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-slate-500">
          <path fillRule="evenodd" d="M3 4.875C3 3.839 3.84 3 4.875 3h14.25c1.035 0 1.875.84 1.875 1.875v14.25c0 1.035-.84 1.875-1.875 1.875H4.875A1.875 1.875 0 013 19.125V4.875zM6 6a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H6.75A.75.75 0 016 6zm0 3.75a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H6.75A.75.75 0 016 9.75zM6 13.5a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H6.75A.75.75 0 01-.75-.75z" clipRule="evenodd" />
        </svg>
      );
  }

  if (item.status === 'error') {
      return (
          <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-2xl border border-red-100 dark:border-red-900/30 flex gap-4 animate-fade-in-up">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-900/40 rounded-full flex items-center justify-center text-red-500 dark:text-red-400 shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008H12v-.008z" /></svg>
              </div>
              <div className="flex-1">
                  <h3 className="font-bold text-red-900 dark:text-red-400">Erreur d'analyse</h3>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">{item.errorMsg || "Impossible de traiter ce fichier."}</p>
                  <p className="text-xs text-red-500 dark:text-red-400 mt-2">{item.fileName}</p>
                  {onDelete && <button onClick={handleDeleteWithConfirmation} className="text-xs font-bold text-red-600 dark:text-red-400 hover:underline mt-2">Supprimer</button>}
              </div>
          </div>
      );
  }

  if (!currentMetadata) {
       return (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex gap-4 animate-pulse">
              <div className="w-12 h-12 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
              <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
              </div>
          </div>
      );
  }

  return (
    <div 
        className={`group relative bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm border transition-all duration-300 flex flex-col h-full cursor-pointer overflow-hidden ${isEditing && isTranslated ? 'border-amber-400 dark:border-amber-500 ring-2 ring-amber-500/20' : 'border-slate-100 dark:border-slate-800 hover:shadow-xl hover:border-amber-200 dark:hover:border-amber-800'}`}
        onClick={handleClick}
    >
      {/* Type Indicator Top Right */}
      <div className="absolute top-4 right-4 text-xs font-bold text-slate-300 dark:text-slate-600 group-hover:text-amber-500 transition-colors uppercase tracking-wider bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
          {item.mimeType === 'application/x-link' ? 'LIEN' : (item.mimeType.split('/')[0] === 'application' ? 'DOC' : item.mimeType.split('/')[0])}
      </div>

      <div className="flex items-start gap-4 mb-4">
        <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl group-hover:scale-110 transition-transform duration-300 shadow-inner">
             {getIcon()}
        </div>
        <div className="flex-1 min-w-0 pt-1">
            {isEditing ? (
                <div className="animate-fade-in-scale">
                    {isTranslated && <span className="text-[9px] font-bold text-amber-600 uppercase tracking-wide mb-1 block">Modification Traduction</span>}
                    <input 
                        type="text" 
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={handleKeyDown}
                        className="w-full font-serif font-bold text-lg text-slate-900 dark:text-white border-b-2 border-amber-500 focus:outline-none bg-transparent placeholder-slate-300 dark:placeholder-slate-600"
                        placeholder="Titre du document"
                        autoFocus
                    />
                </div>
            ) : (
                <div className="flex gap-2 items-start">
                    <h3 className="font-serif font-bold text-lg text-slate-900 dark:text-white leading-tight line-clamp-2 group-hover:text-amber-700 dark:group-hover:text-amber-500 transition-colors">
                        {currentMetadata.officialTitle}
                    </h3>
                    {isTranslated && (
                        <div className="flex flex-col gap-0.5 mt-1 shrink-0">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
                                FR
                            </span>
                            {isUsingStored && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800" title="Traduction officielle sauvegardée">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-2.5 h-2.5 mr-0.5">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                                    </svg>
                                    Saved
                                </span>
                            )}
                        </div>
                    )}
                </div>
            )}
            
            <div className="flex flex-wrap gap-2 mt-2">
                 {/* Grade & Subject Tags */}
                 <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    {currentMetadata.classification.gradeLevel}
                 </span>
                 <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-500 uppercase tracking-wide">
                    {currentMetadata.classification.subject}
                 </span>
            </div>
        </div>
      </div>

      <div className="flex-1 mb-4 flex flex-col">
           {isEditing ? (
                <textarea 
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-full text-sm text-slate-600 dark:text-slate-300 leading-relaxed border border-amber-500 rounded p-2 focus:outline-none bg-transparent h-24 resize-none placeholder-slate-300 dark:placeholder-slate-600 animate-fade-in-scale"
                    placeholder="Résumé du contenu..."
                />
            ) : (
                <>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3 mb-4">
                        {currentMetadata.executiveSummary}
                    </p>
                    <button 
                        onClick={(e) => { e.stopPropagation(); handleClick(); }}
                        className="mt-auto w-full py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs uppercase tracking-wider hover:bg-amber-500 hover:text-white dark:hover:bg-amber-600 transition-all flex items-center justify-center gap-2 group/btn"
                    >
                        {item.mimeType === 'application/x-link' ? (
                            <>
                                <span>Ouvrir le lien</span>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" /></svg>
                            </>
                        ) : (
                            <>
                                <span>Lire le cours</span>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>
                            </>
                        )}
                    </button>
                </>
            )}
      </div>

      <div className="mt-auto pt-4 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
               {!isEditing && (
                   <>
                    <button 
                        onClick={handleTranslate} 
                        disabled={isTranslating}
                        className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full transition-all flex items-center gap-1 ${isTranslated ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                    >
                        {isTranslating ? (
                            <div className="w-3 h-3 border-2 border-amber-600 dark:border-amber-400 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802" />
                            </svg>
                        )}
                        {isTranslated ? 'Original' : 'Traduire'}
                    </button>
                    
                    {/* Download Button */}
                    {item.previewUrl && (
                        <a 
                            href={item.previewUrl}
                            download={item.fileName}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors opacity-0 group-hover:opacity-100 flex items-center justify-center"
                            title="Télécharger"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5M12 16.5L7.5 12M12 16.5V3" />
                            </svg>
                        </a>
                    )}
                   </>
               )}
          </div>
          
          <div className="flex items-center gap-1">
              {isAdmin && (
                  <>
                      {isEditing ? (
                           <>
                               <button 
                                    onClick={handleSaveEdit}
                                    disabled={isSaving}
                                    className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-full transition-colors flex items-center justify-center"
                                    title="Sauvegarder"
                                >
                                    {isSaving ? (
                                        <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                                    )}
                                </button>
                                <button 
                                    onClick={handleCancelEdit}
                                    disabled={isSaving}
                                    className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                                    title="Annuler"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                           </>
                      ) : (
                          <button 
                                onClick={startEditing}
                                className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                                title="Éditer"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                            </button>
                      )}
                      
                      {!isEditing && onDelete && (
                          <button 
                            onClick={handleDeleteWithConfirmation}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                            title="Supprimer"
                          >
                             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                          </button>
                      )}
                  </>
              )}
          </div>
      </div>
    </div>
  );
};

export default ResultCard;
