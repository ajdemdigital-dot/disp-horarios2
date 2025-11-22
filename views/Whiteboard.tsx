
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { User } from '../types';
import { IconBoard, IconTrash, IconMove } from '../components/Icons';

interface WhiteboardProps {
  currentUser: User;
}

interface Note {
  id: string;
  content: string;
  color: string;
  x: number;
  y: number;
  created_by: string;
}

const COLORS = ['#fef3c7', '#dbeafe', '#dcfce7', '#fce7f3', '#f3f4f6']; // yellow, blue, green, pink, gray

export const Whiteboard: React.FC<WhiteboardProps> = ({ currentUser }) => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  
  const [notes, setNotes] = useState<Note[]>([]);
  const [isDragging, setIsDragging] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!groupId) return;
    fetchNotes();

    // Realtime Subscription
    const channel = supabase
      .channel(`whiteboard:${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'whiteboard_elements', filter: `group_id=eq.${groupId}` }, 
      (payload) => {
          if (payload.eventType === 'INSERT') {
              setNotes(prev => [...prev, payload.new as Note]);
          } else if (payload.eventType === 'UPDATE') {
              setNotes(prev => prev.map(n => n.id === payload.new.id ? payload.new as Note : n));
          } else if (payload.eventType === 'DELETE') {
              setNotes(prev => prev.filter(n => n.id !== payload.old.id));
          }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [groupId]);

  const fetchNotes = async () => {
      const { data } = await supabase
        .from('whiteboard_elements')
        .select('*')
        .eq('group_id', groupId);
      
      if (data) setNotes(data);
  };

  const addNote = async () => {
      const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
      const { error } = await supabase.from('whiteboard_elements').insert([{
          group_id: groupId,
          content: 'Nueva Nota',
          color: randomColor,
          x: Math.random() * 200 + 50,
          y: Math.random() * 200 + 50,
          created_by: currentUser.id
      }]);
      if (error) console.error(error);
  };

  const updateNotePosition = async (id: string, x: number, y: number) => {
      // Local update optimization is handled by drag event, this is final save
      await supabase.from('whiteboard_elements').update({ x, y }).eq('id', id);
  };

  const updateNoteContent = async (id: string, content: string) => {
      await supabase.from('whiteboard_elements').update({ content }).eq('id', id);
  };

  const toggleNoteColor = async (note: Note) => {
      const currentIndex = COLORS.indexOf(note.color);
      const nextColor = COLORS[(currentIndex + 1) % COLORS.length];
      
      // Optimistic
      setNotes(prev => prev.map(n => n.id === note.id ? { ...n, color: nextColor } : n));
      
      await supabase.from('whiteboard_elements').update({ color: nextColor }).eq('id', note.id);
  };

  const deleteNote = async (id: string) => {
      await supabase.from('whiteboard_elements').delete().eq('id', id);
  };

  // Drag Logic
  const handleMouseDown = (e: React.MouseEvent, note: Note) => {
      e.stopPropagation();
      setIsDragging(note.id);
      const rect = (e.target as HTMLElement).closest('.note-card')?.getBoundingClientRect();
      if (rect) {
          setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!isDragging || !containerRef.current) return;
      
      const containerRect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - containerRect.left - dragOffset.x;
      const y = e.clientY - containerRect.top - dragOffset.y;

      setNotes(prev => prev.map(n => n.id === isDragging ? { ...n, x, y } : n));
  };

  const handleMouseUp = () => {
      if (isDragging) {
          const note = notes.find(n => n.id === isDragging);
          if (note) updateNotePosition(note.id, note.x, note.y);
          setIsDragging(null);
      }
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col">
        <div className="bg-white p-4 border-b border-gray-200 flex justify-between items-center shadow-sm z-10">
            <div className="flex items-center gap-3">
                <button onClick={() => navigate(`/groups/${groupId}`)} className="text-gray-500 hover:text-gray-700 font-bold">&larr; Volver</button>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <IconBoard className="w-6 h-6 text-purple-600" />
                    Muro de Lluvia de Ideas
                </h2>
            </div>
            <div className="flex items-center gap-4">
                <p className="text-xs text-gray-400 hidden md:block">💡 Tip: Doble clic en una nota para cambiar su color</p>
                <button onClick={addNote} className="bg-purple-600 text-white px-4 py-2 rounded-lg font-bold shadow hover:bg-purple-700 transition-colors">
                    + Añadir Nota
                </button>
            </div>
        </div>

        <div 
            ref={containerRef}
            className="flex-1 bg-slate-100 relative overflow-hidden cursor-grab active:cursor-grabbing"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}
        >
            {notes.map(note => (
                <div
                    key={note.id}
                    className="note-card absolute w-48 shadow-md rounded-lg p-3 flex flex-col group transition-shadow hover:shadow-xl border border-black/5"
                    style={{ left: note.x, top: note.y, backgroundColor: note.color }}
                    onDoubleClick={(e) => { e.stopPropagation(); toggleNoteColor(note); }}
                >
                    <div 
                        className="h-6 w-full cursor-move flex justify-between items-center opacity-50 hover:opacity-100"
                        onMouseDown={(e) => handleMouseDown(e, note)}
                    >
                        <IconMove className="w-4 h-4 text-gray-600" />
                        <button onClick={() => deleteNote(note.id)} className="text-red-500 hover:bg-red-100 rounded p-0.5">
                            <IconTrash className="w-3 h-3" />
                        </button>
                    </div>
                    <textarea 
                        value={note.content}
                        onChange={(e) => {
                            setNotes(prev => prev.map(n => n.id === note.id ? { ...n, content: e.target.value } : n));
                        }}
                        onBlur={(e) => updateNoteContent(note.id, e.target.value)}
                        className="bg-transparent w-full h-24 resize-none outline-none text-sm text-gray-800 font-medium mt-1"
                    />
                    <div className="text-[10px] text-gray-500 text-right mt-1 opacity-50">
                        {note.created_by === currentUser.id ? 'Tú' : 'Otro'}
                    </div>
                </div>
            ))}
            
            {notes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center opacity-30">
                        <IconBoard className="w-24 h-24 mx-auto text-gray-400 mb-4" />
                        <p className="text-xl font-bold text-gray-500">El muro está vacío.</p>
                        <p>Añade una nota para comenzar a colaborar.</p>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};
