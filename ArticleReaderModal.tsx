
import React, { useEffect, useState, useRef } from 'react';
import AiTeacher from './AiTeacher';
import { translateTextToFrench } from '../services/geminiService';

interface ArticleReaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  title: string;
  category: string;
  mimeType: string;
  translatedContent?: string;
  isAdmin?: boolean;
  onSaveTranslation?: (data: string) => Promise<void>;
}

const ArticleReaderModal: React.FC<ArticleReaderModalProps> = ({ 
    isOpen, 
    onClose, 
    fileUrl, 
    title,
    category,
    mimeType,
    translatedContent,
    isAdmin,
    onSaveTranslation
}) => {
  const [originalContent, setOriginalContent] = useState<string>("");
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const [cachedFrenchContent, setCachedFrenchContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isFrench, setIsFrench] = useState(false);
  const [isEditingTranslation, setIsEditingTranslation] = useState(false);
  
  const editorRef = useRef<HTMLDivElement>(null);

  // Determine media type
  const isText = mimeType.startsWith('text/') || mimeType === 'application/json';
  const isPdf = mimeType === 'application/pdf';
  const isVideo = mimeType.startsWith('video/');
  const isAudio = mimeType.startsWith('audio/');
  const isImage = mimeType.startsWith('image/');

  // Sync prop with local cache
  useEffect(() => {
    if (translatedContent) {
        setCachedFrenchContent(translatedContent);
    }
  }, [translatedContent]);

  useEffect(() => {
    if (isOpen && isText) {
        if (!fileUrl) {
            setDisplayedContent("<div class='text-center p-10'><p class='text-red-500 font-bold'>Erreur</p><p class='text-slate-500'>Impossible de charger l'article : Lien manquant.</p></div>");
            return;
        }

        setLoading(true);
        setIsFrench(false);
        setIsEditingTranslation(false);
        // Do not reset cachedFrenchContent here if it came from props (DB)
        if (!translatedContent) {
            setCachedFrenchContent(null); 
        }
        
        fetch(fileUrl)
            .then(response => {
                if (!response.ok) throw new Error("Erreur réseau");
                return response.text();
            })
            .then(html => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');
                
                // Cleanup: Remove duplicate H1 if it matches the title provided by metadata
                const h1 = doc.querySelector('h1');
                if (h1 && (h1.innerText === title || h1.innerText.trim() === title.trim())) {
                    h1.remove();
                }

                // Extract body content or fallback to full HTML
                const mainContent = doc.body ? doc.body.innerHTML : html;
                
                setOriginalContent(mainContent);
                setDisplayedContent(mainContent);
                setLoading(false);
            })
            .catch(err => {
                console.error("Article load error:", err);
                setDisplayedContent("<div class='text-center p-10'><p class='text-red-500 font-bold'>Erreur de lecture</p><p class='text-slate-500'>Le contenu de cet article ne peut pas être affiché.</p></div>");
                setLoading(false);
            });
    }
  }, [isOpen, fileUrl, title, isText, translatedContent]);

  const handleTranslateBody = async () => {
      // 1. Toggle back to Original
      if (isFrench) {
          setDisplayedContent(originalContent);
          setIsFrench(false);
          setIsEditingTranslation(false);
          return;
      }

      // 2. Use Cached/DB Content (Zero-Shot)
      if (cachedFrenchContent) {
          setDisplayedContent(cachedFrenchContent);
          setIsFrench(true);
          return;
      }

      // 3. Generate New Translation
      setIsTranslating(true);
      try {
          const frenchContent = await translateTextToFrench(originalContent);
          
          setCachedFrenchContent(frenchContent);
          setDisplayedContent(frenchContent);
          setIsFrench(true);
          
          // Note: Removed Auto-Save to allow admin review/edit
      } catch (error) {
          alert("Erreur lors de la traduction en Français.");
      } finally {
          setIsTranslating(false);
      }
  };

  const handleSaveTranslationClick = async () => {
      if (onSaveTranslation && isFrench) {
          // Get content from editor ref if editing, otherwise use current displayed content
          const contentToSave = isEditingTranslation && editorRef.current 
              ? editorRef.current.innerHTML 
              : displayedContent;

          setIsSaving(true);
          try {
              await onSaveTranslation(contentToSave);
              setCachedFrenchContent(contentToSave);
              setDisplayedContent(contentToSave);
              setIsEditingTranslation(false);
              alert("Traduction enregistrée avec succès !");
          } catch (e) {
              console.error(e);
              alert("Erreur lors de la sauvegarde.");
          } finally {
              setIsSaving(false);
          }
      }
  };

  const handleCancelEdit = () => {
      if (editorRef.current) {
          editorRef.current.innerHTML = cachedFrenchContent || displayedContent;
      }
      setIsEditingTranslation(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-6">
      <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md transition-opacity" onClick={onClose}></div>
      
      <div className="relative bg-white dark:bg-slate-950 w-full h-full md:h-[95vh] md:max-w-5xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-[fade-in-up_0.3s_ease-out]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-10 flex-shrink-0">
            <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-500 text-[10px] font-bold uppercase tracking-wider">
                    {category}
                </span>
                
                {isText && (
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={handleTranslateBody}
                            disabled={isTranslating || isSaving || isEditingTranslation}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${
                                isFrench 
                                ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/20' 
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                            }`}
                        >
                            {isTranslating ? (
                                <div className="w-3 h-3 border-2 border-amber-400 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802" /></svg>
                            )}
                            <span>
                                {isFrench 
                                    ? 'Version Française' 
                                    : 'Traduire en Français'}
                            </span>
                        </button>

                        {/* ADMIN EDITING CONTROLS */}
                        {isAdmin && isFrench && (
                            isEditingTranslation ? (
                                <div className="flex gap-2 animate-fade-in-scale">
                                    <button 
                                        onClick={handleCancelEdit}
                                        className="px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold uppercase tracking-wider hover:bg-slate-300 transition-colors"
                                    >
                                        Annuler
                                    </button>
                                    <button 
                                        onClick={handleSaveTranslationClick}
                                        disabled={isSaving}
                                        className="px-3 py-1 rounded-full bg-green-600 text-white text-[10px] font-bold uppercase tracking-wider hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-1"
                                    >
                                        {isSaving && <div className="w-2 h-2 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                                        Sauvegarder
                                    </button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => setIsEditingTranslation(true)}
                                    className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold uppercase tracking-wider hover:bg-amber-100 transition-colors"
                                >
                                    Éditer
                                </button>
                            )
                        )}
                    </div>
                )}

                <a 
                    href={fileUrl} 
                    download 
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider hover:bg-amber-500 hover:text-white transition-colors"
                    title="Télécharger le fichier"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5M12 16.5L7.5 12M12 16.5V3" />
                    </svg>
                    <span className="hidden sm:inline">Télécharger</span>
                </a>
            </div>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-white dark:bg-slate-950 relative min-h-0">
            {isText ? (
                <div className="max-w-3xl mx-auto px-6 py-12">
                    <h1 className="text-3xl md:text-5xl font-serif font-black text-slate-900 dark:text-white leading-tight mb-8 break-words">
                        {title}
                    </h1>

                    {loading ? (
                        <div className="space-y-4 animate-pulse">
                            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4/5"></div>
                        </div>
                    ) : isEditingTranslation ? (
                        <div 
                            ref={editorRef}
                            contentEditable
                            suppressContentEditableWarning
                            className="prose prose-lg dark:prose-invert max-w-none 
                            prose-headings:font-serif prose-headings:font-bold prose-headings:text-slate-900 dark:prose-headings:text-white
                            prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-relaxed
                            prose-strong:text-slate-900 dark:prose-strong:text-white
                            prose-ul:text-slate-700 dark:prose-ul:text-slate-300
                            prose-ol:text-slate-700 dark:prose-ol:text-slate-300
                            prose-img:rounded-2xl prose-img:shadow-lg prose-img:my-8 prose-img:w-full
                            prose-blockquote:border-l-4 prose-blockquote:border-amber-500 prose-blockquote:bg-amber-50/50 dark:prose-blockquote:bg-amber-900/10 prose-blockquote:py-2 prose-blockquote:px-4
                            break-words overflow-hidden border-2 border-dashed border-amber-400 rounded-xl p-6 min-h-[50vh] focus:outline-none focus:border-amber-500 bg-amber-50/10"
                            dangerouslySetInnerHTML={{ __html: displayedContent }}
                        />
                    ) : (
                        <article 
                            className="prose prose-lg dark:prose-invert max-w-none 
                            prose-headings:font-serif prose-headings:font-bold prose-headings:text-slate-900 dark:prose-headings:text-white
                            prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-relaxed
                            prose-strong:text-slate-900 dark:prose-strong:text-white
                            prose-ul:text-slate-700 dark:prose-ul:text-slate-300
                            prose-ol:text-slate-700 dark:prose-ol:text-slate-300
                            prose-img:rounded-2xl prose-img:shadow-lg prose-img:my-8 prose-img:w-full
                            prose-blockquote:border-l-4 prose-blockquote:border-amber-500 prose-blockquote:bg-amber-50/50 dark:prose-blockquote:bg-amber-900/10 prose-blockquote:py-2 prose-blockquote:px-4
                            break-words overflow-hidden"
                            dangerouslySetInnerHTML={{ __html: displayedContent }}
                        />
                    )}
                </div>
            ) : (
                <div className="w-full h-full flex flex-col bg-slate-100 dark:bg-black/50">
                     {/* Media Viewport */}
                     <div className="flex-1 flex items-center justify-center p-4">
                        {isPdf && (
                             <iframe 
                                src={fileUrl} 
                                className="w-full h-full rounded-xl shadow-sm border border-slate-200 dark:border-slate-800" 
                                title={title}
                            />
                        )}
                        {isVideo && (
                            <video 
                                src={fileUrl} 
                                controls 
                                className="max-w-full max-h-full rounded-xl shadow-lg" 
                                autoPlay
                            />
                        )}
                        {isAudio && (
                            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 p-12 rounded-3xl shadow-xl flex flex-col items-center gap-6 border border-slate-100 dark:border-slate-800">
                                <div className="w-24 h-24 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-500 flex items-center justify-center animate-pulse">
                                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
                                    </svg>
                                </div>
                                <div className="text-center">
                                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{title}</h2>
                                    <p className="text-slate-500 dark:text-slate-400">Audio - {category}</p>
                                </div>
                                <audio src={fileUrl} controls className="w-full" />
                            </div>
                        )}
                        {isImage && (
                            <img 
                                src={fileUrl} 
                                alt={title} 
                                className="max-w-full max-h-full object-contain rounded-xl shadow-lg" 
                            />
                        )}
                     </div>
                </div>
            )}
        </div>

        {/* AI Teacher floating within the modal frame */}
        <AiTeacher context={title} />
      </div>
    </div>
  );
};

export default ArticleReaderModal;
