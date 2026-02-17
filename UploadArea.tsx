
import React, { useCallback, useState, useRef, useEffect } from 'react';
import { GRADE_LEVELS as INITIAL_GRADE_LEVELS, CATEGORIES, SESSIONS as INITIAL_SESSIONS } from '../types';

interface UploadAreaProps {
  onFileSelect: (
    file: File, 
    classification: { option: string; gradeLevel: string; subject: string; category: string; session: string },
    isPublic: boolean
  ) => void;
  onLinkSelect?: (
    linkData: { url: string; title: string; summary: string },
    classification: { option: string; gradeLevel: string; subject: string; category: string; session: string },
    isPublic: boolean
  ) => void;
  isProcessing: boolean;
  existingSubjects: string[];
  availableOptions: string[];
  availableGrades?: string[];
  availableSessions?: string[];
  initialSelection?: {
    option?: string;
    grade?: string;
    subject?: string;
    category?: string;
  };
}

const UploadArea: React.FC<UploadAreaProps> = ({ 
    onFileSelect, 
    onLinkSelect,
    isProcessing, 
    existingSubjects, 
    availableOptions, 
    availableGrades = INITIAL_GRADE_LEVELS,
    availableSessions = INITIAL_SESSIONS,
    initialSelection 
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'write' | 'link'>('upload');
  
  const [selectedOption, setSelectedOption] = useState(availableOptions[0] || "");
  const [selectedGrade, setSelectedGrade] = useState(availableGrades[0] || "");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [selectedSession, setSelectedSession] = useState(availableSessions[0] || "");
  const [isPublic, setIsPublic] = useState(false);
  
  // Link State
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkSummary, setLinkSummary] = useState("");

  // Subject Search State
  const [showSubjectSuggestions, setShowSubjectSuggestions] = useState(false);
  const subjectWrapperRef = useRef<HTMLDivElement>(null);

  const [articleTitle, setArticleTitle] = useState("");
  const editorRef = useRef<HTMLDivElement>(null);
  
  // Selection & Cursor Management
  const savedRange = useRef<Range | null>(null);
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null);

  // Sync with available options if they change or if empty
  useEffect(() => {
    if (availableOptions.length > 0 && !availableOptions.includes(selectedOption)) {
        setSelectedOption(availableOptions[0]);
    } else if (availableOptions.length === 0) {
        setSelectedOption("");
    }
  }, [availableOptions]);

  // Sync with available grades
  useEffect(() => {
    if (availableGrades.length > 0 && !availableGrades.includes(selectedGrade)) {
        setSelectedGrade(availableGrades[0]);
    } else if (availableGrades.length === 0) {
        setSelectedGrade("");
    }
  }, [availableGrades]);

  // Sync with available sessions
  useEffect(() => {
    if (availableSessions.length > 0 && !availableSessions.includes(selectedSession)) {
        setSelectedSession(availableSessions[0]);
    } else if (availableSessions.length === 0) {
        setSelectedSession("");
    }
  }, [availableSessions]);

  // Handle Initial Selection (Deep linking from portal)
  useEffect(() => {
    if (initialSelection) {
        if (initialSelection.option) setSelectedOption(initialSelection.option);
        if (initialSelection.grade) setSelectedGrade(initialSelection.grade);
        if (initialSelection.subject) setSelectedSubject(initialSelection.subject);
        if (initialSelection.category) setSelectedCategory(initialSelection.category);
    }
  }, [initialSelection]);

  // Handle clicking outside subject suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (subjectWrapperRef.current && !subjectWrapperRef.current.contains(event.target as Node)) {
        setShowSubjectSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [subjectWrapperRef]);

  // --- Editor Logic ---

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
        savedRange.current = range;
      }
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const execCmd = (command: string, value: string | undefined = undefined) => {
    if (document.activeElement !== editorRef.current) {
        restoreSelection();
    }
    document.execCommand(command, false, value);
    if (editorRef.current) {
        editorRef.current.focus();
        saveSelection(); // Save new state after command
    }
  };

  const changeFontSize = (delta: number) => {
    if (document.activeElement !== editorRef.current) {
        restoreSelection();
    }
    const currentVal = document.queryCommandValue('fontSize');
    let size = parseInt(currentVal, 10);
    // Default font size in execCommand is usually 3 (1-7 scale)
    if (isNaN(size)) size = 3; 

    let newSize = size + delta;
    if (newSize < 1) newSize = 1;
    if (newSize > 7) newSize = 7;

    execCmd('fontSize', newSize.toString());
  };

  const handleEditorInteraction = (e: React.SyntheticEvent) => {
      saveSelection();
      
      // Handle Image Selection
      const target = e.target as HTMLElement;
      if (target.tagName === 'IMG') {
          // Deselect previous
          if (selectedImage && selectedImage !== target) {
              selectedImage.style.outline = 'none';
          }
          const img = target as HTMLImageElement;
          img.style.outline = '3px solid #f59e0b'; // Amber outline
          setSelectedImage(img);
      } else {
          if (selectedImage) {
              selectedImage.style.outline = 'none';
              setSelectedImage(null);
          }
      }
  };

  const applyAutoFormat = (match: RegExpMatchArray, tag: string, node: Node) => {
    const matchText = match[0];
    const content = match[1];
    const startIndex = match.index!;

    const range = document.createRange();
    range.setStart(node, startIndex);
    range.setEnd(node, startIndex + matchText.length);

    const sel = window.getSelection();
    if (!sel) return;

    sel.removeAllRanges();
    sel.addRange(range);

    let html = '';
    if (tag === 'b') html = `<b>${content}</b>`;
    else if (tag === 'i') html = `<i>${content}</i>`;
    else if (tag === 'u') html = `<u>${content}</u>`;
    
    document.execCommand('insertHTML', false, html);
    
    saveSelection();
  };

  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;

    const range = sel.getRangeAt(0);
    const node = range.startContainer;

    if (node.nodeType === Node.TEXT_NODE && node.textContent) {
        const text = node.textContent;
        const cursorOffset = range.startOffset;
        const textBefore = text.slice(0, cursorOffset);

        const boldPattern = /\*([^*]+)\*$/;
        const italicPattern = /_([^_]+)_$/;
        const underlinePattern = /#([^#]+)#$/;

        let match;
        if ((match = textBefore.match(boldPattern))) {
            applyAutoFormat(match, 'b', node);
        } else if ((match = textBefore.match(italicPattern))) {
            applyAutoFormat(match, 'i', node);
        } else if ((match = textBefore.match(underlinePattern))) {
            applyAutoFormat(match, 'u', node);
        }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand("insertText", false, text);
  };

  const removeSelectedImage = () => {
      if (selectedImage) {
          selectedImage.remove();
          setSelectedImage(null);
          if (editorRef.current) editorRef.current.focus();
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
            restoreSelection(); // Ensure we insert where cursor was
            if (editorRef.current) editorRef.current.focus();
            execCmd('insertImage', event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleAudioEditorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // SIZE CHECK: 3MB limit for embedded audio to prevent DB/Payload errors
      if (file.size > 3 * 1024 * 1024) {
          alert("Ce fichier audio est trop volumineux pour être intégré directement dans l'article (Max 3MB). Veuillez utiliser l'onglet 'Importer Fichier' pour les audios plus longs.");
          e.target.value = '';
          return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
            restoreSelection();
            if (editorRef.current) editorRef.current.focus();
            
            const audioHtml = `
                <div class="my-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 select-none" contenteditable="false">
                    <div class="flex items-center justify-between mb-3">
                        <div class="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                            <span class="p-1.5 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 rounded-full">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" style="width: 16px; height: 16px;">
                                    <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 001.5 12c0 2.485.86 4.75 2.298 6.53.342 1.241 1.519 1.905 2.66 1.905h1.932l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06zM18.584 5.106a.75.75 0 011.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 11-1.06-1.06 8.25 8.25 0 000-11.668.75.75 0 010-1.06z" />
                                    <path d="M15.932 7.757a.75.75 0 011.061 0 6 6 0 010 8.486.75.75 0 01-1.06-1.061 4.5 4.5 0 000-6.364.75.75 0 010-1.06z" />
                                </svg>
                            </span>
                            <span class="text-sm font-bold uppercase tracking-wide">Version Audio</span>
                        </div>
                    </div>
                    <audio controls src="${event.target.result}" style="width: 100%; border-radius: 8px;"></audio>
                </div>
                <p><br></p>
            `;
            
            execCmd('insertHTML', audioHtml);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // --- File Logic ---

  const validateSelection = () => {
    if (!selectedOption) {
        alert("Veuillez d'abord créer et sélectionner une faculté.");
        return false;
    }
    if (!selectedGrade) {
        alert("Veuillez d'abord créer et sélectionner un niveau.");
        return false;
    }
    if (!selectedSession) {
          alert("Veuillez d'abord créer et sélectionner une session.");
          return false;
    }
    return true;
  };

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (!validateSelection()) return;
      
      const classification = {
        option: selectedOption,
        gradeLevel: selectedGrade,
        subject: selectedSubject.trim() || "Général",
        category: selectedCategory,
        session: selectedSession
      };
      onFileSelect(e.target.files[0], classification, isPublic);
    }
  }, [onFileSelect, selectedOption, selectedGrade, selectedSubject, selectedCategory, selectedSession, isPublic]);

  const handleEditorSubmit = () => {
    if (!validateSelection()) return;
    if (!editorRef.current || (!editorRef.current.innerText.trim() && !editorRef.current.innerHTML.includes('<img') && !editorRef.current.innerHTML.includes('<audio'))) {
         alert("Contenu vide.");
         return;
    }

    if (selectedImage) selectedImage.style.outline = 'none';

    const content = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${articleTitle}</title></head><body><h1>${articleTitle}</h1>${editorRef.current.innerHTML}</body></html>`;
    const blob = new Blob([content], { type: 'text/html' });
    const fileName = `${(articleTitle || "doc").replace(/[^a-z0-9]/gi, '_')}.html`;
    const file = new File([blob], fileName, { type: 'text/html' });

    onFileSelect(file, {
        option: selectedOption,
        gradeLevel: selectedGrade,
        subject: selectedSubject.trim() || "Général",
        category: selectedCategory,
        session: selectedSession
    }, isPublic);
    
    setArticleTitle("");
    if(editorRef.current) editorRef.current.innerHTML = "";
    setSelectedImage(null);
    setActiveTab('upload');
  };

  const handleLinkSubmit = () => {
      if (!validateSelection()) return;
      if (!linkUrl.trim()) {
          alert("L'URL est obligatoire.");
          return;
      }
      if (!linkTitle.trim()) {
          alert("Le titre est obligatoire.");
          return;
      }

      if (onLinkSelect) {
          onLinkSelect(
              { url: linkUrl.trim(), title: linkTitle.trim(), summary: linkSummary.trim() },
              {
                  option: selectedOption,
                  gradeLevel: selectedGrade,
                  subject: selectedSubject.trim() || "Général",
                  category: selectedCategory,
                  session: selectedSession
              },
              isPublic
          );
          // Reset
          setLinkUrl("");
          setLinkTitle("");
          setLinkSummary("");
          setActiveTab('upload');
      }
  };

  const filteredSubjects = existingSubjects.filter(sub => 
    sub.toLowerCase().includes(selectedSubject.toLowerCase())
  );

  if (availableOptions.length === 0) {
      return (
          <div className="w-full max-w-5xl mx-auto mb-20 animate-fade-in-up">
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-sm border border-dashed border-amber-200 dark:border-amber-900 p-12 text-center">
                  <div className="w-16 h-16 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Aucune faculté définie</h3>
                  <p className="text-slate-500 dark:text-slate-400">Veuillez d'abord ajouter une faculté dans le Tableau de Bord pour commencer à déposer des cours.</p>
              </div>
          </div>
      );
  }

  return (
    <div className="w-full max-w-5xl mx-auto mb-20 animate-fade-in-up">
      <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-slate-100 dark:border-slate-800 overflow-hidden">
        
        {/* Header / Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800">
            <button 
                onClick={() => setActiveTab('upload')}
                className={`flex-1 py-6 text-xs md:text-sm font-bold tracking-widest uppercase transition-colors ${activeTab === 'upload' ? 'text-amber-600 dark:text-amber-500 bg-amber-50/30 dark:bg-amber-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
                Importer Fichier
            </button>
            <div className="w-px bg-slate-100 dark:bg-slate-800"></div>
            <button 
                onClick={() => setActiveTab('link')}
                className={`flex-1 py-6 text-xs md:text-sm font-bold tracking-widest uppercase transition-colors ${activeTab === 'link' ? 'text-amber-600 dark:text-amber-500 bg-amber-50/30 dark:bg-amber-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
                Ajouter Lien
            </button>
            <div className="w-px bg-slate-100 dark:bg-slate-800"></div>
            <button 
                onClick={() => setActiveTab('write')}
                className={`flex-1 py-6 text-xs md:text-sm font-bold tracking-widest uppercase transition-colors ${activeTab === 'write' ? 'text-amber-600 dark:text-amber-500 bg-amber-50/30 dark:bg-amber-900/20' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
            >
                Rédiger Article
            </button>
        </div>

        <div className="p-8 md:p-12">
            {/* Classification Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Faculté</label>
                    <select 
                        value={selectedOption}
                        onChange={(e) => setSelectedOption(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-amber-500 dark:focus:border-amber-500 focus:outline-none transition-colors appearance-none"
                    >
                        {availableOptions.map(opt => <option key={opt} value={opt} className="dark:bg-slate-900">{opt}</option>)}
                    </select>
                </div>
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Niveau</label>
                    <select 
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-amber-500 dark:focus:border-amber-500 focus:outline-none transition-colors appearance-none"
                    >
                        {availableGrades.map(g => <option key={g} value={g} className="dark:bg-slate-900">{g}</option>)}
                    </select>
                </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Session</label>
                    <select 
                        value={selectedSession}
                        onChange={(e) => setSelectedSession(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-amber-500 dark:focus:border-amber-500 focus:outline-none transition-colors appearance-none"
                    >
                        {availableSessions.map(s => <option key={s} value={s} className="dark:bg-slate-900">{s}</option>)}
                    </select>
                </div>
                
                {/* Custom Search Suggestion Field for Subject */}
                <div className="space-y-2 relative" ref={subjectWrapperRef}>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Matière</label>
                    <div className="relative">
                        <input 
                            type="text"
                            value={selectedSubject}
                            onChange={(e) => {
                                setSelectedSubject(e.target.value);
                                setShowSubjectSuggestions(true);
                            }}
                            onFocus={() => setShowSubjectSuggestions(true)}
                            placeholder="Ex: Droit Constitutionnel"
                            className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 py-2 pr-8 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-amber-500 dark:focus:border-amber-500 focus:outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600 placeholder:font-normal"
                            autoComplete="off"
                        />
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>

                    {showSubjectSuggestions && (
                        <div className="absolute z-50 left-0 w-full mt-1 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 max-h-60 overflow-y-auto animate-[fade-in-up_0.1s_ease-out]">
                            {filteredSubjects.length > 0 ? (
                                <ul>
                                    {filteredSubjects.map((subject, index) => (
                                        <li 
                                            key={index}
                                            onClick={() => {
                                                setSelectedSubject(subject);
                                                setShowSubjectSuggestions(false);
                                            }}
                                            className="px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-amber-600 dark:hover:text-amber-500 cursor-pointer transition-colors"
                                        >
                                            {subject}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="px-4 py-3 text-xs text-slate-400 italic">
                                    {selectedSubject ? (
                                        <span>Créer "{selectedSubject}"</span>
                                    ) : (
                                        <span>Commencez à écrire...</span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="space-y-2 lg:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Type</label>
                    <select 
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full bg-transparent border-b border-slate-200 dark:border-slate-700 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-amber-500 dark:focus:border-amber-500 focus:outline-none transition-colors appearance-none"
                    >
                        {CATEGORIES.map(c => <option key={c} value={c} className="dark:bg-slate-900">{c}</option>)}
                    </select>
                </div>
            </div>

            <div className="mb-10 flex items-center">
                <input 
                    type="checkbox" 
                    id="isPublic" 
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded border-slate-300 dark:border-slate-600 focus:ring-amber-500 dark:bg-slate-800"
                />
                <label htmlFor="isPublic" className="ml-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                    Rendre ce cours public pour tous les étudiants (Aucune restriction d'accès)
                </label>
            </div>

            {/* TAB: UPLOAD FILE */}
            {activeTab === 'upload' && (
                <div className="relative group rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/10 dark:hover:bg-amber-900/10 transition-all duration-300 p-16 text-center cursor-pointer">
                    <input
                        type="file"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                        disabled={isProcessing}
                        accept="image/*,video/*,application/pdf,audio/*,text/plain,text/html"
                    />
                    <div className="relative z-10 pointer-events-none transition-transform duration-300 group-hover:scale-105">
                        {isProcessing ? (
                             <div className="w-16 h-16 rounded-full border-4 border-amber-100 dark:border-amber-900/50 border-t-amber-500 animate-spin mx-auto mb-6"></div>
                        ) : (
                             <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center mx-auto mb-6 group-hover:bg-amber-100 dark:group-hover:bg-amber-900/30 group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-slate-400 dark:text-slate-500 group-hover:text-amber-600 dark:group-hover:text-amber-500">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                                </svg>
                             </div>
                        )}
                        <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-2">
                             {isProcessing ? "Traitement IA en cours..." : "Glissez votre document ici"}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 font-light">PDF, Images, Audio, Vidéo acceptés</p>
                    </div>
                </div>
            )}
            
            {/* TAB: LINK */}
            {activeTab === 'link' && (
                <div className="space-y-6 max-w-2xl mx-auto">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">URL du Lien</label>
                        <input 
                            type="url" 
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            placeholder="https://youtube.com/..."
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Titre du Lien</label>
                        <input 
                            type="text" 
                            value={linkTitle}
                            onChange={(e) => setLinkTitle(e.target.value)}
                            placeholder="Ex: Conférence sur le Droit Civil"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 font-serif"
                        />
                    </div>
                     <div>
                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Résumé / Description</label>
                        <textarea 
                            value={linkSummary}
                            onChange={(e) => setLinkSummary(e.target.value)}
                            placeholder="Brève description du contenu..."
                            rows={4}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 resize-none"
                        />
                    </div>
                     <div className="flex justify-end pt-6">
                        <button 
                            onClick={handleLinkSubmit}
                            className="bg-amber-600 text-white px-8 py-3 rounded-full font-bold hover:bg-amber-700 transition-all shadow-lg shadow-amber-600/20"
                        >
                            Ajouter le lien
                        </button>
                    </div>
                </div>
            )}

            {/* TAB: WRITE ARTICLE */}
            {activeTab === 'write' && (
                <div className="space-y-6">
                    <input 
                        type="text" 
                        placeholder="Titre de votre article..."
                        value={articleTitle}
                        onChange={(e) => setArticleTitle(e.target.value)}
                        className="w-full text-4xl font-serif font-bold text-slate-900 dark:text-white placeholder:text-slate-200 dark:placeholder:text-slate-700 border-none focus:ring-0 px-0 bg-transparent"
                    />
                    
                    {/* Rich Text Toolbar */}
                    <div className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-xl p-2 flex flex-wrap gap-2 items-center w-full border border-slate-200 dark:border-slate-700 shadow-sm">
                        
                        {/* Structure / Heading */}
                        <select 
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-500 hover:border-amber-300 transition-colors cursor-pointer"
                            onChange={(e) => execCmd('formatBlock', e.target.value)}
                            defaultValue="P"
                            title="Style du texte"
                        >
                            <option value="P">Paragraphe</option>
                            <option value="H2">Titre (H2)</option>
                            <option value="H3">Sous-titre (H3)</option>
                            <option value="H4">Petit Titre (H4)</option>
                            <option value="BLOCKQUOTE">Citation</option>
                        </select>
                        
                        {/* Font Family Selector */}
                        <select 
                             className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-500 w-32 hover:border-amber-300 transition-colors cursor-pointer"
                             onChange={(e) => execCmd('fontName', e.target.value)}
                             defaultValue="Plus Jakarta Sans"
                             title="Police d'écriture"
                        >
                            <option value="Plus Jakarta Sans">Défaut (Sans)</option>
                            <option value="Playfair Display">Playfair (Serif)</option>
                            <option value="Roboto">Roboto</option>
                            <option value="Merriweather">Merriweather</option>
                            <option value="Arial">Arial</option>
                            <option value="Georgia">Georgia</option>
                            <option value="Times New Roman">Times New Roman</option>
                            <option value="Courier New">Courier New</option>
                        </select>

                        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1"></div>

                        {/* Basic Formatting */}
                        <div className="flex bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                            <button onMouseDown={(e) => { e.preventDefault(); execCmd('bold'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 font-bold border-r border-slate-100 dark:border-slate-800" title="Gras">B</button>
                            <button onMouseDown={(e) => { e.preventDefault(); execCmd('italic'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 italic border-r border-slate-100 dark:border-slate-800" title="Italique">I</button>
                            <button onMouseDown={(e) => { e.preventDefault(); execCmd('underline'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 underline" title="Souligné">U</button>
                            <button onMouseDown={(e) => { e.preventDefault(); execCmd('strikeThrough'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 line-through" title="Barré">S</button>
                        </div>

                         <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1"></div>

                        {/* Lists */}
                        <div className="flex bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                             <button onMouseDown={(e) => { e.preventDefault(); execCmd('insertUnorderedList'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 border-r border-slate-100 dark:border-slate-800" title="Liste à puces">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                                </svg>
                             </button>
                             <button onMouseDown={(e) => { e.preventDefault(); execCmd('insertOrderedList'); }} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500" title="Liste numérotée">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                                </svg>
                             </button>
                        </div>
                        
                        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1"></div>
                        
                        {/* Font Size Controls */}
                        <div className="flex bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden items-center mr-2">
                            <button
                                onMouseDown={(e) => { e.preventDefault(); changeFontSize(-1); }}
                                className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 border-r border-slate-100 dark:border-slate-800 text-xs font-bold"
                                title="Diminuer la taille"
                            >
                                A-
                            </button>
                            <button
                                onMouseDown={(e) => { e.preventDefault(); changeFontSize(1); }}
                                className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-amber-600 dark:hover:text-amber-500 text-sm font-bold"
                                title="Augmenter la taille"
                            >
                                A+
                            </button>
                        </div>

                        {/* Font Size Dropdown (Optional but helpful context) */}
                        <select 
                             className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:border-amber-500 w-24 hover:border-amber-300 transition-colors cursor-pointer"
                             onChange={(e) => execCmd('fontSize', e.target.value)}
                             defaultValue="3"
                             title="Taille précise"
                        >
                            <option value="1">Très Petit</option>
                            <option value="2">Petit</option>
                            <option value="3">Normal</option>
                            <option value="4">Moyen</option>
                            <option value="5">Grand</option>
                            <option value="6">Très Grand</option>
                            <option value="7">Géant</option>
                        </select>

                         <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1"></div>

                        {/* Media */}
                        <button 
                            onMouseDown={(e) => { e.preventDefault(); document.getElementById('editor-img')?.click(); }}
                            className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-500 hover:border-amber-400 rounded-lg transition-all text-sm font-medium shadow-sm"
                            title="Insérer une image"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a2.25 2.25 0 002.25-2.25V6a2.25 2.25 0 00-2.25-2.25H3.75A2.25 2.25 0 001.5 6v12a2.25 2.25 0 002.25 2.25zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                            Image
                        </button>
                        <input type="file" id="editor-img" className="hidden" accept="image/*" onChange={handleImageUpload} />

                        <button 
                            onMouseDown={(e) => { e.preventDefault(); document.getElementById('editor-audio')?.click(); }}
                            className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-500 hover:border-amber-400 rounded-lg transition-all text-sm font-medium shadow-sm"
                            title="Insérer un audio"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                            </svg>
                            Audio
                        </button>
                        <input type="file" id="editor-audio" className="hidden" accept="audio/*" onChange={handleAudioEditorUpload} />

                        {selectedImage && (
                             <button 
                                onMouseDown={(e) => { e.preventDefault(); removeSelectedImage(); }}
                                className="flex items-center gap-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-all text-sm font-bold shadow-sm ml-auto animate-[fade-in-scale_0.2s]"
                                title="Supprimer l'image sélectionnée"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                </svg>
                                Supprimer Image
                            </button>
                        )}
                    </div>

                    <div 
                        ref={editorRef}
                        contentEditable
                        onMouseUp={handleEditorInteraction}
                        onKeyUp={handleEditorInteraction}
                        onInput={handleInput}
                        onBlur={saveSelection}
                        onPaste={handlePaste}
                        className="h-[600px] overflow-y-auto custom-scrollbar p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-light leading-relaxed prose prose-lg max-w-none dark:prose-invert prose-headings:font-serif prose-headings:font-bold prose-headings:text-slate-900 dark:prose-headings:text-white prose-p:my-3 prose-img:rounded-xl prose-img:shadow-lg prose-img:cursor-pointer prose-blockquote:border-l-4 prose-blockquote:border-amber-500 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:bg-slate-50 dark:prose-blockquote:bg-slate-800 prose-blockquote:py-2 prose-blockquote:pr-2 prose-ul:list-disc prose-ul:pl-6 prose-ol:list-decimal prose-ol:pl-6 [&_b]:font-black [&_strong]:font-black"
                        placeholder="Commencez à écrire votre article ici..."
                    ></div>

                    <div className="flex justify-end pt-6 border-t border-slate-100 dark:border-slate-800">
                        <button 
                            onClick={handleEditorSubmit}
                            disabled={isProcessing}
                            className="bg-slate-900 dark:bg-amber-600 text-white px-8 py-3 rounded-full font-medium hover:bg-amber-600 dark:hover:bg-amber-500 transition-colors shadow-lg shadow-slate-900/10 dark:shadow-amber-900/20 flex items-center gap-2"
                        >
                            {isProcessing ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Publication...
                                </>
                            ) : (
                                "Publier l'article"
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default UploadArea;
