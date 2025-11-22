
import React from 'react';

interface BarChartProps {
    data: { label: string; value: number }[];
    title: string;
    color?: string;
}

interface PieChartProps {
    data: { label: string; value: number; color: string }[];
    title: string;
}

export const BarChart: React.FC<BarChartProps> = ({ data, title, color = '#3b82f6' }) => {
    const maxValue = Math.max(...data.map(d => d.value), 1);
    
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="font-bold text-gray-700 mb-6">{title}</h3>
            <div className="space-y-3">
                {data.map((d, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                        <span className="w-24 text-right truncate font-medium text-gray-600" title={d.label}>{d.label}</span>
                        <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${(d.value / maxValue) * 100}%`, backgroundColor: color }}
                            ></div>
                        </div>
                        <span className="w-8 font-bold text-gray-700">{d.value}</span>
                    </div>
                ))}
                {data.length === 0 && <p className="text-gray-400 text-center italic">Sin datos</p>}
            </div>
        </div>
    );
};

export const PieChart: React.FC<PieChartProps> = ({ data, title }) => {
    // Calculate total for percentages
    const total = data.reduce((acc, curr) => acc + curr.value, 0);
    let currentAngle = 0;

    const slices = data.map((slice, i) => {
        const percentage = slice.value / total;
        const angle = percentage * 360;
        
        // Calculate simple SVG path for pie slice (approximate for demo)
        // Or use simple conic-gradient for pure CSS solution which is robust
        const style = {
            background: `conic-gradient(${data.map((d, idx) => {
                const start = idx === 0 ? 0 : data.slice(0, idx).reduce((a, c) => a + (c.value / total) * 100, 0);
                const end = start + (d.value / total) * 100;
                return `${d.color} ${start}% ${end}%`;
            }).join(', ')})`
        };
        return style;
    })[0]; // Only need one gradient style for the circle

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col items-center">
             <h3 className="font-bold text-gray-700 mb-6 self-start">{title}</h3>
             
             {total > 0 ? (
                 <div className="relative w-48 h-48 rounded-full" style={slices}>
                    <div className="absolute inset-0 m-auto w-32 h-32 bg-white rounded-full flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold text-gray-800">{total}</span>
                        <span className="text-xs text-gray-500 uppercase">Total</span>
                    </div>
                 </div>
             ) : (
                 <div className="w-48 h-48 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 text-sm">Sin datos</div>
             )}

             <div className="flex flex-wrap gap-4 mt-6 justify-center">
                 {data.map((d, i) => (
                     <div key={i} className="flex items-center gap-2 text-xs">
                         <span className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }}></span>
                         <span className="font-medium text-gray-600">{d.label} ({Math.round((d.value/total)*100)}%)</span>
                     </div>
                 ))}
             </div>
        </div>
    );
};
