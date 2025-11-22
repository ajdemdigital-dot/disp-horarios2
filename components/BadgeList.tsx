
import React from 'react';
import { Badge } from '../types';
import { IconTrophy } from './Icons';

interface BadgeListProps {
    badges: Badge[];
    emptyMessage?: string;
}

export const BadgeList: React.FC<BadgeListProps> = ({ badges, emptyMessage = "Aún no tienes insignias." }) => {
    if (badges.length === 0) {
        return (
            <div className="text-center p-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <IconTrophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">{emptyMessage}</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {badges.map(badge => (
                <div key={badge.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center hover:shadow-md transition-shadow relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-300 via-orange-300 to-yellow-300"></div>
                    
                    <div className="text-4xl mb-2 animate-bounce-slow">{badge.icon}</div>
                    <h4 className="font-bold text-gray-800 text-sm leading-tight mb-1">{badge.name}</h4>
                    <p className="text-[10px] text-gray-500">{badge.description}</p>
                    
                    {badge.awardedAt && (
                        <span className="mt-2 text-[9px] text-gray-400 uppercase bg-gray-50 px-1.5 py-0.5 rounded">
                            {new Date(badge.awardedAt).toLocaleDateString()}
                        </span>
                    )}
                </div>
            ))}
        </div>
    );
};
