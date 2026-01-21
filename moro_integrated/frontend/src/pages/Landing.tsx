import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Shield, Eye, Activity, Smartphone, Video, Zap, Lock } from 'lucide-react';

export const Landing = () => {
    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="relative pt-32 pb-20 px-6 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent opacity-50 dark:opacity-20" />

                {/* Animated background orbs */}
                <div className="absolute top-20 left-10 w-72 h-72 bg-brand-500/30 rounded-full blur-3xl animate-pulse" />
                <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

                <div className="max-w-5xl mx-auto text-center relative z-10">
                    <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-gradient-to-r from-brand-500/10 to-purple-500/10 text-brand-600 dark:text-brand-400 text-sm font-medium border border-brand-500/20">
                        🎯 Now available for Dashcams & Home CCTV
                    </div>
                    <h1 className="text-5xl md:text-7xl font-bold text-zinc-900 dark:text-white mb-8 tracking-tight">
                        One Camera. <br />
                        <span className="bg-gradient-to-r from-brand-500 to-purple-500 bg-clip-text text-transparent">Infinite Intelligence.</span>
                    </h1>
                    <p className="text-xl text-zinc-600 dark:text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed">
                        Moro AI transforms your existing cameras into proactive security guards, safety monitors, and business analysts.
                        Toggle features on demand.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link to="/app">
                            <Button size="lg" className="w-full sm:w-auto group">
                                <Video className="mr-2 group-hover:animate-pulse" size={20} />
                                Open Dashboard
                            </Button>
                        </Link>
                        <Link to="/docs">
                            <Button size="lg" variant="outline" className="w-full sm:w-auto">Read Documentation</Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="py-20 px-6 bg-zinc-50 dark:bg-zinc-950/50">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-white mb-4">Modular AI Power</h2>
                        <p className="text-zinc-500 max-w-2xl mx-auto">Activate only what you need, when you need it. Each model works independently or together.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* Feature Cards */}
                        <FeatureCard
                            icon={<Shield className="text-indigo-500" size={28} />}
                            title="Home Security"
                            description="Advanced face recognition that knows your family from strangers. Includes 2-way talk and auto-siren."
                            gradient="from-indigo-500/10 to-blue-500/10"
                        />
                        <FeatureCard
                            icon={<Activity className="text-red-500" size={28} />}
                            title="Threat Detection"
                            description="Instantly detects fire, smoke, weapons, and aggressive behavior in real-time."
                            gradient="from-red-500/10 to-orange-500/10"
                        />
                        <FeatureCard
                            icon={<Smartphone className="text-orange-500" size={28} />}
                            title="Dashcam Mode"
                            description="Turn your dashcam into an AI copilot with distance alerts, crash detection, and SOS beacon."
                            gradient="from-orange-500/10 to-yellow-500/10"
                        />
                        <FeatureCard
                            icon={<Eye className="text-blue-500" size={28} />}
                            title="Human Analytics"
                            description="Entry/exit counting, visitor logs, and staff attendance tracking for businesses."
                            gradient="from-blue-500/10 to-cyan-500/10"
                        />
                        <FeatureCard
                            icon={<Zap className="text-emerald-500" size={28} />}
                            title="Asset Monitoring"
                            description="Track objects, vehicles, and pets. Get alerts if anything is moved by an unknown person."
                            gradient="from-emerald-500/10 to-green-500/10"
                        />
                        <FeatureCard
                            icon={<Lock className="text-purple-500" size={28} />}
                            title="Privacy First"
                            description="All processing happens locally. Your video never leaves your network."
                            gradient="from-purple-500/10 to-pink-500/10"
                        />
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-24 px-6">
                <div className="max-w-4xl mx-auto text-center bg-gradient-to-br from-brand-600 to-purple-600 rounded-3xl p-12 relative overflow-hidden shadow-2xl shadow-brand-600/30">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjAzIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-50"></div>
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 relative z-10">Ready to upgrade your vision?</h2>
                    <p className="text-white/80 mb-8 relative z-10">Start monitoring smarter with Moro AI today.</p>
                    <Link to="/app">
                        <Button variant="secondary" size="lg" className="relative z-10 shadow-xl">Get Started Now</Button>
                    </Link>
                </div>
            </section>
        </div>
    );
};

const FeatureCard = ({ icon, title, description, gradient }: { icon: React.ReactNode; title: string; description: string; gradient: string }) => (
    <div className={`p-6 rounded-2xl bg-gradient-to-br ${gradient} border border-zinc-200/50 dark:border-zinc-800/50 hover:scale-105 transition-transform duration-300`}>
        <div className="w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 shadow-lg flex items-center justify-center mb-4">
            {icon}
        </div>
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-2">{title}</h3>
        <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">{description}</p>
    </div>
);
