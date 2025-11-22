
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { User, Post, CalendarEvent } from '../types';
import { IconTrophy, IconCalendar, IconBell, IconBulb, IconArrowUp, IconClock, IconTrending, IconSchedule } from '../components/Icons';

interface DashboardProps {
  currentUser: User;
}

export const Dashboard: React.FC<DashboardProps> = ({ currentUser }) => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    unreadNotifs: 0,
    upcomingEvents: 0,
    level: 'Novato'
  });
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [nextEvent, setNextEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      // 1. Notifications Count
      const { count: notifCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', currentUser.id)
        .eq('read', false);

      // 2. Upcoming Events (Next 7 days)
      const today = new Date().toISOString();
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      
      const { data: eventsData } = await supabase
        .from('events')
        .select('*')
        .gte('event_date', today)
        .lte('event_date', nextWeek.toISOString())
        .order('event_date', { ascending: true })
        .limit(5);
      
      const eventsCount = eventsData?.length || 0;
      const nextEv = eventsData && eventsData.length > 0 ? eventsData[0] : null;

      // 3. Recent Posts (Feed Preview)
      const { data: postsData } = await supabase
        .from('posts')
        .select(`*, author:profiles(full_name)`)
        .order('created_at', { ascending: false })
        .limit(3);

      const mappedPosts = postsData?.map((p: any) => ({
        id: p.id,
        authorId: p.author_id,
        authorName: p.author?.full_name || 'Desconocido',
        type: p.type,
        title: p.title,
        content: p.content,
        votes: p.votes_count,
        createdAt: p.created_at,
        tags: p.tags
      })) || [];

      // 4. Calculate Level
      let level = 'Novato';
      if (currentUser.points > 100) level = 'Colaborador';
      if (currentUser.points > 500) level = 'Experto';
      if (currentUser.points > 1000) level = 'Maestro';

      setStats({
        unreadNotifs: notifCount || 0,
        upcomingEvents: eventsCount,
        level
      });
      setRecentPosts(mappedPosts);
      
      if (nextEv) {
        setNextEvent({
            id: nextEv.id,
            title: nextEv.title,
            eventDate: nextEv.event_date,
            type: nextEv.type,
            creatorId: nextEv.creator_id,
            creatorName: '', // Not needed for summary
            createdAt: nextEv.created_at
        });
      }

      setLoading(false);
    };

    fetchData();
  }, [currentUser]);

  if (loading) return <div className="p-10 text-center text-gray-500">Cargando tu panel...</div>;

  return (
    <div className="max-w-6xl mx-auto">
      
      {/* Welcome Banner */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Hola, {currentUser.name.split(' ')[0]} 👋</h1>
          <p className="text-gray-500">Aquí tienes un resumen de tu actividad en IOE-Colab hoy.</p>
        </div>
        <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
                <p className="text-xs font-bold text-gray-400 uppercase">Tu Nivel</p>
                <p className="text-blue-600 font-bold">{stats.level}</p>
            </div>
            <div className="bg-yellow-50 text-yellow-700 px-4 py-2 rounded-lg font-bold flex items-center gap-2 border border-yellow-100">
                <IconTrophy className="w-5 h-5" />
                {currentUser.points} pts
            </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Link to="/notifications" className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex items-center gap-4 group">
            <div className={`p-3 rounded-full ${stats.unreadNotifs > 0 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
                <IconBell className="w-6 h-6" />
            </div>
            <div>
                <p className="text-2xl font-bold text-gray-800">{stats.unreadNotifs}</p>
                <p className="text-sm text-gray-500 group-hover:text-blue-600 transition-colors">Notificaciones nuevas</p>
            </div>
        </Link>

        <Link to="/calendar" className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex items-center gap-4 group">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                <IconCalendar className="w-6 h-6" />
            </div>
            <div>
                <p className="text-2xl font-bold text-gray-800">{stats.upcomingEvents}</p>
                <p className="text-sm text-gray-500 group-hover:text-blue-600 transition-colors">Eventos esta semana</p>
            </div>
        </Link>

        <Link to="/availability" className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex items-center gap-4 group">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                <IconSchedule className="w-6 h-6" />
            </div>
            <div>
                <p className="text-sm font-bold text-gray-800 uppercase">Mi Agenda</p>
                <p className="text-xs text-gray-500 group-hover:text-purple-600 transition-colors">Gestionar disponibilidad</p>
            </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Feed Preview (Left 2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <IconTrending className="w-5 h-5 text-blue-600" /> Últimas Publicaciones
                </h2>
                <Link to="/feed" className="text-sm text-blue-600 font-bold hover:underline">Ver todo</Link>
            </div>

            {recentPosts.map(post => (
                <div key={post.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-bold px-2 py-1 bg-gray-100 text-gray-600 rounded uppercase">{post.type}</span>
                        <span className="text-xs text-gray-400">{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h3 className="font-bold text-lg text-gray-800 mb-2">{post.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">{post.content}</p>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 text-xs">Por <strong>{post.authorName}</strong></span>
                        <div className="flex items-center gap-1 text-orange-600 font-bold">
                            <IconArrowUp className="w-4 h-4" /> {post.votes}
                        </div>
                    </div>
                </div>
            ))}

            <Link to="/feed" className="block w-full py-3 text-center bg-gray-50 text-gray-600 font-bold rounded-xl hover:bg-gray-100 transition-colors text-sm">
                Explorar más contenido en la Comunidad
            </Link>
        </div>

        {/* Sidebar (Right Col) */}
        <div className="space-y-6">
            
            {/* Next Event Card */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 opacity-10 transform translate-x-4 -translate-y-4">
                    <IconCalendar className="w-32 h-32" />
                </div>
                <h3 className="font-bold text-blue-100 uppercase text-xs tracking-wider mb-4">Próximo Evento</h3>
                {nextEvent ? (
                    <>
                        <div className="text-3xl font-bold mb-1">{new Date(nextEvent.eventDate).getDate()}</div>
                        <div className="text-xl mb-4 opacity-90">{new Date(nextEvent.eventDate).toLocaleString('es-ES', { month: 'long' })}</div>
                        <h4 className="font-bold text-lg mb-1 line-clamp-1">{nextEvent.title}</h4>
                        <div className="flex items-center gap-2 text-sm text-blue-200">
                            <IconClock className="w-4 h-4" />
                            {new Date(nextEvent.eventDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                    </>
                ) : (
                    <div className="py-4">
                        <p className="opacity-80">No hay eventos próximos.</p>
                        <Link to="/calendar" className="inline-block mt-4 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm font-bold transition-colors">
                            Ver Calendario
                        </Link>
                    </div>
                )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h3 className="font-bold text-gray-800 mb-4">Accesos Rápidos</h3>
                <div className="space-y-3">
                    <Link to="/feed" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group">
                        <div className="bg-green-100 p-2 rounded-lg text-green-600 group-hover:bg-green-200 transition-colors">
                            <IconBulb className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Publicar Idea</span>
                    </Link>
                    <Link to="/groups" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group">
                         <div className="bg-orange-100 p-2 rounded-lg text-orange-600 group-hover:bg-orange-200 transition-colors">
                            <IconTrophy className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Ver Retos</span>
                    </Link>
                     <Link to="/resources" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all group">
                         <div className="bg-purple-100 p-2 rounded-lg text-purple-600 group-hover:bg-purple-200 transition-colors">
                            <IconBulb className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-medium text-gray-700">Biblioteca</span>
                    </Link>
                </div>
            </div>

        </div>

      </div>
    </div>
  );
};
