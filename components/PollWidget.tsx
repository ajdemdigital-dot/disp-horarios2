
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { PollOption, User } from '../types';

interface PollWidgetProps {
    postId: string;
    currentUser: User | null;
}

export const PollWidget: React.FC<PollWidgetProps> = ({ postId, currentUser }) => {
    const [options, setOptions] = useState<PollOption[]>([]);
    const [userVoteId, setUserVoteId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [voting, setVoting] = useState(false);

    useEffect(() => {
        fetchPollData();
    }, [postId]);

    const fetchPollData = async () => {
        setLoading(true);
        // 1. Obtener Opciones
        const { data: optsData } = await supabase
            .from('poll_options')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (optsData) {
            const mappedOpts: PollOption[] = optsData.map((o: any) => ({
                id: o.id,
                text: o.option_text,
                votes: o.votes_count
            }));
            setOptions(mappedOpts);
        }

        // 2. Verificar si el usuario ya votó
        if (currentUser) {
            const { data: voteData } = await supabase
                .from('poll_votes')
                .select('poll_option_id')
                .eq('post_id', postId)
                .eq('user_id', currentUser.id)
                .single();
            
            if (voteData) {
                setUserVoteId(voteData.poll_option_id);
            }
        }
        setLoading(false);
    };

    const handleVote = async (optionId: string) => {
        if (!currentUser || userVoteId || voting) return;
        setVoting(true);

        // Optimistic UI Update
        setUserVoteId(optionId);
        setOptions(prev => prev.map(opt => 
            opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
        ));

        const { error } = await supabase
            .from('poll_votes')
            .insert([{
                user_id: currentUser.id,
                post_id: postId,
                poll_option_id: optionId
            }]);
        
        if (error) {
            console.error("Error voting:", error);
            // Revert optimistic update if needed, but simple alert for now
            alert("Error al registrar voto.");
            fetchPollData(); // Re-sync
        }

        setVoting(false);
    };

    const totalVotes = options.reduce((acc, curr) => acc + curr.votes, 0);

    if (loading && options.length === 0) {
        return <div className="p-4 text-sm text-gray-400">Cargando encuesta...</div>;
    }

    return (
        <div className="mt-3 bg-gray-50 p-4 rounded-lg border border-gray-200">
            <h4 className="text-xs font-bold text-gray-500 uppercase mb-3 tracking-wide">Encuesta</h4>
            <div className="space-y-2">
                {options.map(opt => {
                    const percentage = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const isSelected = userVoteId === opt.id;
                    
                    return (
                        <div key={opt.id} className="relative">
                            {/* Progress Bar Background */}
                            {userVoteId && (
                                <div 
                                    className={`absolute top-0 left-0 h-full rounded-md transition-all duration-500 ease-out ${isSelected ? 'bg-blue-100' : 'bg-gray-200'}`}
                                    style={{ width: `${percentage}%`, opacity: 0.5 }}
                                ></div>
                            )}
                            
                            <button
                                onClick={() => handleVote(opt.id)}
                                disabled={!!userVoteId || !currentUser}
                                className={`relative w-full flex justify-between items-center px-4 py-2 border rounded-md text-sm font-medium transition-all z-10 ${
                                    isSelected 
                                        ? 'border-blue-500 text-blue-800 bg-blue-50/20' 
                                        : userVoteId 
                                            ? 'border-transparent text-gray-700'
                                            : 'bg-white border-gray-300 hover:border-blue-400 hover:shadow-sm text-gray-700'
                                }`}
                            >
                                <span>{opt.text}</span>
                                {userVoteId && (
                                    <span className="font-bold text-xs">{percentage}%</span>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>
            <div className="mt-2 text-xs text-gray-400 text-right">
                {totalVotes} votos totales {userVoteId && '• Ya has votado'}
            </div>
        </div>
    );
};
