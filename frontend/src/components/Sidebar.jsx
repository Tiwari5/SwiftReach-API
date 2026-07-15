import React, { useState, useEffect } from 'react';
import axiosInstance from 'axios';

const Sidebar = ({ currentTab, setCurrentTab, isMobileOpen, setIsMobileOpen }) => {
  const activeCompanyId = localStorage.getItem("companyId") || "1";
  const defaultLogo = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=80&auto=format&fit=crop&q=60';

  const [companyName, setCompanyName] = useState('Default User');
  const [logoUrl, setLogoUrl] = useState(defaultLogo);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [inputName, setInputName] = useState('');
  const [inputLogo, setInputLogo] = useState(defaultLogo);

  const [usageData, setUsageData] = useState({
    planType: 'GROWTH',
    totalContactsCreated: 0,
    maxContacts: 200,
    usagePercentage: 0
  });

  const fetchUsageStats = async () => {
    if (!activeCompanyId || activeCompanyId === "undefined" || activeCompanyId === "null" || activeCompanyId === "") {
      setCompanyName('Default User');
      setLogoUrl(defaultLogo);
      return;
    }
    try {
      const res = await axiosInstance.get('https://swiftreach-backend.onrender.com/api/company/usage', {
        headers: { 'X-Company-Id': activeCompanyId }
      });

      setUsageData({
        planType: res.data.planType || 'GROWTH',
        totalContactsCreated: res.data.totalContactsCreated || 0,
        maxContacts: res.data.maxContacts || 200,
        usagePercentage: res.data.usagePercentage || 0
      });

      if (res.data && res.data.companyName && res.data.companyName.trim() !== "" && res.data.companyName !== "Workspace Loading...") {
        setCompanyName(res.data.companyName);
      } else {
        setCompanyName('Default User');
      }

      if (res.data && res.data.logoData && res.data.logoData.trim() !== "") {
        setLogoUrl(res.data.logoData);
      } else {
        setLogoUrl(defaultLogo);
      }
    } catch (err) {
      console.error("Failed syncing metrics, defaulting parameters:", err);
      setCompanyName('Default User');
      setLogoUrl(defaultLogo);
    }
  };

  useEffect(() => {
    setCompanyName('Default User');
    setLogoUrl(defaultLogo);
    fetchUsageStats();

    const interval = setInterval(fetchUsageStats, 4000);
    return () => clearInterval(interval);
  }, [activeCompanyId]);

  const openWorkspaceSettings = () => {
    setInputName(companyName === 'Default User' ? '' : companyName);
    setInputLogo(logoUrl);
    setIsSettingsOpen(true);
    if(setIsMobileOpen) setIsMobileOpen(false); // Mobile view close drawer toggle
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setInputLogo(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBranding = async () => {
    const finalName = inputName.trim() === "" ? "Default User" : inputName.trim();
    try {
      await axiosInstance.post('https://swiftreach-backend.onrender.com/api/company/update-branding', {
        companyName: finalName,
        logoData: inputLogo
      }, {
        headers: { 'X-Company-Id': activeCompanyId }
      });
      alert("🎉 Workspace identity successfully saved into Database!");
      setIsSettingsOpen(false);
      fetchUsageStats();
    } catch (err) {
      alert("Failed to update corporate settings.");
    }
  };

  const handleUpgradePlan = async (tierName, maxCap) => {
    try {
      await axiosInstance.post(`https://swiftreach-backend.onrender.com/api/company/upgrade?tier=${tierName}&maxCap=${maxCap}`, {}, {
        headers: { 'X-Company-Id': activeCompanyId }
      });
      alert(`🎉 Congratulations! Your plan has been successfully changed to ${tierName}`);
      setIsPaywallOpen(false);
      fetchUsageStats();
    } catch (err) {
      alert("Plan purchase processing failed.");
    }
  };

  const handleTabSelect = (tabId) => {
    setCurrentTab(tabId);
    if(setIsMobileOpen) setIsMobileOpen(false); // Mobile menu layout automation closer
  };

  return (
    <>
      {/* Backdrop overlay for mobile viewport */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-35 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <div className={`w-64 bg-slate-900 text-slate-100 h-[calc(100vh-3rem)] fixed left-0 top-12 flex flex-col justify-between border-r border-slate-800 z-40 font-sans transition-transform duration-300 ease-in-out
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>

        <div className="flex flex-col flex-1 p-2 space-y-4 overflow-y-auto">
          {/* BRANDING CARD COMPONENT */}
          <div onClick={openWorkspaceSettings} className="p-3 bg-slate-950 rounded-xl cursor-pointer hover:bg-slate-800/40 transition-all flex items-center gap-3 group">
            <img src={logoUrl} alt="Logo" className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-500/20 group-hover:ring-emerald-400 transition-all"/>
            <div className="overflow-hidden">
              <h4 className="font-bold text-xs text-white truncate max-w-[130px] group-hover:text-emerald-400">{companyName}</h4>
              <span className="text-[9px] text-emerald-400 uppercase font-black bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 block w-max mt-0.5">PLAN: {usageData.planType}</span>
            </div>
          </div>

          {/* TAB WORKSPACE SELECTIONS */}
          <div className="space-y-1 flex flex-col">
            {[{ id: 'inbox', label: 'Inbox Messages' }, { id: 'campaigns', label: 'Bulk Broadcast' }].map((item) => (
              <button key={item.id} onClick={() => handleTabSelect(item.id)} className={`w-full flex items-center px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${currentTab === item.id ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800/60'}`}>{item.label}</button>
            ))}
          </div>
        </div>

        {/* LOWER POSITION: Progress Quota Widget Bar Layout */}
        <div className="p-2 space-y-2 bg-slate-900 border-t border-slate-800/60">
          <div onClick={() => { setIsPaywallOpen(true); if(setIsMobileOpen) setIsMobileOpen(false); }} className="p-3 mx-1 rounded-xl bg-slate-950 border border-slate-800/80 hover:border-amber-500/30 cursor-pointer transition-all group">
            <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
              <span className="group-hover:text-amber-400 transition-colors">⚡ UPGRADE PLAN</span>
              <span className="text-white font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">{usageData.totalContactsCreated}/{usageData.maxContacts}</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mb-1.5">
              <div className={`h-full transition-all duration-500 ${usageData.usagePercentage > 85 ? 'bg-rose-500' : 'bg-amber-500'}`} style={{ width: `${usageData.usagePercentage}%` }}></div>
            </div>
            <p className="text-[9px] text-slate-500 group-hover:text-slate-300">Quota full? Click here to unlock extended parameters.</p>
          </div>

          <button onClick={openWorkspaceSettings} className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs py-2.5 px-4 rounded-xl transition-all border border-slate-700/50">⚙️ Workspace Settings</button>
        </div>

        {/* PLAN MODAL RESPONSIVE FRAMEWORK */}
        {isPaywallOpen && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-5xl rounded-3xl p-4 sm:p-8 shadow-2xl relative text-slate-100 my-auto">
              <button onClick={() => setIsPaywallOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white font-bold text-xl transition-colors">✕</button>
              <div className="text-center mb-6 sm:mb-8 mt-4 sm:mt-0">
                <span className="bg-emerald-500/10 text-emerald-400 px-3 sm:px-4 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest border border-emerald-500/20 shadow-sm">Scale Reach Performance Bandwidth</span>
                <h3 className="text-xl sm:text-3xl font-black text-white mt-2 sm:mt-3 tracking-tight">Choose the right business engine module</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch pt-2">
                {/* GROWTH */}
                <div className="border border-slate-800 bg-slate-950/40 p-5 sm:p-6 rounded-3xl flex flex-col justify-between hover:border-cyan-500/30 hover:bg-slate-950/80 transition-all duration-300 group">
                  <div>
                    <div className="flex justify-between items-start">
                      <h4 className="text-lg sm:text-xl font-black text-white group-hover:text-cyan-400 transition-colors">Growth</h4>
                      <span className="bg-cyan-500/10 text-cyan-400 text-[9px] font-black px-2 py-0.5 rounded border border-cyan-500/20 uppercase">Starter</span>
                    </div>
                    <div className="my-3 sm:my-4 p-3 bg-cyan-500/5 rounded-xl border border-cyan-500/10 text-center">
                      <p className="text-[9px] uppercase font-black tracking-wider text-cyan-400">Total Quota Allocation</p>
                      <p className="text-sm sm:text-base font-black text-white mt-0.5">200 WhatsApp Messages</p>
                    </div>
                    <div className="mb-4 sm:mb-5 flex items-baseline"><span className="text-2xl sm:text-3xl font-black text-white">₹2199</span><span className="text-xs text-slate-500 font-semibold ml-1">/mo</span></div>
                    <button onClick={() => handleUpgradePlan('GROWTH', 200)} className="w-full bg-slate-800 hover:bg-cyan-600 hover:text-white text-slate-300 font-extrabold py-2.5 rounded-xl text-xs transition-all mb-2 border border-slate-700/60 hover:border-cyan-500">Select Growth Plan</button>
                  </div>
                </div>

                {/* PRO */}
                <div className="border-2 border-emerald-500 bg-slate-950 p-5 sm:p-6 rounded-3xl flex flex-col justify-between relative shadow-2xl transition-all duration-300 group">
                  <span className="absolute -top-3 right-6 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded shadow-md">Best Value</span>
                  <div>
                    <h4 className="text-lg sm:text-xl font-black text-white group-hover:text-emerald-400 transition-colors">Pro Master</h4>
                    <div className="my-3 sm:my-4 p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-center shadow-inner">
                      <p className="text-[9px] uppercase font-black tracking-wider text-emerald-400">Total Quota Allocation</p>
                      <p className="text-sm sm:text-base font-black text-white mt-0.5">1000 WhatsApp Messages</p>
                    </div>
                    <div className="mb-4 sm:mb-5 flex items-baseline"><span className="text-2xl sm:text-3xl font-black text-white">₹4899</span><span className="text-xs text-slate-500 font-semibold ml-1">/mo</span></div>
                    <button onClick={() => handleUpgradePlan('PRO', 1000)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 rounded-xl text-xs transition-all mb-2 shadow-md shadow-emerald-900/30">Select Pro Plan</button>
                  </div>
                </div>

                {/* BUSINESS */}
                <div className="border border-slate-800 bg-slate-950/40 p-5 sm:p-6 rounded-3xl flex flex-col justify-between hover:border-purple-500/30 hover:bg-slate-950/80 transition-all duration-300 group text-left">
                  <div>
                    <div className="flex justify-between items-start">
                      <h4 className="text-lg sm:text-xl font-black text-white group-hover:text-purple-400 transition-colors">Business</h4>
                      <span className="bg-purple-500/10 text-purple-400 text-[9px] font-black px-2 py-0.5 rounded border border-purple-500/20 uppercase">Enterprise</span>
                    </div>
                    <div className="my-3 sm:my-4 p-3 bg-purple-500/5 rounded-xl border border-purple-500/10 text-center">
                      <p className="text-[9px] uppercase font-black tracking-wider text-purple-400">Total Quota Allocation</p>
                      <p className="text-sm sm:text-base font-black text-white mt-0.5">5000 WhatsApp Messages</p>
                    </div>
                    <div className="mb-4 sm:mb-5 flex items-baseline"><span className="text-2xl sm:text-3xl font-black text-white">₹14799</span><span className="text-xs text-slate-500 font-semibold ml-1">/mo</span></div>
                    <button onClick={() => handleUpgradePlan('BUSINESS', 5000)} className="w-full bg-slate-800 hover:bg-purple-600 hover:text-white text-slate-300 font-extrabold py-2.5 rounded-xl text-xs transition-all mb-2 border border-slate-700/60 hover:border-purple-500">Select Business Plan</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* BRANDING MODAL */}
        {isSettingsOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900 border border-slate-800 w-full max-w-sm rounded-2xl p-6 shadow-2xl relative text-left">
              <button onClick={() => setIsSettingsOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white font-bold">✕</button>
              <h3 className="text-lg font-black text-white mb-4">Company Workspace Settings</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Company Name</label>
                  <input type="text" placeholder="Enter company name..." value={inputName} onChange={(e) => setInputName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm outline-none focus:border-emerald-500 text-white font-semibold" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Logo Image</label>
                  <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                    <img src={inputLogo} alt="Preview" className="w-10 h-10 rounded-lg object-cover bg-slate-900 border border-slate-800 flex-shrink-0" />
                    <input type="file" accept="image/*" onChange={handleLogoFileChange} className="text-xs text-slate-400 w-full cursor-pointer" />
                  </div>
                </div>
                <button onClick={handleSaveBranding} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-xs mt-2 shadow-lg shadow-emerald-900/30 transition-all">Save Changes</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Sidebar;