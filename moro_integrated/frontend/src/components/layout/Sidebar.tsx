import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
    LayoutDashboard, CreditCard, BookOpen, LogOut, Video,
    UserPlus, PawPrint, History, Settings, Users
} from 'lucide-react';

export const Sidebar = () => {
    const navItems = [
        { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/app' },
        { icon: <UserPlus size={20} />, label: 'Face Enrollment', path: '/app/enroll-faces' },
        { icon: <PawPrint size={20} />, label: 'Pet Enrollment', path: '/app/enroll-pets' },
        { icon: <Users size={20} />, label: 'Human Analytics', path: '/app/human-analytics' },
        { icon: <History size={20} />, label: 'History & Logs', path: '/app/history' },
        { icon: <Settings size={20} />, label: 'Settings', path: '/app/settings' },
        { icon: <CreditCard size={20} />, label: 'Plans & Pricing', path: '/pricing' },
        { icon: <BookOpen size={20} />, label: 'Documentation', path: '/docs' },
    ];

    return (
        <aside className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hidden md:flex flex-col h-screen fixed left-0 top-0 pt-20 z-10">
            <div className="px-4 py-6 space-y-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => `
              flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
              ${isActive
                                ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/20 dark:text-brand-400'
                                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                            }
            `}
                    >
                        {item.icon}
                        <span className="font-medium">{item.label}</span>
                    </NavLink>
                ))}
            </div>

            <div className="mt-auto p-4 border-t border-zinc-200 dark:border-zinc-800">
                <NavLink
                    to="/auth"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                    <LogOut size={20} />
                    <span className="font-medium">Sign Out</span>
                </NavLink>
            </div>
        </aside>
    );
};

export const Navbar = () => {
    return (
        <nav className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur fixed top-0 w-full z-50 flex items-center justify-between px-6">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center text-white shadow-lg shadow-brand-600/30">
                    <Video size={20} />
                </div>
                <span className="text-xl font-bold text-zinc-900 dark:text-white">Moro AI</span>
            </div>

            <div className="flex items-center gap-4">
                <div id="theme-toggle-portal"></div>
                <Link to="/auth">
                    <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden ring-2 ring-brand-500/20">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User" />
                    </div>
                </Link>
            </div>
        </nav>
    );
};
