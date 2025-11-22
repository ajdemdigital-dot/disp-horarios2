
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Group, User, Post } from '../types';
import { IconGroup, IconArrowUp, IconBoard } from '../components/Icons';
import { PostCard } from '../components/PostCard';

interface GroupDetailProps {
  currentUser: User;
  onOpenCreatePost: (groupId: string) => void;
}

export const GroupDetail: React.FC<GroupDetailProps> = ({ currentUser, onOpenCreatePost }) => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);

  useEffect(() => {
    if (groupId) {
      fetchGroupDetails();
      fetchGroupPosts();
    }
  }, [groupId]);

  // Suscripción a cambios en posts del grupo
  useEffect(() => {
      if (!groupId) return;
      
      const channel = supabase
        .channel(`group-posts:${groupId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: `group_id=eq.${groupId}` }, () => {
            fetchGroupPosts();
        })
        .subscribe();
      
      return () => { supabase.removeChannel(channel); };
  }, [groupId]);

  const fetchGroupDetails = async () => {
    const { data, error } = await supabase
      .from('groups')
      .select(`
        *,
        members:group_members(user_id)
      `)
      .eq('id', groupId)
      .single();

    if (error || !data) {
        alert("Grupo no encontrado.");
        navigate('/groups');
        return;
    }

    const mapped: Group = {
        id: data.id,
        name: data.name,
        description: data.description,
        isPrivate: data.is_private,
        imageUrl: data.image_url,
        createdBy: data.created_by,
        createdAt: data.created_at,
        memberCount: data.members.length,
        isMember: data.members.some((m: any) => m.user_id === currentUser.id)
    };
    setGroup(mapped);
    setLoading(false);
  };

  const fetchGroupPosts = async () => {
    setLoadingPosts(true);
    const { data, error } = await supabase
        .from('posts')
        .select(`
            *,
            author:profiles (full_name, avatar_url)
        `)
        .eq('group_id', groupId)
        .order('created_at', { ascending: false });
    
    if (data) {
        const mappedPosts: Post[] = data.map((item: any) => ({
            id: item.id,
            authorId: item.author_id,
            authorName: item.author?.full_name || 'Desconocido',
            authorAvatar: item.author?.avatar_url,
            type: item.type,
            title: item.title,
            content: item.content,
            tags: item.tags || [],
            votes: item.votes_count || 0,
            comments: [],
            createdAt: item.created_at,
            imageUrl: item.image_url,
            groupId: item.group_id
        }));
        setPosts(mappedPosts);
    }
    setLoadingPosts(false);
  };

  const handleJoin = async () => {
      if (!group) return;
      const { error } = await supabase.from('group_members').insert([{ group_id: group.id, user_id: currentUser.id }]);
      if (error) alert(error.message);
      else fetchGroupDetails();
  };

  const handleLeave = async () => {
      if (!group) return;
      const { error } = await supabase.from('group_members').delete().eq('group_id', group.id).eq('user_id', currentUser.id);
      if (error) alert(error.message);
      else fetchGroupDetails();
  };

  if (loading) return <div className="p-10 text-center">Cargando grupo...</div>;
  if (!group) return null;

  return (
    <div className="max-w-4xl mx-auto">
      
      {/* Group Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className={`h-24 ${group.isPrivate ? 'bg-slate-600' : 'bg-blue-600'}`}></div>
        <div className="px-8 pb-6">
            <div className="flex justify-between items-end -mt-8 mb-4">
                <div className="bg-white p-2 rounded-xl shadow-md">
                    <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                        <IconGroup className="w-10 h-10" />
                    </div>
                </div>
                <div className="flex gap-2 mb-2">
                    {group.isMember && (
                        <Link 
                            to={`/groups/${group.id}/whiteboard`}
                            className="px-4 py-2 bg-purple-100 text-purple-700 border border-purple-200 rounded-lg font-bold text-sm hover:bg-purple-200 transition-colors flex items-center gap-2"
                        >
                            <IconBoard className="w-4 h-4" /> Pizarra
                        </Link>
                    )}
                    {group.isMember ? (
                         <button 
                            onClick={handleLeave}
                            className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg font-bold text-sm hover:bg-red-50 transition-colors"
                        >
                            Salir
                        </button>
                    ) : (
                        <button 
                            onClick={handleJoin}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold shadow hover:bg-blue-700 transition-colors"
                        >
                            Unirse
                        </button>
                    )}
                </div>
            </div>
            
            <div>
                <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-bold text-gray-900">{group.name}</h1>
                    {group.isPrivate && <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-bold">Privado</span>}
                </div>
                <p className="text-gray-600 mt-2 max-w-2xl leading-relaxed">
                    {group.description || 'Sin descripción.'}
                </p>
                <div className="flex items-center gap-4 mt-4 text-sm text-gray-500 font-medium">
                    <span>{group.memberCount} miembros</span>
                    <span>•</span>
                    <span>Creado por un docente de la comunidad</span>
                </div>
            </div>
        </div>
      </div>

      {/* Group Feed */}
      <div>
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">Actividad del Grupo</h2>
              {group.isMember && (
                  <button 
                    onClick={() => onOpenCreatePost(group.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow font-medium text-sm"
                  >
                      + Publicar en Grupo
                  </button>
              )}
          </div>

          {!group.isMember && group.isPrivate ? (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
                  <div className="mb-4 text-gray-400 mx-auto w-12 h-12">
                      <IconGroup className="w-full h-full" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-700 mb-2">Contenido Privado</h3>
                  <p className="text-gray-500">Únete a este grupo para ver las discusiones y recursos compartidos.</p>
              </div>
          ) : (
              <div className="space-y-4">
                  {loadingPosts ? (
                      <p className="text-center text-gray-500 py-8">Cargando actividad...</p>
                  ) : posts.length === 0 ? (
                       <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-200">
                            <p className="text-gray-500 mb-2">Aún no hay actividad en este grupo.</p>
                            {group.isMember && <p className="text-sm text-blue-600">¡Sé el primero en publicar!</p>}
                       </div>
                  ) : (
                      posts.map(post => (
                          <PostCard key={post.id} post={post} currentUser={currentUser} />
                      ))
                  )}
              </div>
          )}
      </div>
    </div>
  );
};
