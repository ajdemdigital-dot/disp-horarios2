
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { CalendarEvent, EventType, User } from '../types';
import { IconCalendar, IconClock } from '../components/Icons';

interface CalendarProps {
  currentUser: User;
}

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export const Calendar: React.FC<CalendarProps> = ({ currentUser }) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('10:00');
  const [type, setType] = useState<EventType>(EventType.MEETING);
  const [link, setLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select(`
        *,
        creator:profiles (full_name)
      `)
      .order('event_date', { ascending: true });

    if (data) {
      const mapped: CalendarEvent[] = data.map((item: any) => ({
        id: item.id,
        creatorId: item.creator_id,
        creatorName: item.creator?.full_name || 'Desconocido',
        title: item.title,
        description: item.description,
        eventDate: item.event_date,
        type: item.type,
        link: item.link,
        createdAt: item.created_at
      }));
      setEvents(mapped);
    }
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    // Combine date and time
    const fullDate = new Date(`${eventDate}T${eventTime}:00`).toISOString();

    const { error } = await supabase.from('events').insert([
      {
        creator_id: currentUser.id,
        title,
        description,
        event_date: fullDate,
        type,
        link
      }
    ]);

    if (error) {
      alert('Error al crear evento: ' + error.message);
    } else {
      setIsModalOpen(false);
      resetForm();
      fetchEvents();
    }
    setSubmitting(false);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setLink('');
    setType(EventType.MEETING);
  };

  // Calendar Grid Logic
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    // Empty slots for previous month
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    // Days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const days = getDaysInMonth(currentDate);

  const hasEvent = (day: Date) => {
    return events.some(e => new Date(e.eventDate).toDateString() === day.toDateString());
  };

  const selectedDayEvents = selectedDate 
    ? events.filter(e => new Date(e.eventDate).toDateString() === selectedDate.toDateString())
    : [];
  
  // Get upcoming events (next 5)
  const upcomingEvents = events
    .filter(e => new Date(e.eventDate) >= new Date())
    .slice(0, 5);

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };

  const getEventTypeColor = (type: EventType) => {
    switch(type) {
        case EventType.WEBINAR: return 'bg-purple-100 text-purple-700 border-purple-200';
        case EventType.DEADLINE: return 'bg-red-100 text-red-700 border-red-200';
        case EventType.WORKSHOP: return 'bg-blue-100 text-blue-700 border-blue-200';
        default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Calendario Colaborativo</h2>
          <p className="text-gray-500">Coordina webinars, entregas y reuniones con la comunidad.</p>
        </div>
        <button 
          onClick={() => {
            setEventDate(new Date().toISOString().split('T')[0]);
            setIsModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow transition-colors font-medium flex items-center gap-2"
        >
          <IconCalendar className="w-4 h-4" />
          Nuevo Evento
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar Grid */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex justify-between items-center mb-6">
            <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 font-bold">&lt;</button>
            <h3 className="text-lg font-bold text-gray-800 capitalize">
              {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
            </h3>
            <button onClick={() => changeMonth(1)} className="p-2 hover:bg-gray-100 rounded-full text-gray-600 font-bold">&gt;</button>
          </div>

          <div className="grid grid-cols-7 gap-2 mb-2">
            {DAYS.map(d => <div key={d} className="text-center text-sm font-medium text-gray-400 py-2">{d}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-2">
            {days.map((day, idx) => (
              <div key={idx} className="aspect-square">
                {day ? (
                   <button
                     onClick={() => setSelectedDate(day)}
                     className={`w-full h-full flex flex-col items-center justify-center rounded-lg transition-all relative border ${
                       selectedDate?.toDateString() === day.toDateString() 
                        ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' 
                        : 'hover:bg-gray-50 border-transparent text-gray-700'
                     } ${
                        day.toDateString() === new Date().toDateString() ? 'bg-yellow-50' : ''
                     }`}
                   >
                     <span className="text-sm">{day.getDate()}</span>
                     {hasEvent(day) && (
                       <div className="mt-1 flex gap-0.5">
                         <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                       </div>
                     )}
                   </button>
                ) : (
                    <div className="w-full h-full"></div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Events List */}
        <div className="space-y-6">
            {/* Selected Day Events */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <IconClock className="w-5 h-5 text-blue-500" />
                    Eventos: {selectedDate?.toLocaleDateString()}
                </h3>
                {selectedDayEvents.length > 0 ? (
                    <ul className="space-y-3">
                        {selectedDayEvents.map(ev => (
                            <li key={ev.id} className={`p-3 rounded-lg border border-l-4 ${getEventTypeColor(ev.type)}`}>
                                <div className="flex justify-between items-start">
                                    <span className="text-xs font-bold opacity-75">{new Date(ev.eventDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    <span className="text-xs font-bold px-1.5 py-0.5 bg-white bg-opacity-50 rounded">{ev.type}</span>
                                </div>
                                <h4 className="font-bold mt-1 text-sm">{ev.title}</h4>
                                <p className="text-xs mt-1 opacity-80 line-clamp-2">{ev.description}</p>
                                {ev.link && (
                                    <a href={ev.link} target="_blank" rel="noreferrer" className="text-xs mt-2 block font-bold underline hover:opacity-75">Unirse / Ver</a>
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-gray-400 italic">No hay eventos para este día.</p>
                )}
                
                {selectedDate && (
                    <button 
                        onClick={() => {
                            setEventDate(selectedDate.toISOString().split('T')[0]);
                            setIsModalOpen(true);
                        }}
                        className="w-full mt-4 py-2 text-sm border border-dashed border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 font-medium"
                    >
                        + Añadir Evento
                    </button>
                )}
            </div>

            {/* Upcoming */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <h3 className="font-bold text-gray-800 mb-4 text-sm uppercase tracking-wide text-gray-500">Próximamente</h3>
                <ul className="space-y-4">
                    {upcomingEvents.map(ev => (
                        <li key={ev.id} className="flex gap-3 border-b border-gray-100 pb-3 last:border-0">
                            <div className="flex flex-col items-center justify-center bg-gray-50 rounded-lg w-12 h-12 shrink-0 text-gray-600">
                                <span className="text-xs font-bold uppercase">{new Date(ev.eventDate).toLocaleDateString('es-ES', { month: 'short' })}</span>
                                <span className="text-sm font-bold">{new Date(ev.eventDate).getDate()}</span>
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-gray-800 line-clamp-1">{ev.title}</h4>
                                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                    <span>{new Date(ev.eventDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    <span>•</span>
                                    <span>{ev.creatorName}</span>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
      </div>

      {/* Modal Create */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-lg text-gray-800">Agendar Evento</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Título del Evento</label>
                        <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"/>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                            <input type="date" required value={eventDate} onChange={e => setEventDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
                            <input type="time" required value={eventTime} onChange={e => setEventTime(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"/>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                        <select value={type} onChange={e => setType(e.target.value as EventType)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                            {(Object.values(EventType) as string[]).map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Enlace (Opcional)</label>
                        <input type="url" placeholder="https://meet.google.com/..." value={link} onChange={e => setLink(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"/>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"/>
                    </div>
                    <button type="submit" disabled={submitting} className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        {submitting ? 'Agendando...' : 'Guardar Evento'}
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};
