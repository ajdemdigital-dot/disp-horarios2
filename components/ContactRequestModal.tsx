
import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { User } from '../types';
import { IconShield } from './Icons';

interface ContactRequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    requesterId: string;
    targetUser: User;
}

export const ContactRequestModal: React.FC<ContactRequestModalProps> = ({ isOpen, onClose, requesterId, targetUser }) => {
    const [reason, setReason] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reason.trim()) return;

        setSubmitting(true);
        try {
            const { error } = await supabase.from('contact_requests').insert([{
                requester_id: requesterId,
                target_user_id: targetUser.id,
                reason: reason,
                status: 'PENDING'
            }]);

            if (error) throw error;

            alert(`Solicitud enviada a ${targetUser.name}. Recibirás una notificación cuando responda.`);
            onClose();
        } catch (err: any) {
            alert("Error al enviar solicitud: " + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
                <div className="bg-blue-50 p-6 border-b border-blue-100 flex items-start gap-4">
                    <div className="bg-blue-100 p-2 rounded-full text-blue-600">
                        <IconShield className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Solicitar Contacto</h3>
                        <p className="text-sm text-gray-600 mt-1">
                            El perfil de <strong>{targetUser.name}</strong> es privado.
                            Envía una solicitud para ver sus datos.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                        Motivo de la solicitud <span className="text-red-500">*</span>
                    </label>
                    <textarea 
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Ej: Hola, soy coordinador del Máster en IA y necesito contactarte urgente para cubrir una baja..."
                        className="w-full border border-gray-300 rounded-lg p-3 text-sm h-32 resize-none focus:ring-2 focus:ring-blue-500 outline-none"
                        required
                    />
                    
                    <div className="flex justify-end gap-3 mt-6">
                        <button 
                            type="button" 
                            onClick={onClose}
                            className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            Cancelar
                        </button>
                        <button 
                            type="submit" 
                            disabled={submitting || !reason.trim()}
                            className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-md disabled:opacity-50"
                        >
                            {submitting ? 'Enviando...' : 'Enviar Solicitud'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
