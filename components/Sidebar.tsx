
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User, UserRole } from '../types';
import { supabase } from '../supabaseClient';
import { 
    IconUser, IconGroup, IconBook, IconCalendar, 
    IconChat, IconMentorship, IconBell, IconSchedule, 
    IconShield, IconHome, IconTrending, IconTrophy, IconChart, IconAcademic, IconSearch
} from './Icons';

interface SidebarProps {
  currentUser: User | null;
  unreadCount: number;
  handleLogout: () => void;
}

const SidebarLink = ({ to, icon: Icon, label, badge }: { to: string; icon: any; label: string, badge?: number }) => {
    const location = useLocation();
    const isActive = location.pathname === to || location.pathname.startsWith(to + '/');
    
    return (
        <Link 
            to={to} 
            className={`flex items-center justify-between px-4 py-3 rounded-lg transition-all font-medium mb-1 ${
                isActive 
                ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100' 
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
        >
            <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} /> 
                {label}
            </div>
            {badge !== undefined && badge > 0 && (
                <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                    {badge}
                </span>
            )}
        </Link>
    );
};

export const Sidebar: React.FC<SidebarProps> = ({ currentUser, unreadCount, handleLogout }) => {
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isCoordinator = currentUser?.role === UserRole.COORDINATOR || isAdmin;
  const [connectionStatus, setConnectionStatus] = useState<'CONNECTED' | 'DISCONNECTED' | 'CONNECTING'>('CONNECTING');

  useEffect(() => {
      // Simple check to see if we can reach Supabase
      const checkConnection = async () => {
          const start = Date.now();
          const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true }).limit(1);
          if (!error) {
              setConnectionStatus('CONNECTED');
          } else {
              setConnectionStatus('DISCONNECTED');
          }
      };

      checkConnection();
      const interval = setInterval(checkConnection, 30000); // Check every 30s

      // Realtime subscription status
      const channel = supabase.channel('system_health');
      channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') setConnectionStatus('CONNECTED');
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setConnectionStatus('DISCONNECTED');
      });

      return () => {
          clearInterval(interval);
          supabase.removeChannel(channel);
      };
  }, []);

  const handleHardReset = () => {
      if (window.confirm("¿Estás seguro? Esto borrará el caché local y recargará la aplicación.")) {
          localStorage.clear();
          sessionStorage.clear();
          if ('caches' in window) {
              caches.keys().then((names) => {
                  names.forEach((name) => {
                      caches.delete(name);
                  });
              });
          }
          window.location.reload();
      }
  };

  return (
    <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 fixed h-full z-10">
      <div className="p-6 border-b border-gray-100">
        <h1 className="text-2xl font-bold text-blue-600 tracking-tight">IOE-Colab</h1>
        <div className="flex flex-col gap-1 mt-1">
            <p className="text-orange-600 text-xs font-bold">Portal Docente</p>
            {/* INDICADOR DE VERSIÓN */}
            <div className="flex items-center gap-2 mt-1">
                <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-full font-bold border border-slate-200">
                    v12.2 Health
                </span>
            </div>
        </div>
      </div>
      
      <nav className="flex-1 p-4 overflow-y-auto space-y-6">
        <div>
            <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Principal</p>
            <SidebarLink to="/dashboard" icon={IconHome} label="Inicio" />
            <SidebarLink to="/search" icon={IconSearch} label="Buscador" />
            <SidebarLink to="/feed" icon={IconTrending} label="Comunidad" />
            <SidebarLink to="/analytics" icon={IconChart} label="Tendencias" />
            <SidebarLink to="/ranking" icon={IconTrophy} label="Rankings" />
            <SidebarLink to="/notifications" icon={IconBell} label="Notificaciones" badge={unreadCount} />
            <SidebarLink to="/profile" icon={IconUser} label="Mi Horario / Perfil" />
        </div>

        <div>
            <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Colaboración</p>
            <SidebarLink to="/training" icon={IconAcademic} label="Micro-Cursos" />
            <SidebarLink to="/groups" icon={IconGroup} label="Grupos de Trabajo" />
            <SidebarLink to="/resources" icon={IconBook} label="Biblioteca" />
            <SidebarLink to="/calendar" icon={IconCalendar} label="Eventos" />
            <SidebarLink to="/chat" icon={IconChat} label="Mensajería" />
            <SidebarLink to="/mentoring" icon={IconMentorship} label="Mentoría" />
        </div>
        
        {isCoordinator && (
            <div>
                <p className="px-4 text-xs font-bold text-gray-400 uppercase mb-2">Gestión</p>
                <SidebarLink to="/availability" icon={IconSchedule} label="Planificador de Cursos" />
                {isAdmin && <SidebarLink to="/admin" icon={IconShield} label="Admin Usuarios" />}
            </div>
        )}
      </nav>

      <div className="p-4 border-t border-gray-100 bg-gray-50/50">
        
        {/* Connection Status Indicator */}
        <div className="mb-3 flex items-center justify-between px-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase">Estado Sistema</span>
            <div className="flex items-center gap-1.5" title={connectionStatus === 'CONNECTED' ? 'Conectado a Supabase' : 'Desconectado'}>
                <span className={`w-2 h-2 rounded-full ${
                    connectionStatus === 'CONNECTED' ? 'bg-green-500 animate-pulse' : 
                    connectionStatus === 'CONNECTING' ? 'bg-yellow-500' : 'bg-red-500'
                }`}></span>
                <span className={`text-[10px] font-bold ${
                    connectionStatus === 'CONNECTED' ? 'text-green-600' : 
                    connectionStatus === 'CONNECTING' ? 'text-yellow-600' : 'text-red-600'
                }`}>
                    {connectionStatus === 'CONNECTED' ? 'Online' : connectionStatus === 'CONNECTING' ? '...' : 'Offline'}
                </span>
            </div>
        </div>

        <div className="px-3 py-2 mb-2 flex items-center gap-3 rounded-lg">
            {currentUser?.avatarUrl ? (
            <img src={currentUser.avatarUrl} className="w-9 h-9 rounded-full border border-gray-200 object-cover" alt="Profile"/>
            ) : (
            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                {currentUser?.name.charAt(0)}
            </div>
            )}
            <div className="overflow-hidden">
                <p className="text-sm font-bold truncate text-gray-800">{currentUser?.name}</p>
                <p className="text-xs text-gray-500 truncate uppercase">{currentUser?.role}</p>
            </div>
        </div>
        <div className="flex gap-2">
            <button 
            onClick={handleLogout}
            className="flex-1 text-center px-2 py-2 text-xs font-bold text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors uppercase tracking-wider border border-transparent hover:border-red-100"
            >
            Salir
            </button>
            <button 
                onClick={handleHardReset}
                className="flex-1 text-center px-2 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors uppercase tracking-wider border border-gray-200"
                title="Hard Reset"
            >
                Reset
            </button>
        </div>
      </div>
    </aside>
  );
};
