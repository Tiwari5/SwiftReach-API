import React, { useState, useEffect, useRef } from 'react';
import axiosInstance from 'axios';

const Inbox = () => {
  const activeCompanyId = localStorage.getItem("companyId") || "1";

  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [chatHistory, setChatHistory] = useState([]); // Fixed state tracker array name
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [currentTab, setCurrentTab] = useState('OPEN'); // Active Tab: ONLY OPEN OR RESOLVED
  const chatEndRef = useRef(null);

  // A. FETCH MASTER CONTACTS WITH UNREAD COUNTS LOGS
  const fetchContactsPoll = async () => {
    try {
      const response = await axiosInstance.get('https://swiftreach-backend.onrender.com/api/contacts', {
        headers: { 'X-Company-Id': activeCompanyId }
      });
      const fetchedData = Array.isArray(response.data) ? response.data : [];
      setContacts(fetchedData);
      setLoadingContacts(false);
    } catch (error) {
      console.error("Error polling contacts array:", error);
      setLoadingContacts(false);
    }
  };

  useEffect(() => {
    fetchContactsPoll();
    const contactsInterval = setInterval(fetchContactsPoll, 4000);
    return () => clearInterval(contactsInterval);
  }, [activeCompanyId]);

  // 🔥 B. STRICT TABS FILTER (Only OPEN and RESOLVED)
  useEffect(() => {
    const freshFiltered = contacts.filter(c => {
      const rawStatus = c.chat_status || c.chatStatus || 'OPEN';
      let normalizedStatus = String(rawStatus).toUpperCase().trim();

      // Safety fallback: Agar koi purana chat galti se PREVIEW mein ho, toh use OPEN mein dikhao
      if (normalizedStatus === 'PREVIEW') {
        normalizedStatus = 'OPEN';
      }

      return normalizedStatus === currentTab;
    });
    setFilteredContacts(freshFiltered);
  }, [contacts, currentTab]);

  // C. LOAD TIMELINE CHAT STREAM CHANNELS FOR SELECTED NODE
  const handleSelectContact = async (contact) => {
    setSelectedContact(contact);
    setChatHistory([]);
    try {
      const response = await axiosInstance.get(`https://swiftreach-backend.onrender.com/api/contacts/messages/${contact.id}`, {
        headers: { 'X-Company-Id': activeCompanyId }
      });
      setChatHistory(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error loading chat segments:", error);
    }
  };

  // Live polling watcher for the current open chat panel thread session
  useEffect(() => {
    if (!selectedContact) return;

    const interval = setInterval(() => {
      axiosInstance.get(`https://swiftreach-backend.onrender.com/api/contacts/messages/${selectedContact.id}`, {
        headers: { 'X-Company-Id': activeCompanyId }
      })
      .then(res => setChatHistory(Array.isArray(res.data) ? res.data : [])) // Fixed state setter handler
      .catch(err => console.error("Message long poll error:", err));
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedContact, activeCompanyId]);

  // 🔥 D. TAB TRANSITION STEPPER (BULLETPROOF FIXED METHOD)
  const executeStatusTransition = async (contactId, targetStatus) => {
    try {
      // Direct dynamic mapping syntax config to strictly avoid network execution breaks
      await axiosInstance({
        method: 'put',
        url: `https://swiftreach-backend.onrender.com/api/contacts/${contactId}/status`,
        params: { status: targetStatus },
        headers: { 'X-Company-Id': activeCompanyId }
      });

      // Clear layout windows instantly to trigger clean smooth sliding animation
      setSelectedContact(null);
      setChatHistory([]);

      // Force instant dynamic master data poll synchronisation
      await fetchContactsPoll();
    } catch (err) {
      console.error("Critical: Thread state modification tracking fault logic: ", err);
      alert("Status change transmission error. Check backend configurations logs.");
    }
  };

  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    if (!replyText.trim() || !selectedContact) return;

    const textPayload = replyText.trim();
    setReplyText('');

    try {
      await axiosInstance.post(`https://swiftreach-backend.onrender.com/api/contacts/reply/${selectedContact.id}`, {
        message: textPayload
      }, {
        headers: { 'X-Company-Id': activeCompanyId }
      });

      const localReplyNode = { id: Date.now(), sender: 'AGENT', text_content: textPayload, textContent: textPayload, timestamp: new Date().toISOString() };
      setChatHistory(prev => [...prev, localReplyNode]);
      fetchContactsPoll();
    } catch (error) {
      console.error("Outbound dispatch transaction dropped:", error);
    }
  };

  const handleDeleteChat = async () => {
    if (!selectedContact) return;
    const confirmDelete = window.confirm(`Are you sure you want to permanently clear chat loops with ${selectedContact.name}?`);
    if (!confirmDelete) return;

    try {
      await axiosInstance.delete(`https://swiftreach-backend.onrender.com/api/contacts/${selectedContact.id}`, {
        headers: { 'X-Company-Id': activeCompanyId }
      });
      alert("Chat logs dropped!");
      setSelectedContact(null);
      setChatHistory([]);
      fetchContactsPoll();
    } catch (error) {
      console.error("Purge failure handler exception logs:", error);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  return (
    <div className="flex h-full bg-slate-950 text-slate-100 font-sans overflow-hidden w-full">

      {/* 1. LEFT COLUMN: CHAT THREADS SELECTIONS PORT */}
      <div className="w-80 border-r border-slate-800 flex flex-col bg-slate-900/60 h-full">

        {/* TABS HEADER BUTTONS STRIPS */}
        <div className="flex bg-slate-950 border-b border-slate-800 p-2 gap-1 text-[11px] font-black tracking-wider">
          {['OPEN', 'RESOLVED'].map((tab) => {
            const count = contacts.filter(c => {
              const currentStatus = (c.chat_status || c.chatStatus || 'OPEN').toUpperCase().trim();
              if (tab === 'OPEN' && currentStatus === 'PREVIEW') return true;
              return currentStatus === tab;
            }).length;

            return (
              <button
                key={tab}
                onClick={() => { setCurrentTab(tab); setSelectedContact(null); setChatHistory([]); }}
                className={`flex-1 text-center py-2 rounded-xl transition-all ${
                  currentTab === tab
                    ? 'bg-slate-800 text-emerald-400 border border-slate-700/50 shadow-inner font-black'
                    : 'text-slate-400 hover:bg-slate-900 font-bold'
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        {/* ACTIVE CONTACT FLOW MATRIX PORT */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
          {loadingContacts ? (
            <p className="p-4 text-xs text-slate-500">Syncing communication modules channels core...</p>
          ) : filteredContacts.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 text-center mt-6 font-medium">No live threads under {currentTab} module pipelines.</p>
          ) : (
            filteredContacts.map((c) => (
              <button
                key={c.id}
                onClick={() => handleSelectContact(c)}
                className={`w-full text-left p-4 border-b border-slate-800/20 transition-all flex flex-col gap-1 ${
                  selectedContact?.id === c.id ? 'bg-slate-800/40 border-l-4 border-l-emerald-500' : 'hover:bg-slate-800/10'
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="font-bold text-sm text-slate-200 truncate">{c.name || 'Customer Profile'}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-md font-black bg-slate-950 text-emerald-400 border border-emerald-500/10 tracking-wide uppercase">
                    {(c.chat_status === 'PREVIEW' || c.chatStatus === 'PREVIEW') ? 'OPEN' : (c.chat_status || c.chatStatus || 'OPEN')}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono">{c.phone_number || c.phoneNumber}</div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* 2. RIGHT COLUMN: ACTIVE CONVERSATION PANE INTERFACE */}
      <div className="flex-1 flex flex-col bg-slate-950 relative h-full">
        {selectedContact ? (
          <>
            {/* PANEL CONTROL HEADER BAR STRIP WINDOW */}
            <div className="p-4 bg-slate-900/40 border-b border-slate-800 flex justify-between items-center z-10">
              <div>
                <h4 className="font-black text-white text-base">{selectedContact.name || "Customer Session"}</h4>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedContact.phone_number || selectedContact.phoneNumber}</p>
              </div>

              {/* 🔥 FIXED ACTION INTERFACE BUTTONS DIRECT TRIGGERS */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => executeStatusTransition(selectedContact.id, 'OPEN')}
                  className={`text-[10px] font-black px-4 py-1.5 rounded-lg border transition-all ${currentTab === 'OPEN' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 cursor-default' : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white'}`}
                >
                  🟢 Open
                </button>
                <button
                  onClick={() => executeStatusTransition(selectedContact.id, 'RESOLVED')}
                  className={`text-[10px] font-black px-4 py-1.5 rounded-lg border transition-all ${currentTab === 'RESOLVED' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 cursor-default' : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white'}`}
                >
                  ⚫ Resolved
                </button>

                <div className="w-px h-5 bg-slate-800 mx-1"></div>

                <button onClick={handleDeleteChat} className="bg-rose-950/20 hover:bg-rose-950/50 text-rose-400 font-bold py-1.5 px-3 rounded-lg text-[10px] border border-rose-500/20 transition-all flex items-center gap-1">
                  🗑️ Delete
                </button>
              </div>
            </div>

            {/* TIMELINE MESSAGES CONTAINER VIEWPORTS */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 flex flex-col bg-slate-950/40">
              {chatHistory.map((msg) => {
                const isAgent = msg.sender === 'AGENT';
                const msgText = msg.text_content || msg.textContent || "";
                return (
                  <div key={msg.id} className={`max-w-[70%] p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${isAgent ? 'bg-indigo-600 text-white self-end rounded-tr-none' : 'bg-slate-900 text-slate-100 self-start rounded-tl-none border border-slate-800'}`}>
                    <p className="font-medium whitespace-pre-wrap">{msgText}</p>
                    <span className={`text-[8px] font-mono block mt-1.5 text-right font-semibold ${isAgent ? 'text-indigo-200' : 'text-slate-500'}`}>
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* TEXT CHANNEL ENTRY BAR FOOTER */}
            <div className="p-4 bg-slate-900/20 border-t border-slate-800 flex gap-2.5 items-center">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                placeholder={`Type manual response...`}
                className="flex-1 border border-slate-800 bg-slate-950 rounded-xl px-4 py-3 text-xs outline-none focus:border-indigo-500 transition-all text-slate-200 font-semibold"
              />
              <button onClick={handleSendReply} className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-black text-xs shadow-md transition-all">
                Send Reply
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-xs font-bold uppercase tracking-wider">
            Select a conversation thread rows index block from left sidebar tab index to explore matrix data streams
          </div>
        )}
      </div>

    </div>
  );
};

export default Inbox;