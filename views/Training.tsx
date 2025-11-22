
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { User, TrainingModule } from '../types';
import { IconAcademic, IconPlay, IconCheckCircle, IconClock } from '../components/Icons';
import { CATEGORIES } from '../constants';

interface TrainingProps {
  currentUser: User;
}

export const Training: React.FC<TrainingProps> = ({ currentUser }) => {
  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Create Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('BEGINNER');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchModules();
  }, []);

  const fetchModules = async () => {
    setLoading(true);
    // Fetch modules joined with author and user progress
    // Note: Joining with progress is complex in simple client query without views, doing 2 steps
    const { data: mods, error } = await supabase
      .from('training_modules')
      .select(`
        *,
        author:profiles(full_name)
      `)
      .order('created_at', { ascending: false });

    if (mods) {
        // Fetch progress for current user
        const { data: progress } = await supabase
            .from('user_training_progress')
            .select('module_id, status')
            .eq('user_id', currentUser.id);
        
        const progressMap = new Map(progress?.map((p: any) => [p.module_id, p.status]));

        const mapped: TrainingModule[] = mods.map((m: any) => ({
            id: m.id,
            title: m.title,
            description: m.description,
            authorId: m.author_id,
            authorName: m.author?.full_name || 'Desconocido',
            category: m.category,
            difficultyLevel: m.difficulty_level,
            durationMinutes: m.duration_minutes,
            createdAt: m.created_at,
            progressStatus: progressMap.get(m.id) || null
        }));
        setModules(mapped);
    }
    setLoading(false);
  };

  const handleCreateModule = async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      const { data, error } = await supabase.from('training_modules').insert([{
          title,
          description,
          author_id: currentUser.id,
          category,
          difficulty_level: difficulty,
          duration_minutes: 0 // Will update when chapters added
      }]).select();

      if (error) alert(error.message);
      else {
          setIsModalOpen(false);
          fetchModules();
          // Ideal: Redirect to detail to add chapters
      }
      setSubmitting(false);
  };

  const getDifficultyColor = (level: string) => {
      switch(level) {
          case 'BEGINNER': return 'bg-green-100 text-green-700';
          case 'INTERMEDIATE': return 'bg-yellow-100 text-yellow-700';
          case 'ADVANCED': return 'bg-red-100 text-red-700';
          default: return 'bg-gray-100 text-gray-700';
      }
  };

  return (
    <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-end mb-8">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <IconAcademic className="w-8 h-8 text-purple-600" />
                    Micro-Learning
                </h1>
                <p className="text-gray-500 mt-1">Cursos cortos creados por docentes para docentes.</p>
            </div>
            <button 
                onClick={() => setIsModalOpen(true)}
                className="bg-purple-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-purple-700 transition-colors shadow-md"
            >
                + Crear Módulo
            </button>
        </div>

        {loading ? (
            <div className="text-center py-12 text-gray-400">Cargando catálogo...</div>
        ) : modules.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-xl border border-dashed">
                <IconAcademic className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                <p className="text-gray-500">No hay módulos de formación disponibles aún.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map(mod => (
                    <Link to={`/training/${mod.id}`} key={mod.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-200 flex flex-col overflow-hidden group">
                        <div className={`h-2 ${mod.progressStatus === 'COMPLETED' ? 'bg-green-500' : mod.progressStatus === 'STARTED' ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
                        <div className="p-5 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase ${getDifficultyColor(mod.difficultyLevel)}`}>
                                    {mod.difficultyLevel}
                                </span>
                                {mod.progressStatus && (
                                    <span className={`text-xs font-bold flex items-center gap-1 ${mod.progressStatus === 'COMPLETED' ? 'text-green-600' : 'text-blue-600'}`}>
                                        {mod.progressStatus === 'COMPLETED' ? <IconCheckCircle className="w-4 h-4"/> : <IconPlay className="w-4 h-4"/>}
                                        {mod.progressStatus === 'COMPLETED' ? 'Completado' : 'En curso'}
                                    </span>
                                )}
                            </div>
                            <h3 className="font-bold text-lg text-gray-800 mb-2 group-hover:text-purple-600 transition-colors">{mod.title}</h3>
                            <p className="text-sm text-gray-600 line-clamp-3 mb-4 flex-1">{mod.description}</p>
                            
                            <div className="flex items-center gap-4 text-xs text-gray-500 mt-auto pt-4 border-t border-gray-100">
                                <span>{mod.authorName}</span>
                                <span>•</span>
                                <span>{new Date(mod.createdAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        )}

        {/* Create Modal */}
        {isModalOpen && (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-bold text-lg">Nuevo Módulo de Formación</h3>
                        <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
                    </div>
                    <form onSubmit={handleCreateModule} className="p-6 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                            <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                            <textarea required value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-purple-500 resize-none"/>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-white">
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nivel</label>
                                <select value={difficulty} onChange={e => setDifficulty(e.target.value as any)} className="w-full px-3 py-2 border rounded-lg bg-white">
                                    <option value="BEGINNER">Principiante</option>
                                    <option value="INTERMEDIATE">Intermedio</option>
                                    <option value="ADVANCED">Avanzado</option>
                                </select>
                            </div>
                        </div>
                        <button type="submit" disabled={submitting} className="w-full bg-purple-600 text-white font-bold py-2 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50">
                            {submitting ? 'Creando...' : 'Crear Módulo'}
                        </button>
                    </form>
                </div>
            </div>
        )}
    </div>
  );
};
