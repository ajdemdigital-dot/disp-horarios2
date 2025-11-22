
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { User, MatchingResult, UserRole, BatchRule } from '../types';
import { IconSchedule, IconClock, IconLock, IconCalendar, IconTrash, IconRobot, IconEye, IconEyeOff, IconPrinter, IconTrending } from '../components/Icons';
import { generateICal, exportToCSV } from '../utils/exportUtils';
import { ContactRequestModal } from '../components/ContactRequestModal';

interface AvailabilityProps {
    currentUser: User;
}

interface CourseSession {
    id: string;
    date: string; // YYYY-MM-DD
    startTime: string;
    endTime: string;
    dayName: string;
    isConflict: boolean;
    conflictReason?: string;
}

const DAYS_OF_WEEK = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT_DAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

// --- SIMULATED AI PARSER ---
const simulateAIParse = (text: string): Partial<BatchRule> | null => {
    const lower = text.toLowerCase();
    const rule: Partial<BatchRule> = { daysOfWeek: [] };

    // Detect days
    if (lower.includes('lunes')) rule.daysOfWeek?.push(1);
    if (lower.includes('martes')) rule.daysOfWeek?.push(2);
    if (lower.includes('miércoles') || lower.includes('miercoles')) rule.daysOfWeek?.push(3);
    if (lower.includes('jueves')) rule.daysOfWeek?.push(4);
    if (lower.includes('viernes')) rule.daysOfWeek?.push(5);

    // Detect times (simple regex)
    const timeRegex = /(\d{1,2})[:\.]?(\d{2})?\s*(a|hasta|-)\s*(\d{1,2})[:\.]?(\d{2})?/;
    const match = lower.match(timeRegex);
    if (match) {
        // Very basic parsing, assuming format like "10 a 12"
        rule.startTime = `${match[1].padStart(2,'0')}:00`;
        rule.endTime = `${match[4].padStart(2,'0')}:00`;
    }

    if (rule.daysOfWeek?.length === 0) return null;
    return rule;
};

