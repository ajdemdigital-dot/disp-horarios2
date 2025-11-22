
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { IconSearch, IconTrending, IconUser, IconBook, IconAcademic } from '../components/Icons';

interface SearchProps {
  currentUser: any;
}

export const Search: React.FC<SearchProps> = ({ currentUser }) => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'POSTS' | 'USERS' | 'RESOURCES' | 'COURSES'>('ALL');
  const [loading, setLoading] = useState(false);
  
  // Results
  const [results, setResults] = useState<{
      posts: any[];
      users: any[];
      resources: any[];
      courses: any[];
  }>({ posts: [], users: [], resources: [], courses: [] });

  useEffect(() => {
      const timeoutId = setTimeout(() => {
          if (query.trim().length > 2) {
              performSearch();
          }
      }, 500); // Debounce 500ms

      return () => clearTimeout(timeoutId);
  }, [query]);

  const performSearch = async () => {
      setLoading(true);
      const searchTerm = `%${query}%`;

      const promises = [];

      // 1. Posts
      promises.push(
          supabase.from('posts').select('id, title, content, type, created_at')
          .or(`title.ilike.${searchTerm},content.ilike.${searchTerm}`)
          .limit(5)
      );

      // 2. Users
      promises.push(
          supabase.from('profiles').select('id, full_name, avatar_url, role')
          .ilike('full_name', searchTerm)
          .limit(5)
      );

      // 3. Resources
      promises.push(
          supabase.from('resources').select('id, title, description, category')
          .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
          .limit(5)
      );

      // 4. Courses
      promises.push(
          supabase.from('training_modules').select('id, title, description')
          .or(`title.ilike.${searchTerm},description.ilike.${searchTerm}`)
          .limit(5)
      );

      const [postsRes, usersRes, resRes, coursesRes] = await Promise.all(promises);

      setResults({
          posts: postsRes.data || [],
          users: usersRes.data || [],
          resources: resRes.data || [],
          courses: coursesRes.data || []
      });
      
      setLoading(false);
  };

  const totalResults = results.posts.length + results.users.length + results.resources.length + results.courses.length;

  return (
    <div className="max-w-4xl mx-auto min-h-[80vh]">
        <div className="mb-8 bg-white p-6 rounded-xl shadow-sm border border-gray-200 sticky top-0 z-10">
            <div className="relative">
                <input 
                    type="text" 
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Busca personas, temas, recursos..."
                    className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none text-lg"
                    autoFocus
                />
                <IconSearch className="absolute left-4 top-3.5 w-6 h-6 text-gray-400" />
            </div>
            
            <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar">
                {['ALL', 'POSTS', 'USERS', 'RESOURCES', 'COURSES'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-4 py-1 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${
                            activeTab === tab 
                            ? 'bg-gray-800 text-white' 
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    >
                        {tab === 'ALL' ? 'Todo' : 
                         tab === 'POSTS' ? 'Publicaciones' :
                         tab === 'USERS' ? 'Personas' :
                         tab === 'RESOURCES' ? 'Recursos' : 'Cursos'}
                    </button>
                ))}
            </div>
        </div>

        {loading ? (
            <div className="text-center py-20 text-gray-400">Buscando en toda la plataforma...</div>
        ) : query.length < 3 ? (
            <div className="text-center py-20 opacity-50">
                <IconSearch className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p>Escribe al menos 3 caracteres para buscar.</p>
            </div>
        ) : totalResults === 0 ? (
            <div className="text-center py-20">
                <p className="text-gray-500 text-lg">No se encontraron resultados para "{query}".</p>
            </div>
        ) : (
            <div className="space-y-8">
                
                {/* Users Section */}
                {(activeTab === 'ALL' || activeTab === 'USERS') && results.users.length > 0 && (
                    <section>
                        <h3 className="font-bold text-gray-500 uppercase text-xs mb-3 ml-1 flex items-center gap-2">
                            <IconUser className="w-4 h-4" /> Personas
                        </h3>
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            {results.users.map(u => (
                                <div key={u.id} className="p-4 border-b border-gray-100 last:border-0 flex items-center gap-3 hover:bg-gray-50">
                                    {u.avatar_url ? <img src={u.avatar_url} className="w-10 h-10 rounded-full"/> : <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-500">{u.full_name.charAt(0)}</div>}
                                    <div>
                                        <p className="font-bold text-gray-800">{u.full_name}</p>
                                        <p className="text-xs text-gray-500">{u.role}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* Posts Section */}
                {(activeTab === 'ALL' || activeTab === 'POSTS') && results.posts.length > 0 && (
                    <section>
                        <h3 className="font-bold text-gray-500 uppercase text-xs mb-3 ml-1 flex items-center gap-2">
                            <IconTrending className="w-4 h-4" /> Publicaciones
                        </h3>
                        <div className="space-y-2">
                            {results.posts.map(p => (
                                <Link to="/feed" key={p.id} className="block bg-white p-4 rounded-xl border border-gray-200 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded uppercase">{p.type}</span>
                                        <span className="text-xs text-gray-400">{new Date(p.created_at).toLocaleDateString()}</span>
                                    </div>
                                    <h4 className="font-bold text-gray-800">{p.title}</h4>
                                    <p className="text-sm text-gray-600 line-clamp-2">{p.content}</p>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* Courses Section */}
                {(activeTab === 'ALL' || activeTab === 'COURSES') && results.courses.length > 0 && (
                    <section>
                        <h3 className="font-bold text-gray-500 uppercase text-xs mb-3 ml-1 flex items-center gap-2">
                            <IconAcademic className="w-4 h-4" /> Cursos
                        </h3>
                        <div className="space-y-2">
                            {results.courses.map(c => (
                                <Link to={`/training/${c.id}`} key={c.id} className="block bg-white p-4 rounded-xl border border-gray-200 hover:border-purple-300 transition-colors group">
                                    <h4 className="font-bold text-gray-800 group-hover:text-purple-600">{c.title}</h4>
                                    <p className="text-sm text-gray-600 line-clamp-1">{c.description}</p>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* Resources Section */}
                {(activeTab === 'ALL' || activeTab === 'RESOURCES') && results.resources.length > 0 && (
                    <section>
                        <h3 className="font-bold text-gray-500 uppercase text-xs mb-3 ml-1 flex items-center gap-2">
                            <IconBook className="w-4 h-4" /> Recursos
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {results.resources.map(r => (
                                <div key={r.id} className="bg-white p-3 rounded-lg border border-gray-200 flex items-center justify-between hover:bg-gray-50">
                                    <div>
                                        <h4 className="font-bold text-sm text-gray-800 line-clamp-1">{r.title}</h4>
                                        <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 rounded">{r.category}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        )}
    </div>
  );
};
