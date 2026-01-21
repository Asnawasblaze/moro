import React, { useState, useEffect } from 'react';
import {
    Shield, Flame, Car, Users, Box, AlertTriangle,
    Mic, Siren, Video, VideoOff, RefreshCw, Wifi, Battery,
    ShieldCheck, ShieldAlert, Zap
} from 'lucide-react';
import { ModelType, SystemState } from '../types';
import { Button } from '../components/ui/Button';
import { Toggle } from '../components/ui/Toggle';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { api } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import NotificationCenter from '../components/NotificationCenter';

// Camera infrastructure data
interface CameraDevice {
    id: string;
    name: string;
    isActive: boolean;
    batteryPercent: number;
    wifiStrength: number; // 1-4 bars
    isSecured: boolean;
    hasTamper: boolean;
}

const CAMERA_DEVICES: CameraDevice[] = [
    { id: 'cam1', name: 'Front Porch Cam', isActive: true, batteryPercent: 84, wifiStrength: 4, isSecured: true, hasTamper: false },
    { id: 'cam2', name: 'Backyard Flood', isActive: true, batteryPercent: 100, wifiStrength: 4, isSecured: true, hasTamper: false },
    { id: 'cam3', name: 'Driveway PTZ', isActive: true, batteryPercent: 42, wifiStrength: 4, isSecured: true, hasTamper: true },
    { id: 'cam4', name: 'Living Room 1', isActive: true, batteryPercent: 91, wifiStrength: 4, isSecured: true, hasTamper: false },
];

// Mock data for charts
const ANALYTICS_DATA = [
    { name: 'Mon', entries: 12 },
    { name: 'Tue', entries: 19 },
    { name: 'Wed', entries: 15 },
    { name: 'Thu', entries: 22 },
    { name: 'Fri', entries: 30 },
    { name: 'Sat', entries: 45 },
    { name: 'Sun', entries: 10 },
];

const THREAT_HISTORY = [
    { name: 'Week 1', fire: 0, animal: 1 },
    { name: 'Week 2', fire: 1, animal: 0 },
    { name: 'Week 3', fire: 0, animal: 3 },
    { name: 'Week 4', fire: 0, animal: 0 },
];

// Camera Feed Component
const CameraFeed: React.FC<{
    model: ModelType;
    title: string;
    isActive: boolean;
    cameraActive: boolean;
    children?: React.ReactNode
}> = ({ model, title, isActive, cameraActive, children }) => {
    if (!isActive) return null;

    return (
        <Card className="overflow-hidden flex flex-col h-[400px] bg-zinc-900 border-zinc-800">
            <CardHeader className="bg-zinc-800 border-zinc-700 py-3">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-zinc-100 font-semibold">
                        <div className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-red-500 animate-pulse' : 'bg-zinc-500'}`}></div>
                        {cameraActive ? 'LIVE' : 'OFFLINE'} - {title}
                    </div>
                    <div className="text-xs text-zinc-400 font-mono">CAM-01 FEED</div>
                </div>
            </CardHeader>
            <div className="relative flex-1 bg-black group overflow-hidden">
                {cameraActive ? (
                    <img
                        src={api.getVideoFeedUrl()}
                        alt="Live Camera Feed"
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-800">
                        <div className="text-center">
                            <VideoOff size={48} className="text-zinc-600 mx-auto mb-3" />
                            <p className="text-zinc-500">Camera Offline</p>
                            <p className="text-zinc-600 text-sm">Click "Start Camera" to begin</p>
                        </div>
                    </div>
                )}

                {/* Overlays */}
                <div className="absolute inset-0 p-4 pointer-events-none">
                    {children}
                </div>
            </div>
        </Card>
    );
};