export const Availability: React.FC<AvailabilityProps> = ({ currentUser }) => {
    const isCoordinator = currentUser.role === UserRole.COORDINATOR || currentUser.role === UserRole.ADMIN;
    
    // Toggle Modes
    const [viewMode, setViewMode] = useState<'TEACHER' | 'COORDINATOR'>(isCoordinator ? 'COORDINATOR' : 'TEACHER');

    // --- TEACHER MODE STATES ---
    const [aiInput, setAiInput] = useState('');
    const [isProcessingAI, setIsProcessingAI] = useState(false);
    const [courseName, setCourseName] = useState('');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date(new Date().setMonth(new Date().getMonth() + 3)).toISOString().split('T')[0]);
    const [selectedDays, setSelectedDays] = useState<number[]>([]);
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('11:00');
    const [weekType, setWeekType] = useState<'ALL' | 'ODD' | 'EVEN'>('ALL');
    const [bufferMinutes, setBufferMinutes] = useState(0);
    const [sessions, setSessions] = useState<CourseSession[]>([]);
    const [showSessions, setShowSessions] = useState(false);
    
    // US-PRIV-001: State for persistent contact visibility
    const [contactVisibility, setContactVisibility] = useState<'ALL' | 'COORDINATOR' | 'NONE'>('COORDINATOR');
    const [loadingPrivacy, setLoadingPrivacy] = useState(false);

    // --- COORDINATOR MODE STATES ---
    const [matchResults, setMatchResults] = useState<MatchingResult[]>([]);
    const [searching, setSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [pendingRequests, setPendingRequests] = useState<string[]>([]);

    // --- CONTACT REQUEST MODAL STATE ---
    const [requestModalUser, setRequestModalUser] = useState<User | null>(null);

    // US-MET-001: Own Metrics State
    const [myMetrics, setMyMetrics] = useState<any>({ flexibilityScore: 0, reliabilityScore: 0 });

    // Load initial data (Privacy & Metrics)
    useEffect(() => {
        if (currentUser.id) {
            fetchPrivacySettings();
            fetchMyMetrics();
        }
    }, [currentUser.id]);

    const fetchPrivacySettings = async () => {
        setLoadingPrivacy(true);
        const { data } = await supabase
            .from('profiles')
            .select('contact_visibility')
            .eq('id', currentUser.id)
            .single();
        if (data) {
            setContactVisibility(data.contact_visibility || 'COORDINATOR');
        }
        setLoadingPrivacy(false);
    };

    const fetchMyMetrics = async () => {
        const { data } = await supabase
            .from('user_metrics')
            .select('*')
            .eq('user_id', currentUser.id)
            .single();
        if (data) {
            setMyMetrics({
                flexibilityScore: data.flexibility_score,
                reliabilityScore: data.reliability_score,
                occupancyRate: data.occupancy_rate
            });
        }
    };

    // --- HANDLERS TEACHER ---

    const handleAIParse = () => {
        if (!aiInput.trim()) return;
        setIsProcessingAI(true);
        setTimeout(() => {
            const result = simulateAIParse(aiInput);
            if (result) {
                if (result.daysOfWeek) setSelectedDays(result.daysOfWeek);
                if (result.startTime) setStartTime(result.startTime);
                if (result.endTime) setEndTime(result.endTime);
                alert("IA: He detectado días y horas. Por favor revisa las fechas.");
            } else {
                alert("IA: No pude entender el texto. Intenta formato: 'Lunes y Jueves de 10 a 12'");
            }
            setIsProcessingAI(false);
        }, 1500);
    };

    const toggleDay = (dayIndex: number) => {
        if (selectedDays.includes(dayIndex)) setSelectedDays(selectedDays.filter(d => d !== dayIndex));
        else setSelectedDays([...selectedDays, dayIndex].sort());
    };

    // US-PRIV-001: Persist Privacy Setting
    const handleToggleVisibility = async () => {
        const nextState = contactVisibility === 'ALL' ? 'COORDINATOR' : (contactVisibility === 'COORDINATOR' ? 'NONE' : 'ALL');
        
        // Optimistic UI
        setContactVisibility(nextState);

        const { error } = await supabase
            .from('profiles')
            .update({ contact_visibility: nextState })
            .eq('id', currentUser.id);

        if (error) {
            alert("Error guardando privacidad: " + error.message);
            fetchPrivacySettings(); // Revert on error
        }
    };

    // Generate Sessions with "Complex Logic" (Odd/Even weeks + Conflicts)
    const generatePreview = async () => {
        if (selectedDays.length === 0) { alert("Selecciona días"); return; }
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        const newSessions: CourseSession[] = [];
        let current = new Date(start);
        
        // Fetch existing overrides to check conflicts
        const { data: existingOverrides } = await supabase
            .from('availability_overrides')
            .select('date, start_time, end_time')
            .eq('user_id', currentUser.id)
            .eq('is_available', false);

        while (current <= end) {
            const dayOfWeek = current.getDay();
            // Week Number calculation (ISO)
            const oneJan = new Date(current.getFullYear(), 0, 1);
            const numberOfDays = Math.floor((current.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
            const weekNum = Math.ceil((current.getDay() + 1 + numberOfDays) / 7);
            const isOdd = weekNum % 2 !== 0;

            const matchesWeekType = weekType === 'ALL' || (weekType === 'ODD' && isOdd) || (weekType === 'EVEN' && !isOdd);

            if (selectedDays.includes(dayOfWeek) && matchesWeekType) {
                const dateStr = current.toISOString().split('T')[0];
                
                // Conflict Detection
                const conflict = existingOverrides?.find((ov: any) => ov.date === dateStr); // Simple check, should check time overlap too

                newSessions.push({
                    id: Math.random().toString(36).substr(2, 9),
                    date: dateStr,
                    startTime,
                    endTime,
                    dayName: DAYS_OF_WEEK[dayOfWeek],
                    isConflict: !!conflict,
                    conflictReason: conflict ? 'Ya tienes una clase' : undefined
                });
            }
            current.setDate(current.getDate() + 1);
        }
        setSessions(newSessions);
        setShowSessions(true);
    };

    const handleSaveSessions = async () => {
        // Filter out sessions marked by user to remove or conflicts
        const validSessions = sessions.filter(s => !s.isConflict); // Auto-remove conflicts for MVP simplicity
        
        const inserts = validSessions.map(s => ({
            user_id: currentUser.id,
            date: s.date,
            start_time: s.startTime,
            end_time: s.endTime,
            is_available: false // Busy
        }));

        const { error } = await supabase.from('availability_overrides').insert(inserts);
        if (error) alert("Error: " + error.message);
        else {
            alert(`Se han agendado ${inserts.length} sesiones. Las conflictivas se omitieron.`);
            setSessions([]);
            setShowSessions(false);
        }
    };

    const removeSession = (id: string) => {
        setSessions(sessions.filter(s => s.id !== id));
    };

    const handleExport = async (type: 'BUSY' | 'FREE') => {
        // US-REP-001: Implementation
        const { data: overrides } = await supabase
            .from('availability_overrides')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('is_available', false);

        if (!overrides || overrides.length === 0) {
            alert("No tienes ocupación registrada para exportar.");
            return;
        }

        if (type === 'BUSY') {
            // Export iCal
            const events = overrides.map((ov: any) => ({
                title: 'Ocupado (IOE-Colab)',
                start: new Date(`${ov.date}T${ov.start_time}`),
                end: new Date(`${ov.date}T${ov.end_time}`),
                description: 'Bloqueo de disponibilidad gestionado en IOE-Colab'
            }));
            generateICal(events, `mi_agenda_ioe_${new Date().toISOString().split('T')[0]}`);
        } else {
            // Export CSV (Reporte de Ocupación para MVP, Huecos Libres requires more logic)
            const csvData = overrides.map((ov: any) => ({
                Fecha: ov.date,
                Inicio: ov.start_time,
                Fin: ov.end_time,
                Estado: 'Ocupado'
            }));
            exportToCSV(csvData, `reporte_ocupacion_${new Date().toISOString().split('T')[0]}`);
        }
    };

    // --- HANDLERS COORDINATOR ---
    const runMatching = async () => {
        setSearching(true);
        setMatchResults([]);
        
        // Load my pending requests
        const { data: requests } = await supabase
            .from('contact_requests')
            .select('target_user_id')
            .eq('requester_id', currentUser.id)
            .in('status', ['PENDING', 'APPROVED']);
        
        const pendingSet = requests ? requests.map((r: any) => r.target_user_id) : [];
        setPendingRequests(pendingSet);

        // US-MET-001: Fetch real profiles AND metrics
        const { data: profiles } = await supabase
            .from('profiles')
            .select(`
                *,
                user_metrics (*)
            `);

        if (profiles) {
            const results: MatchingResult[] = profiles.map((p: any) => {
                // Use real metrics or defaults
                const metrics = p.user_metrics?.[0] || { 
                    flexibility_score: 1, 
                    reliability_score: 50, 
                    response_time_hours: 48, 
                    occupancy_rate: 0 
                };
                
                return {
                    user: { 
                        ...p, 
                        name: p.full_name, 
                        role: p.role, 
                        avatarUrl: p.avatar_url, 
                        specialization: p.specialization || [],
                        contactVisibility: p.contact_visibility || 'COORDINATOR'
                    },
                    matchPercentage: Math.floor(Math.random() * 40) + 60, // Still random match logic for now as it depends on input query
                    availableSessions: 0, // Would calculate based on schedule diff
                    totalSessions: 0,
                    conflicts: [],
                    metrics: {
                        flexibilityScore: metrics.flexibility_score,
                        reliabilityScore: metrics.reliability_score,
                        responseTime: metrics.response_time_hours,
                        occupancyRate: metrics.occupancy_rate
                    }
                };
            });
            
            // Sort by Flexibility for Coordinator view
            results.sort((a, b) => (b.metrics?.flexibilityScore || 0) - (a.metrics?.flexibilityScore || 0));
            setMatchResults(results);
            setHasSearched(true);
        }
        setSearching(false);
    };

    const handleContactAction = (result: MatchingResult) => {
        // US-PRIV-002: Implementation
        if (result.user.contactVisibility === 'NONE') {
            setRequestModalUser(result.user);
        } else {
            alert(`Datos de contacto de ${result.user.name}:\nEmail: (Simulado) ${result.user.name.toLowerCase().replace(' ','.')}@ioecolab.edu`);
        }
    };

    const isPending = (userId: string) => pendingRequests.includes(userId);

    return (
        <div className="max-w-7xl mx-auto pb-12">
            {/* Header & Mode Switch */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <IconSchedule className="w-8 h-8 text-blue-600" />
                        Gestión de Tiempo
                    </h2>
                    <p className="text-gray-500 text-sm">Planifica cursos, gestiona tu privacidad y optimiza tu agenda.</p>
                </div>
                
                {isCoordinator && (
                    <div className="bg-gray-100 p-1 rounded-lg flex w-full md:w-auto">
                        <button 
                            onClick={() => setViewMode('TEACHER')}
                            className={`flex-1 md:flex-none px-4 py-2 text-sm font-bold rounded-md transition-all ${viewMode === 'TEACHER' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}
                        >
                            Mi Agenda
                        </button>
                        <button 
                            onClick={() => setViewMode('COORDINATOR')}
                            className={`flex-1 md:flex-none px-4 py-2 text-sm font-bold rounded-md transition-all ${viewMode === 'COORDINATOR' ? 'bg-white shadow text-purple-600' : 'text-gray-500'}`}
                        >
                            Coordinación
                        </button>
                    </div>
                )}
            </div>

            {/* --- TEACHER VIEW --- */}
            {viewMode === 'TEACHER' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* Left: Quick Load & Metrics */}
                    <div className="lg:col-span-4 space-y-6">
                        
                        {/* Personal Metrics Card */}
                        <div className="bg-white p-5 rounded-xl shadow-sm border border-blue-100">
                            <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                                <IconTrending className="w-5 h-5 text-blue-500" /> Mis Métricas
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-blue-50 p-3 rounded-lg text-center">
                                    <p className="text-xs text-blue-600 font-bold uppercase">Flexibilidad</p>
                                    <p className="text-2xl font-bold text-blue-800">{myMetrics.flexibilityScore}/5</p>
                                </div>
                                <div className="bg-green-50 p-3 rounded-lg text-center">
                                    <p className="text-xs text-green-600 font-bold uppercase">Fiabilidad</p>
                                    <p className="text-2xl font-bold text-green-800">{myMetrics.reliabilityScore}%</p>
                                </div>
                            </div>
                            
                            {/* US-PRIV-001: Persistent Visibility Toggle */}
                            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                                <span className="text-sm text-gray-600 font-medium">Visibilidad</span>
                                <button 
                                    onClick={handleToggleVisibility}
                                    disabled={loadingPrivacy}
                                    title="Cambiar: Publico -> Coordinador -> Privado"
                                    className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded transition-colors ${
                                        contactVisibility === 'ALL' ? 'bg-green-100 text-green-700' : 
                                        contactVisibility === 'COORDINATOR' ? 'bg-blue-100 text-blue-700' : 
                                        'bg-red-100 text-red-700'
                                    }`}
                                >
                                    {contactVisibility === 'ALL' && <IconEye className="w-3 h-3" />}
                                    {contactVisibility === 'COORDINATOR' && <IconLock className="w-3 h-3" />}
                                    {contactVisibility === 'NONE' && <IconEyeOff className="w-3 h-3" />}
                                    
                                    {contactVisibility === 'ALL' ? 'Pública' : 
                                     contactVisibility === 'COORDINATOR' ? 'Solo Coord.' : 
                                     'Privada'}
                                </button>
                            </div>
                        </div>

                        {/* AI Quick Load */}
                        <div className="bg-gradient-to-br from-purple-600 to-blue-600 p-6 rounded-xl shadow-lg text-white">
                            <div className="flex items-center gap-2 mb-2">
                                <IconRobot className="w-6 h-6" />
                                <h3 className="font-bold text-lg">Asistente IA</h3>
                            </div>
                            <p className="text-blue-100 text-sm mb-4">
                                Pega el texto de un email o sílabo para configurar el curso.
                            </p>
                            <textarea 
                                value={aiInput}
                                onChange={e => setAiInput(e.target.value)}
                                placeholder="Ej: Curso de Marketing, martes y jueves de 16 a 18..."
                                className="w-full bg-white/10 border border-white/20 rounded-lg p-3 text-sm text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-white/50 h-24 resize-none"
                            />
                            <button 
                                onClick={handleAIParse}
                                disabled={isProcessingAI}
                                className="w-full mt-3 bg-white text-blue-600 font-bold py-2 rounded-lg hover:bg-blue-50 transition-colors shadow-md"
                            >
                                {isProcessingAI ? 'Analizando...' : 'Procesar Texto'}
                            </button>
                        </div>

                        {/* Export Tools */}
                        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                             <h3 className="font-bold text-gray-800 mb-3">Exportar Agenda</h3>
                             <div className="space-y-2">
                                <button onClick={() => handleExport('BUSY')} className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 transition-colors">
                                    <span>Sincronizar (iCal)</span>
                                    <IconCalendar className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleExport('FREE')} className="w-full flex items-center justify-between p-3 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 text-sm font-medium text-green-700 transition-colors">
                                    <span>Reporte Ocupación (CSV)</span>
                                    <IconPrinter className="w-4 h-4" />
                                </button>
                             </div>
                        </div>
                    </div>

                    {/* Right: Planner Form */}
                    <div className="lg:col-span-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <h3 className="text-xl font-bold text-gray-800 mb-6 pb-2 border-b border-gray-100">Planificador de Cursos</h3>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                                {/* Dates */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Nombre Curso</label>
                                        <input type="text" value={courseName} onChange={e => setCourseName(e.target.value)} className="w-full border rounded p-2 text-sm"/>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Inicio</label>
                                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full border rounded p-2 text-sm"/>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fin</label>
                                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full border rounded p-2 text-sm"/>
                                        </div>
                                    </div>
                                </div>

                                {/* Config */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Días</label>
                                        <div className="flex flex-wrap gap-1">
                                            {SHORT_DAYS.map((d, i) => (
                                                <button key={i} onClick={() => toggleDay(i)} className={`w-8 h-8 rounded text-xs font-bold border ${selectedDays.includes(i) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-500'}`}>
                                                    {d}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">De</label>
                                            <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full border rounded p-2 text-sm"/>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">A</label>
                                            <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full border rounded p-2 text-sm"/>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Advanced Config */}
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tipo de Semanas</label>
                                    <div className="flex gap-2">
                                        <button onClick={() => setWeekType('ALL')} className={`px-3 py-1 rounded text-xs font-bold border ${weekType === 'ALL' ? 'bg-white border-blue-400 text-blue-600' : 'border-transparent text-gray-500'}`}>Todas</button>
                                        <button onClick={() => setWeekType('ODD')} className={`px-3 py-1 rounded text-xs font-bold border ${weekType === 'ODD' ? 'bg-white border-blue-400 text-blue-600' : 'border-transparent text-gray-500'}`}>Impares</button>
                                        <button onClick={() => setWeekType('EVEN')} className={`px-3 py-1 rounded text-xs font-bold border ${weekType === 'EVEN' ? 'bg-white border-blue-400 text-blue-600' : 'border-transparent text-gray-500'}`}>Pares</button>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Buffer (Min)</label>
                                    <select value={bufferMinutes} onChange={e => setBufferMinutes(Number(e.target.value))} className="w-full border rounded p-1.5 text-sm bg-white">
                                        <option value="0">Sin buffer</option>
                                        <option value="10">10 min</option>
                                        <option value="20">20 min</option>
                                    </select>
                                </div>
                            </div>

                            <button 
                                onClick={generatePreview}
                                className="w-full bg-gray-800 text-white py-3 rounded-lg font-bold hover:bg-gray-900 transition-colors"
                            >
                                Previsualizar Matriz
                            </button>

                            {/* Session Matrix Preview */}
                            {showSessions && (
                                <div className="mt-6 border-t border-gray-100 pt-6 animate-fade-in">
                                    <h4 className="font-bold text-gray-700 mb-4 flex justify-between">
                                        <span>Sesiones ({sessions.length})</span>
                                        <span className="text-xs text-red-500 font-normal">
                                            {sessions.filter(s => s.isConflict).length} conflictos
                                        </span>
                                    </h4>
                                    
                                    {/* Scrollable Container for Mobile */}
                                    <div className="overflow-x-auto pb-2">
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto min-w-[300px]">
                                            {sessions.map(sess => (
                                                <div key={sess.id} className={`p-2 rounded border text-xs relative group ${sess.isConflict ? 'bg-red-50 border-red-300' : 'bg-blue-50 border-blue-200'}`}>
                                                    <div className="font-bold text-gray-800">{sess.date}</div>
                                                    <div className="text-gray-500">{sess.dayName.substring(0,3)} {sess.startTime}</div>
                                                    {sess.isConflict && <div className="text-red-600 font-bold text-[10px] mt-1">{sess.conflictReason}</div>}
                                                    
                                                    <button 
                                                        onClick={() => removeSession(sess.id)}
                                                        className="absolute top-1 right-1 bg-white rounded-full p-0.5 shadow opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-50"
                                                    >
                                                        <IconTrash className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <button 
                                        onClick={handleSaveSessions}
                                        className="w-full mt-4 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 shadow-lg"
                                    >
                                        Confirmar Agenda
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* --- COORDINATOR VIEW --- */}
            {viewMode === 'COORDINATOR' && (
                <div className="space-y-8">
                    
                    {/* Ranking & Search */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                            <h3 className="font-bold text-xl text-gray-800">Ranking de Disponibilidad</h3>
                            <button 
                                onClick={runMatching}
                                disabled={searching}
                                className="w-full md:w-auto bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50"
                            >
                                {searching ? 'Calculando...' : 'Actualizar Ranking'}
                            </button>
                        </div>

                        {matchResults.length > 0 && (
                            <div className="overflow-x-auto pb-4">
                                <table className="w-full text-sm text-left min-w-[700px]">
                                    <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3">Docente</th>
                                            <th className="px-4 py-3">Flexibilidad</th>
                                            <th className="px-4 py-3">Ocupación</th>
                                            <th className="px-4 py-3">Fiabilidad</th>
                                            <th className="px-4 py-3">Resp. Media</th>
                                            <th className="px-4 py-3">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {matchResults.map((res, idx) => (
                                            <tr key={idx} className="border-b hover:bg-gray-50">
                                                <td className="px-4 py-4 font-medium text-gray-900 flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold shrink-0">
                                                        {res.user.name.charAt(0)}
                                                    </div>
                                                    {res.user.name}
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex text-yellow-400">
                                                        {'★'.repeat(res.metrics?.flexibilityScore || 0)}
                                                        <span className="text-gray-300">{'★'.repeat(5 - (res.metrics?.flexibilityScore || 0))}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-200">
                                                        <div className={`h-1.5 rounded-full ${res.metrics?.occupancyRate! > 80 ? 'bg-red-600' : 'bg-green-600'}`} style={{width: `${res.metrics?.occupancyRate}%`}}></div>
                                                    </div>
                                                    <span className="text-xs text-gray-500 mt-1">{res.metrics?.occupancyRate}%</span>
                                                </td>
                                                <td className="px-4 py-4 font-bold text-gray-700">{res.metrics?.reliabilityScore}%</td>
                                                <td className="px-4 py-4 text-gray-500">{res.metrics?.responseTime}h</td>
                                                <td className="px-4 py-4">
                                                    {res.user.contactVisibility === 'NONE' ? (
                                                        <button 
                                                            onClick={() => handleContactAction(res)}
                                                            disabled={isPending(res.user.id)}
                                                            className={`px-3 py-1 rounded text-xs font-bold flex items-center gap-1 ${
                                                                isPending(res.user.id) 
                                                                ? 'bg-yellow-100 text-yellow-700 cursor-not-allowed' 
                                                                : 'bg-gray-800 text-white hover:bg-black'
                                                            }`}
                                                        >
                                                            {isPending(res.user.id) ? (
                                                                <><span>Pendiente</span> <IconClock className="w-3 h-3"/></>
                                                            ) : (
                                                                <><span>Solicitar</span> <IconLock className="w-3 h-3"/></>
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <button 
                                                            onClick={() => handleContactAction(res)}
                                                            className="text-blue-600 hover:underline text-xs font-bold"
                                                        >
                                                            Ver Datos
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {!searching && matchResults.length === 0 && !hasSearched && (
                            <div className="text-center py-12 text-gray-400">
                                <IconRobot className="w-12 h-12 mx-auto mb-2 opacity-20" />
                                <p>Pulsa "Actualizar Ranking" para analizar.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* INTEGRATED CONTACT REQUEST MODAL */}
            {requestModalUser && (
                <ContactRequestModal 
                    isOpen={!!requestModalUser}
                    onClose={() => setRequestModalUser(null)}
                    requesterId={currentUser.id}
                    targetUser={requestModalUser}
                />
            )}
        </div>
    );
};
