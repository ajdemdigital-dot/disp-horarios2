
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { User, MentorshipRequest } from '../types';
import { IconMentorship, IconUser, IconChat } from '../components/Icons';

interface MentoringProps {
  currentUser: User;
}

export const Mentoring: React.FC<MentoringProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<'FIND' | 'REQUESTS'>('FIND');
  const [mentors, setMentors] = useState<User[]>([]);
  const [requests, setRequests] = useState<MentorshipRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [specializationFilter, setSpecializationFilter] = useState('');
  
  // Modal Request
  const [selectedMentor, setSelectedMentor] = useState<User | null>(null);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activeTab === 'FIND') fetchMentors();
    else fetchRequests();
  }, [activeTab]);

  const fetchMentors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('is_mentor', true)
      .neq('id', currentUser.id); // No mostrarse a uno mismo

    if (data) {
      const mapped: User[] = data.map((u: any) => ({
        id: u.id,
        name: u.full_name,
        email: '',
        role: u.role,
        avatarUrl: u.avatar_url,
        specialization: u.specialization || [],
        points: u.points || 0,
        bio: u.bio
      }));
      setMentors(mapped);
    }
    setLoading(false);
  };

  const fetchRequests = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('mentorship_requests')
      .select(`
        *,
        mentor:profiles!mentorship_requests_mentor_id_fkey(full_name, avatar_url),
        student:profiles!mentorship_requests_student_id_fkey(full_name, avatar_url)
      `)
      .order('created_at', { ascending: false });

    if (data) {
      const mapped: MentorshipRequest[] = data.map((r: any) => ({
        id: r.id,
        mentorId: r.mentor_id,
        studentId: r.student_id,
        status: r.status,
        message: r.message,
        createdAt: r.created_at,
        mentor: r.mentor,
        student: r.student
      }));
      setRequests(mapped);
    }
    setLoading(false);
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    setSubmitting(true);

    const { error } = await supabase.from('mentorship_requests').insert([{
      mentor_id: selectedMentor.id,
      student_id: currentUser.id,
      message,
      status: 'PENDING'
    }]);

    if (error) alert(error.message);
    else {
      setSelectedMentor(null);
      setMessage('');
      alert('Solicitud enviada con éxito');
    }
    setSubmitting(false);
  };

  const updateRequestStatus = async (id: string, status: 'ACCEPTED' | 'REJECTED') => {
    const { error } = await supabase
      .from('mentorship_requests')
      .update({ status })
      .eq('id', id);
    
    if (error) alert(error.message);
    else fetchRequests();
  };

  const filteredMentors = mentors.filter(m => 
    !specializationFilter || m.specialization?.some(s => s.toLowerCase().includes(specializationFilter.toLowerCase()))
  );

  const incomingRequests = requests.filter(r => r.mentorId === currentUser.id);
  const outgoingRequests = requests.filter(r => r.studentId === currentUser.id);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8 flex justify-between items-end">
        <div className="flex items-center gap-4">
          <div className="bg-purple-100 p-3 rounded-full text-purple-600">
            <IconMentorship className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Programa de Mentoría</h2>
            <p className="text-gray-500">Conecta con expertos y comparte conocimiento.</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button 
          onClick={() => setActiveTab('FIND')}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
            activeTab === 'FIND' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'
          }`}
        >
          Buscar Mentores
        </button>
        <button 
          onClick={() => setActiveTab('REQUESTS')}
          className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
            activeTab === 'REQUESTS' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'
          }`}
        >
          Mis Solicitudes
          {(incomingRequests.filter(r => r.status === 'PENDING').length > 0) && (
             <span className="ml-2 bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">
               {incomingRequests.filter(r => r.status === 'PENDING').length}
             </span>
          )}
        </button>
      </div>

      {activeTab === 'FIND' && (
        <>
          {/* Filters */}
          <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex gap-4 items-center">
            <input 
              type="text" 
              placeholder="Filtrar por especialidad (ej. IA, Ciberseguridad)..." 
              value={specializationFilter}
              onChange={e => setSpecializationFilter(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Grid */}
          {loading ? (
             <p className="text-center py-10 text-gray-500">Cargando mentores...</p>
          ) : filteredMentors.length === 0 ? (
             <div className="text-center py-16 bg-white rounded-xl border border-dashed">
               <p className="text-gray-500">No se encontraron mentores disponibles.</p>
               <p className="text-sm text-gray-400 mt-2">¡Sé el primero en ofrecerte como mentor en tu perfil!</p>
             </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMentors.map(mentor => (
                <div key={mentor.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                       {mentor.avatarUrl ? (
                         <img src={mentor.avatarUrl} className="w-12 h-12 rounded-full object-cover" />
                       ) : (
                         <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-bold">
                           {mentor.name.charAt(0)}
                         </div>
                       )}
                       <div>
                         <h3 className="font-bold text-gray-900">{mentor.name}</h3>
                         <p className="text-xs text-gray-500 bg-gray-100 inline-block px-2 py-0.5 rounded-full mt-1">
                           {mentor.points} pts
                         </p>
                       </div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 line-clamp-2 mb-3 min-h-[40px]">
                      {mentor.bio || "Sin biografía disponible."}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {mentor.specialization?.map(s => (
                        <span key={s} className="text-[10px] font-bold uppercase bg-blue-50 text-blue-600 px-2 py-1 rounded">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={() => setSelectedMentor(mentor)}
                    className="w-full py-2 bg-purple-600 text-white rounded-lg font-bold hover:bg-purple-700 transition-colors text-sm"
                  >
                    Solicitar Mentoría
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'REQUESTS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Solicitudes Recibidas */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-purple-50">
               <h3 className="font-bold text-purple-800">Solicitudes Recibidas (Como Mentor)</h3>
             </div>
             <div className="p-4 space-y-4">
               {incomingRequests.length === 0 ? (
                 <p className="text-center text-gray-400 text-sm py-4">No tienes solicitudes pendientes.</p>
               ) : (
                 incomingRequests.map(req => (
                   <div key={req.id} className="border border-gray-100 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                           {req.student?.avatar_url ? <img src={req.student.avatar_url} className="w-6 h-6 rounded-full"/> : <div className="w-6 h-6 bg-gray-200 rounded-full"/>}
                           <span className="font-bold text-sm">{req.student?.full_name}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded ${
                          req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          req.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>{req.status === 'PENDING' ? 'PENDIENTE' : req.status === 'ACCEPTED' ? 'ACEPTADA' : 'RECHAZADA'}</span>
                      </div>
                      <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded italic mb-3">"{req.message}"</p>
                      
                      {req.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <button onClick={() => updateRequestStatus(req.id, 'ACCEPTED')} className="flex-1 py-1 bg-green-600 text-white text-xs font-bold rounded hover:bg-green-700">Aceptar</button>
                          <button onClick={() => updateRequestStatus(req.id, 'REJECTED')} className="flex-1 py-1 bg-gray-200 text-gray-700 text-xs font-bold rounded hover:bg-gray-300">Rechazar</button>
                        </div>
                      )}
                      {req.status === 'ACCEPTED' && (
                        <button className="w-full py-1 border border-blue-200 text-blue-600 text-xs font-bold rounded hover:bg-blue-50">
                           Iniciar Chat
                        </button>
                      )}
                   </div>
                 ))
               )}
             </div>
          </div>

          {/* Solicitudes Enviadas */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="p-4 border-b border-gray-100 bg-blue-50">
               <h3 className="font-bold text-blue-800">Solicitudes Enviadas (Como Estudiante)</h3>
             </div>
             <div className="p-4 space-y-4">
               {outgoingRequests.length === 0 ? (
                 <p className="text-center text-gray-400 text-sm py-4">No has enviado solicitudes.</p>
               ) : (
                 outgoingRequests.map(req => (
                   <div key={req.id} className="border border-gray-100 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                           <span className="text-xs text-gray-500">Para:</span>
                           <span className="font-bold text-sm">{req.mentor?.full_name}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded ${
                          req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          req.status === 'ACCEPTED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>{req.status === 'PENDING' ? 'PENDIENTE' : req.status === 'ACCEPTED' ? 'ACEPTADA' : 'RECHAZADA'}</span>
                      </div>
                      <p className="text-xs text-gray-400 mb-1">{new Date(req.createdAt).toLocaleDateString()}</p>
                      <p className="text-sm text-gray-600 mb-2">"{req.message}"</p>
                   </div>
                 ))
               )}
             </div>
          </div>

        </div>
      )}

      {/* Modal Request */}
      {selectedMentor && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
           <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                 <h3 className="font-bold text-lg">Solicitar Mentoría</h3>
                 <button onClick={() => setSelectedMentor(null)} className="text-gray-400">&times;</button>
              </div>
              <form onSubmit={handleSendRequest} className="p-6 space-y-4">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center font-bold text-gray-500">
                       {selectedMentor.name.charAt(0)}
                    </div>
                    <div>
                       <p className="font-bold">{selectedMentor.name}</p>
                       <p className="text-xs text-gray-500">Experto en {selectedMentor.specialization?.[0] || 'General'}</p>
                    </div>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mensaje</label>
                    <textarea 
                       value={message}
                       onChange={e => setMessage(e.target.value)}
                       placeholder="Hola, me gustaría recibir orientación sobre..."
                       className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none h-32"
                       required
                    />
                 </div>
                 <button 
                    type="submit" 
                    disabled={submitting}
                    className="w-full bg-purple-600 text-white font-bold py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50"
                 >
                    {submitting ? 'Enviando...' : 'Enviar Solicitud'}
                 </button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};
