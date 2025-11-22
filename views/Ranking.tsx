
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { User, Post } from '../types';
import { IconTrophy, IconTrending, IconArrowUp } from '../components/Icons';
import { Link } from 'react-router-dom';

interface RankingProps {
  currentUser: User;
}

export const Ranking: React.FC<RankingProps> = ({ currentUser }) => {
  const [topUsers, setTopUsers] = useState<User[]>([]);
  const [topPosts, setTopPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRankings();
  }, []);

  const fetchRankings = async () => {
    setLoading(true);
    
    // 1. Top Users by Points
    const { data: userData } = await supabase
      .from('profiles')
      .select('*')
      .order('points', { ascending: false })
      .limit(10);

    if (userData) {
        setTopUsers(userData.map((u: any) => ({
            id: u.id,
            name: u.full_name || 'Usuario',
            email: '',
            role: u.role,
            avatarUrl: u.avatar_url,
            specialization: u.specialization || [],
            points: u.points || 0
        })));
    }

    // 2. Top Posts by Votes
    const { data: postData } = await supabase
        .from('posts')
        .select(`*, author:profiles(full_name)`)
        .order('votes_count', { ascending: false })
        .limit(10);

    if (postData) {
        setTopPosts(postData.map((p: any) => ({
            id: p.id,
            authorId: p.author_id,
            authorName: p.author?.full_name || 'Desconocido',
            type: p.type,
            title: p.title,
            content: p.content,
            votes: p.votes_count,
            createdAt: p.created_at,
            tags: p.tags || []
        })));
    }

    setLoading(false);
  };

  const getMedalColor = (index: number) => {
      switch(index) {
          case 0: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
          case 1: return 'bg-gray-100 text-gray-700 border-gray-200';
          case 2: return 'bg-orange-100 text-orange-700 border-orange-200';
          default: return 'bg-white text-gray-600 border-transparent';
      }
  };

  return (
    <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 flex items-center justify-center gap-3">
                <IconTrophy className="w-10 h-10 text-yellow-500" />
                Salón de la Fama
            </h1>
            <p className="text-gray-500 mt-2">Reconociendo a los docentes que impulsan la transformación digital.</p>
        </div>

        {loading ? (
            <div className="text-center py-20 text-gray-500">Calculando posiciones...</div>
        ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Columna Docentes */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                        <h2 className="text-xl font-bold text-blue-800 flex items-center gap-2">
                            <IconTrophy className="w-6 h-6" /> Top Docentes
                        </h2>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {topUsers.map((user, idx) => (
                            <div key={user.id} className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                                <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm border ${getMedalColor(idx)}`}>
                                    {idx + 1}
                                </div>
                                {user.avatarUrl ? (
                                    <img src={user.avatarUrl} className="w-10 h-10 rounded-full border border-gray-200" alt={user.name} />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold">
                                        {user.name.charAt(0)}
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-gray-800 truncate">{user.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{user.specialization?.slice(0,2).join(', ')}</p>
                                </div>
                                <div className="text-right">
                                    <span className="block font-bold text-blue-600">{user.points}</span>
                                    <span className="text-[10px] text-gray-400 uppercase">Puntos</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Columna Contenido */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-red-50">
                        <h2 className="text-xl font-bold text-orange-800 flex items-center gap-2">
                            <IconTrending className="w-6 h-6" /> Contenido Destacado
                        </h2>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {topPosts.map((post, idx) => (
                            <div key={post.id} className="p-4 hover:bg-gray-50 transition-colors">
                                <div className="flex items-start gap-3">
                                    <div className={`mt-1 w-6 h-6 flex items-center justify-center rounded font-bold text-xs ${idx < 3 ? 'text-orange-600 bg-orange-100' : 'text-gray-400 bg-gray-100'}`}>
                                        {idx + 1}
                                    </div>
                                    <div className="flex-1">
                                        <Link to="/feed" className="font-bold text-gray-800 hover:text-blue-600 line-clamp-1">
                                            {post.title}
                                        </Link>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-xs font-medium px-1.5 py-0.5 bg-gray-100 rounded text-gray-600 uppercase">{post.type}</span>
                                            <span className="text-xs text-gray-400">por {post.authorName}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 text-orange-600 font-bold bg-orange-50 px-2 py-1 rounded-lg">
                                        <IconArrowUp className="w-4 h-4" />
                                        {post.votes}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        )}
    </div>
  );
};