export const Dashboard = () => {
    const [systemState, setSystemState] = useState<SystemState | null>(null);
    const [activeModels, setActiveModels] = useState<Record<string, boolean>>({
        [ModelType.SECURITY]: true,
        [ModelType.THREAT]: false,
        [ModelType.DASHCAM]: false,
        [ModelType.ANALYTICS]: false,
        [ModelType.ASSETS]: false,
    });
    const [cameraActive, setCameraActive] = useState(false);
    const [sirenActive, setSirenActive] = useState(false);
    const [loading, setLoading] = useState(false);
    const [expandedModel, setExpandedModel] = useState<ModelType | null>(ModelType.SECURITY);
    const [selectedCamera, setSelectedCamera] = useState<string>('cam1');

    // Fetch system state periodically
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const stats = await api.getStats();
                setSystemState(stats);
                setCameraActive(stats.camera_active);
                setSirenActive(stats.siren_active);
                setActiveModels(stats.active_models);
            } catch (error) {
                console.log('Backend not connected');
            }
        };

        fetchStats();
        const interval = setInterval(fetchStats, 2000);
        return () => clearInterval(interval);
    }, []);

    const toggleModel = async (model: ModelType) => {
        const newEnabled = !activeModels[model];
        setActiveModels(prev => ({ ...prev, [model]: newEnabled }));

        try {
            await api.toggleModel(model, newEnabled);
        } catch (error) {
            console.error('Failed to toggle model:', error);
        }
    };

    const toggleCamera = async () => {
        setLoading(true);
        try {
            if (cameraActive) {
                await api.stopCamera();
                setCameraActive(false);
            } else {
                await api.startCamera();
                setCameraActive(true);
            }
        } catch (error) {
            console.error('Failed to toggle camera:', error);
        }
        setLoading(false);
    };

    const toggleSiren = async () => {
        try {
            const result = await api.toggleSiren();
            setSirenActive(result.siren_active);
        } catch (error) {
            alert('Siren triggered!');
            setSirenActive(!sirenActive);
        }
    };

    return (
        <div className="p-6 max-w-[1600px] mx-auto space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Live Operations Center</h1>
                    <p className="text-zinc-500 dark:text-zinc-400">Monitor all active AI security layers in real-time.</p>
                </div>
                <div className="flex gap-3 items-center">
                    {/* Notification Center */}
                    <NotificationCenter />

                    <Button
                        variant={cameraActive ? 'danger' : 'success'}
                        onClick={toggleCamera}
                        isLoading={loading}
                    >
                        {cameraActive ? <VideoOff size={18} className="mr-2" /> : <Video size={18} className="mr-2" />}
                        {cameraActive ? 'Stop Camera' : 'Start Camera'}
                    </Button>
                </div>
            </div>

            {/* Model Toggles */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <ModelToggle
                    icon={<Shield size={20} />}
                    label="Security"
                    model={ModelType.SECURITY}
                    enabled={activeModels[ModelType.SECURITY]}
                    onToggle={toggleModel}
                    color="indigo"
                />
                <ModelToggle
                    icon={<Flame size={20} />}
                    label="Threat"
                    model={ModelType.THREAT}
                    enabled={activeModels[ModelType.THREAT]}
                    onToggle={toggleModel}
                    color="red"
                />
                <ModelToggle
                    icon={<Car size={20} />}
                    label="Dashcam"
                    model={ModelType.DASHCAM}
                    enabled={activeModels[ModelType.DASHCAM]}
                    onToggle={toggleModel}
                    color="orange"
                />
                <ModelToggle
                    icon={<Users size={20} />}
                    label="Analytics"
                    model={ModelType.ANALYTICS}
                    enabled={activeModels[ModelType.ANALYTICS]}
                    onToggle={toggleModel}
                    color="blue"
                />
                <ModelToggle
                    icon={<Box size={20} />}
                    label="Assets"
                    model={ModelType.ASSETS}
                    enabled={activeModels[ModelType.ASSETS]}
                    onToggle={toggleModel}
                    color="emerald"
                />
            </div>

            {/* Infrastructure Health */}
            <Card className="bg-zinc-900 border-zinc-800">
                <CardHeader className="bg-zinc-800/50 border-zinc-700">
                    <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                            <Zap size={20} className="text-yellow-400" />
                            <h2 className="text-lg font-semibold text-white">Infrastructure Health</h2>
                        </div>
                        <span className="text-xs text-zinc-500 uppercase tracking-wider">
                            LAST SCAN: 2 MINS AGO
                        </span>
                    </div>
                </CardHeader>
                <CardContent className="p-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {CAMERA_DEVICES.map((camera) => (
                            <CameraHealthCard
                                key={camera.id}
                                camera={camera}
                                isSelected={selectedCamera === camera.id}
                                onSelect={() => setSelectedCamera(camera.id)}
                            />
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Camera Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

                {/* Model 1: Security */}
                <CameraFeed model={ModelType.SECURITY} title="Home Security" isActive={activeModels[ModelType.SECURITY]} cameraActive={cameraActive}>
                    {/* Face detection overlays would be drawn by backend on the video stream */}
                    <div className="absolute bottom-4 left-4 right-4 flex gap-2 pointer-events-auto">
                        <Button size="sm" variant="secondary" className="bg-black/50 backdrop-blur text-white border border-white/20">
                            <Mic size={16} className="mr-2" /> Talk
                        </Button>
                        <Button
                            size="sm"
                            variant={sirenActive ? "danger" : "secondary"}
                            className={`${sirenActive ? 'animate-pulse' : 'bg-black/50 backdrop-blur text-white border border-white/20'}`}
                            onClick={toggleSiren}
                        >
                            <Siren size={16} className="mr-2" /> {sirenActive ? 'SIREN ON' : 'Siren'}
                        </Button>
                    </div>
                </CameraFeed>

                {/* Model 2: Threat */}
                <CameraFeed model={ModelType.THREAT} title="Threat Detection" isActive={activeModels[ModelType.THREAT]} cameraActive={cameraActive}>
                    <div className={`absolute top-4 right-4 ${systemState?.hazard_detected ? 'bg-red-600 animate-pulse' : 'bg-green-600'} text-white px-3 py-1 rounded-full text-sm font-bold flex items-center gap-2`}>
                        <Flame size={14} /> {systemState?.hazard_detected ? 'THREAT DETECTED!' : 'NO THREATS'}
                    </div>
                    <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur px-3 py-2 rounded text-xs text-white">
                        <div>Audio Level: {systemState?.audio_status || 'Normal'}</div>
                        <div>People Count: {systemState?.current_people || 0}</div>
                    </div>
                </CameraFeed>

                {/* Model 3: Dashcam */}
                <CameraFeed model={ModelType.DASHCAM} title="Road Safety Mode" isActive={activeModels[ModelType.DASHCAM]} cameraActive={cameraActive}>
                    <div className="absolute top-4 right-4 bg-black/60 text-white p-2 rounded text-right font-mono">
                        <div className="text-2xl font-bold">-- <span className="text-sm font-normal">km/h</span></div>
                        <div className="text-xs text-zinc-300">GPS Not Available</div>
                    </div>
                    <div className="absolute bottom-4 left-4 pointer-events-auto">
                        <Button variant="danger" size="sm" className="shadow-lg shadow-red-900/50">
                            SOS TRIGGER
                        </Button>
                    </div>
                </CameraFeed>

                {/* Model 4: Analytics */}
                <CameraFeed model={ModelType.ANALYTICS} title="Human Analytics" isActive={activeModels[ModelType.ANALYTICS]} cameraActive={cameraActive}>
                    <div className="absolute top-4 left-4 bg-white/90 dark:bg-black/80 text-zinc-900 dark:text-white px-3 py-2 rounded text-sm font-bold shadow">
                        <div>Current: {systemState?.current_people || 0} people</div>
                        <div className="text-xs font-normal text-zinc-500">Total Today: {systemState?.total_visitors || 0}</div>
                    </div>
                </CameraFeed>

                {/* Model 5: Assets */}
                <CameraFeed model={ModelType.ASSETS} title="Asset Monitor" isActive={activeModels[ModelType.ASSETS]} cameraActive={cameraActive}>
                    <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-2 rounded text-xs">
                        <div className="font-bold mb-1">Objects Detected:</div>
                        {systemState?.objects_in_scene?.slice(0, 5).map((obj, i) => (
                            <div key={i} className="text-zinc-300">• {obj}</div>
                        )) || <div className="text-zinc-500">None</div>}
                    </div>
                    {systemState?.pets_detected && systemState.pets_detected.length > 0 && (
                        <div className="absolute bottom-4 right-4 bg-purple-600 text-white px-3 py-1 rounded text-xs font-bold">
                            🐕 Pet Detected: {systemState.pets_detected.join(', ')}
                        </div>
                    )}
                </CameraFeed>
            </div>

            {/* Live Insights & Logs */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mt-8 mb-4">Live Insights & Logs</h2>

                {/* Alerts Panel */}
                {systemState?.alerts && systemState.alerts.length > 0 && (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="text-amber-500" size={20} />
                                <h3 className="font-semibold">Recent Alerts</h3>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                                {systemState.alerts.slice(0, 10).map((alert, i) => (
                                    <div key={i} className={`p-3 rounded-lg flex justify-between items-center ${alert.priority ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30' : 'bg-zinc-50 dark:bg-zinc-800/50'}`}>
                                        <div>
                                            <span className={`font-medium ${alert.priority ? 'text-red-700 dark:text-red-400' : ''}`}>{alert.type}</span>
                                            <span className="text-zinc-500 ml-2">{alert.message}</span>
                                        </div>
                                        <span className="text-xs text-zinc-400">{alert.time}</span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Security Logs */}
                {activeModels[ModelType.SECURITY] && (
                    <AccordionCard
                        icon={<Shield size={20} className="text-indigo-600" />}
                        title="Security Logs (Today)"
                        color="indigo"
                        expanded={expandedModel === ModelType.SECURITY}
                        onToggle={() => setExpandedModel(expandedModel === ModelType.SECURITY ? null : ModelType.SECURITY)}
                    >
                        <div className="text-sm text-zinc-500 mb-2">Active Faces Detected</div>
                        <div className="space-y-2">
                            {systemState?.active_faces?.map((name, i) => (
                                <div key={i} className={`flex justify-between p-2 rounded border ${name === 'Unknown' ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/20' : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-100 dark:border-zinc-800'}`}>
                                    <span className={name === 'Unknown' ? 'text-red-700 dark:text-red-400 font-medium' : 'text-zinc-700 dark:text-zinc-300'}>
                                        {name} {systemState?.face_roles?.[i] ? `(${systemState.face_roles[i]})` : ''}
                                    </span>
                                </div>
                            )) || <div className="text-zinc-500">No faces detected</div>}
                        </div>
                    </AccordionCard>
                )}

                {/* Threat History */}
                {activeModels[ModelType.THREAT] && (
                    <AccordionCard
                        icon={<Flame size={20} className="text-red-600" />}
                        title="Threat History"
                        color="red"
                        expanded={expandedModel === ModelType.THREAT}
                        onToggle={() => setExpandedModel(expandedModel === ModelType.THREAT ? null : ModelType.THREAT)}
                    >
                        <div className="grid md:grid-cols-2 gap-4">
                            <div>
                                <h4 className="text-sm font-medium mb-3 text-zinc-500">System Status</h4>
                                <div className={`flex items-center gap-2 p-3 rounded-lg border ${systemState?.hazard_detected ? 'text-red-500 bg-red-500/10 border-red-500/20' : 'text-green-500 bg-green-500/10 border-green-500/20'}`}>
                                    <Shield size={16} /> {systemState?.hazard_detected ? 'THREAT ACTIVE!' : 'All Systems Normal. No active threats.'}
                                </div>
                            </div>
                            <div className="h-40 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={THREAT_HISTORY}>
                                        <XAxis dataKey="name" fontSize={10} stroke="#71717a" />
                                        <YAxis fontSize={10} stroke="#71717a" />
                                        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#f4f4f5' }} />
                                        <Bar dataKey="animal" fill="#fbbf24" name="Wild Animal" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="fire" fill="#ef4444" name="Fire/Smoke" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </AccordionCard>
                )}

                {/* Analytics */}
                {activeModels[ModelType.ANALYTICS] && (
                    <AccordionCard
                        icon={<Users size={20} className="text-blue-600" />}
                        title="Human Analytics"
                        color="blue"
                        expanded={expandedModel === ModelType.ANALYTICS}
                        onToggle={() => setExpandedModel(expandedModel === ModelType.ANALYTICS ? null : ModelType.ANALYTICS)}
                    >
                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-medium text-zinc-500 mb-4">Today's Summary</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-brand-50 dark:bg-brand-900/20 rounded-lg">
                                        <div className="text-3xl font-bold text-brand-600">{systemState?.current_people || 0}</div>
                                        <div className="text-sm text-zinc-500">Currently Inside</div>
                                    </div>
                                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                                        <div className="text-3xl font-bold text-zinc-700 dark:text-zinc-300">{systemState?.total_visitors || 0}</div>
                                        <div className="text-sm text-zinc-500">Total Visitors</div>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <h4 className="font-medium text-zinc-500 mb-4">Weekly Trend</h4>
                                <div className="h-40">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={ANALYTICS_DATA}>
                                            <XAxis dataKey="name" fontSize={10} stroke="#71717a" />
                                            <YAxis fontSize={10} stroke="#71717a" />
                                            <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#f4f4f5' }} />
                                            <Line type="monotone" dataKey="entries" stroke="#6366f1" strokeWidth={2} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </AccordionCard>
                )}
            </div>
        </div>
    );
};

// Helper Components
const ModelToggle: React.FC<{
    icon: React.ReactNode;
    label: string;
    model: ModelType;
    enabled: boolean;
    onToggle: (model: ModelType) => void;
    color: string;
}> = ({ icon, label, model, enabled, onToggle, color }) => {
    const colorClasses: Record<string, string> = {
        indigo: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30',
        red: 'bg-red-100 text-red-600 dark:bg-red-900/30',
        orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30',
        blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30',
        emerald: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30',
    };

    return (
        <Card className={`p-4 transition-all ${enabled ? 'ring-2 ring-brand-500/50' : ''}`}>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
                        {icon}
                    </div>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
                </div>
                <Toggle enabled={enabled} onChange={() => onToggle(model)} />
            </div>
        </Card>
    );
};

const AccordionCard: React.FC<{
    icon: React.ReactNode;
    title: string;
    color: string;
    expanded: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}> = ({ icon, title, expanded, onToggle, children }) => (
    <Card>
        <div
            className="p-4 flex justify-between items-center cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
            onClick={onToggle}
        >
            <div className="flex items-center gap-3">
                <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg">{icon}</div>
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
            </div>
            <span className="text-xl">{expanded ? '−' : '+'}</span>
        </div>
        {expanded && (
            <CardContent className="border-t border-zinc-200 dark:border-zinc-800">
                {children}
            </CardContent>
        )}
    </Card>
);

// Camera Health Card Component
const CameraHealthCard: React.FC<{
    camera: CameraDevice;
    isSelected: boolean;
    onSelect: () => void;
}> = ({ camera, isSelected, onSelect }) => {
    // Get battery color based on percentage
    const getBatteryColor = (percent: number) => {
        if (percent > 60) return 'text-green-400';
        if (percent > 30) return 'text-yellow-400';
        return 'text-red-400';
    };

    // Render WiFi signal bars
    const renderWifiBars = (strength: number) => {
        return (
            <div className="flex items-end gap-0.5 h-4">
                {[1, 2, 3, 4].map((bar) => (
                    <div
                        key={bar}
                        className={`w-1 rounded-sm transition-colors ${bar <= strength ? 'bg-green-400' : 'bg-zinc-600'
                            }`}
                        style={{ height: `${bar * 25}%` }}
                    />
                ))}
            </div>
        );
    };

    return (
        <div
            onClick={onSelect}
            className={`p-4 bg-zinc-800/50 border rounded-xl cursor-pointer transition-all hover:bg-zinc-800 ${isSelected ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-zinc-700'
                }`}
        >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">{camera.name}</h3>
                <div className={`w-2.5 h-2.5 rounded-full ${camera.isActive ? 'bg-green-400' : 'bg-red-500'}`} />
            </div>

            {/* Stats Row */}
            <div className="flex items-center gap-4 mb-4">
                {/* Battery */}
                <div className="flex items-center gap-1.5">
                    <Battery size={16} className={getBatteryColor(camera.batteryPercent)} />
                    <span className={`text-sm ${getBatteryColor(camera.batteryPercent)}`}>
                        {camera.batteryPercent}%
                    </span>
                </div>

                {/* WiFi */}
                <div className="flex items-center gap-1.5">
                    <Wifi size={16} className="text-green-400" />
                    {renderWifiBars(camera.wifiStrength)}
                </div>
            </div>

            {/* Security Status */}
            <div className="flex items-center gap-2">
                {camera.isSecured && (
                    <div className="flex items-center gap-1.5 text-zinc-400 text-sm">
                        <ShieldCheck size={14} className="text-green-400" />
                        <span>SECURED</span>
                    </div>
                )}
                {camera.hasTamper && (
                    <div className="flex items-center gap-1.5 text-red-400 text-sm">
                        <ShieldAlert size={14} />
                        <span>TAMPER</span>
                    </div>
                )}
            </div>
        </div>
    );
};
