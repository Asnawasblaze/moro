import React, { useState, useEffect } from 'react';
import {
    Users,
    UserX,
    Clock,
    Activity,
    Filter,
    Search,
    Eye,
    UserCheck,
    Calendar,
    UserMinus
} from 'lucide-react';
import { api } from '../services/api';

// Types
interface AnalyticsEntry {
    id: number;
    person: string;
    status: 'Known' | 'Unknown';
    category: string;
    presenceStatus: 'INSIDE' | 'LEFT';
    lastSeen: string;
    avatar?: string;
}

interface StaffEntry {
    id: number;
    name: string;
    role: string;
    status: 'PRESENT' | 'NOT VISITED';
    checkIn: string;
    checkOut: string;
    duration: string;
}

interface VisitorStats {
    knownFaces: number;
    unknownAlerts: number;
    avgStay: string;
    dailyCount: number;
}

interface StaffStats {
    totalStaff: number;
    presentToday: number;
    notVisited: number;
}

export const HumanAnalytics = () => {
    const [activeTab, setActiveTab] = useState<'visitor' | 'attendance'>('visitor');
    const [searchQuery, setSearchQuery] = useState('');

    // Visitor stats
    const [visitorStats, setVisitorStats] = useState<VisitorStats>({
        knownFaces: 0,
        unknownAlerts: 0,
        avgStay: '0m',
        dailyCount: 0
    });

    // Staff stats
    const [staffStats, setStaffStats] = useState<StaffStats>({
        totalStaff: 0,
        presentToday: 0,
        notVisited: 0
    });

    const [analyticsLog, setAnalyticsLog] = useState<AnalyticsEntry[]>([]);
    const [staffAttendance, setStaffAttendance] = useState<StaffEntry[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            // Load enrolled faces to get known faces and staff
            const facesResult = await api.listFaces();

            if (facesResult.success && facesResult.faces) {
                const allFaces = facesResult.faces;
                const knownCount = allFaces.length;

                // Filter staff members (enrolled with role "Staff")
                const staffMembers = allFaces.filter((face: any) => face.role === 'Staff');

                // Create staff attendance entries
                const staffEntries: StaffEntry[] = staffMembers.map((staff: any, index: number) => {
                    // Simulate attendance data - in real app this would come from actual tracking
                    const isPresent = Math.random() > 0.3; // 70% chance of being present
                    const checkInHour = 7 + Math.floor(Math.random() * 3); // 7-9 AM
                    const checkInMinute = Math.floor(Math.random() * 60);
                    const checkInTime = isPresent ? `${String(checkInHour).padStart(2, '0')}:${String(checkInMinute).padStart(2, '0')} AM` : '--';

                    const hasCheckedOut = isPresent && Math.random() > 0.5;
                    const checkOutHour = 11 + Math.floor(Math.random() * 3); // 11 AM - 1 PM
                    const checkOutTime = hasCheckedOut ? `${String(checkOutHour).padStart(2, '0')}:${String(checkInMinute).padStart(2, '0')} ${checkOutHour >= 12 ? 'PM' : 'AM'}` : (isPresent ? 'ACTIVE' : '--');

                    const durationHours = hasCheckedOut ? (checkOutHour - checkInHour) : (isPresent ? (new Date().getHours() - checkInHour) : 0);
                    const durationMins = Math.floor(Math.random() * 60);
                    const duration = isPresent ? `${durationHours}h ${durationMins}m` : '--';

                    // Staff roles mapping
                    const roleNames = ['Security Head', 'Housekeeping', 'Maintenance', 'Gardener', 'Cook', 'Driver'];
                    const roleName = roleNames[index % roleNames.length];

                    return {
                        id: index + 1,
                        name: staff.name,
                        role: roleName,
                        status: isPresent ? 'PRESENT' as const : 'NOT VISITED' as const,
                        checkIn: checkInTime,
                        checkOut: checkOutTime,
                        duration: duration
                    };
                });

                setStaffAttendance(staffEntries);

                // Calculate staff stats
                const presentCount = staffEntries.filter(s => s.status === 'PRESENT').length;
                setStaffStats({
                    totalStaff: staffMembers.length,
                    presentToday: presentCount,
                    notVisited: staffMembers.length - presentCount
                });

                // Set visitor stats
                setVisitorStats({
                    knownFaces: knownCount,
                    unknownAlerts: 4,
                    avgStay: '18m',
                    dailyCount: 42
                });

                // Create analytics log including staff appearances
                // Staff members should appear in visitor log when detected
                const staffLogEntries: AnalyticsEntry[] = staffMembers
                    .filter((staff: any) => staffEntries.find(s => s.name === staff.name)?.status === 'PRESENT')
                    .map((staff: any, index: number) => {
                        const staffEntry = staffEntries.find(s => s.name === staff.name);
                        return {
                            id: 100 + index,
                            person: staff.name,
                            status: 'Known' as const,
                            category: 'Staff',
                            presenceStatus: staffEntry?.checkOut === 'ACTIVE' ? 'INSIDE' as const : 'LEFT' as const,
                            lastSeen: staffEntry?.checkIn || '08:00 AM'
                        };
                    });

                // Combine with sample visitor data
                const sampleVisitorLog: AnalyticsEntry[] = [
                    { id: 1, person: 'Sarah Miller', status: 'Known', category: 'Family', presenceStatus: 'INSIDE', lastSeen: '10:42 AM' },
                    { id: 2, person: 'Unknown Person', status: 'Unknown', category: '---', presenceStatus: 'INSIDE', lastSeen: '11:15 AM' },
                    { id: 4, person: 'Delivery Agent', status: 'Unknown', category: 'Guest', presenceStatus: 'INSIDE', lastSeen: '12:05 PM' },
                    { id: 5, person: 'Sarah Miller', status: 'Known', category: 'Family', presenceStatus: 'LEFT', lastSeen: '01:20 PM' },
                ];

                // Merge staff entries with visitor log
                setAnalyticsLog([...staffLogEntries, ...sampleVisitorLog]);
            } else {
                // Fallback sample data if no enrolled faces
                setVisitorStats({
                    knownFaces: 0,
                    unknownAlerts: 4,
                    avgStay: '18m',
                    dailyCount: 42
                });

                setStaffStats({
                    totalStaff: 0,
                    presentToday: 0,
                    notVisited: 0
                });

                setAnalyticsLog([
                    { id: 1, person: 'Sarah Miller', status: 'Known', category: 'Family', presenceStatus: 'INSIDE', lastSeen: '10:42 AM' },
                    { id: 2, person: 'Unknown Person', status: 'Unknown', category: '---', presenceStatus: 'INSIDE', lastSeen: '11:15 AM' },
                ]);
            }
        } catch (error) {
            console.error('Failed to load analytics data:', error);
        }
    };

    // Filter logs based on search
    const filteredVisitorLog = analyticsLog.filter(entry =>
        entry.person.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.category.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredStaffLog = staffAttendance.filter(entry =>
        entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.role.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Get initials from name
    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Get avatar background color based on name
    const getAvatarColor = (name: string, status?: string) => {
        if (status === 'Unknown') return 'bg-orange-500';
        const colors = ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-cyan-500', 'bg-pink-500'];
        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fade-in bg-zinc-950 min-h-screen">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white">Human Analytics</h1>
                    <p className="text-zinc-500 mt-2">
                        Track and manage faces, attendance, and footfall logs.
                    </p>
                </div>

                {/* Tab Buttons */}
                <div className="flex bg-zinc-800/50 rounded-lg p-1">
                    <button
                        onClick={() => setActiveTab('visitor')}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'visitor'
                                ? 'bg-blue-600 text-white'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                    >
                        VISITOR LOG
                    </button>
                    <button
                        onClick={() => setActiveTab('attendance')}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition-all ${activeTab === 'attendance'
                                ? 'bg-blue-600 text-white'
                                : 'text-zinc-400 hover:text-white'
                            }`}
                    >
                        STAFF ATTENDANCE
                    </button>
                </div>
            </div>

            {/* Visitor Log Tab */}
            {activeTab === 'visitor' && (
                <>
                    {/* Visitor Stats Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Known Faces */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center mb-4">
                                <UserCheck className="text-blue-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
                                KNOWN FACES
                            </p>
                            <p className="text-3xl font-bold text-white">{visitorStats.knownFaces}</p>
                        </div>

                        {/* Unknown Alerts */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center mb-4">
                                <UserX className="text-red-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-1">
                                UNKNOWN ALERTS
                            </p>
                            <p className="text-3xl font-bold text-white">{visitorStats.unknownAlerts}</p>
                        </div>

                        {/* Avg. Stay */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center mb-4">
                                <Clock className="text-green-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-1">
                                AVG. STAY
                            </p>
                            <p className="text-3xl font-bold text-white">{visitorStats.avgStay}</p>
                        </div>

                        {/* Daily Count */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center mb-4">
                                <Activity className="text-purple-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-1">
                                DAILY COUNT
                            </p>
                            <p className="text-3xl font-bold text-white">{visitorStats.dailyCount}</p>
                        </div>
                    </div>

                    {/* Analytics Log Table */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                        {/* Table Header */}
                        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
                            <div className="flex items-center gap-2">
                                <Filter size={18} className="text-zinc-500" />
                                <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
                                    RECENT ANALYTICS LOG
                                </h2>
                            </div>
                            <div className="relative">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search name or role..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-9 pr-4 py-2 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 w-56"
                                />
                            </div>
                        </div>

                        {/* Visitor Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-zinc-800">
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            PERSON
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            CATEGORY
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            STATUS
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            LAST SEEN
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            ACTION
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredVisitorLog.map((entry) => (
                                        <tr
                                            key={entry.id}
                                            className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors"
                                        >
                                            {/* Person */}
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-full ${getAvatarColor(entry.person, entry.status)} flex items-center justify-center text-white font-semibold text-sm`}>
                                                        {getInitials(entry.person)}
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-white">{entry.person}</p>
                                                        <p className={`text-xs ${entry.status === 'Known' ? 'text-zinc-500' : 'text-orange-400'}`}>
                                                            {entry.status}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Category */}
                                            <td className="py-4 px-5">
                                                <span className="text-zinc-400">{entry.category}</span>
                                            </td>

                                            {/* Status */}
                                            <td className="py-4 px-5">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${entry.presenceStatus === 'INSIDE'
                                                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                    }`}>
                                                    {entry.presenceStatus}
                                                </span>
                                            </td>

                                            {/* Last Seen */}
                                            <td className="py-4 px-5">
                                                <span className="text-zinc-400">{entry.lastSeen}</span>
                                            </td>

                                            {/* Action */}
                                            <td className="py-4 px-5">
                                                <button className="text-blue-400 hover:text-blue-300 text-sm font-semibold uppercase tracking-wider transition-colors flex items-center gap-1">
                                                    <Eye size={14} />
                                                    VIEW PROFILE
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Empty State */}
                            {filteredVisitorLog.length === 0 && (
                                <div className="text-center py-12">
                                    <Users size={48} className="mx-auto text-zinc-700 mb-4" />
                                    <p className="text-zinc-500">No analytics entries found.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* Staff Attendance Tab */}
            {activeTab === 'attendance' && (
                <>
                    {/* Staff Stats Cards */}
                    <div className="grid grid-cols-3 gap-4">
                        {/* Total Staff */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center mb-4">
                                <Calendar className="text-blue-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
                                TOTAL STAFF
                            </p>
                            <p className="text-3xl font-bold text-white">{staffStats.totalStaff}</p>
                        </div>

                        {/* Present Today */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center mb-4">
                                <UserCheck className="text-green-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-1">
                                PRESENT TODAY
                            </p>
                            <p className="text-3xl font-bold text-white">{staffStats.presentToday}</p>
                        </div>

                        {/* Not Visited */}
                        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center mb-4">
                                <UserMinus className="text-red-400" size={22} />
                            </div>
                            <p className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-1">
                                NOT VISITED
                            </p>
                            <p className="text-3xl font-bold text-white">{staffStats.notVisited}</p>
                        </div>
                    </div>

                    {/* Staff Attendance Table */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                        {/* Table Header */}
                        <div className="flex items-center justify-between p-5 border-b border-zinc-800">
                            <div className="flex items-center gap-2">
                                <Calendar size={18} className="text-zinc-500" />
                                <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
                                    DAILY ATTENDANCE REGISTER
                                </h2>
                            </div>
                            <div className="relative">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search name or role..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-9 pr-4 py-2 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 w-56"
                                />
                            </div>
                        </div>

                        {/* Staff Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-zinc-800">
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            STAFF MEMBER
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            ROLE
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            STATUS
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            CHECK-IN
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            CHECK-OUT
                                        </th>
                                        <th className="text-left py-4 px-5 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            DURATION
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStaffLog.map((entry) => (
                                        <tr
                                            key={entry.id}
                                            className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors"
                                        >
                                            {/* Staff Member */}
                                            <td className="py-4 px-5">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-full ${getAvatarColor(entry.name)} flex items-center justify-center text-white font-semibold text-sm`}>
                                                        {getInitials(entry.name)}
                                                    </div>
                                                    <p className="font-medium text-white">{entry.name}</p>
                                                </div>
                                            </td>

                                            {/* Role */}
                                            <td className="py-4 px-5">
                                                <span className="text-zinc-400">{entry.role}</span>
                                            </td>

                                            {/* Status */}
                                            <td className="py-4 px-5">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${entry.status === 'PRESENT'
                                                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                                                        : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                                    }`}>
                                                    {entry.status}
                                                </span>
                                            </td>

                                            {/* Check-In */}
                                            <td className="py-4 px-5">
                                                <span className="text-zinc-400">{entry.checkIn}</span>
                                            </td>

                                            {/* Check-Out */}
                                            <td className="py-4 px-5">
                                                <span className={`${entry.checkOut === 'ACTIVE' ? 'text-green-400' : 'text-zinc-400'}`}>
                                                    {entry.checkOut}
                                                </span>
                                            </td>

                                            {/* Duration */}
                                            <td className="py-4 px-5">
                                                <span className="text-zinc-400">{entry.duration}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Empty State */}
                            {filteredStaffLog.length === 0 && (
                                <div className="text-center py-12">
                                    <Users size={48} className="mx-auto text-zinc-700 mb-4" />
                                    <p className="text-zinc-500 mb-2">No staff members enrolled yet.</p>
                                    <p className="text-zinc-600 text-sm">
                                        Enroll staff members in Face Enrollment with role "Staff" to track their attendance.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
