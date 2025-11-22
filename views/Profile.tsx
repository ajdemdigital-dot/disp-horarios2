
import React, { useState, useEffect, useRef } from 'react';
import { User, AvailabilityPattern, AvailabilityOverride, Badge } from '../types';
import { supabase } from '../supabaseClient';
import { CATEGORIES } from '../constants';
import { IconSchedule, IconCalendar, IconRotateCcw, IconTrash, IconEdit, IconTrophy, IconRobot } from '../components/Icons';
import { BadgeList } from '../components/BadgeList';

interface ProfileProps {
  currentUser: User;
  onProfileUpdate: () => void;
}

interface HistoryAction {
    type: 'INSERT' | 'DELETE';
    table: 'availability_patterns' | 'availability_overrides';
    data: any; 
    timestamp: number;
}

interface BatchPreviewItem {
    id: string; 
    date: string;
    start: string;
    end: string;
    dayName: string;
}

const DAYS_OF_WEEK = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT_DAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const getLocalDateStr = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const Profile: React.FC<ProfileProps> = ({ currentUser, onProfileUpdate }) => {
  // --- Profile Editing ---
  const [isEditing, setIsEditing] = useState(false);
  const [specialization, setSpecialization] = useState<string[]>(currentUser.specialization || []);
  
  // --- AI Settings (US-TECH-005) ---
  const [aiProvider, setAiProvider] = useState<'GEMINI' | 'LOCAL'>(currentUser.imageProvider || 'GEMINI');
  const [localEndpoint, setLocalEndpoint] = useState(currentUser.localImageEndpoint || 'http://127.0.0.1:7865/v1/generation');

  // --- Badges State ---
  const [badges, setBadges] = useState<Badge[]>([]);

  // --- Availability States ---
  const [patterns, setPatterns] = useState<AvailabilityPattern[]>([]);
  const [overrides, setOverrides] = useState<AvailabilityOverride[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  // --- History (Undo) State ---
  const [history, setHistory] = useState<HistoryAction[]>([]);

  // --- Form States ---
  const [formType, setFormType] = useState<'RECURRENT' | 'BATCH' | 'SINGLE'>('RECURRENT');
  const formRef = useRef<HTMLDivElement>(null);
  
  // Form Recurrent (Single Day)
  const [recDay, setRecDay] = useState(1);
  const [recStart, setRecStart] = useState('09:00');
  const [recEnd, setRecEnd] = useState('11:00');
  const [recStartDate, setRecStartDate] = useState(getLocalDateStr(new Date()));
  const [recEndDate, setRecEndDate] = useState(getLocalDateStr(new Date(new Date().setMonth(new Date().getMonth() + 4))));
  
  // Form Batch (Multi Day)
  const [batchDays, setBatchDays] = useState<number[]>([1, 3, 5]); 
  const [batchStart, setBatchStart] = useState('09:00');
  const [batchEnd, setBatchEnd] = useState('14:00');
  const [batchStartDate, setBatchStartDate] = useState(getLocalDateStr(new Date()));
  const [batchEndDate, setBatchEndDate] = useState(getLocalDateStr(new Date(new Date().setMonth(new Date().getMonth() + 2))));
  
  // Batch Preview State
  const [batchPreview, setBatchPreview] = useState<BatchPreviewItem[]>([]);
  const [showBatchPreview, setShowBatchPreview] = useState(false);

  // Form Single
  const [singleDate, setSingleDate] = useState(getLocalDateStr(new Date()));
  const [singleStart, setSingleStart] = useState('09:00');
  const [singleEnd, setSingleEnd] = useState('11:00');

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setSpecialization(currentUser.specialization || []);
    setAiProvider(currentUser.imageProvider || 'GEMINI');
    setLocalEndpoint(currentUser.localImageEndpoint || 'http://127.0.0.1:7865/v1/generation');
  }, [currentUser]);

  useEffect(() => {
    fetchAvailability();
    fetchBadges();
  }, [currentUser.id]);

  const fetchBadges = async () => {
      const { data } = await supabase
        .from('user_badges')
        .select(`
            awarded_at,
            badge:badges (*)
        `)
        .eq('user_id', currentUser.id);
      
      if (data) {
          const mappedBadges: Badge[] = data.map((item: any) => ({
              id: item.badge.id,
              name: item.badge.name,
              description: item.badge.description,
              icon: item.badge.icon,
              requiredPoints: item.badge.required_points,
              category: item.badge.category,
              awardedAt: item.awarded_at
          }));
          setBadges(mappedBadges);
      }
  };

  const fetchAvailability = async () => {
      setLoadingSchedule(true);
      const { data: pData } = await supabase.from('availability_patterns').select('*').eq('user_id', currentUser.id);
      if (pData) {
          const defaultStart = getLocalDateStr(new Date(new Date().getFullYear(), 0, 1)); 
          const defaultEnd = getLocalDateStr(new Date(new Date().getFullYear() + 5, 11, 31)); 

          setPatterns(pData.map((p: any) => ({
              id: p.id,
              userId: p.user_id,
              dayOfWeek: p.day_of_week,
              startTime: p.start_time,
              endTime: p.end_time,
              startDate: p.start_date || defaultStart,
              endDate: p.end_date || defaultEnd
          })));
      }

      const { data: oData } = await supabase.from('availability_overrides').select('*').eq('user_id', currentUser.id);
      if (oData) {
          setOverrides(oData.map((o: any) => ({
              id: o.id,
              userId: o.user_id,
              date: o.date,
              startTime: o.start_time,
              endTime: o.end_time,
              isAvailable: o.is_available
          })));
      }
      setLoadingSchedule(false);
  };

  const addToHistory = (action: HistoryAction) => {
      setHistory(prev => [...prev, action]);
  };

  const handleUndo = async () => {
      if (history.length === 0) return;
      
      const lastAction = history[history.length - 1];
      setIsSaving(true); 

      let error = null;

      if (lastAction.type === 'INSERT') {
          if (Array.isArray(lastAction.data)) {
               const ids = lastAction.data.map(d => d.id);
               const { error: e } = await supabase.from(lastAction.table).delete().in('id', ids);
               error = e;
          } else {
               const { error: e } = await supabase.from(lastAction.table).delete().eq('id', lastAction.data.id);
               error = e;
          }

      } else if (lastAction.type === 'DELETE') {
          const { error: e } = await supabase.from(lastAction.table).insert(lastAction.data);
          error = e;
      }

      if (error) {
          alert("Error al deshacer: " + error.message);
      } else {
          setHistory(prev => prev.slice(0, -1)); 
          fetchAvailability();
      }
      setIsSaving(false);
  };

  const handleSaveProfile = async () => {
      const { error } = await supabase
          .from('profiles')
          .update({ 
              specialization,
              image_provider: aiProvider,
              local_image_endpoint: localEndpoint
          })
          .eq('id', currentUser.id);
      
      if(error) alert("Error: " + error.message);
      else { 
          setIsEditing(false); 
          onProfileUpdate(); 
      }
  };

  const toggleSpecialization = (cat: string) => {
    if (specialization.includes(cat)) setSpecialization(specialization.filter(s => s !== cat));
    else if (specialization.length < 5) setSpecialization([...specialization, cat]);
  };

  const handleSaveRecurrent = async () => {
      setIsSaving(true);
      const payload = {
          user_id: currentUser.id,
          day_of_week: recDay,
          start_time: recStart,
          end_time: recEnd,
          start_date: recStartDate,
          end_date: recEndDate
      };
      
      const { data, error } = await supabase
          .from('availability_patterns')
          .insert([payload])
          .select();

      if (error) alert(error.message);
      else { 
          if(data) addToHistory({ type: 'INSERT', table: 'availability_patterns', data: data[0], timestamp: Date.now() });
          fetchAvailability(); 
          alert("Horario recurrente guardado."); 
      }
      setIsSaving(false);
  };

  const handlePreviewBatch = () => {
      if (batchDays.length === 0) {
          alert("Por favor selecciona al menos un día de la semana.");
          return;
      }

      const previewItems: BatchPreviewItem[] = [];
      const start = new Date(batchStartDate);
      const end = new Date(batchEndDate);
      let current = new Date(start);

      while (current <= end) {
          const dayOfWeek = current.getDay();
          if (batchDays.includes(dayOfWeek)) {
              previewItems.push({
                  id: Math.random().toString(36).substr(2, 9),
                  date: getLocalDateStr(current),
                  start: batchStart,
                  end: batchEnd,
                  dayName: SHORT_DAYS[dayOfWeek]
              });
          }
          current.setDate(current.getDate() + 1);
      }

      setBatchPreview(previewItems);
      setShowBatchPreview(true);
      setCurrentDate(new Date(batchStartDate));
  };

  const handleRemoveFromPreview = (id: string) => {
      setBatchPreview(prev => prev.filter(item => item.id !== id));
  };

  const handleConfirmBatch = async () => {
      if (batchPreview.length === 0) return;
      setIsSaving(true);
      
      const inserts = batchPreview.map(item => ({
          user_id: currentUser.id,
          date: item.date,
          start_time: item.start,
          end_time: item.end,
          is_available: false
      }));

      const { data, error } = await supabase.from('availability_overrides').insert(inserts).select();
      
      if (error) alert("Error al guardar lote: " + error.message);
      else { 
          if(data) addToHistory({ type: 'INSERT', table: 'availability_overrides', data: data, timestamp: Date.now() });
          fetchAvailability(); 
          setShowBatchPreview(false);
          setBatchPreview([]);
          alert(`Se han añadido ${inserts.length} bloqueos de ocupación.`); 
      }
      setIsSaving(false);
  };

  const toggleBatchDay = (dayIndex: number) => {
      if (batchDays.includes(dayIndex)) {
          setBatchDays(batchDays.filter(d => d !== dayIndex));
      } else {
          setBatchDays([...batchDays, dayIndex]);
      }
      setShowBatchPreview(false);
  };

  const handleSaveSingle = async () => {
      setIsSaving(true);
      const payload = {
          user_id: currentUser.id,
          date: singleDate,
          start_time: singleStart,
          end_time: singleEnd,
          is_available: false 
      };
      const { data, error } = await supabase.from('availability_overrides').insert([payload]).select();

      if (error) alert(error.message);
      else { 
          if(data) addToHistory({ type: 'INSERT', table: 'availability_overrides', data: data[0], timestamp: Date.now() });
          fetchAvailability(); 
          alert("Clase suelta guardada."); 
      }
      setIsSaving(false);
  };

  const handleDeletePattern = async (id: string, data: any) => {
      const { error } = await supabase.from('availability_patterns').delete().eq('id', id);
      if (!error) {
          addToHistory({ type: 'DELETE', table: 'availability_patterns', data: data, timestamp: Date.now() });
          fetchAvailability();
      }
  };

  const handleDeleteOverride = async (id: string, data: any) => {
      const { error } = await supabase.from('availability_overrides').delete().eq('id', id);
      if (!error) {
          addToHistory({ type: 'DELETE', table: 'availability_overrides', data: data, timestamp: Date.now() });
          fetchAvailability();
      }
  };

  const handleEditPattern = (p: AvailabilityPattern) => {
      setFormType('RECURRENT');
      setRecDay(p.dayOfWeek);
      setRecStart(p.startTime);
      setRecEnd(p.endTime);
      setRecStartDate(p.startDate);
      setRecEndDate(p.endDate);
      formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getDaysInMonth = (year: number, month: number) => {
      const date = new Date(year, month, 1);
      const days = [];
      while (date.getMonth() === month) {
          days.push(new Date(date));
          date.setDate(date.getDate() + 1);
      }
      return days;
  };

  const handleDateClick = (dateStr: string) => {
      setFormType('SINGLE');
      setSingleDate(dateStr);
      formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const generateCalendarEvents = (date: Date) => {
      const year = date.getFullYear();
      const month = date.getMonth();
      const days = getDaysInMonth(year, month);
      
      if (!days || days.length === 0) return { padding: [], calendarGrid: [] };

      const firstDayIndex = days[0].getDay(); 
      const padding = Array(firstDayIndex).fill(null);

      const calendarGrid = days.map(day => {
          const dateStr = getLocalDateStr(day);
          const dayOfWeek = day.getDay();
          
          const activePatterns = patterns.filter(p => 
             p.dayOfWeek === dayOfWeek && 
             (p.startDate ? dateStr >= p.startDate : true) && 
             (p.endDate ? dateStr <= p.endDate : true)
          );

          const activeOverride = overrides.find(o => o.date === dateStr);
          const activePreviews = batchPreview.filter(item => item.date === dateStr);

          return {
              date: day,
              dateStr,
              patterns: activePatterns,
              override: activeOverride,
              previews: activePreviews
          };
      });

      return { padding, calendarGrid };
  };

  const { padding, calendarGrid } = generateCalendarEvents(currentDate);

  return (
    <div className="max-w-6xl mx-auto">
      
      {/* --- PROFILE HEADER --- */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
              {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
              ) : (
                  <div className="w-20 h-20 rounded-full bg-slate-200 flex items-center justify-center text-3xl font-bold text-slate-500">
                      {currentUser.name.charAt(0)}
                  </div>
              )}
              <div>
                  <h1 className="text-2xl font-bold text-gray-900">{currentUser.name}</h1>
                  <p className="text-gray-500 text-sm mb-2">{currentUser.email}</p>
                  <div className="flex gap-1 flex-wrap">
                      {currentUser.specialization?.length > 0 
                        ? currentUser.specialization.map(s => <span key={s} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100 font-medium">{s}</span>)
                        : <span className="text-xs text-gray-400 italic">Sin áreas definidas</span>
                      }
                  </div>
                  {currentUser.imageProvider === 'LOCAL' && (
                      <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 border border-gray-200 text-[10px] text-gray-600 font-mono">
                          <IconRobot className="w-3 h-3" />
                          IA Local Activa
                      </div>
                  )}
              </div>
          </div>
          <button onClick={() => setIsEditing(!isEditing)} className="w-full md:w-auto text-sm bg-white border border-gray-300 text-gray-700 font-bold px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
            {isEditing ? 'Cerrar Edición' : 'Editar Perfil'}
          </button>
      </div>

      {/* --- BADGES & ACHIEVEMENTS --- */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8 overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-yellow-50/50 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <IconTrophy className="w-5 h-5 text-yellow-500" />
                  Logros y Reconocimientos
              </h3>
              <span className="text-xs font-bold bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full">
                  {currentUser.points} Puntos
              </span>
          </div>
          <div className="p-6">
              <BadgeList badges={badges} />
          </div>
      </div>

      {isEditing && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-200 mb-8 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Especialidades */}
                  <div>
                    <h3 className="font-bold mb-3 text-gray-800">Especialidades (Máx 5)</h3>
                    <div className="flex flex-wrap gap-2 mb-4">
                            {CATEGORIES.map(cat => (
                                <button 
                                    key={cat} 
                                    onClick={() => toggleSpecialization(cat)} 
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                        specialization.includes(cat) 
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                    </div>
                  </div>

                  {/* Configuración de IA */}
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <h3 className="font-bold mb-3 text-gray-800 flex items-center gap-2">
                          <IconRobot className="w-5 h-5 text-purple-600" /> 
                          Configuración de IA Generativa
                      </h3>
                      <div className="space-y-3">
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Proveedor de Imágenes</label>
                              <div className="flex gap-2">
                                  <button 
                                    onClick={() => setAiProvider('GEMINI')}
                                    className={`flex-1 py-2 px-3 rounded text-xs font-bold border ${aiProvider === 'GEMINI' ? 'bg-white border-purple-500 text-purple-700 shadow-sm' : 'bg-slate-100 text-gray-500 border-transparent'}`}
                                  >
                                      Nube (Google Gemini)
                                  </button>
                                  <button 
                                    onClick={() => setAiProvider('LOCAL')}
                                    className={`flex-1 py-2 px-3 rounded text-xs font-bold border ${aiProvider === 'LOCAL' ? 'bg-white border-green-500 text-green-700 shadow-sm' : 'bg-slate-100 text-gray-500 border-transparent'}`}
                                  >
                                      Local (Fooocus/SD)
                                  </button>
                              </div>
                          </div>
                          
                          {aiProvider === 'LOCAL' && (
                              <div className="animate-fade-in">
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">URL del Servidor Local</label>
                                  <input 
                                    type="text" 
                                    value={localEndpoint}
                                    onChange={(e) => setLocalEndpoint(e.target.value)}
                                    placeholder="http://127.0.0.1:7865/v1/generation"
                                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm font-mono text-gray-600 focus:ring-2 focus:ring-green-500 outline-none"
                                  />
                                  <p className="text-[10px] text-gray-400 mt-1">
                                      Asegúrate de que tu servidor Fooocus o SD esté corriendo con flag <code>--cors-allow-origins=*</code>
                                  </p>
                              </div>
                          )}
                      </div>
                  </div>
              </div>

              <div className="flex justify-end mt-6 border-t border-gray-100 pt-4">
                <button onClick={handleSaveProfile} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 shadow">
                    Guardar Cambios
                </button>
              </div>
          </div>
      )}

      {/* --- AVAILABILITY SECTION --- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Calendar & Schedule View */}
          <div className="lg:col-span-8">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <div className="flex items-center gap-2">
                          <IconCalendar className="w-5 h-5 text-blue-600" />
                          <h2 className="font-bold text-gray-800">Mi Calendario de Clases</h2>
                      </div>
                      <div className="flex items-center gap-4">
                          {/* Undo Button */}
                          <button 
                             onClick={handleUndo}
                             disabled={history.length === 0}
                             className="flex items-center gap-1 text-xs font-bold text-gray-600 bg-white border border-gray-300 px-3 py-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                             title="Deshacer última acción"
                          >
                             <IconRotateCcw className="w-3 h-3" /> Deshacer ({history.length})
                          </button>

                          <div className="flex gap-2 items-center">
                            <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))} className="p-1 hover:bg-gray-200 rounded font-bold text-gray-600">&lt;</button>
                            <span className="font-bold text-gray-800 w-32 text-center">{MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}</span>
                            <button onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))} className="p-1 hover:bg-gray-200 rounded font-bold text-gray-600">&gt;</button>
                          </div>
                      </div>
                  </div>

                  {/* Calendar Grid */}
                  <div className="p-6">
                      {loadingSchedule ? (
                          <div className="h-64 flex items-center justify-center text-gray-400">Cargando horarios...</div>
                      ) : (
                        <>
                          <div className="grid grid-cols-7 mb-2 text-center">
                              {DAYS_OF_WEEK.map(d => <div key={d} className="text-xs font-bold text-gray-400 uppercase">{d.slice(0,3)}</div>)}
                          </div>
                          <div className="grid grid-cols-7 gap-2">
                              {padding.map((_, i) => <div key={`pad-${i}`} className="aspect-square"></div>)}
                              {calendarGrid.map((cell, i) => {
                                  const hasEvents = cell.patterns.length > 0 || cell.override || cell.previews.length > 0;
                                  const isToday = getLocalDateStr(new Date()) === cell.dateStr;
                                  const isSelected = formType === 'SINGLE' && singleDate === cell.dateStr;
                                  
                                  return (
                                      <div 
                                        key={i} 
                                        onClick={(e) => {
                                            if ((e.target as HTMLElement).closest('button')) return;
                                            handleDateClick(cell.dateStr);
                                        }}
                                        className={`min-h-[80px] border rounded-lg p-1 relative transition-colors cursor-pointer group ${
                                            isSelected 
                                            ? 'border-orange-500 ring-2 ring-orange-100 z-10 bg-orange-50' 
                                            : isToday 
                                                ? 'bg-blue-50/30 border-blue-200' 
                                                : 'bg-white border-gray-100 hover:border-blue-300'
                                        }`}
                                      >
                                          <div className={`text-xs font-bold mb-1 flex justify-between ${isToday ? 'text-blue-600' : isSelected ? 'text-orange-600' : 'text-gray-400'}`}>
                                              <span>{cell.date.getDate()}</span>
                                          </div>
                                          
                                          <div className="space-y-1">
                                            {/* Batch Previews (Provisionales) */}
                                            {cell.previews.map(previewItem => (
                                                <div key={previewItem.id} className="group/item relative bg-purple-50 text-purple-700 text-[9px] px-1 py-0.5 rounded font-bold border border-purple-300 border-dashed flex justify-between items-center">
                                                    <span>{previewItem.start.slice(0,5)}*</span>
                                                    <button 
                                                        onClick={() => handleRemoveFromPreview(previewItem.id)}
                                                        className="hidden group-hover/item:block bg-white rounded-full p-0.5 text-red-500 hover:bg-red-100 shadow-sm"
                                                        title="Eliminar del lote provisional"
                                                    >
                                                        <IconTrash className="w-2 h-2" />
                                                    </button>
                                                </div>
                                            ))}

                                            {/* Overrides (Single Classes) */}
                                            {cell.override && (
                                                <div className="group/item relative bg-orange-100 text-orange-700 text-[9px] px-1 py-0.5 rounded font-bold border border-orange-200 flex justify-between items-center">
                                                    <span>{cell.override.startTime.slice(0,5)}</span>
                                                    <button 
                                                        onClick={() => cell.override && handleDeleteOverride(cell.override.id!, { ...cell.override, user_id: cell.override.userId })}
                                                        className="hidden group-hover/item:block bg-white rounded-full p-0.5 text-red-500 hover:bg-red-100"
                                                    >
                                                        <IconTrash className="w-2 h-2" />
                                                    </button>
                                                </div>
                                            )}

                                            {/* Patterns (Recurrent) */}
                                            {cell.patterns.map(p => (
                                                <div key={p.id} className="group/item relative bg-blue-100 text-blue-700 text-[9px] px-1 py-0.5 rounded font-bold border border-blue-200 flex justify-between items-center">
                                                    <span>{p.startTime.slice(0,5)}</span>
                                                    <div className="hidden group-hover/item:flex gap-1">
                                                        <button 
                                                            onClick={() => handleEditPattern(p)}
                                                            className="bg-white rounded-full p-0.5 text-blue-500 hover:bg-blue-100"
                                                            title="Copiar a formulario"
                                                        >
                                                            <IconEdit className="w-2 h-2" />
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeletePattern(p.id!, { ...p, user_id: p.userId, day_of_week: p.dayOfWeek, start_time: p.startTime, end_time: p.endTime, start_date: p.startDate, end_date: p.endDate })}
                                                            className="bg-white rounded-full p-0.5 text-red-500 hover:bg-red-100"
                                                            title="Eliminar"
                                                        >
                                                            <IconTrash className="w-2 h-2" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                          </div>

                                          {/* Empty State Helper */}
                                          {!hasEvents && !isSelected && <div className="absolute inset-0 flex items-center justify-center text-gray-200 opacity-0 group-hover:opacity-100 text-lg font-bold select-none pointer-events-none">+</div>}
                                      </div>
                                  );
                              })}
                          </div>
                          <div className="flex justify-between items-center mt-2">
                            <p className="text-[10px] text-gray-400 italic">
                                (*) = Provisional (No guardado)
                            </p>
                          </div>
                        </>
                      )}
                  </div>
              </div>

              {/* List View (Simplified) */}
              <div className="mt-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                 <div className="flex justify-between items-center mb-2">
                     <h4 className="text-xs font-bold text-gray-400 uppercase">Resumen de Actividad</h4>
                 </div>
                 <div className="text-xs text-gray-500">
                     {history.length > 0 
                        ? <span className="text-green-600">Tienes {history.length} acciones en el historial que puedes deshacer.</span>
                        : "No hay acciones recientes para deshacer."
                     }
                 </div>
              </div>
          </div>

          {/* Right: Add Form */}
          <div className="lg:col-span-4" ref={formRef}>
              <div className={`bg-white rounded-xl shadow-lg border-2 p-6 sticky top-6 transition-colors ${formType === 'SINGLE' ? 'border-orange-300' : 'border-blue-200'}`}>
                  
                  <div className="mb-6 border-b border-gray-100 pb-4">
                      <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2 mb-1">
                          <IconSchedule className="w-5 h-5 text-gray-700" /> 
                          Gestión de Ocupación
                      </h3>
                      <p className="text-xs text-gray-500 leading-relaxed">
                        Define cuándo tienes <strong>CLASE</strong> u ocupación.
                      </p>
                  </div>
                  
                  <div className="flex border-b border-gray-200 mb-6 overflow-x-auto no-scrollbar gap-4">
                      <button 
                        onClick={() => setFormType('RECURRENT')} 
                        className={`pb-2 text-sm font-bold text-center whitespace-nowrap transition-colors relative ${formType === 'RECURRENT' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                      >
                          Semanal
                          {formType === 'RECURRENT' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></div>}
                      </button>
                      <button 
                        onClick={() => setFormType('BATCH')} 
                        className={`pb-2 text-sm font-bold text-center whitespace-nowrap transition-colors relative ${formType === 'BATCH' ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'}`}
                      >
                          Carga Masiva
                          {formType === 'BATCH' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-600 rounded-t-full"></div>}
                      </button>
                      <button 
                        onClick={() => setFormType('SINGLE')} 
                        className={`pb-2 text-sm font-bold text-center whitespace-nowrap transition-colors relative ${formType === 'SINGLE' ? 'text-orange-500' : 'text-gray-400 hover:text-gray-600'}`}
                      >
                          Clase Suelta
                          {formType === 'SINGLE' && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-orange-500 rounded-t-full"></div>}
                      </button>
                  </div>

                  {formType === 'RECURRENT' && (
                      <div className="space-y-4 animate-fade-in">
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Día de la Semana</label>
                              <select value={recDay} onChange={e => setRecDay(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                                  {DAYS_OF_WEEK.map((d, i) => <option key={i} value={i}>{d}</option>)}
                              </select>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Inicio</label>
                                  <input type="time" value={recStart} onChange={e => setRecStart(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fin</label>
                                  <input type="time" value={recEnd} onChange={e => setRecEnd(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                              </div>
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Periodo de Vigencia</label>
                              <div className="grid grid-cols-2 gap-2">
                                  <input type="date" value={recStartDate} onChange={e => setRecStartDate(e.target.value)} className="w-full border rounded-lg px-2 py-2 text-xs"/>
                                  <input type="date" value={recEndDate} onChange={e => setRecEndDate(e.target.value)} className="w-full border rounded-lg px-2 py-2 text-xs"/>
                              </div>
                          </div>
                          <button onClick={handleSaveRecurrent} disabled={isSaving} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition-colors disabled:opacity-50">
                              {isSaving ? 'Guardando...' : 'Añadir Horario'}
                          </button>
                      </div>
                  )}

                  {formType === 'BATCH' && (
                      <div className="space-y-4 animate-fade-in">
                          
                          {/* Config Section */}
                          <div className={`space-y-4 ${showBatchPreview ? 'opacity-50 pointer-events-none' : ''}`}>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-2">Días</label>
                                  <div className="flex justify-between gap-1">
                                    {SHORT_DAYS.map((d, i) => (
                                        <button
                                            key={i}
                                            onClick={() => toggleBatchDay(i)}
                                            className={`w-8 h-8 rounded-full text-xs font-bold border transition-all ${
                                                batchDays.includes(i) 
                                                ? 'bg-blue-600 text-white border-blue-600 scale-110 shadow-sm' 
                                                : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
                                            }`}
                                        >
                                            {d}
                                        </button>
                                    ))}
                                  </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Inicio</label>
                                      <input type="time" value={batchStart} onChange={e => { setBatchStart(e.target.value); setShowBatchPreview(false); }} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fin</label>
                                      <input type="time" value={batchEnd} onChange={e => { setBatchEnd(e.target.value); setShowBatchPreview(false); }} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                                  </div>
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Vigencia</label>
                                  <div className="grid grid-cols-2 gap-2">
                                      <input type="date" value={batchStartDate} onChange={e => { setBatchStartDate(e.target.value); setShowBatchPreview(false); }} className="w-full border rounded-lg px-2 py-2 text-xs"/>
                                      <input type="date" value={batchEndDate} onChange={e => { setBatchEndDate(e.target.value); setShowBatchPreview(false); }} className="w-full border rounded-lg px-2 py-2 text-xs"/>
                                  </div>
                              </div>
                          </div>

                          {/* Preview Button */}
                          {!showBatchPreview && (
                              <button 
                                onClick={handlePreviewBatch} 
                                className="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition-colors"
                              >
                                  Previsualizar en Calendario
                              </button>
                          )}

                          {/* Preview Grid (Summary) */}
                          {showBatchPreview && (
                            <div className="mt-4 border-t border-gray-100 pt-4 animate-fade-in">
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-purple-700">Vista Previa ({batchPreview.length})</label>
                                    <button onClick={() => setShowBatchPreview(false)} className="text-xs text-blue-600 underline">Editar Filtros</button>
                                </div>
                                
                                <p className="text-[10px] text-gray-500 mb-3">
                                    Verifica los días marcados en el calendario de la izquierda.
                                </p>

                                <div className="grid grid-cols-3 gap-2 mb-4 max-h-48 overflow-y-auto p-1">
                                    {batchPreview.map(item => (
                                        <div key={item.id} className="bg-purple-50 border border-purple-200 border-dashed rounded p-2 relative group">
                                            <div className="text-[10px] font-bold text-purple-800">{item.dayName.substring(0,3)} {item.date.slice(8)}</div>
                                            <div className="text-[9px] text-purple-600">{item.start}-{item.end}</div>
                                            <button 
                                                onClick={() => handleRemoveFromPreview(item.id)}
                                                className="absolute -top-1 -right-1 bg-red-200 text-red-700 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-300"
                                            >
                                                <IconTrash className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <button 
                                    onClick={handleConfirmBatch} 
                                    disabled={isSaving || batchPreview.length === 0} 
                                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition-colors disabled:opacity-50"
                                >
                                    {isSaving ? 'Guardando...' : 'Confirmar Bloqueo'}
                                </button>
                            </div>
                          )}
                      </div>
                  )}

                  {formType === 'SINGLE' && (
                      <div className="space-y-4 animate-fade-in">
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fecha Específica</label>
                              <input type="date" value={singleDate} onChange={e => setSingleDate(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm bg-orange-50 border-orange-200 focus:ring-2 focus:ring-orange-500 outline-none"/>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Inicio</label>
                                  <input type="time" value={singleStart} onChange={e => setSingleStart(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fin</label>
                                  <input type="time" value={singleEnd} onChange={e => setSingleEnd(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/>
                              </div>
                          </div>
                          <button onClick={handleSaveSingle} disabled={isSaving} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2.5 rounded-lg text-sm shadow-md transition-colors disabled:opacity-50">
                              {isSaving ? 'Guardando...' : 'Marcar Ocupado'}
                          </button>
                      </div>
                  )}
              </div>
          </div>

      </div>
    </div>
  );
};
