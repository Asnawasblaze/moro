import React from 'react';
import { HashRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Sidebar, Navbar } from './components/layout/Sidebar';
import { ThemeToggle } from './components/layout/ThemeToggle';
import { Dashboard } from './pages/Dashboard';
import { Landing } from './pages/Landing';
import { EnrollFaces } from './pages/EnrollFaces';
import { EnrollPets } from './pages/EnrollPets';
import { HumanAnalytics } from './pages/HumanAnalytics';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { Pricing } from './pages/Pricing';
import { Docs } from './pages/Docs';
import { Auth } from './pages/Auth';

const Layout = ({ children }: React.PropsWithChildren) => {
    const location = useLocation();
    const isPublic = ['/', '/auth', '/pricing', '/docs'].includes(location.pathname);
    const isApp = location.pathname.startsWith('/app');

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 transition-colors duration-300">
            <Navbar />
            <div className="fixed top-4 right-20 z-[60]">
                <ThemeToggle />
            </div>

            {isApp && <Sidebar />}

            <main className={`
        pt-16 min-h-screen transition-all duration-300
        ${isApp ? 'md:ml-64' : ''}
      `}>
                {children}
            </main>
        </div>
    );
};

const App = () => {
    return (
        <HashRouter>
            <Layout>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/app" element={<Dashboard />} />
                    <Route path="/app/enroll-faces" element={<EnrollFaces />} />
                    <Route path="/app/enroll-pets" element={<EnrollPets />} />
                    <Route path="/app/human-analytics" element={<HumanAnalytics />} />
                    <Route path="/app/history" element={<History />} />
                    <Route path="/app/settings" element={<Settings />} />
                    <Route path="/pricing" element={<Pricing />} />
                    <Route path="/docs" element={<Docs />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Layout>
        </HashRouter>
    );
};

export default App;
