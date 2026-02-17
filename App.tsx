import React, { useState, useEffect, useCallback, useRef } from 'react';
import Header from './components/Header';
import UploadArea from './components/UploadArea';
import ResultCard from './components/ResultCard';
import Home from './components/Home';
import StudentPortal from './components/StudentPortal';
import AdminLoginModal from './components/AdminLoginModal';
import AddFacultyModal from './components/AddFacultyModal';
import MobileBottomNav from './components/MobileBottomNav';
import MobileMenu from './components/MobileMenu';
import UserRegistrationModal from './components/UserRegistrationModal';
import AccessControl from './components/AccessControl';
import AuthPromptModal from './components/AuthPromptModal';
import ArticleReaderModal from './components/ArticleReaderModal';
import { analyzeFile } from './services/geminiService';
import { supabase } from './services/supabaseClient';
import { ProcessedFile, ContentType, ContentMetadata, Faculty, Grade, SubjectMetadata } from './types';

export type ViewState = 'home' | 'courses' | 'admin';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('home');
  const [adminTab, setAdminTab] = useState<'upload' | 'dashboard' | 'access'>('dashboard');

  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Realtime Toast State
  const [showUpdateToast, setShowUpdateToast] = useState(false);
  
  // Theme State
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
        const savedTheme = localStorage.getItem('exceclass_theme');
        return savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  // Apply Theme
  useEffect(() => {
    if (darkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('exceclass_theme', 'dark');
    } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('exceclass_theme', 'light');
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode(!darkMode);

  // DATA STATE
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sessions, setSessions] = useState<string[]>([]);
  const [subjectsMetadata, setSubjectsMetadata] = useState<SubjectMetadata[]>([]);
  
  // Auth & UI State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  
  const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
  const [showAddGradeModal, setShowAddGradeModal] = useState(false);
  const [showAddSessionModal, setShowAddSessionModal] = useState(false);

  // Admin Preview State
  const [adminReadingFile, setAdminReadingFile] = useState<ProcessedFile | null>(null);

  // Track if the login modal was opened specifically for Admin Access
  const [isAttemptingAdminLogin, setIsAttemptingAdminLogin] = useState(false);

  // Upload Context for deep linking from portal
  const [uploadContext, setUploadContext] = useState<{ option?: string, grade?: string, subject?: string, category?: string } | undefined>(undefined);
  const [pendingView, setPendingView] = useState<ViewState | null>(null);

  // Locking State
  const [lockedPaths, setLockedPaths] = useState<string[]>([]);
  
  // Check session on mount
  useEffect(() => {
    const checkUser = async (userId: string) => {
        const { data: profile } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', userId)
            .single();
        if (profile?.is_admin) setIsAdmin(true);
    };

    // Initial check
    supabase.auth.getSession().then(({ data: { session } }) => {
        setIsAuthenticated(!!session?.user);
        if (session?.user) checkUser(session.user.id);
    });

    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        const isAuth = !!session?.user;
        setIsAuthenticated(isAuth);
        
        if (isAuth && session?.user) {
            checkUser(session.user.id);
        } else {
            setIsAdmin(false);
            if (currentView === 'courses' || currentView === 'admin') {
                setCurrentView('home');
            }
        }
    });

    return () => subscription.unsubscribe();
  }, [currentView]);

  // --- DATA FETCHING & REALTIME SUBSCRIPTION ---

  const fetchFiles = useCallback(async () => {
      try {
        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
          const mappedFiles: ProcessedFile[] = data.map((row: any) => ({
            id: row.id,
            fileName: row.title || "Document",
            mimeType: row.metadata?.mimeType || 'application/octet-stream', 
            status: 'completed',
            metadata: row.metadata as ContentMetadata,
            translatedMetadata: row.translated_metadata,
            translatedContent: row.translated_content,
            previewUrl: row.metadata?.linkUrl || row.file_url || row.url || undefined 
          }));
          setFiles(mappedFiles);
        }
      } catch (err) {
        console.error("Error fetching files:", err);
      }
  }, []);

  const fetchConfigData = useCallback(async () => {
      // Faculties
      const { data: facData } = await supabase.from('faculties').select('*');
      if (facData) setFaculties(facData.map(f => ({ id: f.id, name: f.name, coverUrl: f.cover_url })));

      // Grades
      const { data: gradeData } = await supabase.from('grades').select('*');
      if (gradeData) setGrades(gradeData.map(g => ({ id: g.id, name: g.name, coverUrl: g.cover_url })));

      // Sessions
      const { data: sessData } = await supabase.from('sessions').select('*');
      if (sessData) setSessions(sessData.map(s => s.name));

      // Subject Metadata
      const { data: subData } = await supabase.from('subject_metadata').select('*');
      if (subData) setSubjectsMetadata(subData.map(s => ({ id: s.id, name: s.name, coverUrl: s.cover_url })));
  }, []);

  // Use a ref to store the timeout ID for debouncing
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 1. Initial Fetch
    fetchFiles();
    fetchConfigData();

    // 2. Realtime Subscriptions with Debounce
    // We use debounce to prevent UI flickering if multiple rows are updated rapidly (e.g., renaming a category)
    const handleRealtimeUpdate = () => {
        if (debounceTimeout.current) {
            clearTimeout(debounceTimeout.current);
        }

        debounceTimeout.current = setTimeout(() => {
            console.log("🔄 Realtime Update Detected: Refreshing Data...");
            fetchFiles();
            fetchConfigData();
            
            // Show toast
            setShowUpdateToast(true);
            setTimeout(() => setShowUpdateToast(false), 3000);
        }, 500); // 500ms delay to batch updates
    };

    const channel = supabase.channel('global-changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'classes' }, handleRealtimeUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'faculties' }, handleRealtimeUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'grades' }, handleRealtimeUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, handleRealtimeUpdate)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'subject_metadata' }, handleRealtimeUpdate)
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [fetchFiles, fetchConfigData]);

  const handleNavigate = (view: ViewState) => {
    if (view === 'courses' && !isAuthenticated) {
        setPendingView('courses');
        setShowAuthPrompt(true);
        return;
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminAccess = () => {
      if (isAdmin) {
          setCurrentView('admin');
      } else if (isAuthenticated) {
          alert("⛔ Accès refusé : Ce portail est strictement réservé aux administrateurs.");
      } else {
          setIsAttemptingAdminLogin(true);
          setShowLoginModal(true);
      }
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
      setShowMobileMenu(false);
  };

  const handleLogin = async (email: string, password: string) => {
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        if (data.user) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('is_admin')
                .eq('id', data.user.id)
                .single();

            const isAdminUser = profile?.is_admin || false;
            
            if (isAttemptingAdminLogin && !isAdminUser) {
                await supabase.auth.signOut(); 
                throw new Error("Accès refusé. Droits d'administrateur requis.");
            }

            setIsAdmin(isAdminUser);
            setIsAuthenticated(true);
            setShowLoginModal(false);
            setIsAttemptingAdminLogin(false); 

            if (pendingView) {
                setCurrentView(pendingView);
                setPendingView(null);
            } else if (isAdminUser && currentView !== 'courses') {
                setCurrentView('admin');
            }
        }
    } catch (error: any) {
        console.error("Login failed:", error);
        throw error;
    }
  };

  // --- DB BASED CRUD OPERATIONS ---

  // Faculty
  const handleAddFaculty = async (newFacultyName: string, coverUrl?: string) => {
    if (newFacultyName && newFacultyName.trim() !== "") {
        const { error } = await supabase.from('faculties').insert([{ 
            id: newFacultyName.trim(), 
            name: newFacultyName.trim(), 
            cover_url: coverUrl 
        }]);
        if (error) {
            alert("Erreur lors de l'ajout: " + error.message);
        }
    }
  };

  const handleDeleteFaculty = async (facultyToDeleteName: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer "${facultyToDeleteName}" ?`)) {
        await supabase.from('faculties').delete().eq('id', facultyToDeleteName);
    }
  };

  const handleRenameFaculty = async (oldName: string, newName: string, coverUrl?: string) => {
    if (!newName || newName.trim() === "") return;
    
    // 1. Create New
    const { error: insertError } = await supabase.from('faculties').insert([{
        id: newName,
        name: newName,
        cover_url: coverUrl
    }]);

    if (!insertError) {
        // 2. Delete Old (Foreign Keys/Cascades usually handle files, or we would update them here)
        // Ideally we update files here to point to new faculty if not handled by DB cascade
        // For simplicity in client-side migration:
        await supabase.from('faculties').delete().eq('id', oldName);
    } else {
        alert("Erreur: Ce nom existe peut-être déjà.");
    }
  };

  // Grades
  const handleAddGrade = async (newGrade: string, coverUrl?: string) => {
    if (newGrade && newGrade.trim() !== "") {
         await supabase.from('grades').insert([{ 
            id: newGrade.trim(), 
            name: newGrade.trim(), 
            cover_url: coverUrl 
        }]);
    }
  };

  const handleUpdateGrade = async (oldName: string, newName: string, coverUrl?: string) => {
      if (oldName !== newName) {
          const { error } = await supabase.from('grades').insert([{ id: newName, name: newName, cover_url: coverUrl }]);
          if (!error) await supabase.from('grades').delete().eq('id', oldName);
      } else {
          await supabase.from('grades').update({ cover_url: coverUrl }).eq('id', oldName);
      }
  };

  const handleDeleteGrade = async (gradeToDelete: string) => {
    if (window.confirm(`Supprimer le niveau "${gradeToDelete}" ?`)) {
        await supabase.from('grades').delete().eq('id', gradeToDelete);
    }
  };

  // Subject Metadata
  const handleUpdateSubjectMetadata = async (name: string, coverUrl: string) => {
      const { error } = await supabase.from('subject_metadata').upsert({
          id: name,
          name: name,
          cover_url: coverUrl
      });
      if (error) console.error("Subject update failed", error);
  };

  // Sessions
  const handleAddSession = async (newSession: string) => {
      if (newSession && newSession.trim() !== "") {
          await supabase.from('sessions').insert([{ id: newSession.trim(), name: newSession.trim() }]);
      }
  };

  const handleDeleteSession = async (sessionToDelete: string) => {
      if (window.confirm(`Supprimer la session "${sessionToDelete}" ?`)) {
          await supabase.from('sessions').delete().eq('id', sessionToDelete);
      }
  };

  const handleToggleLock = (path: string) => {
    setLockedPaths(prev => {
        if (prev.includes(path)) {
            return prev.filter(p => p !== path);
        } else {
            return [...prev, path];
        }
    });
  };

  const handleSaveTranslation = async (id: string, type: 'metadata' | 'content', data: any) => {
    try {
        const updatePayload = type === 'metadata' 
            ? { translated_metadata: data } 
            : { translated_content: data };
            
        await supabase
            .from('classes')
            .update(updatePayload)
            .eq('id', id);
    } catch (e) {
        console.error("Error saving translation:", e);
    }
  };

  const handleFileSelect = async (
    file: File, 
    manualClass?: { option: string; gradeLevel: string; subject: string; category: string; session: string },
    isPublic: boolean = false
  ) => {
    const tempId = Math.random().toString(36).substr(2, 9);
    const previewUrl = URL.createObjectURL(file);

    const defaultMetadata: ContentMetadata = {
        officialTitle: file.name,
        classification: manualClass || {
            option: "Général",
            gradeLevel: "",
            subject: "",
            category: "Autre",
            session: "Session Ordinaire"
        },
        executiveSummary: "",
        keyTopics: [],
        studyGuide: { type: file.type.startsWith('video') || file.type.startsWith('audio') ? 'Video' : 'Document', points: [] }
    };

    // Optimistic UI Update for the uploader only
    const newFileEntry: ProcessedFile = {
      id: tempId,
      fileName: file.name,
      mimeType: file.type,
      status: 'processing',
      previewUrl,
      metadata: defaultMetadata
    };

    setFiles(prev => [newFileEntry, ...prev]);
    setIsProcessing(true);
    
    let processedMetadata = defaultMetadata;
    let analysisFailed = false;

    try {
      processedMetadata = await analyzeFile(file);
      
      if (manualClass) {
        processedMetadata.classification = {
          ...processedMetadata.classification,
          ...manualClass
        };
      } else {
           processedMetadata.classification.option = processedMetadata.classification.option || "Général";
           processedMetadata.classification.session = processedMetadata.classification.session || "Session Ordinaire"; 
      }

    } catch (error: any) {
      console.error("Processing failed", error);
      analysisFailed = true;
      processedMetadata = defaultMetadata;
    }

    try {
      const metadataToSave = { ...processedMetadata, mimeType: file.type };

      const { error: dbError } = await supabase
        .from('classes')
        .insert([
          {
            title: processedMetadata.officialTitle,
            description: processedMetadata.executiveSummary || (analysisFailed ? "Fichier lourd : Analyse IA ignorée" : 'Pas de description.'),
            option: processedMetadata.classification.option,
            grade_level: processedMetadata.classification.gradeLevel,
            subject: processedMetadata.classification.subject,
            category: processedMetadata.classification.category,
            session: processedMetadata.classification.session,
            is_public: isPublic,
            metadata: metadataToSave 
          }
        ]);

      if (dbError) {
        alert("Erreur sauvegarde DB: " + dbError.message);
      }
      // Note: We don't manually add to 'files' here if DB success. 
      // The Realtime subscription will catch the INSERT and trigger fetchFiles(), 
      // ensuring everyone gets the exact same data from the Source of Truth.

    } catch (dbError: any) {
      console.error("DB persistence error", dbError);
    } finally {
      setIsProcessing(false);
      // Remove temp optimistic file, let Realtime bring in the real one
      setFiles(prev => prev.filter(f => f.id !== tempId));
    }
  };

  const handleLinkSelect = async (
    linkData: { url: string; title: string; summary: string },
    classification: { option: string; gradeLevel: string; subject: string; category: string; session: string },
    isPublic: boolean = false
  ) => {
      const mimeType = 'application/x-link';

      const metadata: ContentMetadata = {
          officialTitle: linkData.title,
          classification,
          executiveSummary: linkData.summary,
          keyTopics: [], 
          studyGuide: { type: 'Link', points: [] },
          linkUrl: linkData.url,
          // @ts-ignore
          mimeType: mimeType 
      };

      const { error: dbError } = await supabase
        .from('classes')
        .insert([
          {
            title: linkData.title,
            description: linkData.summary,
            option: classification.option,
            grade_level: classification.gradeLevel,
            subject: classification.subject,
            category: classification.category,
            session: classification.session,
            is_public: isPublic,
            metadata: metadata 
          }
        ]);

       if (dbError) {
           alert("Erreur: " + dbError.message);
       }
  };

  const handleDeleteFile = async (id: string) => {
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id);

    if (error) {
      alert("Erreur suppression: " + error.message);
    }
  };

  const handleEditFile = async (id: string, updates: { title: string, summary: string }) => {
      const fileIndex = files.findIndex(f => f.id === id);
      if (fileIndex === -1) return;
      
      const currentFile = files[fileIndex];
      const updatedMetadata = {
          ...currentFile.metadata,
          officialTitle: updates.title,
          executiveSummary: updates.summary,
      } as ContentMetadata;

      const { error } = await supabase
        .from('classes')
        .update({
            title: updates.title,
            description: updates.summary,
            metadata: updatedMetadata
        })
        .eq('id', id);

      if (error) {
          alert("Erreur maj.");
      }
  };

  const handleDeleteCategory = (option: string, grade: string, subject: string, category: string) => {
    if (window.confirm("Supprimer tous les fichiers de ce dossier ?")) {
        // Find files to delete
        const toDelete = files.filter(f => 
            f.metadata?.classification.option === option && 
            f.metadata?.classification.gradeLevel === grade && 
            f.metadata?.classification.subject === subject && 
            f.metadata?.classification.category === category
        );
        // Execute deletions (One by one, real-time will handle the list update via debounce)
        toDelete.forEach(f => handleDeleteFile(f.id));
    }
  };

  const handleDeleteSubject = (option: string, grade: string, subject: string) => {
     if (window.confirm("Supprimer la matière et tous ses documents ?")) {
         const toDelete = files.filter(f => 
            f.metadata?.classification.option === option &&
            f.metadata?.classification.gradeLevel === grade && 
            f.metadata?.classification.subject === subject
         );
         toDelete.forEach(f => handleDeleteFile(f.id));
     }
  };

  const handleRenameCategory = async (grade: string, subject: string, oldCat: string, newCat: string) => {
    const toUpdate = files.filter(f => 
        f.metadata?.classification.gradeLevel === grade && 
        f.metadata?.classification.subject === subject &&
        f.metadata?.classification.category === oldCat
    );
    
    // Batch update via Promise.all for speed, though real-time debounce handles the UI
    await Promise.all(toUpdate.map(async (file) => {
        if (!file.metadata) return;
        const newMetadata = {
            ...file.metadata,
            classification: {
                ...file.metadata.classification,
                category: newCat
            }
        };
        return supabase.from('classes').update({ category: newCat, metadata: newMetadata }).eq('id', file.id);
    }));
  };

  const handleRenameSubject = async (option: string, grade: string, oldSubject: string, newSubject: string) => {
      if (oldSubject === newSubject) return;
      
      const toUpdate = files.filter(f => 
        f.metadata?.classification.option === option &&
        f.metadata?.classification.gradeLevel === grade && 
        f.metadata?.classification.subject === oldSubject
      );

      await Promise.all(toUpdate.map(async (file) => {
        if (!file.metadata) return;
        const newMetadata = {
            ...file.metadata,
            classification: {
                ...file.metadata.classification,
                subject: newSubject
            }
        };
        return supabase.from('classes').update({ subject: newSubject, metadata: newMetadata }).eq('id', file.id);
      }));
      
      const oldMeta = subjectsMetadata.find(s => s.name === oldSubject);
      if (oldMeta) {
          const { error } = await supabase.from('subject_metadata').insert({
              id: newSubject,
              name: newSubject,
              cover_url: oldMeta.coverUrl
          });
          if (!error) {
              await supabase.from('subject_metadata').delete().eq('id', oldSubject);
          }
      }
  };

  const handleQuickUpload = (context: { option: string, grade: string, subject: string, category: string }) => {
      setUploadContext(context);
      setAdminTab('upload');
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getUniqueSubjects = () => {
    const subjects = new Set<string>();
    files.forEach(f => {
      if (f.metadata?.classification.subject) {
        subjects.add(f.metadata.classification.subject);
      }
    });
    return Array.from(subjects).sort((a, b) => a.localeCompare(b));
  };

  const renderAdminView = () => {
    return (
        <div className="min-h-[calc(100vh-5rem)] bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
            <div className="bg-slate-900 dark:bg-black text-white py-12 px-4 shadow-lg">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                    <div>
                        <button 
                            onClick={() => handleNavigate('home')} 
                            className="flex items-center gap-2 text-amber-500 hover:text-amber-400 font-bold uppercase text-xs tracking-widest mb-4 transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                            </svg>
                            Retour à l'accueil
                        </button>
                        <h2 className="text-3xl font-serif font-bold">Portail Administration</h2>
                        <p className="text-slate-400 mt-2">Gérez le contenu et structurez les cours de l'université.</p>
                    </div>
                    <div className="flex bg-slate-800 dark:bg-slate-900 p-1 rounded-xl">
                        <button 
                            onClick={() => setAdminTab('dashboard')}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${adminTab === 'dashboard' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Tableau de Bord
                        </button>
                        <button 
                            onClick={() => setAdminTab('upload')}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${adminTab === 'upload' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Dépôt
                        </button>
                        <button 
                            onClick={() => setAdminTab('access')}
                            className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${adminTab === 'access' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Accès (Supabase)
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-grow max-w-7xl mx-auto w-full p-6">
                {adminTab === 'upload' && (
                     <div className="animate-fade-in-up">
                        <UploadArea 
                            onFileSelect={handleFileSelect} 
                            onLinkSelect={handleLinkSelect}
                            isProcessing={isProcessing} 
                            existingSubjects={getUniqueSubjects()} 
                            availableOptions={faculties.map(f => f.name)}
                            availableGrades={grades.map(g => g.name)}
                            availableSessions={sessions}
                            initialSelection={uploadContext}
                        />
                         {files.length > 0 && (
                            <div className="mt-12 space-y-6">
                                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Derniers ajouts</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {files.slice(0, 3).map((file) => (
                                        <ResultCard 
                                            key={file.id} 
                                            item={file} 
                                            onDelete={() => handleDeleteFile(file.id)}
                                            onEdit={(updates) => handleEditFile(file.id, updates)}
                                            onView={(file) => setAdminReadingFile(file)}
                                            isAdmin={true}
                                            onSaveTranslation={(type, data) => handleSaveTranslation(file.id, type, data)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                        <ArticleReaderModal
                             isOpen={!!adminReadingFile}
                             onClose={() => setAdminReadingFile(null)}
                             fileUrl={adminReadingFile?.previewUrl || ""}
                             title={adminReadingFile?.metadata?.officialTitle || adminReadingFile?.fileName || "Document"}
                             category={adminReadingFile?.metadata?.classification.category || "Ressource"}
                             mimeType={adminReadingFile?.mimeType || ""}
                             translatedContent={adminReadingFile?.translatedContent}
                             isAdmin={true}
                             onSaveTranslation={adminReadingFile ? (data) => handleSaveTranslation(adminReadingFile.id, 'content', data) : undefined}
                        />
                    </div>
                )}
                
                {adminTab === 'dashboard' && (
                    <div className="animate-fade-in-up space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4 transition-colors">
                                <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                                </div>
                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Documents</p>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{files.length}</h3>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4 transition-colors">
                                <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" /></svg>
                                </div>
                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Facultés</p>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{faculties.length}</h3>
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center gap-4 transition-colors">
                                <div className="w-12 h-12 rounded-full bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.499 5.516 51.55 51.55 0 01-2.658.813m-15.482 0A50.923 50.923 0 0112 13.489a50.92 50.92 0 0110.499-3.342m-13.353 3.473l.031.062a22.138 22.138 0 005.963 5.96a22.133 22.133 0 005.963-5.96l.031-.061" /></svg>
                                </div>
                                <div>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Matières</p>
                                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{getUniqueSubjects().length}</h3>
                                </div>
                            </div>
                        </div>
                        
                        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
                            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                                <h3 className="font-bold text-slate-700 dark:text-slate-200">Explorateur de Fichiers</h3>
                            </div>
                             <StudentPortal 
                                files={files} 
                                faculties={faculties}
                                gradeLevels={grades}
                                sessions={sessions}
                                subjectsMetadata={subjectsMetadata}
                                onDeleteFile={handleDeleteFile}
                                onEditFile={handleEditFile}
                                onDeleteCategory={handleDeleteCategory}
                                onRenameCategory={handleRenameCategory}
                                isAdmin={isAdmin}
                                onAddFaculty={() => setShowAddFacultyModal(true)}
                                onDeleteFaculty={handleDeleteFaculty}
                                onRenameFaculty={handleRenameFaculty}
                                onAddGrade={() => setShowAddGradeModal(true)}
                                onUpdateGrade={handleUpdateGrade}
                                onDeleteGrade={handleDeleteGrade}
                                onAddSession={() => setShowAddSessionModal(true)}
                                onDeleteSession={handleDeleteSession}
                                onDeleteSubject={handleDeleteSubject}
                                onRenameSubject={handleRenameSubject}
                                onUpdateSubjectMetadata={handleUpdateSubjectMetadata}
                                lockedPaths={lockedPaths}
                                onToggleLock={handleToggleLock}
                                onUpload={handleQuickUpload}
                                onSaveTranslation={handleSaveTranslation}
                            />
                        </div>
                    </div>
                )}

                {adminTab === 'access' && (
                    <div className="animate-fade-in-up">
                        <AccessControl />
                    </div>
                )}
            </div>
        </div>
    );
  };

  const renderContent = () => {
      switch (currentView) {
          case 'home':
              return <Home onNavigate={handleNavigate} onAdminAccess={handleAdminAccess} />;
          
          case 'courses':
              return (
                <StudentPortal 
                  files={files} 
                  faculties={faculties}
                  gradeLevels={grades}
                  sessions={sessions}
                  subjectsMetadata={subjectsMetadata}
                  onDeleteFile={handleDeleteFile}
                  onEditFile={isAdmin ? handleEditFile : undefined}
                  onDeleteCategory={handleDeleteCategory}
                  onRenameCategory={handleRenameCategory}
                  isAdmin={isAdmin}
                  onAddFaculty={() => setShowAddFacultyModal(true)}
                  onDeleteFaculty={handleDeleteFaculty}
                  onRenameFaculty={handleRenameFaculty}
                  onAddGrade={() => setShowAddGradeModal(true)}
                  onUpdateGrade={handleUpdateGrade}
                  onDeleteGrade={handleDeleteGrade}
                  onAddSession={() => setShowAddSessionModal(true)}
                  onDeleteSession={handleDeleteSession}
                  onDeleteSubject={handleDeleteSubject}
                  onRenameSubject={handleRenameSubject}
                  onUpdateSubjectMetadata={handleUpdateSubjectMetadata}
                  lockedPaths={lockedPaths}
                  onToggleLock={handleToggleLock}
                  onSaveTranslation={handleSaveTranslation}
                />
              );

          case 'admin':
              return renderAdminView();

          default:
              return null;
      }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans relative transition-colors duration-300">
      {/* UPDATE NOTIFICATION TOAST */}
      <div 
        className={`fixed top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-slate-900/90 dark:bg-amber-600/90 backdrop-blur-md rounded-full text-white shadow-2xl flex items-center gap-3 transition-all duration-500 border border-white/10 ${showUpdateToast ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10 pointer-events-none'}`}
      >
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
          <span className="text-sm font-bold tracking-wide">Mise à jour en temps réel...</span>
      </div>

      {currentView !== 'admin' && (
        <Header 
            currentView={currentView} 
            onNavigate={handleNavigate} 
            isAdmin={isAdmin} 
            isAuthenticated={isAuthenticated}
            onRegister={() => setShowRegisterModal(true)}
            onLogin={() => setShowLoginModal(true)}
            onLogout={handleLogout}
            onAdminAccess={handleAdminAccess}
            darkMode={darkMode}
            toggleTheme={toggleTheme}
        />
      )}
      
      <main className="flex-grow flex flex-col">
        {renderContent()}
      </main>

      {currentView !== 'home' && (
        <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8 mt-auto mb-16 md:mb-0 transition-colors">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-slate-400 dark:text-slate-500 text-sm mb-4">
                        © {new Date().getFullYear()} ExceClass. Plateforme Éducative Universitaire.
                    </p>
                </div>
        </footer>
      )}

      <MobileBottomNav 
        currentView={currentView} 
        onNavigate={handleNavigate} 
        onMenuClick={() => setShowMobileMenu(true)} 
      />

      <MobileMenu
        isOpen={showMobileMenu}
        onClose={() => setShowMobileMenu(false)}
        onNavigate={(view) => {
            handleNavigate(view);
            setShowMobileMenu(false);
        }}
        onAdminClick={() => {
            setShowMobileMenu(false);
            handleAdminAccess();
        }}
        onLoginClick={() => {
            setShowMobileMenu(false);
            setShowLoginModal(true);
        }}
        onRegisterClick={() => {
            setShowMobileMenu(false);
            setShowRegisterModal(true);
        }}
        onLogoutClick={handleLogout}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        darkMode={darkMode}
        toggleTheme={toggleTheme}
      />

      <AdminLoginModal 
        isOpen={showLoginModal}
        onClose={() => {
            setShowLoginModal(false);
            setIsAttemptingAdminLogin(false);
        }}
        onLogin={handleLogin}
      />

      <UserRegistrationModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSwitchToLogin={() => {
            setShowRegisterModal(false);
            setShowLoginModal(true);
        }}
      />

      <AuthPromptModal
        isOpen={showAuthPrompt}
        onClose={() => setShowAuthPrompt(false)}
        onLogin={() => {
            setShowAuthPrompt(false);
            setShowLoginModal(true);
        }}
        onRegister={() => {
            setShowAuthPrompt(false);
            setShowRegisterModal(true);
        }}
      />

      <AddFacultyModal
        isOpen={showAddFacultyModal}
        onClose={() => setShowAddFacultyModal(false)}
        onAdd={handleAddFaculty}
        title="Nouvelle Faculté"
        subtitle="Ajoutez un nouveau département ou une option d'étude."
        placeholder="Nom de la faculté (ex: Médecine)"
      />

      <AddFacultyModal
        isOpen={showAddGradeModal}
        onClose={() => setShowAddGradeModal(false)}
        onAdd={(name, coverUrl) => handleAddGrade(name, coverUrl)}
        title="Nouveau Niveau"
        subtitle="Ajoutez une année ou un niveau académique."
        placeholder="Nom du niveau (ex: 7ème année)"
      />

      <AddFacultyModal
        isOpen={showAddSessionModal}
        onClose={() => setShowAddSessionModal(false)}
        onAdd={(name) => handleAddSession(name)}
        title="Nouvelle Session"
        subtitle="Ajoutez une session d'examen ou de contrôle."
        placeholder="Nom de la session (ex: Session Extraordinaire)"
      />
    </div>
  );
};

export default App;