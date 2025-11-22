import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Notification, User } from '../types';
import { IconBell } from '../components/Icons';

interface NotificationsProps {
  currentUser: User;
}

export const Notifications: React.FC<NotificationsProps> = ({ currentUser }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [currentUser.id]);

  const fetchNotifications = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (data) {
      // Mapeo snake_case a camelCase
      const mapped: Notification[] = data.map((item: any) => ({
        id: item.id,
        userId: item.user_id,
        message: item.message,
        read: item.read,
        createdAt: item.created_at
      }));
      setNotifications(mapped);
    }
    setLoading(false);
  };

  const markAsRead = async (notificationId: string) => {
    // Optimistic update UI
    setNotifications(prev => prev.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    ));

    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);
  };

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', currentUser.id);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-full text-blue-600">
                <IconBell className="w-6 h-6" />
            </div>
            <div>
                <h2 className="text-2xl font-bold text-gray-800">Notificaciones</h2>
                <p className="text-gray-500 text-sm">
                    Tienes <span className="font-bold text-blue-600">{unreadCount}</span> nuevas alertas.
                </p>
            </div>
        </div>
        {unreadCount > 0 && (
            <button 
                onClick={markAllAsRead}
                className="text-sm text-blue-600 hover:underline font-medium"
            >
                Marcar todas como leídas
            </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
            <div className="p-8 text-center text-gray-500">Cargando notificaciones...</div>
        ) : notifications.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center text-gray-400">
                <IconBell className="w-12 h-12 mb-2 opacity-20" />
                <p>No tienes notificaciones por ahora.</p>
            </div>
        ) : (
            <ul>
                {notifications.map(item => (
                    <li 
                        key={item.id} 
                        onClick={() => !item.read && markAsRead(item.id)}
                        className={`p-4 border-b border-gray-100 last:border-0 transition-colors cursor-pointer hover:bg-gray-50 flex gap-4 items-start ${
                            !item.read ? 'bg-blue-50/50' : ''
                        }`}
                    >
                        <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!item.read ? 'bg-blue-500' : 'bg-transparent'}`}></div>
                        <div className="flex-1">
                            <p className={`text-sm ${!item.read ? 'font-bold text-gray-800' : 'text-gray-600'}`}>
                                {item.message}
                            </p>
                            <span className="text-xs text-gray-400 mt-1 block">
                                {new Date(item.createdAt).toLocaleString()}
                            </span>
                        </div>
                    </li>
                ))}
            </ul>
        )}
      </div>
    </div>
  );
};