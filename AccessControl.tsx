
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../services/supabaseClient';
import { CATEGORIES } from '../types';

const AccessControl: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  
  // Data State
  const [users, setUsers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  
  // Form State
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Auth State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const checkAuthAndFetch = async () => {
      setLoading(true);
      setStatusMessage({ type: '', text: '' });
      try {
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            setIsAuthenticated(false);
            setLoading(false);
            return;
        }

        // 1. Verify Admin Status
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('is_admin')
            .eq('id', user.id)
            .single();
        
        if (profileError || !profile?.is_admin) {
            setIsAuthenticated(true); // User is logged in
            setIsAdmin(false);        // But is not admin
            setLoading(false);
            return;
        }

        setIsAuthenticated(true);
        setIsAdmin(true);

        // 2. Fetch Users (Registered students, sorted by email)
        const { data: usersData, error: usersError } = await supabase
          .from('profiles')
          .select('id, email')
          .eq('is_admin', false)
          .order('email', { ascending: true });

        if (usersError) throw usersError;

        // 3. Fetch Classes (Sorted by title) - Now including category and option
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('id, title, category, option')
          .order('title', { ascending: true });

        if (classesError) throw classesError;

        setUsers(usersData || []);
        setClasses(classesData || []);

      } catch (error: any) {
        console.error('Error loading dashboard:', error);
        setStatusMessage({ type: 'error', text: error.message || 'Erreur de chargement.' });
      } finally {
        setLoading(false);
      }
  };

  useEffect(() => {
    checkAuthAndFetch();
  }, []);

  // Filter classes logic
  const filteredClasses = useMemo(() => {
      return classes.filter(cls => {
          const matchesCategory = categoryFilter ? cls.category === categoryFilter : true;
          const matchesSearch = searchQuery 
            ? (cls.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
               cls.option?.toLowerCase().includes(searchQuery.toLowerCase()))
            : true;
          return matchesCategory && matchesSearch;
      });
  }, [classes, categoryFilter, searchQuery]);

  const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      try {
          const { error } = await supabase.auth.signInWithPassword({
              email,
              password
          });
          if (error) throw error;
          await checkAuthAndFetch();
      } catch (error: any) {
          setStatusMessage({ type: 'error', text: error.message });
          setLoading(false);
      }
  };

  /**
   * Function to grant a user access to a specific class.
   * Inserts a record into the 'user_class_access' table.
   */
  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage({ type: '', text: '' });

    if (!selectedUser || !selectedClass) {
      setStatusMessage({ type: 'error', text: 'Veuillez sélectionner un utilisateur et un cours.' });
      return;
    }

    setIsSubmitting(true);

    try {
      // Insert new access row
      const { error } = await supabase
        .from('user_class_access')
        .insert([
          { user_id: selectedUser, class_id: selectedClass }
        ]);

      if (error) {
        // Postgres error 23505 is a unique_violation
        if (error.code === '23505') {
          throw new Error('Cet utilisateur a déjà accès à ce cours.');
        }
        throw error;
      }

      setStatusMessage({ type: 'success', text: 'Accès accordé avec succès !' });
      
    } catch (error: any) {
      console.error('Grant Access Error:', error);
      setStatusMessage({ type: 'error', text: error.message || "Échec de l'attribution." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
      return (
          <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
      );
  }

  // Not Logged In
  if (!isAuthenticated) {
      return (
          <div className="max-w-md mx-auto mt-10 bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
              <div className="text-center mb-6">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">Connexion Administrateur</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Connectez-vous avec votre compte Supabase.</p>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                  <input 
                    type="email" 
                    placeholder="Email" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                  <input 
                    type="password" 
                    placeholder="Mot de passe" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                  <button type="submit" className="w-full bg-amber-600 text-white py-2 rounded-lg font-bold hover:bg-amber-700 transition-colors">
                      Se connecter
                  </button>
              </form>
              {statusMessage.text && (
                  <div className={`mt-4 p-3 rounded-lg text-sm ${statusMessage.type === 'error' ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : 'bg-green-50 text-green-600'}`}>
                      {statusMessage.text}
                  </div>
              )}
          </div>
      );
  }

  // Logged in but NOT Admin
  if (!isAdmin) {
      return (
          <div className="max-w-lg mx-auto mt-12 bg-red-50 dark:bg-red-900/20 p-8 rounded-2xl border border-red-100 dark:border-red-900 text-center">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008H12v-.008z" />
                  </svg>
              </div>
              <h3 className="text-xl font-bold text-red-900 dark:text-red-300 mb-2">Accès Refusé</h3>
              <p className="text-red-700 dark:text-red-400">Votre compte n'a pas les privilèges d'administrateur requis pour voir cette page.</p>
              <button 
                onClick={() => supabase.auth.signOut().then(() => { setIsAuthenticated(false); setIsAdmin(false); })}
                className="mt-6 px-6 py-2 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 font-bold rounded-lg hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors"
              >
                  Se déconnecter
              </button>
          </div>
      );
  }

  return (
    <div className="max-w-4xl mx-auto mt-8">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-serif font-bold text-slate-900 dark:text-white">Gestion des Accès</h2>
            <button 
                onClick={() => supabase.auth.signOut().then(() => { setIsAuthenticated(false); setIsAdmin(false); })}
                className="text-sm text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-500 underline"
            >
                Déconnexion
            </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden">
             <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                <h3 className="font-bold text-slate-800 dark:text-white text-lg">Attribution des Cours</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Sélectionnez un étudiant et une ressource pour accorder l'accès.</p>
            </div>
            
            <div className="p-8">
                 <form onSubmit={handleGrantAccess} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Étudiant</label>
                            <select
                                value={selectedUser}
                                onChange={(e) => setSelectedUser(e.target.value)}
                                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-slate-200 transition-colors"
                            >
                                <option value="">-- Sélectionner un étudiant --</option>
                                {users.map((user) => (
                                    <option key={user.id} value={user.id}>
                                        {user.email}
                                    </option>
                                ))}
                            </select>
                            <p className="text-xs text-slate-400 mt-2 flex justify-between">
                                <span>{users.length} étudiants inscrits.</span>
                            </p>
                        </div>

                        <div className="space-y-3">
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Cours / Document</label>
                            
                            {/* Filter Controls for Course Selection */}
                            <div className="flex gap-2">
                                <select 
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    className="w-1/2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:border-amber-500"
                                >
                                    <option value="">Toutes catégories</option>
                                    {CATEGORIES.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                                <input 
                                    type="text" 
                                    placeholder="Rechercher un titre..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-1/2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 focus:outline-none focus:border-amber-500"
                                />
                            </div>

                             <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-slate-200 transition-colors"
                            >
                                <option value="">
                                    {filteredClasses.length === 0 ? "-- Aucun cours trouvé --" : "-- Sélectionner un cours --"}
                                </option>
                                {filteredClasses.map((cls) => (
                                    <option key={cls.id} value={cls.id}>
                                        {cls.title} ({cls.category} - {cls.option})
                                    </option>
                                ))}
                            </select>
                            <p className="text-xs text-slate-400 flex justify-end">
                                <span>{filteredClasses.length} résultats sur {classes.length}</span>
                            </p>
                        </div>
                    </div>

                    {statusMessage.text && (
                        <div className={`p-4 rounded-xl flex items-center gap-3 ${statusMessage.type === 'error' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400' : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'}`}>
                            {statusMessage.type === 'error' ? (
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-1.72 6.97a.75.75 0 10-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 101.06 1.06L12 13.06l1.72 1.72a.75.75 0 101.06-1.06L13.06 12l1.72-1.72a.75.75 0 10-1.06-1.06L12 10.94l-1.72-1.72z" clipRule="evenodd" /></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" /></svg>
                            )}
                            <span className="font-medium">{statusMessage.text}</span>
                        </div>
                    )}

                    <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-slate-900 dark:bg-amber-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-amber-600 dark:hover:bg-amber-500 transition-all shadow-lg shadow-slate-900/10 dark:shadow-amber-900/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Traitement...
                                </>
                            ) : (
                                "Accorder l'accès"
                            )}
                        </button>
                    </div>
                 </form>
            </div>
        </div>
        
        <div className="grid grid-cols-2 gap-6 mt-6">
             <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                 <div>
                     <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">Total Étudiants</p>
                     <p className="text-2xl font-serif font-bold text-slate-900 dark:text-white mt-1">{users.length}</p>
                 </div>
                 <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                 </div>
             </div>
             <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                 <div>
                     <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">Total Ressources</p>
                     <p className="text-2xl font-serif font-bold text-slate-900 dark:text-white mt-1">{classes.length}</p>
                 </div>
                 <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                    </svg>
                 </div>
             </div>
        </div>
    </div>
  );
};

export default AccessControl;
