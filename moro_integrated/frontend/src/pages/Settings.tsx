import React, { useState, useEffect } from 'react';
import {
    Settings as SettingsIcon,
    Camera,
    Bell,
    Shield,
    Trash2,
    RefreshCw,
    Zap,
    Home,
    AlertTriangle,
    Car,
    Users,
    Package,
    Plus,
    Lock,
    Share2,
    Crown,
    Volume2,
    Mic,
    Globe,
    ChevronDown
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';
import { api } from '../services/api';

// Supported languages for voice interactions
const SUPPORTED_LANGUAGES = [
    { code: 'en', name: 'English (Universal)', flag: '🇺🇸' },
    { code: 'hi', name: 'Hindi (हिन्दी)', flag: '🇮🇳' },
    { code: 'ta', name: 'Tamil (தமிழ்)', flag: '🇮🇳' },
    { code: 'te', name: 'Telugu (తెలుగు)', flag: '🇮🇳' },
    { code: 'kn', name: 'Kannada (ಕನ್ನಡ)', flag: '🇮🇳' },
    { code: 'ml', name: 'Malayalam (മലയാളം)', flag: '🇮🇳' },
    { code: 'mr', name: 'Marathi (मराठी)', flag: '🇮🇳' },
    { code: 'bn', name: 'Bengali (বাংলা)', flag: '🇮🇳' },
    { code: 'gu', name: 'Gujarati (ગુજરાતી)', flag: '🇮🇳' },
    { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)', flag: '🇮🇳' },
];

// AI Feature Suite settings type
interface AIFeatureSettings {
    // Home Security
    humanDetection: boolean;
    intrusionAlerts: boolean;
    autoSirenTrigger: boolean;

    // Safety & Threats
    fireSmokeDetection: boolean;
    wildAnimalAlerts: boolean;
    violenceDetection: boolean;

    // Road Intelligence
    accidentDetection: boolean;
    distanceAlerts: boolean;
    sosGuidance: boolean;

    // Human Analytics
    faceRecognition: boolean;
    visitorLogging: boolean;
    staffAttendance: boolean;

    // Object Tracking
    packageDetection: boolean;
    petBreedTracking: boolean;
    keywordListening: boolean;
}

export const Settings = () => {
    const [settings, setSettings] = useState({
        notifications: true,
        soundAlerts: true,
        autoSiren: false,
        lowLightMode: false,
        recordOnAlert: true,
    });

    const [aiFeatures, setAIFeatures] = useState<AIFeatureSettings>({
        // Home Security
        humanDetection: false,
        intrusionAlerts: false,
        autoSirenTrigger: false,

        // Safety & Threats
        fireSmokeDetection: false,
        wildAnimalAlerts: false,
        violenceDetection: false,

        // Road Intelligence
        accidentDetection: false,
        distanceAlerts: false,
        sosGuidance: false,

        // Human Analytics
        faceRecognition: false,
        visitorLogging: false,
        staffAttendance: false,

        // Object Tracking
        packageDetection: false,
        petBreedTracking: false,
        keywordListening: false,
    });

    const [cameraStatus, setCameraStatus] = useState<{
        active: boolean;
        fps?: number;
    }>({ active: false });

    useEffect(() => {
        checkCameraStatus();
    }, []);

    const checkCameraStatus = async () => {
        try {
            const stats = await api.getStats();
            setCameraStatus({ active: stats.camera_active });
        } catch {
            setCameraStatus({ active: false });
        }
    };

    // Voice guidance settings
    const [selectedLanguage, setSelectedLanguage] = useState('en');
    const [interactiveTalk, setInteractiveTalk] = useState(true);
    const [voiceVolume, setVoiceVolume] = useState(75);
    const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);

    const handleSettingChange = (key: keyof typeof settings, value: boolean) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    const handleAIFeatureChange = (key: keyof AIFeatureSettings, value: boolean) => {
        setAIFeatures(prev => ({ ...prev, [key]: value }));
    };

    const getSelectedLanguageName = () => {
        return SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage)?.name || 'English (Universal)';
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
                    <SettingsIcon className="text-brand-500" /> Settings
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                    Configure your Moro AI system preferences and AI feature suite.
                </p>
            </div>

            {/* System Preferences - Voice Guidance */}
            <Card className="border-2 border-zinc-800 dark:border-zinc-700 bg-zinc-950">
                <CardHeader className="bg-zinc-900/50">
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-white">
                        <Mic size={20} className="text-blue-400" />
                        MORO AI VOICE GUIDANCE
                    </h2>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                    {/* Alert Language Selector */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-semibold text-white">Alert Language</h3>
                            <p className="text-sm text-zinc-500">Indian regional languages supported for local voice alerts.</p>
                        </div>
                        <div className="relative">
                            <button
                                onClick={() => setIsLanguageDropdownOpen(!isLanguageDropdownOpen)}
                                className="flex items-center justify-between gap-2 px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-white min-w-[200px] hover:bg-zinc-700 transition-colors"
                            >
                                <div className="flex items-center gap-2">
                                    <Globe size={16} className="text-blue-400" />
                                    <span>{getSelectedLanguageName()}</span>
                                </div>
                                <ChevronDown size={16} className={`text-zinc-400 transition-transform ${isLanguageDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isLanguageDropdownOpen && (
                                <div className="absolute right-0 mt-2 w-64 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden">
                                    <div className="max-h-64 overflow-y-auto">
                                        {SUPPORTED_LANGUAGES.map((lang) => (
                                            <button
                                                key={lang.code}
                                                onClick={() => {
                                                    setSelectedLanguage(lang.code);
                                                    setIsLanguageDropdownOpen(false);
                                                }}
                                                className={`w-full px-4 py-3 text-left flex items-center gap-3 hover:bg-zinc-700 transition-colors ${selectedLanguage === lang.code ? 'bg-blue-600/20 text-blue-400' : 'text-white'
                                                    }`}
                                            >
                                                <span className="text-lg">{lang.flag}</span>
                                                <span>{lang.name}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Interactive Two-Way Talk */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Toggle
                                enabled={interactiveTalk}
                                onChange={setInteractiveTalk}
                            />
                            <div>
                                <h3 className="font-semibold text-white">Interactive Two-Way Talk</h3>
                                <p className={`text-sm ${interactiveTalk ? 'text-green-400' : 'text-zinc-500'}`}>
                                    STATUS: {interactiveTalk ? 'ACTIVE' : 'INACTIVE'}
                                </p>
                            </div>
                        </div>

                        {/* Volume Slider */}
                        <div className="flex items-center gap-3">
                            <Volume2 size={18} className="text-zinc-400" />
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={voiceVolume}
                                onChange={(e) => setVoiceVolume(Number(e.target.value))}
                                className="w-32 h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* AI Feature Suite */}
            <Card className="border-2 border-zinc-800 dark:border-zinc-700 bg-zinc-950">
                <CardHeader className="bg-zinc-900/50">
                    <div className="flex items-center justify-between w-full">
                        <h2 className="text-lg font-semibold flex items-center gap-2 text-white">
                            <Zap size={20} className="text-green-500" />
                            AI FEATURE SUITE
                        </h2>
                        <button className="px-4 py-1.5 text-sm font-bold text-zinc-900 bg-gradient-to-r from-amber-400 to-orange-500 rounded-lg hover:from-amber-500 hover:to-orange-600 transition-all flex items-center gap-2">
                            <Crown size={14} />
                            UPGRADE REQUIRED
                        </button>
                    </div>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Column 1: Home Security & Human Analytics */}
                        <div className="space-y-6">
                            {/* Home Security */}
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Home size={14} className="text-blue-400" />
                                    HOME SECURITY
                                </h3>
                                <div className="space-y-3">
                                    <AIFeatureRow
                                        label="Human Detection"
                                        enabled={aiFeatures.humanDetection}
                                        onChange={(val) => handleAIFeatureChange('humanDetection', val)}
                                    />
                                    <AIFeatureRow
                                        label="Intrusion Alerts"
                                        enabled={aiFeatures.intrusionAlerts}
                                        onChange={(val) => handleAIFeatureChange('intrusionAlerts', val)}
                                    />
                                    <AIFeatureRow
                                        label="Auto-Siren Trigger"
                                        enabled={aiFeatures.autoSirenTrigger}
                                        onChange={(val) => handleAIFeatureChange('autoSirenTrigger', val)}
                                    />
                                </div>
                            </div>

                            {/* Human Analytics */}
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Users size={14} className="text-purple-400" />
                                    HUMAN ANALYTICS
                                </h3>
                                <div className="space-y-3">
                                    <AIFeatureRow
                                        label="Face Recognition"
                                        enabled={aiFeatures.faceRecognition}
                                        onChange={(val) => handleAIFeatureChange('faceRecognition', val)}
                                    />
                                    <AIFeatureRow
                                        label="Visitor Logging"
                                        enabled={aiFeatures.visitorLogging}
                                        onChange={(val) => handleAIFeatureChange('visitorLogging', val)}
                                    />
                                    <AIFeatureRow
                                        label="Staff Attendance"
                                        enabled={aiFeatures.staffAttendance}
                                        onChange={(val) => handleAIFeatureChange('staffAttendance', val)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Column 2: Safety & Threats & Object Tracking */}
                        <div className="space-y-6">
                            {/* Safety & Threats */}
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <AlertTriangle size={14} className="text-orange-400" />
                                    SAFETY & THREATS
                                </h3>
                                <div className="space-y-3">
                                    <AIFeatureRow
                                        label="Fire/Smoke Detection"
                                        enabled={aiFeatures.fireSmokeDetection}
                                        onChange={(val) => handleAIFeatureChange('fireSmokeDetection', val)}
                                    />
                                    <AIFeatureRow
                                        label="Wild Animal Alerts"
                                        enabled={aiFeatures.wildAnimalAlerts}
                                        onChange={(val) => handleAIFeatureChange('wildAnimalAlerts', val)}
                                    />
                                    <AIFeatureRow
                                        label="Violence Detection"
                                        enabled={aiFeatures.violenceDetection}
                                        onChange={(val) => handleAIFeatureChange('violenceDetection', val)}
                                    />
                                </div>
                            </div>

                            {/* Object Tracking */}
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Package size={14} className="text-cyan-400" />
                                    OBJECT TRACKING
                                </h3>
                                <div className="space-y-3">
                                    <AIFeatureRow
                                        label="Package Detection"
                                        enabled={aiFeatures.packageDetection}
                                        onChange={(val) => handleAIFeatureChange('packageDetection', val)}
                                    />
                                    <AIFeatureRow
                                        label="Pet Breed Tracking"
                                        enabled={aiFeatures.petBreedTracking}
                                        onChange={(val) => handleAIFeatureChange('petBreedTracking', val)}
                                    />
                                    <AIFeatureRow
                                        label="Keyword Listening"
                                        enabled={aiFeatures.keywordListening}
                                        onChange={(val) => handleAIFeatureChange('keywordListening', val)}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Column 3: Road Intelligence & Add Custom Model */}
                        <div className="space-y-6">
                            {/* Road Intelligence */}
                            <div>
                                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <Car size={14} className="text-green-400" />
                                    ROAD INTELLIGENCE
                                </h3>
                                <div className="space-y-3">
                                    <AIFeatureRow
                                        label="Accident Detection"
                                        enabled={aiFeatures.accidentDetection}
                                        onChange={(val) => handleAIFeatureChange('accidentDetection', val)}
                                    />
                                    <AIFeatureRow
                                        label="Distance Alerts"
                                        enabled={aiFeatures.distanceAlerts}
                                        onChange={(val) => handleAIFeatureChange('distanceAlerts', val)}
                                    />
                                    <AIFeatureRow
                                        label="SOS Guidance"
                                        enabled={aiFeatures.sosGuidance}
                                        onChange={(val) => handleAIFeatureChange('sosGuidance', val)}
                                    />
                                </div>
                            </div>

                            {/* Add Custom Model */}
                            <div className="flex-1">
                                <button className="w-full h-32 border-2 border-dashed border-zinc-700 hover:border-cyan-500 rounded-xl flex flex-col items-center justify-center gap-2 text-zinc-500 hover:text-cyan-400 transition-all group cursor-pointer">
                                    <span className="text-sm font-semibold tracking-wider text-cyan-400">ADD CUSTOM MODEL</span>
                                    <Plus size={24} className="text-zinc-600 group-hover:text-cyan-400 transition-colors" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Cards: Notifications, Remote Sharing, Privacy Mode */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8 pt-6 border-t border-zinc-800">
                        {/* Notifications */}
                        <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50 flex items-center gap-4 hover:border-amber-500/50 transition-all cursor-pointer">
                            <div className="p-3 bg-amber-500/20 rounded-lg">
                                <Bell size={24} className="text-amber-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-white">Notifications</p>
                                <p className="text-xs text-zinc-500 uppercase tracking-wider">PUSH & SMS</p>
                            </div>
                        </div>

                        {/* Remote Sharing */}
                        <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50 flex items-center gap-4 hover:border-blue-500/50 transition-all cursor-pointer">
                            <div className="p-3 bg-blue-500/20 rounded-lg">
                                <Share2 size={24} className="text-blue-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-white">Remote Sharing</p>
                                <p className="text-xs text-zinc-500 uppercase tracking-wider">FAMILY & STAFF ROLES</p>
                            </div>
                        </div>

                        {/* Privacy Mode */}
                        <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50 flex items-center gap-4 hover:border-green-500/50 transition-all cursor-pointer">
                            <div className="p-3 bg-green-500/20 rounded-lg">
                                <Lock size={24} className="text-green-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-white">Privacy Mode</p>
                                <p className="text-xs text-zinc-500 uppercase tracking-wider">MASKING & LOCAL STORAGE</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Camera Settings */}
            <Card>
                <CardHeader>
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Camera size={20} className="text-brand-500" />
                        Camera Settings
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                        <div>
                            <p className="font-medium text-zinc-700 dark:text-zinc-300">Camera Status</p>
                            <p className="text-sm text-zinc-500">
                                {cameraStatus.active ? '🟢 Camera is active' : '🔴 Camera is offline'}
                            </p>
                        </div>
                        <Button variant={cameraStatus.active ? 'outline' : 'primary'} onClick={checkCameraStatus}>
                            <RefreshCw size={16} className="mr-2" /> Refresh
                        </Button>
                    </div>

                    <SettingRow
                        label="Low Light Mode"
                        description="Optimize detection for dark environments"
                        enabled={settings.lowLightMode}
                        onChange={(val) => handleSettingChange('lowLightMode', val)}
                    />

                    <SettingRow
                        label="Record on Alert"
                        description="Automatically save snapshots when alerts are triggered"
                        enabled={settings.recordOnAlert}
                        onChange={(val) => handleSettingChange('recordOnAlert', val)}
                    />
                </CardContent>
            </Card>

            {/* Notification Settings */}
            <Card>
                <CardHeader>
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Bell size={20} className="text-brand-500" />
                        Notification Settings
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <SettingRow
                        label="Push Notifications"
                        description="Get notified for important events"
                        enabled={settings.notifications}
                        onChange={(val) => handleSettingChange('notifications', val)}
                    />

                    <SettingRow
                        label="Sound Alerts"
                        description="Play audio when threats are detected"
                        enabled={settings.soundAlerts}
                        onChange={(val) => handleSettingChange('soundAlerts', val)}
                    />

                    <SettingRow
                        label="Auto-Siren"
                        description="Automatically trigger siren for unknown intruders"
                        enabled={settings.autoSiren}
                        onChange={(val) => handleSettingChange('autoSiren', val)}
                    />
                </CardContent>
            </Card>

            {/* Security Settings */}
            <Card>
                <CardHeader>
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                        <Shield size={20} className="text-brand-500" />
                        Security & Privacy
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-900/30">
                        <p className="font-medium text-green-700 dark:text-green-400 flex items-center gap-2">
                            <Shield size={18} /> Privacy First
                        </p>
                        <p className="text-sm text-green-600 dark:text-green-500 mt-1">
                            All AI processing happens locally on your device. Your video never leaves your network.
                        </p>
                    </div>

                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
                        <p className="font-medium text-zinc-700 dark:text-zinc-300 mb-2">Data Storage</p>
                        <ul className="text-sm text-zinc-500 space-y-1">
                            <li>• Face images stored in: <code className="bg-zinc-200 dark:bg-zinc-700 px-1 rounded">backend/faces/</code></li>
                            <li>• Pet images stored in: <code className="bg-zinc-200 dark:bg-zinc-700 px-1 rounded">backend/pets/</code></li>
                            <li>• Event logs stored in: <code className="bg-zinc-200 dark:bg-zinc-700 px-1 rounded">backend/logs/</code></li>
                            <li>• Snapshots stored in: <code className="bg-zinc-200 dark:bg-zinc-700 px-1 rounded">backend/snapshots/</code></li>
                        </ul>
                    </div>
                </CardContent>
            </Card>

            {/* Danger Zone */}
            <Card className="border-red-200 dark:border-red-900/30">
                <CardHeader className="bg-red-50 dark:bg-red-900/10">
                    <h2 className="text-lg font-semibold flex items-center gap-2 text-red-700 dark:text-red-400">
                        <Trash2 size={20} />
                        Danger Zone
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-900/30">
                        <div>
                            <p className="font-medium text-red-700 dark:text-red-400">Clear All Logs</p>
                            <p className="text-sm text-red-600 dark:text-red-500">Remove all event history and visitor logs</p>
                        </div>
                        <Button variant="danger" size="sm">
                            Clear Logs
                        </Button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-900/30">
                        <div>
                            <p className="font-medium text-red-700 dark:text-red-400">Delete All Enrolled Faces</p>
                            <p className="text-sm text-red-600 dark:text-red-500">Remove all enrolled faces and start fresh</p>
                        </div>
                        <Button variant="danger" size="sm">
                            Delete All
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

// AI Feature Row Component with dark theme styling
const AIFeatureRow: React.FC<{
    label: string;
    enabled: boolean;
    onChange: (val: boolean) => void;
}> = ({ label, enabled, onChange }) => (
    <div className="flex items-center justify-between py-2">
        <span className="text-sm text-zinc-400">{label}</span>
        <Toggle enabled={enabled} onChange={onChange} />
    </div>
);

// Standard Setting Row Component
const SettingRow: React.FC<{
    label: string;
    description: string;
    enabled: boolean;
    onChange: (val: boolean) => void;
}> = ({ label, description, enabled, onChange }) => (
    <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
        <div>
            <p className="font-medium text-zinc-700 dark:text-zinc-300">{label}</p>
            <p className="text-sm text-zinc-500">{description}</p>
        </div>
        <Toggle enabled={enabled} onChange={onChange} />
    </div>
);
