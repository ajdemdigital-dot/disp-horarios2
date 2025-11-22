
import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { IconFlag } from './Icons';

interface ReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetId: string;
    targetType: 'POST' | 'COMMENT';
    currentUser: any;
}

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, targetId, targetType, currentUser }) => {
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) return;
        setSubmitting(true);

        const { error } = await supabase.from('reports').insert([{
            reporter_id: currentUser.id,
            target_type: targetType,
            target_id: targetId,
            reason: reason,
            status: 'PENDING'
        }]);

        if (error) {
            alert("Error al enviar reporte: " + error.message);
        } else {
            alert("Reporte enviado. Los moderadores revisarán el contenido.");
            onClose();
        }
        setSubmitting(false);
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                <div className="bg-red-50 p-4 border-b border-red-100 flex items-center gap-3">
                    <IconFlag className="w-6 h-6 text-red-600" />
                    <h3 className="font-bold text-red-800">Reportar Contenido</h3>
                </div>
                <form onSubmit={handleSubmit} className="p-6">
                    <p className="text-sm text-gray-600 mb-4">
                        Ayúdanos a mantener la comunidad segura. ¿Por qué estás reportando este {targetType === 'POST' ? 'publicación' : 'comentario'}?
                    </p>
                    
                    <div className="space-y-2 mb-4">
                        {['Contenido ofensivo o inapropiado', 'Spam o publicidad', 'Información falsa', 'Acoso', 'Otro'].map(opt => (
                            <label key={opt} className="flex items-center gap-2 p-2 border rounded cursor-pointer hover:bg-gray-50">
                                <input 
                                    type="radio" 
                                    name="reason" 
                                    value={opt} 
                                    checked={reason === opt} 
                                    onChange={(e) => setReason(e.target.value)}
                                    className="text-red-600 focus:ring-red-500"
                                />
                                <span className="text-sm text-gray-700">{opt}</span>
                            </label>
                        ))}
                    </div>

                    <div className="flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 text-sm font-bold hover:bg-gray-100 rounded-lg">Cancelar</button>
                        <button type="submit" disabled={!reason || submitting} className="px-4 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 disabled:opacity-50">
                            {submitting ? 'Enviando...' : 'Enviar Reporte'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
