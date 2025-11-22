
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Comment, User } from '../types';
import { IconFlag } from './Icons';
import { ReportModal } from './ReportModal';

interface CommentsSectionProps {
  postId: string;
  currentUser: User | null;
  isChallenge?: boolean;
  postAuthorId?: string;
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({ postId, currentUser, isChallenge = false, postAuthorId }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Report State
  const [reportTarget, setReportTarget] = useState<string | null>(null);

  useEffect(() => {
    fetchComments();
  }, [postId]);

  const fetchComments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('comments')
      .select(`
        id,
        content,
        created_at,
        is_accepted,
        author:profiles (
          id,
          full_name
        )
      `)
      .eq('post_id', postId)
      .order('is_accepted', { ascending: false }) // Soluciones aceptadas primero
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
    } else if (data) {
      const mappedComments: Comment[] = data.map((item: any) => ({
        id: item.id,
        authorId: item.author.id,
        authorName: item.author.full_name || 'Usuario',
        content: item.content,
        createdAt: item.created_at,
        isAccepted: item.is_accepted
      }));
      setComments(mappedComments);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newComment.trim()) return;

    setSubmitting(true);
    const { error } = await supabase
      .from('comments')
      .insert([
        {
          post_id: postId,
          author_id: currentUser.id,
          content: newComment.trim()
        }
      ]);

    if (error) {
      alert('Error al publicar comentario');
    } else {
      setNewComment('');
      fetchComments(); // Recargar comentarios
    }
    setSubmitting(false);
  };

  const handleMarkAsSolution = async (commentId: string) => {
      if (!currentUser) return;

      // Optimistic update
      setComments(prev => prev.map(c => ({
          ...c,
          isAccepted: c.id === commentId
      })).sort((a, b) => Number(b.isAccepted) - Number(a.isAccepted)));

      // DB Update: First unmark all (if single solution needed), or just mark this one.
      await supabase
        .from('comments')
        .update({ is_accepted: false })
        .eq('post_id', postId);
      
      // Mark new one
      const { error } = await supabase
        .from('comments')
        .update({ is_accepted: true })
        .eq('id', commentId);
      
      if (error) {
          alert("Error al marcar solución: " + error.message);
          fetchComments();
      }
  };

  const isPostAuthor = currentUser?.id === postAuthorId;

  return (
    <div className={`mt-6 rounded-lg p-4 border ${isChallenge ? 'bg-pink-50/30 border-pink-100' : 'bg-gray-50 border-gray-100'}`}>
      <h4 className="text-sm font-bold text-gray-700 mb-4">
        {isChallenge ? `Soluciones Propuestas (${comments.length})` : `Comentarios (${comments.length})`}
      </h4>

      {/* Lista de Comentarios */}
      <div className="space-y-4 mb-6 max-h-80 overflow-y-auto pr-2">
        {loading ? (
          <p className="text-xs text-gray-400">Cargando...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            {isChallenge ? 'Sé el primero en proponer una solución.' : 'Sé el primero en opinar sobre esto.'}
          </p>
        ) : (
          comments.map((comment) => (
            <div 
                key={comment.id} 
                className={`flex gap-3 items-start p-2 rounded-lg transition-all ${
                    comment.isAccepted ? 'bg-green-50 border border-green-200 shadow-sm' : ''
                }`}
            >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                    comment.isAccepted ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-600'
                }`}>
                    {comment.isAccepted ? '✓' : comment.authorName.charAt(0)}
                </div>
                
                <div className={`bg-white p-3 rounded-lg shadow-sm border flex-1 group relative ${comment.isAccepted ? 'border-green-200' : 'border-gray-100'}`}>
                    <div className="flex justify-between items-baseline mb-1">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-gray-800">{comment.authorName}</span>
                            {comment.isAccepted && (
                                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200 uppercase tracking-wide">
                                    Solución Aceptada
                                </span>
                            )}
                        </div>
                        <span className="text-xs text-gray-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-gray-600 whitespace-pre-wrap">{comment.content}</p>
                    
                    <div className="flex gap-3 items-center mt-2">
                        {/* Botón para marcar solución */}
                        {isChallenge && isPostAuthor && !comment.isAccepted && (
                            <button 
                                onClick={() => handleMarkAsSolution(comment.id)}
                                className="text-xs text-pink-600 hover:text-pink-800 font-medium flex items-center gap-1"
                            >
                            ★ Marcar como solución
                            </button>
                        )}
                        {/* Report Button */}
                        {currentUser && currentUser.id !== comment.authorId && (
                            <button
                                onClick={() => setReportTarget(comment.id)}
                                className="text-xs text-gray-300 hover:text-red-500 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Reportar comentario"
                            >
                                <IconFlag className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
          ))
        )}
      </div>

      {/* Formulario */}
      {currentUser ? (
        <form onSubmit={handleSubmit} className="flex gap-2">
            <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={isChallenge ? "Escribe tu solución aquí..." : "Escribe un comentario..."}
                className="flex-1 px-4 py-2 rounded-full border border-gray-300 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                disabled={submitting}
            />
            <button 
                type="submit" 
                disabled={submitting || !newComment.trim()}
                className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
                {submitting ? '...' : 'Enviar'}
            </button>
        </form>
      ) : (
        <p className="text-sm text-gray-500 text-center">Debes iniciar sesión para participar.</p>
      )}

      {/* Modal Reporte */}
      {reportTarget && currentUser && (
          <ReportModal 
              isOpen={!!reportTarget}
              onClose={() => setReportTarget(null)}
              targetId={reportTarget}
              targetType="COMMENT"
              currentUser={currentUser}
          />
      )}
    </div>
  );
};
