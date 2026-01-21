import React, { useState, useEffect, useCallback } from 'react';
import { Bell, X, AlertTriangle, Flame, Wind, Users, Volume2, Dog, ShieldAlert, Package } from 'lucide-react';
import { api } from '../services/api';

interface Notification {
    id: string;
    type: string;
    priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    message: string;
    voiceMessage?: string;
    timestamp: string;
    read: boolean;
    action?: string;
}

// Notification icon based on type
const getNotificationIcon = (type: string) => {
    switch (type) {
        case 'FIRE': return <Flame className="w-5 h-5 text-red-500" />;
        case 'SMOKE': return <Wind className="w-5 h-5 text-gray-400" />;
        case 'WEAPON': return <ShieldAlert className="w-5 h-5 text-red-600" />;
        case 'WILD_ANIMAL': return <Dog className="w-5 h-5 text-orange-500" />;
        case 'VIOLENCE': return <AlertTriangle className="w-5 h-5 text-red-500" />;
        case 'CROWD': return <Users className="w-5 h-5 text-blue-500" />;
        case 'AUDIO_EMERGENCY': return <Volume2 className="w-5 h-5 text-purple-500" />;
        case 'UNKNOWN_PERSON': return <ShieldAlert className="w-5 h-5 text-yellow-500" />;
        case 'INTRUSION': return <AlertTriangle className="w-5 h-5 text-red-500" />;
        case 'PET_ALERT': return <Dog className="w-5 h-5 text-yellow-500" />;
        case 'THEFT': return <Package className="w-5 h-5 text-red-500" />;
        default: return <Bell className="w-5 h-5 text-gray-500" />;
    }
};

// Priority colors
const getPriorityColor = (priority: string) => {
    switch (priority) {
        case 'CRITICAL': return 'border-l-red-500 bg-red-50 dark:bg-red-900/20';
        case 'HIGH': return 'border-l-orange-500 bg-orange-50 dark:bg-orange-900/20';
        case 'MEDIUM': return 'border-l-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
        default: return 'border-l-blue-500 bg-blue-50 dark:bg-blue-900/20';
    }
};

// Toast notification component
const NotificationToast: React.FC<{
    notification: Notification;
    onDismiss: (id: string) => void;
}> = ({ notification, onDismiss }) => {
    useEffect(() => {
        // Auto-dismiss after 8 seconds for non-critical
        if (notification.priority !== 'CRITICAL') {
            const timer = setTimeout(() => onDismiss(notification.id), 8000);
            return () => clearTimeout(timer);
        }
    }, [notification, onDismiss]);

    return (
        <div
            className={`
        flex items-start gap-3 p-4 rounded-lg shadow-lg border-l-4 
        animate-slide-in-right max-w-md
        ${getPriorityColor(notification.priority)}
      `}
        >
            <div className="flex-shrink-0 mt-0.5">
                {getNotificationIcon(notification.type)}
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {notification.message}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {new Date(notification.timestamp).toLocaleTimeString()}
                </p>
            </div>
            <button
                onClick={() => onDismiss(notification.id)}
                className="flex-shrink-0 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            >
                <X className="w-4 h-4 text-gray-500" />
            </button>
        </div>
    );
};

