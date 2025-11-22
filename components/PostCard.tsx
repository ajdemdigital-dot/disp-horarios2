
import React, { useState, useEffect } from 'react';
import { Post, PostType, User } from '../types';
import { IconArrowUp, IconArrowDown, IconMessage, IconClock, IconFlag } from './Icons';
import { supabase } from '../supabaseClient';
import { CommentsSection } from './CommentsSection';
import { PollWidget } from './PollWidget';
import { PostHistoryModal } from './PostHistoryModal';
import { ReportModal } from './ReportModal';

// Icono para Editar
const IconEdit = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

interface PostCardProps {
  post: Post;
  currentUser: User | null;
}

export const PostCard: React.FC<PostCardProps> = ({ post, currentUser }) => {
  const [voteCount, setVoteCount] = useState(post.votes);
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  
  // Editing States
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [saving, setSaving] = useState(false);

  // Cargar el voto actual del usuario al montar el componente
  useEffect(() => {
    if (currentUser) {
      checkUserVote();
    }
  }, [currentUser, post.id]);

  const checkUserVote = async () => {
    if (!currentUser) return;
    
    const { data, error } = await supabase
      .from('votes')
      .select('vote_type')
      .eq('user_id', currentUser.id)
      .eq('post_id', post.id)
      .single();

    if (data) {
      setUserVote(data.vote_type === 1 ? 'up' : 'down');
    }
  };

  const handleVote = async (type: 'up' | 'down') => {
    if (!currentUser) {
        alert("Debes iniciar sesión para votar.");
        return;
    }

    const numericVote = type === 'up' ? 1 : -1;
    let newVoteCount = voteCount;
    let newUserVote = userVote;

    // Lógica Optimista UI
    if (userVote === type) {
      // Quitar voto (Toggle off)
      newVoteCount = type === 'up' ? voteCount - 1 : voteCount + 1;
      newUserVote = null;
      
      // DB Action: Delete
      await supabase
        .from('votes')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('post_id', post.id);

    } else {
      // Cambiar voto o Voto nuevo
      const diff = userVote ? 2 : 1; // Si ya había voto opuesto, la diferencia es 2
      if (type === 'up') {
        newVoteCount = voteCount + diff;
      } else {
        newVoteCount = voteCount - diff;
      }
      newUserVote = type;

      // DB Action: Upsert
      await supabase
        .from('votes')
        .upsert({
            user_id: currentUser.id,
            post_id: post.id,
            vote_type: numericVote
        }, { onConflict: 'user_id, post_id' });
    }

    setVoteCount(newVoteCount);
    setUserVote(newUserVote);
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    const { error } = await supabase
        .from('posts')
        .update({
            title: editTitle,
            content: editContent
        })
        .eq('id', post.id);
    
    if (error) {
        alert("Error al actualizar: " + error.message);
    } else {
        setIsEditing(false);
        // Actualizamos el post visualmente (aunque un reload global o contexto sería ideal, esto es local)
        post.title = editTitle;
        post.content = editContent;
    }
    setSaving(false);
  };

  const getBadgeColor = (type: PostType) => {
    switch (type) {
      case PostType.NEWS: return 'bg-blue-100 text-blue-800';
      case PostType.ACTIVITY_IDEA: return 'bg-green-100 text-green-800';
      case PostType.SYLLABUS_PROPOSAL: return 'bg-purple-100 text-purple-800';
      case PostType.POLL: return 'bg-orange-100 text-orange-800';
      case PostType.INNOVATION_CHALLENGE: return 'bg-pink-100 text-pink-800 border border-pink-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBadgeLabel = (type: PostType) => {
    switch (type) {
      case PostType.NEWS: return 'Noticia';
      case PostType.ACTIVITY_IDEA: return 'Idea Didáctica';
      case PostType.SYLLABUS_PROPOSAL: return 'Propuesta Temario';
      case PostType.POLL: return 'Encuesta';
      case PostType.INNOVATION_CHALLENGE: return 'Reto de Innovación';
      default: return 'General';
    }
  };

  const isChallenge = post.type === PostType.INNOVATION_CHALLENGE;
  const isAuthor = currentUser?.id === post.authorId;
  const canHaveHistory = post.type === PostType.ACTIVITY_IDEA || post.type === PostType.SYLLABUS_PROPOSAL || post.type === PostType.INNOVATION_CHALLENGE;

  return (
    <div className={`bg-white border rounded-xl shadow-sm p-6 mb-4 hover:shadow-md transition-shadow duration-200 ${isChallenge ? 'border-pink-200 shadow-pink-50' : 'border-gray-200'}`}>
      <div className="flex gap-4">
        {/* Voting Column */}
        <div className="flex flex-col items-center space-y-1 min-w-[40px]">
          <button 
            onClick={() => handleVote('up')}
            className={`p-1 rounded hover:bg-gray-100 transition-colors ${userVote === 'up' ? 'text-orange-600 font-bold bg-orange-50' : 'text-gray-400'}`}
          >
            <IconArrowUp className="w-8 h-8" />
          </button>
          <span className={`font-bold text-lg ${voteCount > 0 ? 'text-gray-800' : 'text-gray-500'}`}>{voteCount}</span>
          <button 
            onClick={() => handleVote('down')}
            className={`p-1 rounded hover:bg-gray-100 transition-colors ${userVote === 'down' ? 'text-blue-600 font-bold bg-blue-50' : 'text-gray-400'}`}
          >
            <IconArrowDown className="w-8 h-8" />
          </button>
        </div>

        {/* Content Column */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap justify-between">
            <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded ${getBadgeColor(post.type)}`}>
                {getBadgeLabel(post.type)}
                </span>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    {post.authorAvatar ? (
                        <img src={post.authorAvatar} alt={post.authorName} className="w-5 h-5 rounded-full"/>
                    ) : (
                        <div className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-xs">
                            {post.authorName.charAt(0)}
                        </div>
                    )}
                    <span>{post.authorName}</span>
                </div>
                <span className="text-sm text-gray-400">• {new Date(post.createdAt).toLocaleDateString()}</span>
            </div>

            {/* Action Icons (History, Edit, Report) */}
            <div className="flex gap-2">
                {canHaveHistory && (
                    <button 
                        onClick={() => setShowHistory(true)}
                        className="text-gray-400 hover:text-blue-600 transition-colors p-1"
                        title="Ver Historial de Cambios"
                    >
                        <IconClock className="w-4 h-4" />
                    </button>
                )}
                {isAuthor && !isEditing && (
                    <button 
                        onClick={() => setIsEditing(true)}
                        className="text-gray-400 hover:text-blue-600 transition-colors p-1"
                        title="Editar Publicación"
                    >
                        <IconEdit className="w-4 h-4" />
                    </button>
                )}
                {!isAuthor && currentUser && (
                    <button
                        onClick={() => setShowReportModal(true)}
                        className="text-gray-300 hover:text-red-500 transition-colors p-1"
                        title="Reportar"
                    >
                        <IconFlag className="w-4 h-4" />
                    </button>
                )}
            </div>
          </div>

          {isEditing ? (
              <div className="mb-4 space-y-3 bg-blue-50 p-4 rounded-lg border border-blue-100 animate-fade-in">
                  <input 
                    type="text" 
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-blue-200 rounded font-bold text-lg focus:ring-2 focus:ring-blue-400 outline-none"
                  />
                  <textarea 
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-blue-200 rounded text-gray-700 focus:ring-2 focus:ring-blue-400 outline-none"
                  />
                  <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => { setIsEditing(false); setEditTitle(post.title); setEditContent(post.content); }}
                        className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-200 rounded"
                      >
                          Cancelar
                      </button>
                      <button 
                        onClick={handleSaveEdit}
                        disabled={saving}
                        className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                      >
                          {saving ? 'Guardando...' : 'Guardar'}
                      </button>
                  </div>
              </div>
          ) : (
            <>
                <h3 className="text-xl font-bold text-gray-900 mb-2 leading-tight">{post.title}</h3>
                
                {post.content && (
                    <p className="text-gray-600 mb-4 leading-relaxed whitespace-pre-wrap break-words">
                        {post.content}
                    </p>
                )}
            </>
          )}

          {post.imageUrl && !isEditing && (
            <div className="mb-4 rounded-lg overflow-hidden border border-gray-100">
              <img src={post.imageUrl} alt="Post content" className="w-full max-h-96 object-cover" />
            </div>
          )}

          {/* Widget de Encuesta (Si aplica) */}
          {post.type === PostType.POLL && (
              <PollWidget postId={post.id} currentUser={currentUser} />
          )}

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <div className="flex gap-2 flex-wrap">
              {post.tags && post.tags.map(tag => (
                <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full border border-gray-200">
                  #{tag}
                </span>
              ))}
            </div>
            <button 
                onClick={() => setShowComments(!showComments)}
                className={`flex items-center gap-1 text-sm font-medium transition-colors ${showComments ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'}`}
            >
              <IconMessage className="w-4 h-4" />
              {showComments 
                ? 'Ocultar Comentarios' 
                : isChallenge ? 'Ver Soluciones' : 'Comentar'}
            </button>
          </div>

          {/* Sección de Comentarios */}
          {showComments && (
             <CommentsSection 
                postId={post.id} 
                currentUser={currentUser} 
                isChallenge={isChallenge} 
                postAuthorId={post.authorId}
             />
          )}
        </div>
      </div>

      {/* Modal Historial */}
      {showHistory && (
          <PostHistoryModal postId={post.id} onClose={() => setShowHistory(false)} />
      )}

      {/* Modal Reporte */}
      {showReportModal && currentUser && (
          <ReportModal 
             isOpen={showReportModal} 
             onClose={() => setShowReportModal(false)} 
             targetId={post.id} 
             targetType="POST" 
             currentUser={currentUser} 
          />
      )}
    </div>
  );
};
