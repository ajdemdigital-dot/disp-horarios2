
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { Login } from './views/Login';
import { Profile } from './views/Profile';
import { Availability } from './views/Availability';
import { AdminPanel } from './views/AdminPanel';
import { Feed } from './views/Feed';
import { Dashboard } from './views/Dashboard';
import { Groups } from './views/Groups';
import { GroupDetail } from './views/GroupDetail';
import { Resources } from './views/Resources';
import { Calendar } from './views/Calendar';
import { Chat } from './views/Chat';
import { Mentoring } from './views/Mentoring';
import { Notifications } from './views/Notifications';
import { Ranking } from './views/Ranking';
import { Analytics } from './views/Analytics';
import { Training } from './views/Training';
import { TrainingDetail } from './views/TrainingDetail';
import { Search } from './views/Search';
import { Whiteboard } from './views/Whiteboard'; 
import { IconMenu, IconBell } from './components/Icons';
import { Sidebar } from './components/Sidebar';
import { User, UserRole } from './types';
import { supabase } from './supabaseClient';
import { CreatePostModal } from './components/CreatePostModal';
import { Toast, ToastProps } from './components/Toast';

const AppContent: React.FC<{
    currentUser: User | null;
    handleLogout: () => void;
    fetchUserProfile: (id: string) => void;
    isProfileLoading: boolean;
}> = ({ currentUser, handleLogout, fetchUserProfile, isProfileLoading }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    
    // Toast State
    const [toast, setToast] = useState<Omit<ToastProps, 'onClose'> | null>(null);
    
    const [createModalGroup, setCreateModalGroup] = useState<string | undefined>(undefined);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const isAdmin = currentUser?.role === UserRole.ADMIN;
    const location = useLocation();
    const isWhiteboard = location.pathname.includes('/whiteboard');

    const showToast = (message: string, type: 'INFO'|'SUCCESS'|'ERROR' = 'INFO') => {
        setToast({ message, type });
    };

    useEffect(() => {
        if (!currentUser) return;
        const fetchUnread = async () => {
            const { count } = await supabase
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', currentUser.id)
                .eq('read', false);
            setUnreadCount(count || 0);
        };
        fetchUnread();
        
        // Suscripción a Notificaciones para Toast y Contador
        const channel = supabase
            .channel('notif-realtime')
            .on('postgres_changes', { 
                event: 'INSERT', 
                schema: 'public', 
                table: 'notifications', 
                filter: `user_id=eq.${currentUser.id}` 
            }, (payload: any) => {
                setUnreadCount(prev => prev + 1);
                // Mostrar Toast con el mensaje
                showToast(payload.new.message, 'INFO');
            })
            .subscribe();
            
        return () => { supabase.removeChannel(channel); };
    }, [currentUser]);

    const handleCreatePostInGroup = (groupId: string) => {
        setCreateModalGroup(groupId);
        setIsCreateModalOpen(true);
    };

    const handleSavePost = async (postData: any) => {
        const { error } = await supabase.from('posts').insert([postData]);
        if (error) {
            alert(error.message);
        } else {
            setIsCreateModalOpen(false);
            showToast('Publicación creada con éxito', 'SUCCESS');
        }
    };

    if (isProfileLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500 text-sm font-bold">Cargando tu perfil...</p>
                </div>
            </div>
        );
    }

    return (
      <div className="flex min-h-screen bg-slate-50 font-sans text-slate-900">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        
        {!isWhiteboard && (
            <Sidebar 
                currentUser={currentUser} 
                unreadCount={unreadCount} 
                handleLogout={handleLogout} 
            />
        )}

        {!isWhiteboard && (
            <div className="md:hidden fixed top-0 w-full bg-white border-b border-gray-200 z-20 px-4 py-3 flex justify-between items-center shadow-sm">
            <div className="flex flex-col">
                <span className="font-bold text-blue-600 text-xl">IOE-Colab</span>
            </div>
            <div className="flex items-center gap-4">
                <Link to="/notifications" className="relative text-gray-600">
                    <IconBell className="w-6 h-6" />
                    {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>}
                </Link>
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-gray-600">
                    <IconMenu className="w-6 h-6" />
                </button>
            </div>
            </div>
        )}

        {isMobileMenuOpen && !isWhiteboard && (
          <div className="fixed inset-0 bg-gray-800 bg-opacity-50 z-30 md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
            <div className="absolute right-0 top-0 h-full w-64 bg-white p-4 shadow-xl flex flex-col overflow-y-auto" onClick={e => e.stopPropagation()}>
               <nav className="space-y-2 mt-12 flex-1">
                <Link to="/dashboard" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Inicio</Link>
                <Link to="/search" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Buscador</Link>
                <Link to="/feed" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Comunidad</Link>
                <Link to="/training" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Cursos</Link>
                <Link to="/profile" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Mi Horario</Link>
                <div className="border-t my-2"></div>
                <Link to="/groups" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Grupos</Link>
                <Link to="/resources" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Recursos</Link>
                <Link to="/chat" className="block px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded" onClick={() => setIsMobileMenuOpen(false)}>Chat</Link>
               </nav>
               <button onClick={handleLogout} className="block w-full text-left px-4 py-2 text-red-600 font-medium hover:bg-red-50 rounded mb-4">Salir</button>
            </div>
          </div>
        )}

        <main className={`flex-1 ${isWhiteboard ? '' : 'md:ml-64 pt-16 md:pt-0 p-6'} overflow-y-auto`}>
           <div className={isWhiteboard ? "w-full h-full" : "max-w-6xl mx-auto"}>
                <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    
                    <Route 
                        path="/dashboard" 
                        element={currentUser ? <Dashboard currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/search" 
                        element={currentUser ? <Search currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/feed" 
                        element={currentUser ? <Feed currentUser={currentUser} /> : <Navigate to="/" />} 
                    />
                    
                    <Route 
                        path="/analytics" 
                        element={currentUser ? <Analytics currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/ranking" 
                        element={currentUser ? <Ranking currentUser={currentUser} /> : <Navigate to="/" />} 
                    />
                    
                    <Route 
                        path="/profile" 
                        element={currentUser ? <Profile currentUser={currentUser} onProfileUpdate={() => currentUser && fetchUserProfile(currentUser.id)} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/groups" 
                        element={currentUser ? <Groups currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/groups/:groupId" 
                        element={currentUser ? <GroupDetail currentUser={currentUser} onOpenCreatePost={handleCreatePostInGroup} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/groups/:groupId/whiteboard" 
                        element={currentUser ? <Whiteboard currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/resources" 
                        element={currentUser ? <Resources currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/calendar" 
                        element={currentUser ? <Calendar currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/chat" 
                        element={currentUser ? <Chat currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                     <Route 
                        path="/mentoring" 
                        element={currentUser ? <Mentoring currentUser={currentUser} /> : <Navigate to="/" />} 
                    />
                    
                    <Route 
                        path="/training" 
                        element={currentUser ? <Training currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/training/:moduleId" 
                        element={currentUser ? <TrainingDetail currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/notifications" 
                        element={currentUser ? <Notifications currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/availability" 
                        element={currentUser ? <Availability currentUser={currentUser} /> : <Navigate to="/" />} 
                    />

                    <Route 
                        path="/admin" 
                        element={isAdmin ? <AdminPanel currentUser={currentUser} /> : <Navigate to="/" />} 
                    />
                    <Route path="*" element={<Navigate to="/" />} />
                </Routes>
           </div>
           
           {currentUser && (
               <CreatePostModal 
                    isOpen={isCreateModalOpen}
                    onClose={() => setIsCreateModalOpen(false)}
                    onSave={handleSavePost}
                    currentUser={currentUser}
                    groupId={createModalGroup}
               />
           )}
        </main>
    </div>
    );
}

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
          fetchUserProfile(session.user.id);
      } else {
          setAuthLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
          fetchUserProfile(session.user.id);
      } else {
          setCurrentUser(null);
          setAuthLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
      setProfileLoading(true);
      try {
        let profile = null;
        for(let i=0; i<3; i++) {
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();
            
            if (data) {
                profile = data;
                break;
            }
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        if (profile) {
            setCurrentUser({
                id: profile.id,
                name: profile.full_name || 'Usuario',
                email: session?.user?.email || '',
                role: profile.role || UserRole.TEACHER,
                avatarUrl: profile.avatar_url,
                specialization: profile.specialization || [],
                points: profile.points || 0,
                bio: profile.bio,
                website: profile.website,
                isMentor: profile.is_mentor,
                contactVisibility: profile.contact_visibility,
                imageProvider: profile.image_provider,
                localImageEndpoint: profile.local_image_endpoint
            });
        }
      } catch (error) {
          console.error("Error cargando perfil", error);
      } finally {
          setAuthLoading(false);
          setProfileLoading(false);
      }
  };

  const handleLogout = async () => {
      await supabase.auth.signOut();
      setSession(null);
      setCurrentUser(null);
  };

  if (authLoading) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-slate-50">
              <div className="text-center">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-500 font-bold">Verificando credenciales...</p>
              </div>
          </div>
      );
  }

  if (!session) {
    return <Login onLogin={() => {}} />; 
  }

  return (
    <Router>
        <AppContent 
            currentUser={currentUser}
            handleLogout={handleLogout}
            fetchUserProfile={fetchUserProfile}
            isProfileLoading={profileLoading}
        />
    </Router>
  );
};

export default App;
