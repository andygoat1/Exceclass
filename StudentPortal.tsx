
import React, { useState, useEffect } from 'react';
import { ProcessedFile, SESSIONS as INITIAL_SESSIONS, Faculty, Grade, SubjectMetadata } from '../types';
import ResultCard from './ResultCard';
import AiTeacher from './AiTeacher';
import ArticleReaderModal from './ArticleReaderModal';
import AddFacultyModal from './AddFacultyModal';

interface StudentPortalProps {
  files: ProcessedFile[];
  faculties: Faculty[];
  gradeLevels: Grade[];
  sessions?: string[];
  subjectsMetadata?: SubjectMetadata[];
  onDeleteFile: (id: string) => void;
  onEditFile?: (id: string, updates: { title: string, summary: string }) => void;
  onDeleteCategory: (option: string, grade: string, subject: string, category: string) => void;
  onRenameCategory: (grade: string, subject: string, oldCat: string, newCat: string) => void;
  isAdmin: boolean;
  onAddFaculty: () => void;
  onDeleteFaculty: (faculty: string) => void;
  onRenameFaculty?: (oldName: string, newName: string, coverUrl?: string) => void;
  onAddGrade?: () => void;
  onUpdateGrade?: (oldName: string, newName: string, coverUrl?: string) => void;
  onDeleteGrade?: (grade: string) => void;
  onAddSession?: () => void;
  onDeleteSession?: (session: string) => void;
  onDeleteSubject: (option: string, grade: string, subject: string) => void;
  onRenameSubject?: (option: string, grade: string, oldSubject: string, newSubject: string) => void;
  onUpdateSubjectMetadata?: (name: string, coverUrl: string) => void;
  lockedPaths: string[];
  onToggleLock: (path: string) => void;
  onUpload?: (context: { option: string, grade: string, subject: string, category: string }) => void;
  onSaveTranslation?: (id: string, type: 'metadata' | 'content', data: any) => Promise<void>;
}

