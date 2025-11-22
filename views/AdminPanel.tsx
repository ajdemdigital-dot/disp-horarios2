
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { UserRole, User, Report } from '../types';
import { IconShield, IconFlag, IconCheck, IconX, IconUser } from '../components/Icons';

interface AdminPanelProps {
    currentUser: User;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ currentUser }) => {
    const [activeTab, setActiveTab] = useState<'USERS' | 'MODERATION'>('USERS');
    
    // Users State
    const [users, setUsers] = useState<User[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Moderation State
    const [reports, setReports] = useState<Report[]>([]);
    const [loadingReports, setLoadingReports] = useState(false);

    useEffect(() => {
        if (currentUser.role === UserRole.ADMIN) {
            if (activeTab === 'USERS') fetchUsers();
            else fetchReports();
        }
    }, [activeTab]);

    // --- USERS LOGIC ---
    const fetchUsers = async () => {
        setLoadingUsers(true);
        const { data } = await supabase.from('profiles').select('*').order('full_name');
        if (data) {
            const mapped: User[] = data.map((u: any) => ({
                id: u.id, name: u.full_name, email: '', role: u.role, avatarUrl: u.avatar_url, points: 0, specialization: u.specialization
            }));
            setUsers(mapped);
        }
        setLoadingUsers(false);
    };

    const handleRoleChange = async (userId: string, newRole: UserRole) => {
        if (!window.confirm(`¿Cambiar rol a ${newRole}?`)) return;
        const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
        if (error) alert("Error: " + error.message);
        else setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    };

    // --- MODERATION LOGIC ---
    const fetchReports = async () => {
        setLoadingReports(true);
        // Join with reporter name, target content would need separate queries or complex view. 
        // For MVP we just show IDs or simple fetches.
        const { data, error } = await supabase
            .from('reports')
            .select(`*, reporter:profiles(full_name)`)
            .order('created_at', { ascending: false });

        if (data) {
            const mapped: Report[] = data.map((r: any) => ({
                id: r.id,
                reporterId: r.reporter_id,
                reporterName: r.reporter?.full_name,
                targetType: r.target_type,
                targetId: r.target_id,
                reason: r.reason,
                status: r.status,
                createdAt: r.created_at
            }));
            setReports(mapped);
        }
        setLoadingReports(false);
    };

    const handleResolveReport = async (reportId: string, action: 'RESOLVE' | 'DISMISS') => {
        const status = action === 'RESOLVE' ? 'RESOLVED' : 'DISMISSED';
        const { error } = await supabase.from('reports').update({ status }).eq('id', reportId);
        
        if (error) alert("Error: " + error.message);
        else {
            setReports(reports.map(r => r.id === reportId ? { ...r, status } : r));
            if (action === 'RESOLVE') {
                alert("Reporte marcado como resuelto. (Nota: La eliminación del contenido debe hacerse manualmente por ahora)");
            }
        }
    };

    const filteredUsers = users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const pendingReports = reports.filter(r => r.status === 'PENDING');
    const historyReports = reports.filter(r => r.status !== 'PENDING');

    if (currentUser.role !== UserRole.ADMIN) {
        return <div className="p-10 text-center text-red-500 font-bold">Acceso Denegado.</div>;
    }

    return (
        <div className="max-w-6xl mx-auto">
            <div className="mb-8 flex items-center gap-4">
                <div className="bg-slate-800 p-3 rounded-full text-white">
                    <IconShield className="w-8 h-8" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Panel de Administración</h2>
                    <p className="text-gray-500">Centro de mando de la comunidad.</p>
                </div>
            </div>

            {/* TABS */}
            <div className="flex border-b border-gray-200 mb-6 overflow-x-auto no-scrollbar">
                <button 
                    onClick={() => setActiveTab('USERS')}
                    className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'USERS' ? 'border-slate-800 text-slate-800' : 'border-transparent text-gray-500'}`}
                >
                    <IconUser className="w-4 h-4" /> Usuarios
                </button>
                <button 
                    onClick={() => setActiveTab('MODERATION')}
                    className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'MODERATION' ? 'border-red-600 text-red-600' : 'border-transparent text-gray-500'}`}
                >
                    <IconFlag className="w-4 h-4" /> Moderación
                    {pendingReports.length > 0 && <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[10px]">{pendingReports.length}</span>}
                </button>
            </div>

            {/* CONTENT */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 min-h-[400px]">
                
                {activeTab === 'USERS' && (
                    <>
                        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                            <h3 className="font-bold text-gray-800">Directorio de Usuarios</h3>
                            <input 
                                type="text" placeholder="Buscar usuario..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                                className="border rounded-lg px-3 py-2 text-sm w-full md:w-64 focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        {loadingUsers ? <p className="text-gray-400 text-center">Cargando...</p> : (
                            <>
                                {/* Desktop Table */}
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3">Usuario</th>
                                                <th className="px-6 py-3">Rol</th>
                                                <th className="px-6 py-3">Acción</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredUsers.map(user => (
                                                <tr key={user.id} className="bg-white border-b hover:bg-gray-50">
                                                    <td className="px-6 py-4 flex items-center gap-3">
                                                        {user.avatarUrl ? <img src={user.avatarUrl} className="w-8 h-8 rounded-full object-cover"/> : <div className="w-8 h-8 bg-gray-200 rounded-full"/>}
                                                        <span className="font-medium text-gray-900">{user.name}</span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-2 py-1 rounded text-xs font-bold ${user.role === 'ADMIN' ? 'bg-red-100 text-red-800' : user.role === 'COORDINATOR' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                                                            {user.role}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <select 
                                                            value={user.role}
                                                            onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                                                            className="border rounded px-2 py-1 bg-white text-xs cursor-pointer hover:border-blue-400 focus:ring-2 focus:ring-blue-500"
                                                            disabled={user.id === currentUser.id} 
                                                        >
                                                            <option value={UserRole.TEACHER}>DOCENTE</option>
                                                            <option value={UserRole.COORDINATOR}>COORDINADOR</option>
                                                            <option value={UserRole.ADMIN}>ADMINISTRADOR</option>
                                                        </select>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Mobile Cards */}
                                <div className="md:hidden space-y-4">
                                    {filteredUsers.map(user => (
                                        <div key={user.id} className="border border-gray-200 rounded-lg p-4 flex flex-col gap-3 shadow-sm bg-gray-50">
                                            <div className="flex items-center gap-3">
                                                {user.avatarUrl ? <img src={user.avatarUrl} className="w-12 h-12 rounded-full object-cover"/> : <div className="w-12 h-12 bg-gray-200 rounded-full"/>}
                                                <div>
                                                    <p className="font-bold text-gray-900">{user.name}</p>
                                                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${user.role === 'ADMIN' ? 'bg-red-100 text-red-800' : user.role === 'COORDINATOR' ? 'bg-blue-100 text-blue-800' : 'bg-gray-200 text-gray-800'}`}>
                                                        {user.role}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="pt-3 border-t border-gray-200">
                                                <label className="text-xs text-gray-500 uppercase font-bold mb-1 block">Asignar Rol</label>
                                                <select 
                                                    value={user.role}
                                                    onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                                                    className="w-full border rounded px-3 py-2 bg-white text-sm"
                                                    disabled={user.id === currentUser.id} 
                                                >
                                                    <option value={UserRole.TEACHER}>Docente</option>
                                                    <option value={UserRole.COORDINATOR}>Coordinador</option>
                                                    <option value={UserRole.ADMIN}>Administrador</option>
                                                </select>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </>
                )}

                {activeTab === 'MODERATION' && (
                    <>
                        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <IconFlag className="w-5 h-5 text-red-500" /> Reportes Pendientes
                        </h3>
                        
                        {loadingReports ? <p className="text-gray-400 text-center">Cargando reportes...</p> : (
                            <div className="space-y-8">
                                {pendingReports.length === 0 ? (
                                    <div className="p-8 text-center border border-dashed border-green-200 bg-green-50 rounded-xl">
                                        <IconCheck className="w-8 h-8 text-green-500 mx-auto mb-2" />
                                        <p className="text-green-800 font-medium">¡Todo limpio! No hay reportes pendientes.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {pendingReports.map(rep => (
                                            <div key={rep.id} className="p-4 border border-red-100 rounded-xl bg-red-50/30 flex flex-col md:flex-row justify-between items-start gap-4">
                                                <div className="flex-1">
                                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                                        <span className="text-xs font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded uppercase">{rep.targetType}</span>
                                                        <span className="text-xs text-gray-500">Reportado por {rep.reporterName}</span>
                                                        <span className="text-xs text-gray-400">• {new Date(rep.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                    <p className="font-bold text-gray-800 text-sm mt-2">Razón: {rep.reason}</p>
                                                    <p className="text-xs text-gray-500 font-mono mt-1 break-all">ID Contenido: {rep.targetId}</p>
                                                </div>
                                                <div className="flex flex-col w-full md:w-auto gap-2 mt-2 md:mt-0">
                                                    <button 
                                                        onClick={() => handleResolveReport(rep.id, 'RESOLVE')}
                                                        className="w-full md:w-auto bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-700 flex items-center justify-center gap-1"
                                                    >
                                                        <IconCheck className="w-3 h-3" /> Resolver
                                                    </button>
                                                    <button 
                                                        onClick={() => handleResolveReport(rep.id, 'DISMISS')}
                                                        className="w-full md:w-auto bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-xs font-bold hover:bg-gray-300 flex items-center justify-center gap-1"
                                                    >
                                                        <IconX className="w-3 h-3" /> Desestimar
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {historyReports.length > 0 && (
                                    <div className="pt-8 border-t border-gray-100">
                                        <h4 className="font-bold text-gray-600 text-sm mb-4">Historial Reciente</h4>
                                        <div className="opacity-60">
                                            {historyReports.slice(0, 5).map(rep => (
                                                <div key={rep.id} className="flex justify-between text-xs py-2 border-b border-gray-50">
                                                    <span className="truncate mr-2">Reporte de {rep.reporterName} ({rep.targetType})</span>
                                                    <span className={`font-bold shrink-0 ${rep.status === 'RESOLVED' ? 'text-green-600' : 'text-gray-500'}`}>
                                                        {rep.status === 'RESOLVED' ? 'RESUELTO' : 'DESESTIMADO'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}

            </div>
        </div>
    );
};
