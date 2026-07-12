import React, { useState } from 'react';
import { loginUser } from '../services/api';

const Login = ({ isAdminRoute, onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginUser(username, password);
      const userData = res.data;

      // Role check routing protection
      if (isAdminRoute && userData.role !== 'ROLE_ADMIN') {
        setError('Unauthorized: Client accounts cannot access Admin Gateway!');
        setLoading(false);
        return;
      }
      if (!isAdminRoute && userData.role !== 'ROLE_CLIENT') {
        setError('Please use the Admin route portal for access control management!');
        setLoading(false);
        return;
      }

      // 🔥 FIX: Login hote hi purana cached naam aur data saaf karo fresh dynamic state ke liye
      localStorage.removeItem("companyName");
      localStorage.removeItem("companyLogoUrl");

      onLoginSuccess(userData);
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication Failed! Check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center font-sans ${isAdminRoute ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      <div className={`w-full max-w-md p-8 rounded-2xl shadow-2xl border ${isAdminRoute ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
        <div className="text-center mb-6">
          <span className="text-3xl">{isAdminRoute ? '🛡️' : '💼'}</span>
          <h2 className="text-2xl font-black mt-2 tracking-tight">
            {isAdminRoute ? 'Super Admin Gateway' : 'Client Identity Hub'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">Enterprise Automation Portal Verification Core</p>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold p-3 rounded-xl text-center mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Secure Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isAdminRoute ? 'admin' : 'company_admin'}
              className={`w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all ${isAdminRoute ? 'bg-slate-950 border-slate-800 focus:border-indigo-500 text-white' : 'bg-slate-50 border-slate-200 focus:border-emerald-600 text-slate-900'}`}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Access Pass Key</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className={`w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all ${isAdminRoute ? 'bg-slate-950 border-slate-800 focus:border-indigo-500 text-white' : 'bg-slate-50 border-slate-200 focus:border-emerald-600 text-slate-900'}`}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all shadow-md ${isAdminRoute ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-900/30' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/20'}`}
          >
            {loading ? 'Validating Keys...' : 'Authenticate Platform Access'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;