const StudentPortal: React.FC<StudentPortalProps> = ({ 
    files, 
    faculties,
    gradeLevels,
    sessions = INITIAL_SESSIONS,
    subjectsMetadata = [],
    onDeleteFile,
    onEditFile,
    onDeleteCategory, 
    onRenameCategory,
    isAdmin,
    onAddFaculty,
    onDeleteFaculty,
    onRenameFaculty,
    onAddGrade,
    onUpdateGrade,
    onDeleteGrade,
    onAddSession,
    onDeleteSession,
    onDeleteSubject,
    onRenameSubject,
    onUpdateSubjectMetadata,
    lockedPaths,
    onToggleLock,
    onUpload,
    onSaveTranslation
}) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  const [isRenaming, setIsRenaming] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  
  const [sessionFilter, setSessionFilter] = useState<string>("");
  
  // Edit Modal State (Generic Reuse)
  const [editItemModal, setEditItemModal] = useState<{
      isOpen: boolean,
      type: 'faculty' | 'grade' | 'subject',
      oldName: string,
      initialName: string,
      initialCover: string
  }>({ isOpen: false, type: 'faculty', oldName: '', initialName: '', initialCover: '' });

  // Search State
  const [searchInput, setSearchInput] = useState(""); // What the user types
  const [activeSearchQuery, setActiveSearchQuery] = useState(""); // What filters the results

  // Article Reader State (now acts as Universal Viewer)
  const [readingFile, setReadingFile] = useState<ProcessedFile | null>(null);

  useEffect(() => {
    setSessionFilter("");
  }, [selectedCategory]);

  // Reset search when changing main faculty context
  useEffect(() => {
    setSearchInput("");
    setActiveSearchQuery("");
  }, [selectedOption]);

  const getFileCount = (option?: string, grade?: string, subject?: string, category?: string) => {
    return files.filter(f => 
      f.status === 'completed' && 
      f.metadata &&
      (!option || f.metadata.classification.option === option) &&
      (!grade || f.metadata.classification.gradeLevel === grade) &&
      (!subject || f.metadata.classification.subject === subject) &&
      (!category || f.metadata.classification.category === category)
    ).length;
  };

  const getAvailableSubjects = (option: string, grade: string): string[] => {
      const relevantFiles = files.filter(f => 
        f.status === 'completed' && 
        f.metadata && 
        f.metadata.classification.option === option &&
        f.metadata.classification.gradeLevel === grade
      );
      const subjects = new Set<string>(relevantFiles.map(f => f.metadata!.classification.subject));
      return Array.from(subjects).sort((a, b) => a.localeCompare(b));
  };

  const getAvailableCategories = (option: string, grade: string, subject: string): string[] => {
      const relevantFiles = files.filter(f => 
        f.status === 'completed' && 
        f.metadata && 
        f.metadata.classification.option === option &&
        f.metadata.classification.gradeLevel === grade && 
        f.metadata.classification.subject === subject
      );
      const categories = new Set<string>(relevantFiles.map(f => f.metadata!.classification.category));
      return Array.from(categories).sort((a, b) => a.localeCompare(b));
  };

  const getCategoryPath = (cat: string) => `${selectedOption}::${selectedGrade}::${selectedSubject}::${cat}`;

  const initiateRename = () => {
    if(selectedCategory) {
        setNewCategoryName(selectedCategory);
        setIsRenaming(true);
    }
  };

  const confirmRename = () => {
    if (selectedGrade && selectedSubject && selectedCategory && newCategoryName.trim()) {
        onRenameCategory(selectedGrade, selectedSubject, selectedCategory, newCategoryName.trim());
        setSelectedCategory(newCategoryName.trim());
        setIsRenaming(false);
    }
  };

  const handleDeleteFolder = () => {
      if (selectedOption && selectedGrade && selectedSubject && selectedCategory) {
          onDeleteCategory(selectedOption, selectedGrade, selectedSubject, selectedCategory);
          setSelectedCategory(null);
      }
  }

  // Handle Edit Item Modal Save
  const handleEditItemSave = (newName: string, newCoverUrl?: string) => {
      const { type, oldName } = editItemModal;
      if (type === 'faculty' && onRenameFaculty) {
          onRenameFaculty(oldName, newName, newCoverUrl);
      } else if (type === 'grade' && onUpdateGrade) {
          onUpdateGrade(oldName, newName, newCoverUrl);
      } else if (type === 'subject' && onUpdateSubjectMetadata) {
          // For subjects, we update metadata (cover), rename happens via specific renaming logic usually
          // But here we use onUpdateSubjectMetadata primarily for cover image
          onUpdateSubjectMetadata(newName, newCoverUrl || '');
          // If name changed, we should ideally trigger rename subject too, but let's keep it simple: 
          // Update metadata covers usually just needs name matching.
          if (newName !== oldName && onRenameSubject && selectedOption && selectedGrade) {
              onRenameSubject(selectedOption, selectedGrade, oldName, newName);
          }
      }
      setEditItemModal({ ...editItemModal, isOpen: false });
  };

  // --- Search Logic ---
  const handleTriggerSearch = () => {
      setActiveSearchQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
      setSearchInput("");
      setActiveSearchQuery("");
  };

  const filteredSearchResults = files.filter(f => {
      if (!selectedOption || !f.metadata) return false;
      
      const inFaculty = f.metadata.classification.option === selectedOption;
      if (!inFaculty) return false;

      const q = activeSearchQuery.toLowerCase();
      // Only filter if there is an active query
      if (!q) return false;

      const matchesTitle = f.fileName.toLowerCase().includes(q) || f.metadata.officialTitle.toLowerCase().includes(q);
      const matchesSubject = f.metadata.classification.subject.toLowerCase().includes(q);
      const matchesCategory = f.metadata.classification.category.toLowerCase().includes(q);
      const matchesTags = f.metadata.keyTopics.some(t => t.toLowerCase().includes(q));

      return matchesTitle || matchesSubject || matchesCategory || matchesTags;
  });

  const renderSearchBar = () => (
      <div className="w-full max-w-xl mb-8 flex gap-2 items-center">
          <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-amber-500 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                  </svg>
              </div>
              <input 
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTriggerSearch()}
                  placeholder={`Rechercher dans ${selectedOption}...`}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl py-3 pl-10 pr-10 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all shadow-sm"
              />
              {searchInput && (
                  <button 
                      onClick={handleClearSearch}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                          <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                  </button>
              )}
          </div>
          <button 
            onClick={handleTriggerSearch}
            className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition-colors text-sm"
          >
            Rechercher
          </button>
      </div>
  );

  const renderSearchResultsView = () => (
      <div className="animate-fade-in-up">
          <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Résultats pour "{activeSearchQuery}"</h3>
              <div className="flex items-center gap-3">
                  <span className="text-sm text-slate-500 dark:text-slate-400">{filteredSearchResults.length} trouvé(s)</span>
                  <button onClick={handleClearSearch} className="text-sm text-amber-600 hover:text-amber-700 font-bold hover:underline">Effacer la recherche</button>
              </div>
          </div>
          
          {filteredSearchResults.length === 0 ? (
              <div className="text-center py-20 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                  <div className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-full h-full">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                      </svg>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Aucun résultat pour "{activeSearchQuery}"</p>
                  <p className="text-slate-400 text-sm mt-1">Essayez un autre mot-clé.</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredSearchResults.map((file) => (
                      <ResultCard 
                          key={file.id} 
                          item={file} 
                          onDelete={isAdmin ? () => onDeleteFile(file.id) : undefined}
                          onEdit={isAdmin && onEditFile ? (updates) => onEditFile(file.id, updates) : undefined}
                          onView={(file) => setReadingFile(file)}
                          isAdmin={isAdmin}
                          onSaveTranslation={isAdmin && onSaveTranslation ? (type, data) => onSaveTranslation(file.id, type, data) : undefined}
                      />
                  ))}
              </div>
          )}
      </div>
  );

  // --- Views ---

  // 1. Faculty Selection
  if (!selectedOption) {
    return (
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">
        <div className="mb-16 animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white mb-6">
                Facultés & <span className="text-amber-600 dark:text-amber-500 italic">Instituts</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg font-light max-w-2xl leading-relaxed">
                Sélectionnez votre domaine d'expertise pour accéder aux ressources pédagogiques, cours magistraux et documents de recherche.
            </p>
        </div>
        
        {faculties.length === 0 && !isAdmin ? (
            <div className="text-center py-24 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-slate-400 dark:text-slate-500">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                    </svg>
                </div>
                <p className="text-lg text-slate-600 dark:text-slate-400 font-serif italic">Aucune faculté disponible.</p>
            </div>
        ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                {faculties.map((faculty, idx) => {
                    const isLocked = lockedPaths.includes(faculty.name);
                    const count = getFileCount(faculty.name);
                    
                    return (
                        <div key={faculty.id} className="group relative h-64 rounded-3xl overflow-hidden shadow-sm border border-slate-100 dark:border-slate-800 transition-all duration-500 hover:shadow-2xl hover:shadow-amber-900/10 hover:-translate-y-2">
                            {/* Navigation Click Area */}
                            <button 
                                className="absolute inset-0 w-full h-full text-left z-10 cursor-pointer focus:outline-none"
                                onClick={() => {
                                    if (isLocked && !isAdmin) {
                                        alert("🔒 Accès restreint.");
                                        return;
                                    }
                                    setSelectedOption(faculty.name)
                                }}
                            >
                                {/* Backgrounds */}
                                <div className="absolute inset-0 bg-white dark:bg-slate-900 transition-colors duration-500">
                                    {/* Cover Image if available */}
                                    {faculty.coverUrl && (
                                        <div 
                                            className="absolute inset-0 w-full h-full bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                                            style={{ backgroundImage: `url(${faculty.coverUrl})` }}
                                        />
                                    )}
                                </div>
                                
                                {/* Overlay / Gradient */}
                                {faculty.coverUrl ? (
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-80 group-hover:opacity-70 transition-opacity duration-500"></div>
                                ) : (
                                    <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-white to-amber-50/50 dark:from-slate-800 dark:via-slate-900 dark:to-amber-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                )}
                                
                                {/* Content */}
                                <div className="absolute inset-0 p-8 flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                                            isLocked 
                                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600' 
                                                : faculty.coverUrl 
                                                    ? 'bg-white/20 backdrop-blur-md text-white border border-white/20' 
                                                    : 'bg-slate-900 dark:bg-slate-700 text-white group-hover:bg-amber-600 group-hover:shadow-lg group-hover:shadow-amber-600/30'
                                        }`}>
                                            {isLocked ? (
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                                                </svg>
                                            ) : (
                                                <span className="font-serif font-bold text-xl">{faculty.name.charAt(0)}</span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className={`text-2xl font-serif font-bold leading-tight mb-2 transition-colors ${
                                            isLocked 
                                                ? 'text-slate-400 dark:text-slate-600' 
                                                : faculty.coverUrl 
                                                    ? 'text-white drop-shadow-md' 
                                                    : 'text-slate-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-amber-400'
                                        }`}>
                                            {faculty.name}
                                        </h3>
                                        <div className="flex items-center gap-2">
                                            <span className={`h-px w-8 transition-colors ${faculty.coverUrl ? 'bg-amber-400' : 'bg-slate-300 dark:bg-slate-700 group-hover:bg-amber-400'}`}></span>
                                            <span className={`text-sm font-medium transition-colors ${faculty.coverUrl ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400 group-hover:text-amber-700 dark:group-hover:text-amber-400'}`}>
                                                {count} ressources
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </button>
                            
                            {/* Admin Actions */}
                            {isAdmin && (
                                <div className="absolute top-4 right-4 z-[50] flex items-center gap-2 pointer-events-auto" onClick={(e) => e.stopPropagation()}>
                                    <button 
                                        type="button"
                                        onClick={(e) => { 
                                            e.preventDefault(); 
                                            e.stopPropagation(); 
                                            onToggleLock(faculty.name); 
                                        }}
                                        className={`p-2 rounded-full transition-colors backdrop-blur-sm shadow-sm cursor-pointer ${isLocked ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800' : 'bg-white/90 dark:bg-slate-800/90 text-slate-400 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-white border border-slate-200 dark:border-slate-700'}`}
                                        title={isLocked ? "Déverrouiller" : "Verrouiller"}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                                        </svg>
                                    </button>
                                     <button 
                                        type="button"
                                        onClick={(e) => { 
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setEditItemModal({
                                                isOpen: true,
                                                type: 'faculty',
                                                oldName: faculty.name,
                                                initialName: faculty.name,
                                                initialCover: faculty.coverUrl || ''
                                            });
                                        }}
                                        className="p-2 rounded-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-900/30 hover:text-amber-500 border border-slate-200 dark:border-slate-700 hover:border-amber-200 dark:hover:border-amber-800 transition-colors shadow-sm cursor-pointer"
                                        title="Éditer la faculté"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                                        </svg>
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={(e) => { 
                                            e.preventDefault(); 
                                            e.stopPropagation(); 
                                            onDeleteFaculty(faculty.name); 
                                        }}
                                        className="p-2 rounded-full bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-900/30 hover:text-red-500 border border-slate-200 dark:border-slate-700 hover:border-red-200 dark:hover:border-red-800 transition-colors shadow-sm cursor-pointer"
                                        title="Supprimer la faculté"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })}

                {isAdmin && (
                    <button
                        type="button"
                        onClick={onAddFaculty}
                        className="h-64 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50/30 dark:hover:bg-amber-900/10 transition-all duration-300 gap-4 group"
                    >
                        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-amber-100 dark:group-hover:bg-amber-900/30 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                        </div>
                        <span className="font-medium tracking-wide">Ajouter Faculté</span>
                    </button>
                )}
            </div>
        )}
      </div>
    );
  }

  // 2. Grade Selection
  if (!selectedGrade) {
    return (
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        <button 
          onClick={() => setSelectedOption(null)}
          className="group flex items-center text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 mb-10 transition-colors tracking-widest uppercase"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Retour
        </button>

         <div className="mb-12">
            <span className="text-amber-600 dark:text-amber-500 font-bold uppercase tracking-widest text-xs mb-3 block">{selectedOption}</span>
            <h2 className="text-4xl font-serif font-bold text-slate-900 dark:text-white">Année Académique</h2>
        </div>

        {/* Search Bar */}
        {renderSearchBar()}
        
        {activeSearchQuery ? (
            renderSearchResultsView()
        ) : (
            <>
                {gradeLevels.length === 0 && !isAdmin ? (
                    <div className="text-center py-24 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                        <p className="text-lg text-slate-600 dark:text-slate-400 font-serif italic">Aucun niveau défini pour le moment.</p>
                    </div>
                ) : (
                    <div className="space-y-12">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up">
                            {gradeLevels.map((grade, index) => {
                                // Extract name and coverUrl from Grade object
                                const gradeName = grade.name;
                                const gradeCover = grade.coverUrl;
                                const count = getFileCount(selectedOption, gradeName);

                                return (
                                    <div key={grade.id} className="relative group">
                                        <button
                                            onClick={() => setSelectedGrade(gradeName)}
                                            className="w-full group relative bg-white dark:bg-slate-900 h-48 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-amber-200 dark:hover:border-amber-800 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden text-left flex flex-col justify-center"
                                        >
                                            {/* Background Cover */}
                                            {gradeCover && (
                                                <div 
                                                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                                                    style={{ backgroundImage: `url(${gradeCover})` }}
                                                />
                                            )}
                                            
                                            {/* Overlay */}
                                            <div className={`absolute inset-0 transition-colors duration-300 ${gradeCover ? 'bg-black/50 group-hover:bg-black/60' : ''}`}></div>

                                            {/* Content */}
                                            <div className="relative z-10 p-8">
                                                {!gradeCover && (
                                                     <div className="absolute top-0 right-0 p-6 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity">
                                                        <span className="text-9xl font-serif font-bold text-slate-900 dark:text-white leading-none">{index + 1}</span>
                                                    </div>
                                                )}
                                                
                                                <h3 className={`text-2xl font-serif font-bold mb-2 transition-colors ${gradeCover ? 'text-white' : 'text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400'}`}>
                                                    {gradeName}
                                                </h3>
                                                <div className={`flex items-center text-sm font-medium ${gradeCover ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full mr-2 ${gradeCover ? 'bg-amber-400' : 'bg-emerald-500'}`}></span>
                                                    {count} cours actifs
                                                </div>
                                            </div>
                                        </button>
                                        
                                        {/* Admin Controls */}
                                        {isAdmin && (
                                            <div className="absolute top-4 right-4 z-[50] flex gap-1" onClick={(e) => e.stopPropagation()}>
                                                <button 
                                                    onClick={(e) => { 
                                                        e.preventDefault(); 
                                                        e.stopPropagation(); 
                                                        setEditItemModal({
                                                            isOpen: true,
                                                            type: 'grade',
                                                            oldName: gradeName,
                                                            initialName: gradeName,
                                                            initialCover: gradeCover || ''
                                                        });
                                                    }}
                                                    className="p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 hover:text-amber-600 rounded-full border border-slate-200 dark:border-slate-700 hover:border-amber-200 shadow-sm opacity-0 group-hover:opacity-100 cursor-pointer"
                                                >
                                                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                                                </button>
                                                {onDeleteGrade && (
                                                    <button 
                                                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteGrade(gradeName); }}
                                                        className="p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 hover:text-red-500 rounded-full border border-slate-200 dark:border-slate-700 hover:border-red-200 shadow-sm opacity-0 group-hover:opacity-100 cursor-pointer"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            {isAdmin && onAddGrade && (
                                <button type="button" onClick={onAddGrade} className="h-48 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50/30 dark:hover:bg-amber-900/10 transition-all duration-300 gap-2 group">
                                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center group-hover:bg-amber-100 dark:group-hover:bg-amber-900/30 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg></div>
                                    <span className="font-medium tracking-wide text-sm">Ajouter Niveau</span>
                                </button>
                            )}
                        </div>
                        {/* Session Management (Admin Only Section) */}
                        {isAdmin && sessions && onAddSession && onDeleteSession && (
                            <div className="mt-12 pt-12 border-t border-slate-200 dark:border-slate-800">
                                <div className="flex items-center gap-3 mb-6">
                                    <h3 className="text-2xl font-serif font-bold text-slate-900 dark:text-white">Sessions d'Examens</h3>
                                    <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-bold px-2 py-1 rounded">Admin</span>
                                </div>
                                <p className="text-slate-500 dark:text-slate-400 mb-6">Gérez les sessions disponibles pour la classification des cours (ex: Session Ordinaire, Rattrapage).</p>
                                <div className="flex flex-wrap gap-4">
                                    {sessions.map((session) => (
                                        <div key={session} className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-5 py-3 flex items-center gap-3 hover:border-amber-300 dark:hover:border-amber-700 transition-colors">
                                            <span className="font-medium text-slate-700 dark:text-slate-200">{session}</span>
                                            <button onClick={() => onDeleteSession(session)} className="text-slate-400 hover:text-red-500 transition-colors" title="Supprimer la session"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
                                        </div>
                                    ))}
                                    <button onClick={onAddSession} className="bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl px-5 py-3 flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:border-amber-400 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg><span>Ajouter Session</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </>
        )}
      </div>
    );
  }

  // 3. Subject Selection
  const availableSubjects = getAvailableSubjects(selectedOption, selectedGrade);
  if (!selectedSubject) {
    return (
      <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        <button onClick={() => setSelectedGrade(null)} className="group flex items-center text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 mb-10 transition-colors tracking-widest uppercase"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>Retour</button>
        <div className="flex flex-col gap-2 mb-12">
            <div className="flex items-center gap-2 text-sm text-slate-400 dark:text-slate-500 font-medium uppercase tracking-wider"><span>{selectedOption}</span><span className="text-slate-300 dark:text-slate-700">/</span><span className="text-amber-600 dark:text-amber-500">{selectedGrade}</span></div>
            <h2 className="text-4xl font-serif font-bold text-slate-900 dark:text-white">Matières Enseignées</h2>
        </div>

        {/* Search Bar */}
        {renderSearchBar()}

        {activeSearchQuery ? (
            renderSearchResultsView()
        ) : (
            <>
                {availableSubjects.length === 0 ? (
                    <div className="text-center py-24 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-300 dark:border-slate-800"><p className="text-lg text-slate-600 dark:text-slate-400 font-serif italic">Aucune matière référencée.</p></div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in-up">
                    {availableSubjects.map((subject) => {
                        const count = getFileCount(selectedOption, selectedGrade, subject);
                        const subjectMeta = subjectsMetadata.find(s => s.name === subject);
                        const coverUrl = subjectMeta?.coverUrl;

                        return (
                            <div key={subject} className="relative group">
                                <button 
                                    onClick={() => setSelectedSubject(subject)} 
                                    className="w-full group bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-amber-200 dark:hover:border-amber-800 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center h-48 justify-center relative overflow-hidden z-10"
                                >
                                    {coverUrl ? (
                                        <>
                                            <div 
                                                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
                                                style={{ backgroundImage: `url(${coverUrl})` }}
                                            />
                                            <div className="absolute inset-0 bg-black/50 group-hover:bg-black/60 transition-colors"></div>
                                        </>
                                    ) : (
                                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-50 dark:to-slate-800 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    )}

                                    <div className="relative z-10">
                                        {!coverUrl && (
                                            <div className="w-12 h-12 mb-4 mx-auto bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl flex items-center justify-center group-hover:bg-amber-50 dark:group-hover:bg-amber-900/30 group-hover:text-amber-600 dark:group-hover:text-amber-500 transition-colors">
                                                <span className="font-serif font-bold text-xl">{subject.charAt(0)}</span>
                                            </div>
                                        )}
                                        <h3 className={`font-semibold text-lg transition-colors line-clamp-2 ${coverUrl ? 'text-white drop-shadow-md' : 'text-slate-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-amber-400'}`}>
                                            {subject}
                                        </h3>
                                        <span className={`inline-block mt-3 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${coverUrl ? 'bg-black/40 text-slate-200' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:text-amber-600 dark:group-hover:text-amber-400 group-hover:shadow-sm'}`}>
                                            {count} Docs
                                        </span>
                                    </div>
                                </button>
                                {isAdmin && (
                                    <div className="absolute top-2 right-2 z-[50] flex gap-1" onClick={(e) => e.stopPropagation()}>
                                        <button 
                                            type="button" 
                                            onClick={(e) => { 
                                                e.preventDefault(); 
                                                e.stopPropagation(); 
                                                setEditItemModal({
                                                    isOpen: true,
                                                    type: 'subject',
                                                    oldName: subject,
                                                    initialName: subject,
                                                    initialCover: coverUrl || ''
                                                });
                                            }} 
                                            className="p-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 hover:text-amber-600 rounded-full border border-slate-200 dark:border-slate-700 hover:border-amber-200 shadow-sm opacity-0 group-hover:opacity-100 transition-all cursor-pointer" 
                                            title="Éditer / Ajouter Couverture"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" /></svg>
                                        </button>
                                        <button 
                                            type="button" 
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDeleteSubject(selectedOption, selectedGrade, subject); }} 
                                            className="p-1.5 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-400 hover:text-red-500 rounded-full border border-slate-200 dark:border-slate-700 hover:border-red-200 shadow-sm opacity-0 group-hover:opacity-100 transition-all cursor-pointer" 
                                            title="Supprimer"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    </div>
                )}
            </>
        )}
      </div>
    );
  }

  // 4. Category Selection
  if (!selectedCategory) {
    const availableCategories = getAvailableCategories(selectedOption, selectedGrade, selectedSubject);
    return (
        <div className="max-w-6xl mx-auto px-6 pt-24 pb-16">
            <button onClick={() => setSelectedSubject(null)} className="group flex items-center text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 mb-10 transition-colors tracking-widest uppercase"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" /></svg>Retour</button>
            <div className="mb-12 border-b border-slate-200/60 dark:border-slate-800 pb-8">
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-4 tracking-wide uppercase font-medium"><span>{selectedGrade}</span><span className="text-slate-300 dark:text-slate-700">/</span><span className="text-amber-600 dark:text-amber-500">{selectedSubject}</span></div>
                <h2 className="text-4xl font-serif font-bold text-slate-900 dark:text-white">Dossiers Thématiques</h2>
            </div>

            {/* Search Bar */}
            {renderSearchBar()}

            {activeSearchQuery ? (
                renderSearchResultsView()
            ) : (
                <>
                    {availableCategories.length === 0 ? (
                        <div className="text-center py-24 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-300 dark:border-slate-800"><p className="text-lg text-slate-500 dark:text-slate-400 font-serif italic">Aucun document disponible.</p></div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 animate-fade-in-up">
                            {availableCategories.map((cat) => {
                                const count = getFileCount(selectedOption, selectedGrade, selectedSubject, cat);
                                const path = getCategoryPath(cat);
                                const isLocked = lockedPaths.includes(path);
                                return (
                                    <button key={cat} onClick={() => { if (isLocked && !isAdmin) { alert("🔒 Accès restreint."); return; } setSelectedCategory(cat); }} className={`group bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-[0_2px_20px_-4px_rgba(0,0,0,0.05)] border ${isLocked ? 'border-amber-200 dark:border-amber-800 bg-amber-50/20 dark:bg-amber-900/10' : 'border-slate-100 dark:border-slate-800'} hover:border-amber-300 dark:hover:border-amber-600 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center relative overflow-hidden h-56 justify-center`}>
                                        {isLocked && (<div className="absolute top-3 left-3 text-amber-600 dark:text-amber-500"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd" /></svg></div>)}
                                        <div className="w-16 h-16 mb-5 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center group-hover:bg-amber-50 dark:group-hover:bg-amber-900/30 group-hover:scale-110 transition-all duration-300"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-slate-400 dark:text-slate-500 group-hover:text-amber-600 dark:group-hover:text-amber-500"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" /></svg></div>
                                        <h3 className={`font-serif font-bold text-lg ${isLocked ? 'text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-amber-400'}`}>{cat}</h3>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium uppercase tracking-wide">{count} fichiers</p>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
  }

  // 5. File List View
  const filteredFiles = files.filter(f => 
    f.status === 'completed' && 
    f.metadata?.classification.option === selectedOption &&
    f.metadata?.classification.gradeLevel === selectedGrade && 
    f.metadata?.classification.subject === selectedSubject &&
    f.metadata?.classification.category === selectedCategory &&
    (!sessionFilter || f.metadata?.classification.session === sessionFilter)
  );

  return (
    <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">
        <button 
        onClick={() => setSelectedCategory(null)}
        className="group flex items-center text-sm font-bold text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 mb-10 transition-colors tracking-widest uppercase"
        >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
        </svg>
        Retour
        </button>

        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200/60 dark:border-slate-800 pb-8">
            <div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-2 tracking-wide uppercase font-medium">
                    <span className="text-amber-600 dark:text-amber-500">{selectedSubject}</span>
                    <span className="text-slate-300 dark:text-slate-700">/</span>
                    <span>{selectedCategory}</span>
                </div>
                
                {isRenaming ? (
                   <div className="flex gap-2 items-center">
                     <input 
                       type="text" 
                       value={newCategoryName}
                       onChange={(e) => setNewCategoryName(e.target.value)}
                       className="text-3xl font-serif font-bold text-slate-900 dark:text-white border-b-2 border-amber-500 focus:outline-none bg-transparent w-full max-w-md"
                       autoFocus
                     />
                     <button onClick={confirmRename} className="bg-amber-600 text-white p-1.5 rounded-full hover:bg-amber-700">
                       <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                     </button>
                   </div>
                ) : (
                   <h2 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 dark:text-white">{selectedCategory}</h2>
                )}
            </div>

            {isAdmin && (
                <div className="flex gap-2">
                     {onUpload && selectedOption && selectedGrade && selectedSubject && selectedCategory && (
                         <button
                           onClick={() => onUpload({ option: selectedOption, grade: selectedGrade, subject: selectedSubject, category: selectedCategory })}
                           className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold hover:bg-amber-700 transition-colors shadow-md shadow-amber-600/20"
                         >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                                <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
                            </svg>
                            Ajouter un document
                         </button>
                     )}
                     <button 
                      onClick={initiateRename}
                      className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-medium hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-500 transition-colors"
                     >
                        Renommer
                     </button>
                     <button 
                      type="button"
                      onClick={handleDeleteFolder}
                      className="px-4 py-2 bg-white dark:bg-slate-800 border border-red-100 dark:border-red-900 text-red-500 dark:text-red-400 rounded-lg text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-red-200 dark:hover:border-red-800 transition-colors"
                     >
                        Supprimer Dossier
                     </button>
                </div>
            )}
        </div>

        {/* Search Bar - also on file view for quick switch */}
        {renderSearchBar()}

        {activeSearchQuery ? (
            renderSearchResultsView()
        ) : (
            <>
                {sessions && sessions.length > 0 && (
                    <div className="mb-8 flex flex-wrap gap-2">
                        <button 
                            onClick={() => setSessionFilter("")}
                            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wide transition-all ${!sessionFilter ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                        >
                            Tous
                        </button>
                        {sessions.map(s => (
                            <button 
                                key={s}
                                onClick={() => setSessionFilter(s)}
                                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wide transition-all ${sessionFilter === s ? 'bg-amber-600 text-white shadow-md' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                )}
                
                {filteredFiles.length === 0 ? (
                    <div className="text-center py-20 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
                        <p className="text-slate-500 dark:text-slate-400 font-medium">Aucun fichier trouvé dans ce dossier.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                        {filteredFiles.map((file) => (
                            <ResultCard 
                                key={file.id} 
                                item={file} 
                                onDelete={isAdmin ? () => onDeleteFile(file.id) : undefined}
                                onEdit={isAdmin && onEditFile ? (updates) => onEditFile(file.id, updates) : undefined}
                                onView={(file) => setReadingFile(file)}
                                isAdmin={isAdmin}
                                onSaveTranslation={isAdmin && onSaveTranslation ? (type, data) => onSaveTranslation(file.id, type, data) : undefined}
                            />
                        ))}
                    </div>
                )}
            </>
        )}

        <AiTeacher context={`${selectedSubject} - ${selectedCategory}`} />

        <ArticleReaderModal
             isOpen={!!readingFile}
             onClose={() => setReadingFile(null)}
             fileUrl={readingFile?.previewUrl || ""}
             title={readingFile?.metadata?.officialTitle || readingFile?.fileName || "Document"}
             category={readingFile?.metadata?.classification.category || "Ressource"}
             mimeType={readingFile?.mimeType || ""}
             translatedContent={readingFile?.translatedContent}
             isAdmin={isAdmin}
             onSaveTranslation={isAdmin && onSaveTranslation && readingFile ? (data) => onSaveTranslation(readingFile.id, 'content', data) : undefined}
        />
        
        {/* Reuse AddFacultyModal as Generic Edit Modal */}
        <AddFacultyModal 
            isOpen={editItemModal.isOpen}
            onClose={() => setEditItemModal({...editItemModal, isOpen: false})}
            onAdd={handleEditItemSave}
            title={editItemModal.type === 'faculty' ? 'Éditer Faculté' : editItemModal.type === 'grade' ? 'Éditer Niveau' : 'Éditer Matière'}
            subtitle="Modifiez le nom ou l'image de couverture."
            placeholder="Nom"
            initialName={editItemModal.initialName}
            initialCoverUrl={editItemModal.initialCover}
            actionLabel="Sauvegarder"
        />
    </div>
  );
};

export default StudentPortal;
