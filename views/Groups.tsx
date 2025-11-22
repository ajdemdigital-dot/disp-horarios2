
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Group, User } from '../types';
import { IconGroup } from '../components/Icons';

interface GroupsProps {
  currentUser: User;
}

export const Groups: React.FC<GroupsProps> = ({ currentUser }) => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Create Group Form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    setLoading(true);
    const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select(`
            *,
            members:group_members(user_id)
        `)
        .order('created_at', { ascending: false });

    if (groupsData) {
        const mapped: Group[] = groupsData.map((g: any) => ({
            id: g.id,
            name: g.name,
            description: g.description,
            isPrivate: g.is_private,
            imageUrl: g.image_url,
            createdBy: g.created_by,
            createdAt: g.created_at,
            memberCount: g.members.length,
            isMember: g.members.some((m: any) => m.user_id === currentUser.id)
        }));
        setGroups(mapped);
    }
    setLoading(false);
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);

    const { error } = await supabase
        .from('groups')
        .insert([{
            name,
            description,
            is_private: isPrivate,
            created_by: currentUser.id
        }]);

    if (error) {
        alert("Error creando grupo: " + error.message);
    } else {
        setIsModalOpen(false);
        setName('');
        setDescription('');
        setIsPrivate(false);
        fetchGroups();
    }
    setSubmitting(false);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Espacios de Trabajo</h2>
          <p className="text-gray-500">Colabora en grupos temáticos y comparte recursos específicos.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow transition-colors font-medium flex items-center gap-2"
        >
          <IconGroup className="w-4 h-4" />
          Crear Grupo
        </button>
      </div>

      {/* Grid of Groups */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
            <p className="col-span-full text-center py-10 text-gray-500">Cargando grupos...</p>
        ) : groups.length === 0 ? (
            <div className="col-span-full text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                <p className="text-gray-500">No hay grupos activos. ¡Crea el primero!</p>
            </div>
        ) : (
            groups.map(group => (
                <Link to={`/groups/${group.id}`} key={group.id} className="block group-card">
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden h-full transform hover:-translate-y-1">
                        <div className={`h-2 ${group.isPrivate ? 'bg-slate-500' : 'bg-blue-500'}`}></div>
                        <div className="p-5 flex-1 flex flex-col">
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg text-gray-800 leading-tight group-hover:text-blue-600 transition-colors">{group.name}</h3>
                                {group.isPrivate && (
                                    <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded font-medium">Privado</span>
                                )}
                            </div>
                            <p className="text-sm text-gray-600 mb-4 line-clamp-3 flex-1">
                                {group.description || 'Sin descripción.'}
                            </p>
                            
                            <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                                <span>{group.memberCount} miembros</span>
                                <span>•</span>
                                <span>Creado el {new Date(group.createdAt).toLocaleDateString()}</span>
                            </div>

                            <div className="pt-4 border-t border-gray-100 mt-auto">
                                {group.isMember ? (
                                    <span className="block w-full py-2 text-center bg-green-50 text-green-700 font-bold text-sm rounded-lg border border-green-200">
                                        ✓ Miembro
                                    </span>
                                ) : (
                                    <span className="block w-full py-2 text-center bg-gray-50 text-blue-600 font-bold text-sm rounded-lg border border-gray-200 group-hover:bg-blue-50">
                                        Ver Grupo &rarr;
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </Link>
            ))
        )}
      </div>

      {/* Modal Create Group */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h3 className="font-bold text-lg text-gray-800">Nuevo Espacio de Trabajo</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
                </div>
                <form onSubmit={handleCreateGroup} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Grupo</label>
                        <input 
                            required 
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="Ej. IA Generativa en el Aula"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                        <textarea 
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                            placeholder="¿Cuál es el objetivo de este grupo?"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <input 
                            type="checkbox" 
                            id="privateCheck"
                            checked={isPrivate}
                            onChange={e => setIsPrivate(e.target.checked)}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <label htmlFor="privateCheck" className="text-sm text-gray-700">Grupo Privado</label>
                    </div>
                    
                    <button 
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 mt-2"
                    >
                        {submitting ? 'Creando...' : 'Crear Grupo'}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};
