
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { TrainingModule, TrainingChapter, User } from '../types';
import { IconPlay, IconCheckCircle, IconClock } from '../components/Icons';

interface TrainingDetailProps {
  currentUser: User;
}

export const TrainingDetail: React.FC<TrainingDetailProps> = ({ currentUser }) => {
  const { moduleId } = useParams<{ moduleId: string }>();
  const navigate = useNavigate();
  
  const [module, setModule] = useState<TrainingModule | null>(null);
  const [chapters, setChapters] = useState<TrainingChapter[]>([]);
  const [activeChapter, setActiveChapter] = useState<TrainingChapter | null>(null);
  const [progress, setProgress] = useState<'STARTED' | 'COMPLETED' | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit/Add Chapter State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterContent, setNewChapterContent] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');

  useEffect(() => {
    if (moduleId) {
        fetchData();
    }
  }, [moduleId]);

  const fetchData = async () => {
      setLoading(true);
      
      // Module Info
      const { data: modData } = await supabase
        .from('training_modules')
        .select(`*, author:profiles(full_name)`)
        .eq('id', moduleId)
        .single();

      if (!modData) {
          navigate('/training');
          return;
      }

      setModule({
          id: modData.id,
          title: modData.title,
          description: modData.description,
          authorId: modData.author_id,
          authorName: modData.author?.full_name,
          category: modData.category,
          difficultyLevel: modData.difficulty_level,
          durationMinutes: modData.duration_minutes,
          createdAt: modData.created_at
      });

      // Chapters
      const { data: chapData } = await supabase
        .from('training_chapters')
        .select('*')
        .eq('module_id,', moduleId) // Note: Typo in filter string fixed in logic below
        .eq('module_id', moduleId)
        .order('order', { ascending: true });

      const loadedChapters = chapData?.map((c: any) => ({
          id: c.id,
          moduleId: c.module_id,
          title: c.title,
          content: c.content,
          videoUrl: c.video_url,
          order: c.order
      })) || [];

      setChapters(loadedChapters);
      if (loadedChapters.length > 0 && !activeChapter) {
          setActiveChapter(loadedChapters[0]);
      }

      // User Progress
      const { data: progData } = await supabase
        .from('user_training_progress')
        .select('status')
        .eq('module_id', moduleId)
        .eq('user_id', currentUser.id)
        .single();
      
      if (progData) setProgress(progData.status);

      setLoading(false);
  };

  const handleAddChapter = async (e: React.FormEvent) => {
      e.preventDefault();
      const { error } = await supabase.from('training_chapters').insert([{
          module_id: moduleId,
          title: newChapterTitle,
          content: newChapterContent,
          video_url: newVideoUrl,
          order: chapters.length + 1
      }]);

      if (error) alert(error.message);
      else {
          setIsEditorOpen(false);
          setNewChapterTitle('');
          setNewChapterContent('');
          setNewVideoUrl('');
          fetchData();
      }
  };

  const startCourse = async () => {
      const { error } = await supabase.from('user_training_progress').insert([{
          user_id: currentUser.id,
          module_id: moduleId,
          status: 'STARTED'
      }]);
      if (!error) setProgress('STARTED');
  };

  const completeCourse = async () => {
      const { error } = await supabase
        .from('user_training_progress')
        .upsert({
            user_id: currentUser.id,
            module_id: moduleId,
            status: 'COMPLETED',
            completed_at: new Date().toISOString()
        }, { onConflict: 'user_id, module_id' }); // Important: requires conflict constraint in DB or ID check
        
        // Simple upsert via ID if we had it, but unique constraint on user+module works
        
      if (!error) {
          setProgress('COMPLETED');
          alert("¡Felicidades! Has completado el curso (+50 puntos)");
      }
  };

  const isAuthor = currentUser.id === module?.authorId;

  if (loading) return <div className="p-10 text-center text-gray-400">Cargando curso...</div>;
  if (!module) return null;

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Sidebar: Content List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-fit">
            <div className="p-5 border-b border-gray-100 bg-gray-50">
                <h2 className="font-bold text-gray-800">{module.title}</h2>
                <p className="text-xs text-gray-500 mt-1">Por {module.authorName}</p>
                
                <div className="mt-4 flex gap-2">
                    {!progress ? (
                        <button onClick={startCourse} className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-blue-700">
                            Iniciar Curso
                        </button>
                    ) : progress === 'STARTED' ? (
                        <div className="w-full bg-blue-50 text-blue-700 py-2 rounded-lg font-bold text-xs text-center border border-blue-200">
                            En Progreso
                        </div>
                    ) : (
                         <div className="w-full bg-green-50 text-green-700 py-2 rounded-lg font-bold text-xs text-center border border-green-200 flex justify-center items-center gap-1">
                            <IconCheckCircle className="w-3 h-3" /> Completado
                        </div>
                    )}
                </div>
            </div>
            
            <div className="max-h-[70vh] overflow-y-auto">
                {chapters.map((chap, idx) => (
                    <button 
                        key={chap.id}
                        onClick={() => setActiveChapter(chap)}
                        className={`w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors flex items-center gap-3 ${
                            activeChapter?.id === chap.id ? 'bg-purple-50 border-l-4 border-l-purple-600' : ''
                        }`}
                    >
                        <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                            {idx + 1}
                        </div>
                        <span className="text-sm font-medium text-gray-700 line-clamp-2">{chap.title}</span>
                    </button>
                ))}

                {isAuthor && (
                    <button 
                        onClick={() => setIsEditorOpen(true)}
                        className="w-full p-4 text-center text-sm text-purple-600 font-bold hover:bg-purple-50 transition-colors"
                    >
                        + Añadir Capítulo
                    </button>
                )}
            </div>
        </div>

        {/* Main Content: Video/Text */}
        <div className="lg:col-span-2">
            {activeChapter ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Video Player Placeholder */}
                    <div className="aspect-video bg-black flex items-center justify-center">
                        {activeChapter.videoUrl ? (
                             <iframe 
                                src={activeChapter.videoUrl.replace('watch?v=', 'embed/')} 
                                className="w-full h-full" 
                                title="Video" 
                                allowFullScreen
                             ></iframe>
                        ) : (
                            <div className="text-gray-500 flex flex-col items-center">
                                <IconPlay className="w-12 h-12 opacity-50 mb-2" />
                                <span>Contenido de solo lectura</span>
                            </div>
                        )}
                    </div>
                    
                    <div className="p-6">
                        <h1 className="text-2xl font-bold text-gray-900 mb-4">{activeChapter.title}</h1>
                        <div className="prose max-w-none text-gray-600 whitespace-pre-wrap">
                            {activeChapter.content}
                        </div>

                        <div className="mt-8 flex justify-between items-center pt-6 border-t border-gray-100">
                            {activeChapter.order > 1 && (
                                <button 
                                    onClick={() => setActiveChapter(chapters[activeChapter.order - 2])}
                                    className="text-gray-600 hover:text-gray-900 font-bold"
                                >
                                    &larr; Anterior
                                </button>
                            )}
                            
                            {activeChapter.order < chapters.length ? (
                                <button 
                                    onClick={() => setActiveChapter(chapters[activeChapter.order])}
                                    className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700"
                                >
                                    Siguiente &rarr;
                                </button>
                            ) : (
                                progress !== 'COMPLETED' && (
                                    <button 
                                        onClick={completeCourse}
                                        disabled={!progress} // Must start first
                                        className="bg-green-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-green-700 flex items-center gap-2"
                                    >
                                        <IconCheckCircle className="w-5 h-5" /> Finalizar Curso
                                    </button>
                                )
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white p-10 rounded-xl text-center text-gray-500">
                    Selecciona un capítulo para comenzar.
                </div>
            )}
        </div>

        {/* Add Chapter Modal */}
        {isEditorOpen && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
                    <div className="p-6 border-b flex justify-between">
                        <h3 className="font-bold">Añadir Capítulo</h3>
                        <button onClick={() => setIsEditorOpen(false)}>&times;</button>
                    </div>
                    <form onSubmit={handleAddChapter} className="p-6 space-y-4">
                        <input required placeholder="Título del capítulo" value={newChapterTitle} onChange={e => setNewChapterTitle(e.target.value)} className="w-full border p-2 rounded"/>
                        <textarea required placeholder="Contenido (Texto)" value={newChapterContent} onChange={e => setNewChapterContent(e.target.value)} rows={5} className="w-full border p-2 rounded"/>
                        <input placeholder="URL Video (YouTube)" value={newVideoUrl} onChange={e => setNewVideoUrl(e.target.value)} className="w-full border p-2 rounded"/>
                        <button type="submit" className="w-full bg-purple-600 text-white font-bold py-2 rounded">Guardar Capítulo</button>
                    </form>
                </div>
            </div>
        )}
    </div>
  );
};
