import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Inbox from './pages/Inbox';
import Campaigns from './pages/Campaigns';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import Login from './components/Login';

function App() {
  const [currentTab, setCurrentTab] = useState('inbox');
  const [isAdminRoute, setIsAdminRoute] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile Menu Toggle

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("active_user_session");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  useEffect(() => {
    const checkRoute = () => {
      const currentPath = window.location.pathname;
      if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
        setIsAdminRoute(true);
      } else {
        setIsAdminRoute(false);
      }
    };

    checkRoute();
    window.addEventListener('popstate', checkRoute);
    return () => window.removeEventListener('popstate', checkRoute);
  }, []);

  const handleLoginSuccess = (authenticatedUser) => {
    localStorage.clear();
    localStorage.setItem("active_user_session", JSON.stringify(authenticatedUser));
    localStorage.setItem("companyId", authenticatedUser.companyId);
    setUser(authenticatedUser);

    if (authenticatedUser.role === 'ROLE_ADMIN') {
      window.history.pushState({}, '', '/admin');
      setIsAdminRoute(true);
    } else {
      window.history.pushState({}, '', '/');
      setIsAdminRoute(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.clear();
    window.location.href = '/';
  };

  if (!user) {
    return <Login isAdminRoute={isAdminRoute} onLoginSuccess={handleLoginSuccess} />;
  }

  if (user.role === 'ROLE_ADMIN' || isAdminRoute) {
    return (
      <div className="w-full min-h-screen bg-slate-950 flex flex-col antialiased">
        <div className="w-full bg-slate-900 border-b border-slate-800 px-4 sm:px-6 h-12 flex justify-between items-center text-xs text-slate-300">
          <span className="font-semibold tracking-wide truncate max-w-[200px] sm:max-w-none">
            Control Panel: <strong className="text-indigo-400 font-mono">{user.username}</strong>
          </span>
          <button onClick={handleLogout} className="bg-slate-800 hover:bg-rose-600 px-3 py-1.5 rounded-xl font-bold text-slate-300 border border-slate-700/50 transition-all">
            Logout
          </button>
        </div>
        <div className="flex-1 w-full bg-slate-950"><SuperAdminDashboard /></div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-slate-900 flex flex-col antialiased overflow-hidden">
      {/* GLOBAL TOP RIBBON COMPONENT STRIP */}
      <div className="w-full bg-slate-950 border-b border-slate-800 px-4 sm:px-6 h-12 flex justify-between items-center text-xs text-slate-300 fixed top-0 left-0 right-0 z-50 shadow-md">
        <span className="font-semibold tracking-wide flex items-center gap-2 truncate max-w-[60%]">
          {/* Hamburger Menu Icon for Mobile View */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden text-slate-200 text-lg focus:outline-none p-1 bg-slate-800 rounded-lg mr-1"
          >
            ☰
          </button>
          <span className="w-2 h-2 rounded-full bg-emerald-500 hidden sm:inline-block"></span>
          <span className="truncate">Workspace: <strong className="text-white font-mono">{user.username}</strong></span>
        </span>
        <button onClick={handleLogout} className="bg-slate-900 hover:bg-rose-600 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl font-bold transition-all border border-slate-800 shadow-sm text-[10px] sm:text-[11px] whitespace-nowrap">
          🔒 <span className="hidden sm:inline">Terminate Session </span>(Logout)
        </button>
      </div>

      <div className="flex flex-1 pt-12 relative w-full h-[calc(100vh)] bg-slate-900 overflow-hidden">
        {/* Responsive Sidebar Injection Trigger */}
        <Sidebar
          key={localStorage.getItem("companyId")}
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          isMobileOpen={isSidebarOpen}
          setIsMobileOpen={setIsSidebarOpen}
        />

        {/* Dynamic Margin Adjuster to avoid overlapping */}
        <div className="flex-1 p-2 sm:p-4 h-[calc(100vh-3rem)] bg-slate-900 overflow-y-auto box-border md:ml-64 w-full transition-all duration-300">
          <div className="w-full h-full rounded-xl sm:rounded-2xl bg-white border border-slate-200/40 overflow-hidden shadow-inner">
            {currentTab === 'inbox' && <Inbox />}
            {currentTab === 'campaigns' && <Campaigns />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;