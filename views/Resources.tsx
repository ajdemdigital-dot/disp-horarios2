
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Resource, User } from '../types';
import { CATEGORIES } from '../constants';
import { IconGoogleDrive, IconDownload } from '../components/Icons';
import { exportToCSV } from '../utils/exportUtils';

interface ResourcesProps {
  currentUser: User;
}

export const Resources: React.FC<ResourcesProps> = ({ currentUser }) => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');

  // Form states
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('resources')
      .select(`
        *,
        author:profiles (full_name)
      `)
      .order('created_at', { ascending: false });

    if (data) {
      const mappedResources: Resource[] = data.map((item: any) => ({
        id: item.id,
        authorId: item.author_id,
        authorName: item.author?.full_name || 'Desconocido',
        title: item.title,
        description: item.description,
        url: item.url,
        category: item.category,
        createdAt: item.created_at
      }));
      setResources(mappedResources);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const { error } = await supabase.from('resources').insert([
      {
        author_id: currentUser.id,
        title: newTitle,
        description: newDesc,
        url: newUrl,
        category: newCategory
      }
    ]);

    if (error) {
      alert('Error al crear recurso: ' + error.message);
    } else {
      setIsModalOpen(false);
      setNewTitle('');
      setNewDesc('');
      setNewUrl('');
      fetchResources();
    }
    setSubmitting(false);
  };

  const filteredResources = resources.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todas' || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const isGoogleDrive = (url: string) => {
      return url.includes('drive.google.com') || url.includes('docs.google.com') || url.includes('sheets.google.com');
  };

  const handleExport = () => {
      if (filteredResources.length === 0) return;
      const data = filteredResources.map(r => ({
          Titulo: r.title,
          Categoria: r.category,
          URL: r.url,
          Descripcion: r.description || '',
          Autor: r.authorName,
          Fecha: new Date(r.createdAt).toLocaleDateString()
      }));
      exportToCSV(data, 'Recursos_IOEColab');
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Biblioteca de Recursos</h2>
          <p className="text-gray-500">Materiales, herramientas y enlaces útiles para la Transformación Digital.</p>
        </div>
        <div className="flex gap-2">
            <button 
            onClick={handleExport}
            className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 px-3 py-2 rounded-lg shadow-sm transition-colors flex items-center gap-2 font-bold text-sm"
            >
            <IconDownload className="w-4 h-4" /> Exportar
            </button>
            <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow transition-colors font-medium"
            >
            + Compartir Recurso
            </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row gap-4 items-center">
        <input 
            type="text"
            placeholder="Buscar recursos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full md:w-1/3 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <div className="flex gap-2 overflow-x-auto w-full pb-2 md:pb-0 no-scrollbar">
            <button 
                onClick={() => setSelectedCategory('Todas')}
                className={`px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${selectedCategory === 'Todas' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
                Todas
            </button>
            {CATEGORIES.map(cat => (
                <button 
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-full text-sm whitespace-nowrap transition-colors ${selectedCategory === cat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                    {cat}
                </button>
            ))}
        </div>
      </div>

      {/* Grid de Recursos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
             <p className="col-span-full text-center py-10 text-gray-500">Cargando biblioteca...</p>
        ) : filteredResources.length === 0 ? (
             <div className="col-span-full text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                <p className="text-gray-500">No se encontraron recursos.</p>
             </div>
        ) : (
            filteredResources.map(resource => (
                <div key={resource.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow flex flex-col relative overflow-hidden">
                    {/* Drive Badge */}
                    {isGoogleDrive(resource.url) && (
                         <div className="absolute top-0 right-0 bg-green-50 p-2 rounded-bl-xl border-b border-l border-green-100" title="Alojado en Google Drive">
                             <IconGoogleDrive className="w-5 h-5" />
                         </div>
                    )}

                    <div className="flex justify-between items-start mb-2 pr-8">
                        <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                            {resource.category || 'General'}
                        </span>
                    </div>
                    
                    <div className="mb-1">
                        <span className="text-[10px] text-gray-400 uppercase tracking-wide">
                            {new Date(resource.createdAt).toLocaleDateString()}
                        </span>
                    </div>

                    <h3 className="font-bold text-gray-800 mb-2 line-clamp-2">{resource.title}</h3>
                    <p className="text-sm text-gray-600 mb-4 flex-1 line-clamp-3">
                        {resource.description || 'Sin descripción.'}
                    </p>
                    <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                        <span className="text-xs text-gray-500 truncate max-w-[100px]">Por {resource.authorName}</span>
                        <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className={`text-sm font-bold hover:underline flex items-center gap-1 ${isGoogleDrive(resource.url) ? 'text-green-600' : 'text-blue-600'}`}
                        >
                            {isGoogleDrive(resource.url) ? 'Abrir en Drive' : 'Abrir Recurso'} &rarr;
                        </a>
                    </div>
                </div>
            ))
        )}
      </div>

      {/* Modal Crear Recurso */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                    <h3 className="font-bold text-lg text-gray-800">Añadir Recurso</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                        <input 
                            required 
                            value={newTitle}
                            onChange={e => setNewTitle(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                        <textarea 
                            value={newDesc}
                            onChange={e => setNewDesc(e.target.value)}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">URL del Archivo/Web</label>
                        <input 
                            type="url"
                            required 
                            placeholder="https://..."
                            value={newUrl}
                            onChange={e => setNewUrl(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            Tip: Puedes pegar un enlace de Google Drive compartido públicamente.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
                        <select 
                            value={newCategory}
                            onChange={e => setNewCategory(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                        >
                            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                    </div>
                    <button 
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                        {submitting ? 'Guardando...' : 'Publicar Recurso'}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};