// Main Notification Center Component
const NotificationCenter: React.FC = () => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [toasts, setToasts] = useState<Notification[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Speak notification using browser TTS
    const speakNotification = useCallback((text: string) => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.9;
            utterance.pitch = 1;
            utterance.volume = 1;
            window.speechSynthesis.speak(utterance);
        }
    }, []);

    // Add new notification
    const addNotification = useCallback((notif: Omit<Notification, 'id' | 'read' | 'timestamp'>) => {
        const newNotif: Notification = {
            ...notif,
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
            read: false
        };

        setNotifications(prev => [newNotif, ...prev].slice(0, 50)); // Keep last 50
        setToasts(prev => [newNotif, ...prev].slice(0, 5)); // Show max 5 toasts
        setUnreadCount(prev => prev + 1);

        // Speak critical/high priority notifications
        if (newNotif.voiceMessage && (newNotif.priority === 'CRITICAL' || newNotif.priority === 'HIGH')) {
            speakNotification(newNotif.voiceMessage);
        }

        // Play sound for critical
        if (newNotif.priority === 'CRITICAL') {
            playAlertSound();
        }
    }, [speakNotification]);

    // Play alert sound
    const playAlertSound = () => {
        try {
            const audio = new Audio('/alert.mp3');
            audio.volume = 0.5;
            audio.play().catch(() => { });
        } catch (e) {
            // Fallback: use browser beep
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
            oscillator.connect(audioCtx.destination);
            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.3);
        }
    };

    // Dismiss toast
    const dismissToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    // Mark all as read
    const markAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
    };

    // Clear all notifications
    const clearAll = () => {
        setNotifications([]);
        setToasts([]);
        setUnreadCount(0);
    };

    // Poll for threat alerts
    useEffect(() => {
        const pollAlerts = async () => {
            try {
                const res = await api.getThreatAlerts();
                if (res.success && res.alerts && res.alerts.length > 0) {
                    res.alerts.forEach((alert: any) => {
                        addNotification({
                            type: alert.type,
                            priority: alert.priority,
                            message: alert.message,
                            voiceMessage: alert.voice_message,
                            action: alert.action
                        });
                    });
                }
            } catch (error) {
                // Silent fail for polling
            }
        };

        const interval = setInterval(pollAlerts, 2000); // Poll every 2 seconds
        return () => clearInterval(interval);
    }, [addNotification]);

    // Expose addNotification globally for other components
    useEffect(() => {
        (window as any).addMoroNotification = addNotification;
        return () => {
            delete (window as any).addMoroNotification;
        };
    }, [addNotification]);

    return (
        <>
            {/* Toast Container - Fixed position */}
            <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
                {toasts.map(toast => (
                    <NotificationToast
                        key={toast.id}
                        notification={toast}
                        onDismiss={dismissToast}
                    />
                ))}
            </div>

            {/* Notification Bell Button */}
            <div className="relative">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                    <Bell className="w-6 h-6 text-gray-600 dark:text-gray-300" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </button>

                {/* Dropdown Panel */}
                {isOpen && (
                    <div className="absolute right-0 mt-2 w-96 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={markAllRead}
                                    className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400"
                                >
                                    Mark all read
                                </button>
                                <button
                                    onClick={clearAll}
                                    className="text-xs text-red-600 hover:text-red-800 dark:text-red-400"
                                >
                                    Clear all
                                </button>
                            </div>
                        </div>

                        {/* Notification List */}
                        <div className="max-h-96 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                                    <Bell className="w-12 h-12 mx-auto mb-2 opacity-30" />
                                    <p>No notifications yet</p>
                                </div>
                            ) : (
                                notifications.map(notif => (
                                    <div
                                        key={notif.id}
                                        className={`
                      flex items-start gap-3 p-4 border-b border-gray-100 dark:border-gray-700
                      hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer
                      ${!notif.read ? 'bg-blue-50 dark:bg-blue-900/10' : ''}
                    `}
                                        onClick={() => {
                                            setNotifications(prev =>
                                                prev.map(n => n.id === notif.id ? { ...n, read: true } : n)
                                            );
                                            if (!notif.read) setUnreadCount(prev => Math.max(0, prev - 1));
                                        }}
                                    >
                                        <div className="flex-shrink-0 mt-0.5">
                                            {getNotificationIcon(notif.type)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm ${!notif.read ? 'font-medium' : ''} text-gray-900 dark:text-white`}>
                                                {notif.message}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                {new Date(notif.timestamp).toLocaleString()}
                                            </p>
                                        </div>
                                        {!notif.read && (
                                            <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};

export default NotificationCenter;

// CSS Animation (add to index.css)
// @keyframes slide-in-right {
//   from { transform: translateX(100%); opacity: 0; }
//   to { transform: translateX(0); opacity: 1; }
// }
// .animate-slide-in-right { animation: slide-in-right 0.3s ease-out; }
