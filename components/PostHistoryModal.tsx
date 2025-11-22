
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { PostVersion } from '../types';

interface PostHistoryModalProps {
    postId: string;
    onClose: () => void;
}

export const PostHistoryModal: React.FC<PostHistoryModalProps> = ({ postId, onClose }) => {
    const [versions, setVersions] = useState<PostVersion[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHistory();
    }, [postId]);

    const fetchHistory = async () => {
        const { data, error } = await supabase
            .from('post_versions')
            .select('*')
            .eq('post_id', postId)
            .order('changed_at', { ascending: false });

        if (data) {
            const mapped: PostVersion[] = data.map((v: any) => ({
                id: v.id,
                postId: v.post_id,
                previousTitle: v.previous_title,
                previousContent: v.previous_content,
                changedAt: v.changed_at
            }));
            setVersions(mapped);
        }
        setLoading(false);
    };

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h2 className="text-lg font-bold text-gray-800">Historial de Cambios</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {loading ? (
                        <p className="text-center text-gray-500">Cargando versiones...</p>
                    ) : versions.length === 0 ? (
                        <div className="text-center py-8 border border-dashed border-gray-200 rounded-lg">
                            <p className="text-gray-500">No hay cambios registrados en esta publicación.</p>
                        </div>
                    ) : (
                        versions.map((version, index) => (
                            <div key={version.id} className="relative pl-6 border-l-2 border-gray-200 pb-6 last:pb-0 last:border-0">
                                <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-gray-300 ring-4 ring-white"></div>
                                <div className="mb-2">
                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Versión del {new Date(version.changedAt).toLocaleDateString()} a las {new Date(version.changedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </span>
                                </div>
                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                    <h4 className="font-bold text-gray-700 mb-2 text-sm">{version.previousTitle}</h4>
                                    <p className="text-gray-600 text-sm whitespace-pre-wrap">{version.previousContent}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 border-t border-gray-100 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};
