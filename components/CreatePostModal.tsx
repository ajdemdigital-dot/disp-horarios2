
import React, { useState } from 'react';
import { Post, PostType, User } from '../types';
import { CATEGORIES } from '../constants';
import { supabase } from '../supabaseClient';
import { generateImage } from '../utils/imageGenerator';
import { IconRobot } from './Icons';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (post: Omit<Post, 'id' | 'comments' | 'votes' | 'createdAt'>) => void;
  currentUser: User;
  groupId?: string; // Nuevo Prop Opcional
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({ isOpen, onClose, onSave, currentUser, groupId }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<PostType>(PostType.NEWS);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  
  // Estados para encuesta
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Estados para Generación de Imagen
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      // Validación extra para encuestas
      if (type === PostType.POLL) {
         const validOptions = pollOptions.filter(o => o.trim() !== '');
         if (validOptions.length < 2) {
             alert("Debes añadir al menos 2 opciones para la encuesta.");
             setIsSubmitting(false);
             return;
         }
      }

      // El insert se maneja en el padre (App.tsx) para mantener la lógica centralizada, 
      // pero el padre necesita saber que esto viene con group_id implícito en su estado.
      // Aquí solo pasamos los datos del formulario.
      
      // Llamada al padre
      onSave({
        authorId: currentUser.id,
        authorName: currentUser.name,
        authorAvatar: currentUser.avatarUrl,
        type,
        title,
        content,
        tags: selectedTags,
        imageUrl: imageUrl || undefined,
        groupId: groupId // Aunque onSave de App no lo usa explícitamente (usa estado local), lo pasamos por si acaso cambiamos lógica
      });

      // Reset form
      setTitle('');
      setContent('');
      setImageUrl('');
      setType(PostType.NEWS);
      setSelectedTags([]);
      setPollOptions(['', '']);
      onClose();

    } catch (error: any) {
        alert("Error interno: " + error.message);
    } finally {
        setIsSubmitting(false);
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customTag.trim()) {
        e.preventDefault();
        if (!selectedTags.includes(customTag.trim())) {
            setSelectedTags([...selectedTags, customTag.trim()]);
        }
        setCustomTag('');
    }
  };

  // Gestión de inputs de encuesta
  const updateOption = (index: number, value: string) => {
      const newOptions = [...pollOptions];
      newOptions[index] = value;
      setPollOptions(newOptions);
  };

  const addOption = () => {
      if (pollOptions.length < 5) {
          setPollOptions([...pollOptions, '']);
      }
  };

  const removeOption = (index: number) => {
      if (pollOptions.length > 2) {
          const newOptions = pollOptions.filter((_, i) => i !== index);
          setPollOptions(newOptions);
      }
  };

  // Generación de Imagen IA
  const handleGenerateImage = async () => {
      if (!title.trim()) {
          alert("Por favor, escribe al menos un título para que la IA sepa qué dibujar.");
          return;
      }
      
      setIsGeneratingImage(true);
      const prompt = `${title} ${content.slice(0, 100)} - photorealistic, educational context, high quality`;
      
      const result = await generateImage(prompt, currentUser);
      
      if (result.success && result.imageUrl) {
          setImageUrl(result.imageUrl);
      } else {
          alert(result.error || "Error desconocido al generar imagen.");
      }
      
      setIsGeneratingImage(false);
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
          <div>
              <h2 className="text-xl font-bold text-gray-800">Crear Nueva Publicación</h2>
              {groupId && (
                  <span className="text-xs font-bold text-blue-600 uppercase bg-blue-100 px-2 py-0.5 rounded">
                      En Grupo de Trabajo
                  </span>
              )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          
          {/* Tipo de Publicación */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {[
              { type: PostType.NEWS, label: 'Noticia', color: 'blue' },
              { type: PostType.ACTIVITY_IDEA, label: 'Idea', color: 'green' },
              { type: PostType.SYLLABUS_PROPOSAL, label: 'Propuesta', color: 'purple' },
              { type: PostType.POLL, label: 'Encuesta', color: 'orange' },
              { type: PostType.INNOVATION_CHALLENGE, label: 'Reto', color: 'pink' }
            ].map((opt) => (
              <div 
                key={opt.type}
                onClick={() => setType(opt.type)}
                className={`cursor-pointer border-2 rounded-lg p-2 text-center text-xs sm:text-sm transition-all flex items-center justify-center ${
                  type === opt.type 
                    ? `border-${opt.color}-500 bg-${opt.color}-50 text-${opt.color}-700 font-bold shadow-sm transform scale-105` 
                    : 'border-gray-200 hover:border-gray-300 text-gray-500'
                }`}
              >
                {opt.label}
              </div>
            ))}
          </div>

          {/* Título */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
                {type === PostType.POLL ? 'Pregunta de la Encuesta' : 
                 type === PostType.INNOVATION_CHALLENGE ? 'Título del Reto' : 'Título'}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder={type === PostType.INNOVATION_CHALLENGE ? "¿Cómo podríamos integrar IA en...?" : "Título..."}
            />
          </div>

          {/* Contenido */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
                {type === PostType.INNOVATION_CHALLENGE ? 'Descripción del problema' : 'Descripción'}
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              placeholder="Añade detalles..."
            />
          </div>

          {/* Imagen con IA */}
          {type !== PostType.POLL && (
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Imagen de portada (Opcional)</label>
                  <div className="flex gap-2">
                      <input 
                        type="text"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://ejemplo.com/imagen.jpg"
                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleGenerateImage}
                        disabled={isGeneratingImage}
                        className="bg-purple-600 text-white px-3 py-2 rounded text-xs font-bold hover:bg-purple-700 flex items-center gap-1 disabled:opacity-50 shadow-sm"
                        title={`Generar imagen usando ${currentUser.imageProvider || 'Gemini'}`}
                      >
                          {isGeneratingImage ? (
                              <span className="animate-pulse">Generando...</span>
                          ) : (
                              <>
                                <IconRobot className="w-3 h-3" /> Generar IA
                              </>
                          )}
                      </button>
                  </div>
                  {imageUrl && (
                      <div className="mt-2 relative h-32 w-full rounded overflow-hidden border border-gray-200">
                          <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={() => setImageUrl('')}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full px-2 py-0.5 text-xs shadow"
                          >
                              x
                          </button>
                      </div>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1 italic">
                      Proveedor actual: <strong>{currentUser.imageProvider === 'LOCAL' ? 'Local (Fooocus)' : 'Cloud (Gemini)'}</strong>. 
                      Cámbialo en tu perfil.
                  </p>
              </div>
          )}

          {/* SECCIÓN ESPECÍFICA PARA ENCUESTAS */}
          {type === PostType.POLL && (
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
                  <label className="block text-sm font-bold text-orange-800 mb-3">Opciones de Respuesta</label>
                  <div className="space-y-3">
                      {pollOptions.map((opt, idx) => (
                          <div key={idx} className="flex gap-2">
                              <input 
                                type="text"
                                placeholder={`Opción ${idx + 1}`}
                                value={opt}
                                onChange={(e) => updateOption(idx, e.target.value)}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-orange-400 outline-none text-sm"
                                required={idx < 2}
                              />
                              {pollOptions.length > 2 && (
                                  <button 
                                    type="button" 
                                    onClick={() => removeOption(idx)}
                                    className="text-red-500 hover:text-red-700 px-2 font-bold"
                                  >
                                      &times;
                                  </button>
                              )}
                          </div>
                      ))}
                  </div>
                  {pollOptions.length < 5 && (
                      <button 
                        type="button"
                        onClick={addOption}
                        className="mt-3 text-sm text-orange-600 font-bold hover:underline flex items-center gap-1"
                      >
                          + Añadir Opción
                      </button>
                  )}
              </div>
          )}

          {/* Categorías / Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Etiquetas</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {CATEGORIES.map(cat => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => toggleTag(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    selectedTags.includes(cat)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input 
                type="text" 
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={handleAddCustomTag}
                placeholder="Etiqueta personalizada + Enter..."
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-blue-400"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50"
            >
              {isSubmitting ? 'Publicando...' : 'Publicar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
