import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { User, Message } from '../types';
import { IconChat } from '../components/Icons';

interface ChatProps {
  currentUser: User;
}

export const Chat: React.FC<ChatProps> = ({ currentUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.id);
      
      // Subscribe to new messages in real-time
      const channel = supabase
        .channel(`chat:${currentUser.id}-${selectedUser.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `receiver_id=eq.${currentUser.id}`, 
          },
          (payload) => {
            // Only add if message is from selected user
            if (payload.new.sender_id === selectedUser.id) {
                const msg: Message = {
                    id: payload.new.id,
                    senderId: payload.new.sender_id,
                    receiverId: payload.new.receiver_id,
                    content: payload.new.content,
                    isRead: payload.new.is_read,
                    createdAt: payload.new.created_at
                };
                setMessages(prev => [...prev, msg]);
                scrollToBottom();
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [selectedUser]);

  const scrollToBottom = () => {
    setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    // Fetch all users except me
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', currentUser.id)
      .order('full_name');
    
    if (data) {
      const mappedUsers: User[] = data.map((u: any) => ({
        id: u.id,
        name: u.full_name || 'Usuario',
        email: '',
        role: u.role,
        avatarUrl: u.avatar_url,
        points: u.points || 0
      }));
      setUsers(mappedUsers);
    }
    setLoadingUsers(false);
  };

  const fetchMessages = async (otherUserId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUser.id})`)
      .order('created_at', { ascending: true });

    if (data) {
      const mapped: Message[] = data.map((m: any) => ({
        id: m.id,
        senderId: m.sender_id,
        receiverId: m.receiver_id,
        content: m.content,
        isRead: m.is_read,
        createdAt: m.created_at
      }));
      setMessages(mapped);
      scrollToBottom();
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !newMessage.trim()) return;

    const tempMsg: Message = {
        id: 'temp-' + Date.now(),
        senderId: currentUser.id,
        receiverId: selectedUser.id,
        content: newMessage.trim(),
        isRead: false,
        createdAt: new Date().toISOString()
    };
    
    // Optimistic UI update
    setMessages(prev => [...prev, tempMsg]);
    setNewMessage('');
    scrollToBottom();

    const { data, error } = await supabase.from('messages').insert([
      {
        sender_id: currentUser.id,
        receiver_id: selectedUser.id,
        content: tempMsg.content
      }
    ]).select();

    // If success, we could replace tempMsg, but simple re-fetch or letting subscription handle isn't perfect for sender's own msg
    // Actually subscription is listening to INSERT on receiver_id = currentUser, so we don't get our own messages via subscription
    // But we already added it optimistically.
  };

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-140px)] bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex">
      
      {/* Sidebar: Users List */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h2 className="font-bold text-gray-700 flex items-center gap-2">
                <IconChat className="w-5 h-5 text-blue-600" /> Mensajes
            </h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
            {loadingUsers ? (
                <p className="text-center text-sm text-gray-500 mt-4">Cargando docentes...</p>
            ) : (
                users.map(user => (
                    <div 
                        key={user.id}
                        onClick={() => setSelectedUser(user)}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                            selectedUser?.id === user.id ? 'bg-blue-50 border border-blue-100' : 'hover:bg-gray-50'
                        }`}
                    >
                        {user.avatarUrl ? (
                            <img src={user.avatarUrl} className="w-10 h-10 rounded-full" />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-bold">
                                {user.name.charAt(0)}
                            </div>
                        )}
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-gray-800 truncate">{user.name}</p>
                            <p className="text-xs text-gray-400">{user.role}</p>
                        </div>
                    </div>
                ))
            )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedUser ? (
            <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-100 flex items-center gap-3 shadow-sm z-10">
                     {selectedUser.avatarUrl ? (
                        <img src={selectedUser.avatarUrl} className="w-8 h-8 rounded-full" />
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold">
                            {selectedUser.name.charAt(0)}
                        </div>
                    )}
                    <span className="font-bold text-gray-800">{selectedUser.name}</span>
                </div>

                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                    {messages.map(msg => {
                        const isMe = msg.senderId === currentUser.id;
                        return (
                            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm shadow-sm ${
                                    isMe 
                                    ? 'bg-blue-600 text-white rounded-br-none' 
                                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                                }`}>
                                    <p>{msg.content}</p>
                                    <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>
                                        {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-gray-200 bg-white">
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                        <input 
                            type="text" 
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Escribe un mensaje..."
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <button 
                            type="submit"
                            disabled={!newMessage.trim()}
                            className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                            <IconChat className="w-5 h-5" />
                        </button>
                    </form>
                </div>
            </>
        ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                <div className="bg-gray-100 p-4 rounded-full mb-4">
                    <IconChat className="w-12 h-12 text-gray-300" />
                </div>
                <p>Selecciona un docente para comenzar a chatear.</p>
            </div>
        )}
      </div>
    </div>
  );
};