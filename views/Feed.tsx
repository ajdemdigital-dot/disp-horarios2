
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Post, User } from '../types';
import { PostCard } from '../components/PostCard';
import { CreatePostModal } from '../components/CreatePostModal';
import { IconBulb, IconTrending } from '../components/Icons';

interface FeedProps {
  currentUser: User;
}

export const Feed: React.FC<FeedProps> = ({ currentUser }) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchPosts();
    
    // Realtime subscription
    const channel = supabase
      .channel('public:posts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: 'group_id=is.null' }, () => {
        fetchPosts();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles (full_name, avatar_url)
      `)
      .is('group_id', null) // Only global posts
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
        comments: [], // Loaded separately
        createdAt: item.created_at,
        imageUrl: item.image_url
      }));
      setPosts(mappedPosts);
    }
    setLoading(false);
  };

  const handleCreatePost = async (postData: any) => {
    const { error } = await supabase.from('posts').insert([postData]);
    if (error) {
      alert('Error creando publicación: ' + error.message);
    } else {
      fetchPosts();
      setIsModalOpen(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <IconTrending className="w-8 h-8 text-blue-600" />
            Comunidad Docente
          </h1>
          <p className="text-gray-500 mt-1">
            Noticias, ideas y debates sobre Transformación Digital.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-transform hover:-translate-y-1 flex items-center gap-2"
        >
          <IconBulb className="w-5 h-5" />
          Nueva Publicación
        </button>
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-400">Cargando comunidad...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
            <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
               <IconBulb className="w-10 h-10 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-700">¡Bienvenido a la Comunidad!</h3>
            <p className="text-gray-500 max-w-md mx-auto mt-2">
              Aún no hay publicaciones. Sé el primero en compartir una noticia, idea o reto de innovación.
            </p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="mt-6 text-blue-600 font-bold hover:underline"
            >
              Crear primera publicación
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            {posts.map(post => (
              <PostCard key={post.id} post={post} currentUser={currentUser} />
            ))}
          </div>
        )}
      </div>

      <CreatePostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleCreatePost}
        currentUser={currentUser}
      />
    </div>
  );
};
