import { useEffect, useState, useRef } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { messageAPI } from '../../services/api';
import { toast } from 'sonner';
import { MessageSquare, Send, User, Clock, Plus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import * as socketService from '../../services/socket';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';

interface Message {
  _id: string;
  senderId: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  receiverId: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  message: string;
  isRead: boolean;
  createdAt: string;
}

interface Conversation {
  userId: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  lastMessage: {
    message: string;
    createdAt: string;
    senderId: string;
  };
  unreadCount: number;
}

interface Teacher {
  _id: string;
  name: string;
  email: string;
}

export const StudentMessages = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadConversations();
    loadTeachers();
    
    // Setup socket listeners only once
    const handleNewMessage = (data: any) => {
      const message = data.message;
      
      // Update messages if in this conversation
      setMessages(prev => {
        // Prevent duplicates by checking if message already exists
        const exists = prev.some(m => m._id === message._id);
        if (exists) return prev;
        
        if (selectedConversation && 
            (message.senderId._id === selectedConversation.userId || 
             message.receiverId._id === selectedConversation.userId)) {
          return [...prev, message];
        }
        return prev;
      });
      
      // Refresh conversations list
      loadConversations();
    };

    const handleMessageSent = (data: any) => {
      const message = data.message;
      setMessages(prev => {
        // Prevent duplicates
        const exists = prev.some(m => m._id === message._id);
        if (exists) return prev;
        return [...prev, message];
      });
      loadConversations();
    };

    const handleUserTyping = (data: any) => {
      if (data.userId !== selectedConversation?.userId) return;
      setTypingUser(data.userName);
    };

    const handleUserStoppedTyping = (data: any) => {
      if (data.userId !== selectedConversation?.userId) return;
      setTypingUser(null);
    };

    socketService.onNewMessage(handleNewMessage);
    socketService.onMessageSent(handleMessageSent);
    socketService.onUserTyping(handleUserTyping);
    socketService.onUserStoppedTyping(handleUserStoppedTyping);

    // Cleanup function to prevent duplicate listeners
    return () => {
      // Note: You may need to add removeListener methods to socketService
    };
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadConversations = async () => {
    try {
      const response = await messageAPI.getConversations();
      setConversations(response.data.conversations);
    } catch (error: any) {
      console.error('Error loading conversations:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const response = await messageAPI.getTeachers();
      setTeachers(response.data.teachers);
    } catch (error: any) {
      console.error('Error loading teachers:', error);
    }
  };

  const loadConversation = async (conversation: Conversation) => {
    try {
      setSelectedConversation(conversation);
      const response = await messageAPI.getConversation(conversation.userId);
      setMessages(response.data.messages);
      
      // Mark as read
      await messageAPI.markAsRead(conversation.userId);
      loadConversations(); // Refresh to update unread count
    } catch (error: any) {
      console.error('Error loading conversation:', error);
      toast.error('Failed to load messages');
    }
  };

  const startNewConversation = async (teacher: Teacher) => {
    try {
      // Check if conversation already exists
      const existing = conversations.find(c => c.userId === teacher._id);
      if (existing) {
        loadConversation(existing);
      } else {
        // Create a temporary conversation
        const tempConv: Conversation = {
          userId: teacher._id,
          user: {
            _id: teacher._id,
            name: teacher.name,
            email: teacher.email,
            role: 'teacher'
          },
          lastMessage: {
            message: 'Start a conversation',
            createdAt: new Date().toISOString(),
            senderId: ''
          },
          unreadCount: 0
        };
        setSelectedConversation(tempConv);
        setMessages([]);
      }
      setShowNewConversation(false);
    } catch (error: any) {
      console.error('Error starting conversation:', error);
      toast.error('Failed to start conversation');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !selectedConversation) return;

    setSending(true);
    try {
      socketService.sendMessage(selectedConversation.userId, newMessage.trim());
      setNewMessage('');
      socketService.sendStopTyping(selectedConversation.userId);
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleTyping = () => {
    if (!selectedConversation) return;
    
    socketService.sendTyping(selectedConversation.userId);
    
    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout to stop typing after 2 seconds
    typingTimeoutRef.current = setTimeout(() => {
      socketService.sendStopTyping(selectedConversation.userId);
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Messages</h1>
            <p className="text-gray-600 mt-2">Chat with your teachers</p>
          </div>
          
          <Dialog open={showNewConversation} onOpenChange={setShowNewConversation}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                New Message
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Start a new conversation</DialogTitle>
              </DialogHeader>
              <div className="space-y-2 mt-4">
                {teachers.map((teacher) => (
                  <button
                    key={teacher._id}
                    onClick={() => startNewConversation(teacher)}
                    className="w-full p-3 border rounded-lg hover:bg-gray-50 text-left flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{teacher.name}</p>
                      <p className="text-sm text-gray-500">{teacher.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="bg-white rounded-lg shadow-sm border h-[calc(100vh-220px)] flex">
          {/* Conversations List */}
          <div className="w-1/3 border-r flex flex-col">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="font-semibold text-gray-900">Conversations</h2>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-gray-500">Loading...</div>
              ) : conversations.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No conversations yet</p>
                  <p className="text-sm mt-2">Click "New Message" to start</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.userId}
                    onClick={() => loadConversation(conv)}
                    className={`w-full p-4 border-b text-left hover:bg-gray-50 transition-colors ${
                      selectedConversation?.userId === conv.userId ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="font-medium text-gray-900 truncate">
                              {conv.user.name}
                            </h3>
                            {conv.unreadCount > 0 && (
                              <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 truncate">
                            {conv.lastMessage.message}
                          </p>
                          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(conv.lastMessage.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 flex flex-col">
            {selectedConversation ? (
              <>
                {/* Header */}
                <div className="p-4 border-b bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{selectedConversation.user.name}</h3>
                      <p className="text-sm text-gray-500">{selectedConversation.user.email}</p>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => {
                    const isOwn = message.senderId._id !== selectedConversation.userId;
                    
                    return (
                      <div
                        key={message._id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          style={{
                            maxWidth: '70%',
                            borderRadius: '8px',
                            padding: '12px',
                            backgroundColor: isOwn ? '#2563eb' : '#f3f4f6',
                          }}
                        >
                          <p 
                            style={{
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              margin: 0,
                              color: isOwn ? '#ffffff' : '#111827',
                              fontSize: '14px',
                              lineHeight: '1.5',
                            }}
                          >
                            {message.message}
                          </p>
                          <p
                            style={{
                              fontSize: '11px',
                              marginTop: '4px',
                              marginBottom: 0,
                              color: isOwn ? '#dbeafe' : '#6b7280',
                            }}
                          >
                            {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  {typingUser && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 text-gray-600 rounded-lg p-3 text-sm italic">
                        {typingUser} is typing...
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={handleSendMessage} className="p-4 border-t bg-gray-50">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleTyping();
                      }}
                      placeholder="Type your message..."
                      className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={sending}
                    />
                    <button
                      type="submit"
                      disabled={!newMessage.trim() || sending}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Send
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <MessageSquare className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p>Select a conversation to start messaging</p>
                  <p className="text-sm mt-2">or click "New Message" to start a new one</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
