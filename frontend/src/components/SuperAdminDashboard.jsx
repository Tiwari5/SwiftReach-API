import React, { useState, useEffect } from 'react';
import axiosInstance from 'axios';

const SuperAdminDashboard = () => {
  const [companies, setCompanies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    companyName: '',
    clientName: '',
    email: '',
    whatsappNo: '',
    planType: 'GROWTH',
    maxContacts: 200
  });
  const [generatedCreds, setGeneratedCreds] = useState(null);

  const fetchCompanies = async (search = '') => {
    try {
      const res = await axiosInstance.get(`https://swiftreach-backend.onrender.com/api/admin/companies?search=${search}`);
      setCompanies(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Superadmin master tracking feed sync failure logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies(searchQuery);
  }, [searchQuery]);

  const handleWhatsAppClick = (phone) => {
    if (!phone) {
      alert("WhatsApp number not available!");
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanPhone}`, '_blank');
  };

  const handlePlanChange = (selectedPlan) => {
    let limit = 200;
    if (selectedPlan === 'PRO') limit = 1000;
    if (selectedPlan === 'BUSINESS') limit = 5000;

    setFormData({ ...formData, planType: selectedPlan, maxContacts: limit });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axiosInstance.post('https://swiftreach-backend.onrender.com/api/admin/add-client', formData);
      setGeneratedCreds(res.data);
      fetchCompanies(searchQuery);
    } catch (err) {
      alert("Error creating tenant account");
    }
  };

  return (
    <div className="p-4 sm:p-8 bg-slate-950 min-h-screen text-slate-100 overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
            Admin Dashboard
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-0.5">Manage B2B pipelines, live monitors, and client registration.</p>
        </div>

        <button
          onClick={() => {
            setIsModalOpen(true);
            setGeneratedCreds(null);
            setFormData({ companyName: '', clientName: '', email: '', whatsappNo: '', planType: 'GROWTH', maxContacts: 200 });
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-lg shadow-indigo-900/40 transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          ➕ Add Client
        </button>
      </div>

      <div className="mb-6">
        <input
          type="text"
          placeholder="🔍 Search clients by company name dynamically..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-200 outline-none focus:border-indigo-500 transition-all"
        />
      </div>

      {/* Responsive Table Multi-device Wrapper Layout */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl w-full">
        {loading ? (
          <div className="p-6 text-slate-500 text-xs">Syncing Master Cloud Core...</div>
        ) : (
          <div className="w-full overflow-x-auto block">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[600px]">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <th className="p-3 sm:p-4">Client ID</th>
                  <th className="p-3 sm:p-4">Company Name</th>
                  <th className="p-3 sm:p-4">Active Tier</th>
                  <th className="p-3 sm:p-4">Quota Status</th>
                  <th className="p-3 sm:p-4">Expiry Date</th>
                  <th className="p-3 sm:p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {companies.map((comp) => (
                  <tr key={comp.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-3 sm:p-4 font-mono text-slate-500">#{comp.id}</td>
                    <td className="p-3 sm:p-4 font-bold text-white max-w-[150px] truncate">{comp.company_name || "N/A"}</td>
                    <td className="p-3 sm:p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold border ${
                        comp.plan_type === 'BUSINESS' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                        comp.plan_type === 'PRO' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                        'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {comp.plan_type || 'GROWTH'}
                      </span>
                    </td>
                    <td className="p-3 sm:p-4 font-semibold text-emerald-400 text-xs">
                      {comp.total_contacts_created != null ? comp.total_contacts_created : 0} / {comp.max_contacts || 200} msgs
                    </td>
                    <td className="p-3 sm:p-4 text-[11px] sm:text-xs text-slate-400">
                      {comp.expiry_date ? new Date(comp.expiry_date).toLocaleDateString() : 'Active'}
                    </td>
                    <td className="p-3 sm:p-4">
                      <button
                        onClick={() => handleWhatsAppClick(comp.admin_email_or_phone || "+919876543210")}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] sm:text-xs px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 shadow-md shadow-emerald-900/20"
                      >
                        💬 WhatsApp
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl relative my-auto">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white font-bold text-lg">✕</button>
            <h3 className="text-lg sm:text-xl font-black mb-4 text-white">Create Client Profile</h3>

            {!generatedCreds ? (
              <form onSubmit={handleFormSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase mb-1">Company Name</label>
                  <input type="text" required placeholder="Enter Company Name" value={formData.companyName} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 text-white" onChange={(e) => setFormData({...formData, companyName: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase mb-1">Client Full Name</label>
                  <input type="text" required placeholder="Enter Name" value={formData.clientName} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 text-white" onChange={(e) => setFormData({...formData, clientName: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase mb-1">Business Email Address</label>
                  <input type="email" required placeholder="Enter Email" value={formData.email} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 text-white" onChange={(e) => setFormData({...formData, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase mb-1">Official WhatsApp Number</label>
                  <input type="text" required placeholder="Enter Number" value={formData.whatsappNo} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 text-white" onChange={(e) => setFormData({...formData, whatsappNo: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-bold text-slate-400 uppercase mb-1">Assign Subscription Plan</label>
                  <select
                    value={formData.planType}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs sm:text-sm outline-none focus:border-indigo-500 text-white font-semibold cursor-pointer"
                  >
                    <option value="GROWTH">💧 Growth Plan (200 Messages)</option>
                    <option value="PRO">🟢 Pro Plan (1000 Messages)</option>
                    <option value="BUSINESS">🟣 Business Plan (5000 Messages)</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 py-2.5 rounded-xl font-bold text-xs sm:text-sm mt-2 transition-all">Generate Account Access Keys</button>
              </form>
            ) : (
              <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 text-center space-y-4">
                <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider">Account Created Successfully!</p>
                <div className="text-left bg-slate-950 p-3 rounded-lg font-mono text-xs space-y-2 text-slate-300">
                  <p><strong>Username:</strong> <span className="text-indigo-400">{generatedCreds.username}</span></p>
                  <p><strong>Password:</strong> <span className="text-amber-400">{generatedCreds.password}</span></p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-xs font-bold w-full transition-all">Close </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboard;