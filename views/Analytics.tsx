
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { User, PostType } from '../types';
import { BarChart, PieChart } from '../components/SimpleCharts';
import { IconTrending } from '../components/Icons';

interface AnalyticsProps {
  currentUser: User;
}

export const Analytics: React.FC<AnalyticsProps> = ({ currentUser }) => {
  const [loading, setLoading] = useState(true);
  const [tagData, setTagData] = useState<{ label: string; value: number }[]>([]);
  const [typeData, setTypeData] = useState<{ label: string; value: number; color: string }[]>([]);
  const [activityData, setActivityData] = useState<{ label: string; value: number }[]>([]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);

    // Fetch all posts (lightweight query if possible, but we need tags and types)
    const { data: posts } = await supabase
      .from('posts')
      .select('type, tags, created_at');

    if (posts) {
      // 1. Process Tags
      const tagCounts: Record<string, number> = {};
      posts.forEach((p: any) => {
          if (p.tags && Array.isArray(p.tags)) {
              p.tags.forEach((t: string) => {
                  tagCounts[t] = (tagCounts[t] || 0) + 1;
              });
          }
      });
      
      const sortedTags = Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8) // Top 8
        .map(([label, value]) => ({ label, value }));

      setTagData(sortedTags);

      // 2. Process Types
      const typeCounts: Record<string, number> = {};
      posts.forEach((p: any) => {
          typeCounts[p.type] = (typeCounts[p.type] || 0) + 1;
      });

      const colors: Record<string, string> = {
          [PostType.NEWS]: '#3b82f6', // blue
          [PostType.ACTIVITY_IDEA]: '#10b981', // green
          [PostType.SYLLABUS_PROPOSAL]: '#8b5cf6', // purple
          [PostType.POLL]: '#f97316', // orange
          [PostType.INNOVATION_CHALLENGE]: '#ec4899' // pink
      };

      const typeChartData = Object.entries(typeCounts).map(([key, value]) => ({
          label: key,
          value,
          color: colors[key] || '#9ca3af'
      }));
      
      setTypeData(typeChartData);

      // 3. Recent Activity (Last 7 Days)
      const last7Days: Record<string, number> = {};
      for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          last7Days[d.toLocaleDateString()] = 0;
      }

      posts.forEach((p: any) => {
          const date = new Date(p.created_at).toLocaleDateString();
          if (last7Days[date] !== undefined) {
              last7Days[date]++;
          }
      });

      setActivityData(Object.entries(last7Days).map(([label, value]) => ({ label: label.slice(0, 5), value })));
    }

    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto">
        <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <IconTrending className="w-8 h-8 text-purple-600" />
                Tendencias de la Comunidad
            </h1>
            <p className="text-gray-500 mt-2">Descubre qué temas mueven a la comunidad en tiempo real.</p>
        </div>

        {loading ? (
             <div className="text-center py-20 text-gray-400">Calculando métricas...</div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Etiquetas Populares */}
                <BarChart 
                    data={tagData} 
                    title="Etiquetas más usadas" 
                    color="#8b5cf6"
                />

                {/* Distribución de Contenido */}
                <PieChart 
                    data={typeData}
                    title="Tipos de Publicación"
                />

                {/* Actividad Semanal (Bar Chart reuse) */}
                <div className="md:col-span-2">
                    <BarChart 
                        data={activityData} 
                        title="Actividad Reciente (Últimos 7 días)" 
                        color="#f59e0b"
                    />
                </div>
            </div>
        )}
    </div>
  );
};
