import React, { useState, useEffect } from 'react';
import { History as HistoryIcon, AlertTriangle, Users, Flame, Clock, Calendar, Filter } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { api } from '../services/api';
import { EventLog } from '../types';

type TabType = 'events' | 'visitors' | 'attendance';

export const History = () => {
    const [activeTab, setActiveTab] = useState<TabType>('events');
    const [events, setEvents] = useState<EventLog[]>([]);
    const [visitors, setVisitors] = useState<any[]>([]);
    const [attendance, setAttendance] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState('');

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            switch (activeTab) {
                case 'events':
                    const eventsResult = await api.getEventHistory(100, filter);
                    setEvents(eventsResult.events || []);
                    break;
                case 'visitors':
                    const visitorsResult = await api.getVisitorHistory();
                    setVisitors(visitorsResult.visitors || []);
                    break;
                case 'attendance':
                    const attendanceResult = await api.getAttendance();
                    setAttendance(attendanceResult.attendance || []);
                    break;
            }
        } catch (error) {
            console.log('Failed to load history');
        }
        setLoading(false);
    };

    const getEventIcon = (type: string) => {
        switch (type) {
            case 'FIRE':
            case 'SMOKE':
                return <Flame size={16} className="text-red-500" />;
            case 'UNKNOWN_PERSON':
                return <Users size={16} className="text-amber-500" />;
            case 'SIREN':
                return <AlertTriangle size={16} className="text-red-500" />;
            default:
                return <Clock size={16} className="text-zinc-500" />;
        }
    };

    const getEventColor = (type: string, priority: number) => {
        if (priority) return 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/20';
        switch (type) {
            case 'FIRE':
            case 'SMOKE':
                return 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/20';
            case 'UNKNOWN_PERSON':
                return 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/20';
            default:
                return 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700';
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
                    <HistoryIcon className="text-brand-500" /> History & Logs
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                    View all events, visitor logs, and staff attendance records.
                </p>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <TabButton
                    active={activeTab === 'events'}
                    onClick={() => setActiveTab('events')}
                    icon={<AlertTriangle size={18} />}
                >
                    Events
                </TabButton>
                <TabButton
                    active={activeTab === 'visitors'}
                    onClick={() => setActiveTab('visitors')}
                    icon={<Users size={18} />}
                >
                    Visitors
                </TabButton>
                <TabButton
                    active={activeTab === 'attendance'}
                    onClick={() => setActiveTab('attendance')}
                    icon={<Calendar size={18} />}
                >
                    Staff Attendance
                </TabButton>
            </div>

            {/* Filter Bar */}
            <div className="flex gap-4 items-center">
                <div className="flex-1 relative">
                    <Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                        type="text"
                        placeholder="Filter by type..."
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                    />
                </div>
                <Button variant="outline" onClick={loadData} isLoading={loading}>
                    Refresh
                </Button>
            </div>

            {/* Content */}
            {activeTab === 'events' && (
                <Card>
                    <CardHeader>
                        <h2 className="text-lg font-semibold">Event Log</h2>
                    </CardHeader>
                    <CardContent>
                        {events.length === 0 ? (
                            <div className="text-center py-12 text-zinc-500">
                                <HistoryIcon size={48} className="mx-auto mb-4 opacity-30" />
                                <p>No events recorded yet.</p>
                                <p className="text-sm">Events will appear here when detected.</p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[600px] overflow-y-auto">
                                {events.map((event) => (
                                    <div
                                        key={event.id}
                                        className={`p-4 rounded-lg border flex items-start gap-4 ${getEventColor(event.type, event.priority)}`}
                                    >
                                        <div className="p-2 rounded-lg bg-white dark:bg-zinc-800 shadow-sm">
                                            {getEventIcon(event.type)}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-zinc-900 dark:text-white">{event.type}</span>
                                                {event.priority > 0 && (
                                                    <span className="px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">Priority</span>
                                                )}
                                                {event.model && (
                                                    <span className="px-2 py-0.5 bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs rounded-full">{event.model}</span>
                                                )}
                                            </div>
                                            <p className="text-zinc-600 dark:text-zinc-400 text-sm">{event.message}</p>
                                        </div>
                                        <div className="text-xs text-zinc-500 whitespace-nowrap">
                                            {event.timestamp}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {activeTab === 'visitors' && (
                <Card>
                    <CardHeader>
                        <h2 className="text-lg font-semibold">Visitor Log</h2>
                    </CardHeader>
                    <CardContent>
                        {visitors.length === 0 ? (
                            <div className="text-center py-12 text-zinc-500">
                                <Users size={48} className="mx-auto mb-4 opacity-30" />
                                <p>No visitor records yet.</p>
                                <p className="text-sm">Visitor entries will be logged automatically.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-zinc-50 dark:bg-zinc-800">
                                        <tr>
                                            <th className="text-left p-3 font-medium text-zinc-500">Name</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Role</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Status</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Entry Time</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Exit Time</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visitors.map((visitor, i) => (
                                            <tr key={i} className="border-b border-zinc-200 dark:border-zinc-800">
                                                <td className="p-3 font-medium">{visitor.name}</td>
                                                <td className="p-3">{visitor.role}</td>
                                                <td className="p-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs ${visitor.status === 'In' ? 'bg-green-100 text-green-700' : 'bg-zinc-100 text-zinc-700'}`}>
                                                        {visitor.status}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-zinc-500">{visitor.entry_time}</td>
                                                <td className="p-3 text-zinc-500">{visitor.exit_time || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {activeTab === 'attendance' && (
                <Card>
                    <CardHeader>
                        <h2 className="text-lg font-semibold">Staff Attendance</h2>
                    </CardHeader>
                    <CardContent>
                        {attendance.length === 0 ? (
                            <div className="text-center py-12 text-zinc-500">
                                <Calendar size={48} className="mx-auto mb-4 opacity-30" />
                                <p>No attendance records yet.</p>
                                <p className="text-sm">Staff attendance will be tracked automatically when Model 4 (Analytics) is active.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-zinc-50 dark:bg-zinc-800">
                                        <tr>
                                            <th className="text-left p-3 font-medium text-zinc-500">Name</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Date</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Check In</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Check Out</th>
                                            <th className="text-left p-3 font-medium text-zinc-500">Total Hours</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {attendance.map((record, i) => (
                                            <tr key={i} className="border-b border-zinc-200 dark:border-zinc-800">
                                                <td className="p-3 font-medium">{record.name}</td>
                                                <td className="p-3">{record.date}</td>
                                                <td className="p-3 text-zinc-500">{record.check_in}</td>
                                                <td className="p-3 text-zinc-500">{record.check_out || '-'}</td>
                                                <td className="p-3 text-zinc-500">{record.total_hours ? `${record.total_hours.toFixed(1)}h` : '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

const TabButton: React.FC<{
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    children: React.ReactNode;
}> = ({ active, onClick, icon, children }) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-all
      ${active
                ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
    >
        {icon}
        {children}
    </button>
);
