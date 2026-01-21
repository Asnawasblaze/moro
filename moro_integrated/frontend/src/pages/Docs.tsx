import React from 'react';
import { BookOpen, Terminal, Cpu, Shield, Flame, Car, Users, Box, HelpCircle } from 'lucide-react';
import { Card, CardHeader, CardContent } from '../components/ui/Card';

export const Docs = () => {
    return (
        <div className="p-6 max-w-4xl mx-auto space-y-8 animate-fade-in">
            <div>
                <h1 className="text-4xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
                    <BookOpen className="text-brand-500" /> Documentation
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-2">
                    Learn how to set up and use Moro AI effectively.
                </p>
            </div>

            {/* Quick Start */}
            <Card>
                <CardHeader>
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Terminal size={20} className="text-brand-500" />
                        Quick Start
                    </h2>
                </CardHeader>
                <CardContent className="prose dark:prose-invert max-w-none">
                    <h3>1. Install Dependencies</h3>
                    <pre className="bg-zinc-900 text-zinc-100 p-4 rounded-lg overflow-x-auto">
                        <code>{`cd moro_integrated/backend
pip install -r requirements.txt`}</code>
                    </pre>

                    <h3>2. Start the Backend Server</h3>
                    <pre className="bg-zinc-900 text-zinc-100 p-4 rounded-lg overflow-x-auto">
                        <code>{`python app.py`}</code>
                    </pre>

                    <h3>3. Open in Browser</h3>
                    <p>Navigate to <code>http://localhost:5000</code> in your browser.</p>

                    <h3>4. Start the Camera</h3>
                    <p>Click the "Start Camera" button in the dashboard to begin monitoring.</p>
                </CardContent>
            </Card>

            {/* AI Models */}
            <Card>
                <CardHeader>
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Cpu size={20} className="text-brand-500" />
                        AI Models Overview
                    </h2>
                </CardHeader>
                <CardContent className="space-y-6">
                    <ModelDoc
                        icon={<Shield className="text-indigo-500" size={24} />}
                        title="Model 1: Home Security"
                        description="Detects people and identifies them using face recognition. Known faces are labeled with their names, unknown faces trigger alerts."
                        features={['Face Recognition', 'Unknown Person Alerts', 'Two-Way Talk', 'Siren Trigger']}
                    />

                    <ModelDoc
                        icon={<Flame className="text-red-500" size={24} />}
                        title="Model 2: Threat Detection"
                        description="Monitors for fire, smoke, weapons, and violent behavior. Uses computer vision and audio analysis."
                        features={['Fire/Smoke Detection', 'Weapon Detection', 'Violence Detection', 'Audio Distress Detection']}
                    />

                    <ModelDoc
                        icon={<Car className="text-orange-500" size={24} />}
                        title="Model 3: Dashcam Mode"
                        description="Transforms your camera into an intelligent dashcam with safety features."
                        features={['Speed Display', 'Distance Alerts', 'SOS Trigger', 'Trip Recording']}
                    />

                    <ModelDoc
                        icon={<Users className="text-blue-500" size={24} />}
                        title="Model 4: Human Analytics"
                        description="Advanced analytics for businesses. Tracks entry/exit, visitor logs, and staff attendance."
                        features={['Entry/Exit Count', 'Visitor Log', 'Staff Attendance', 'Occupancy Tracking']}
                    />

                    <ModelDoc
                        icon={<Box className="text-emerald-500" size={24} />}
                        title="Model 5: Asset Monitoring"
                        description="Tracks objects, vehicles, and pets. Alerts when assets are moved by unknown persons."
                        features={['Object Detection', 'Pet Tracking', 'Theft Alerts', 'Zone Monitoring']}
                    />
                </CardContent>
            </Card>

            {/* API Reference */}
            <Card>
                <CardHeader>
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <Terminal size={20} className="text-brand-500" />
                        API Reference
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <ApiEndpoint method="GET" path="/api/stats" description="Get current system state including active models, alerts, and camera status." />
                    <ApiEndpoint method="POST" path="/api/camera/start" description="Start the camera and begin processing." />
                    <ApiEndpoint method="POST" path="/api/camera/stop" description="Stop the camera." />
                    <ApiEndpoint method="POST" path="/api/models/toggle" description="Enable or disable a specific AI model." body={{ model: 'MODEL_1_SECURITY', enabled: true }} />
                    <ApiEndpoint method="POST" path="/api/faces/enroll" description="Enroll a new face." body={{ image: 'base64...', name: 'John', role: 'Family' }} />
                    <ApiEndpoint method="GET" path="/api/faces/list" description="Get list of all enrolled faces." />
                    <ApiEndpoint method="GET" path="/api/video_feed" description="MJPEG video stream from the camera." />
                </CardContent>
            </Card>

            {/* FAQ */}
            <Card>
                <CardHeader>
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                        <HelpCircle size={20} className="text-brand-500" />
                        Frequently Asked Questions
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <FaqItem
                        question="Does this work with my existing CCTV camera?"
                        answer="Currently, Moro AI works with webcams and USB cameras. RTSP stream support for IP cameras is coming soon."
                    />
                    <FaqItem
                        question="Is my video data sent to the cloud?"
                        answer="No! All processing happens locally on your computer. Your video never leaves your network."
                    />
                    <FaqItem
                        question="What hardware do I need?"
                        answer="A computer with Python 3.8+, a webcam, and at least 4GB RAM. GPU acceleration is optional but recommended."
                    />
                    <FaqItem
                        question="How accurate is the face recognition?"
                        answer="The LBPH algorithm used has ~85-95% accuracy in good lighting. For best results, enroll multiple photos of each person."
                    />
                </CardContent>
            </Card>
        </div>
    );
};

const ModelDoc: React.FC<{
    icon: React.ReactNode;
    title: string;
    description: string;
    features: string[];
}> = ({ icon, title, description, features }) => (
    <div className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-lg">
        <div className="flex items-center gap-3 mb-2">
            {icon}
            <h3 className="font-semibold text-zinc-900 dark:text-white">{title}</h3>
        </div>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm mb-3">{description}</p>
        <div className="flex flex-wrap gap-2">
            {features.map((f, i) => (
                <span key={i} className="px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs rounded-full">
                    {f}
                </span>
            ))}
        </div>
    </div>
);

const ApiEndpoint: React.FC<{
    method: 'GET' | 'POST';
    path: string;
    description: string;
    body?: object;
}> = ({ method, path, description, body }) => (
    <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
        <div className="flex items-center gap-3 mb-2">
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${method === 'GET' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                {method}
            </span>
            <code className="text-sm font-mono text-zinc-700 dark:text-zinc-300">{path}</code>
        </div>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm">{description}</p>
        {body && (
            <pre className="mt-2 text-xs bg-zinc-900 text-zinc-300 p-2 rounded overflow-x-auto">
                {JSON.stringify(body, null, 2)}
            </pre>
        )}
    </div>
);

const FaqItem: React.FC<{ question: string; answer: string }> = ({ question, answer }) => (
    <div className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-lg">
        <h3 className="font-semibold text-zinc-900 dark:text-white mb-2">{question}</h3>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm">{answer}</p>
    </div>
);
