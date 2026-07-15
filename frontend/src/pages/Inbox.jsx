import React, { useState, useEffect, useRef } from 'react';
import axiosInstance from 'axios';

const Inbox = () => {
  const activeCompanyId = localStorage.getItem("companyId") || "1";

  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [currentTab, setCurrentTab] = useState('OPEN');
  const chatEndRef = useRef(null);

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

  useEffect(() => {
    const freshFiltered = contacts.filter(c => {
      const rawStatus = c.chat_status || c.chatStatus || 'OPEN';
      let normalizedStatus = String(rawStatus).toUpperCase().trim();
      if (normalizedStatus === 'PREVIEW') normalizedStatus = 'OPEN';
      return normalizedStatus === currentTab;
    });
    setFilteredContacts(freshFiltered);
  }, [contacts, currentTab]);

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

  useEffect(() => {
    if (!selectedContact) return;
    const interval = setInterval(() => {
      axiosInstance.get(`https://swiftreach-backend.onrender.com/api/contacts/messages/${selectedContact.id}`, {
        headers: { 'X-Company-Id': activeCompanyId }
      })
      .then(res => setChatHistory(Array.isArray(res.data) ? res.data : []))
      .catch(err => console.error("Message long poll error:", err));
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedContact, activeCompanyId]);

  const executeStatusTransition = async (contactId, targetStatus) => {
    try {
      await axiosInstance({
        method: 'put',
        url: `https://swiftreach-backend.onrender.com/api/contacts/${contactId}/status`,
        params: { status: targetStatus },
        headers: { 'X-Company-Id': activeCompanyId }
      });
      setSelectedContact(null);
      setChatHistory([]);
      await fetchContactsPoll();
    } catch (err) {
      console.error("Critical: Thread state modification tracking fault logic: ", err);
      alert("Status change transmission error.");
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
    <div className="flex h-full bg-slate-950 text-slate-100 font-sans overflow-hidden w-full relative">

      {/* 1. LEFT COLUMN: THREAD LIST (Hidden on mobile if a contact is selected) */}
      <div className={`w-full md:w-80 border-r border-slate-800 flex flex-col bg-slate-900/60 h-full flex-shrink-0
        ${selectedContact ? 'hidden md:flex' : 'flex'}`}>

        {/* TABS HEADER */}
        <div className="flex bg-slate-950 border-b border-slate-800 p-2 gap-1 text-[11px] font-black tracking-wider flex-shrink-0">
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
                  currentTab === tab ? 'bg-slate-800 text-emerald-400 border border-slate-700/50 shadow-inner' : 'text-slate-400 hover:bg-slate-900'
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
            <p className="p-4 text-xs text-slate-500 text-center mt-6 font-medium">No live threads.</p>
          ) : (
            filteredContacts.map((c) => (
              <button
                key={c.id}
                onClick={() => handleSelectContact(c)}
                className={`w-full text-left p-4 border-b border-slate-800/20 transition-all flex flex-col gap-1 ${
                  selectedContact?.id === c.id ? 'bg-slate-800/40 border-l-4 border-l-emerald-500' : 'hover:bg-slate-800/10'
                }`}
              >
                <div className="flex justify-between items-center w-full gap-2">
                  <span className="font-bold text-sm text-slate-200 truncate">{c.name || 'Customer Profile'}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-md font-black bg-slate-950 text-emerald-400 border border-emerald-500/10 flex-shrink-0">
                    {(c.chat_status === 'PREVIEW' || c.chatStatus === 'PREVIEW') ? 'OPEN' : (c.chat_status || c.chatStatus || 'OPEN')}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono">{c.phone_number || c.phoneNumber}</div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* 2. RIGHT COLUMN: CONVERSATION PANE (Full screen on mobile if active) */}
      <div className={`flex-1 flex flex-col bg-slate-950 relative h-full w-full
        ${selectedContact ? 'flex' : 'hidden md:flex'}`}>
        {selectedContact ? (
          <>
            {/* PANEL CONTROL HEADER BAR STRIP WINDOW */}
            <div className="p-3 sm:p-4 bg-slate-900/40 border-b border-slate-800 flex flex-col sm:flex-row gap-3 justify-between sm:items-center z-10 flex-shrink-0">
              <div className="flex items-center gap-2">
                {/* Mobile Back Button layout */}
                <button
                  onClick={() => setSelectedContact(null)}
                  className="md:hidden text-slate-400 hover:text-white font-bold text-lg pr-2"
                >
                  ←
                </button>
                <div className="overflow-hidden">
                  <h4 className="font-black text-white text-sm sm:text-base truncate max-w-[200px]">{selectedContact.name || "Customer Session"}</h4>
                  <p className="text-[11px] sm:text-xs text-slate-400 font-mono tracking-tighter">{selectedContact.phone_number || selectedContact.phoneNumber}</p>
                </div>
              </div>

              {/* ACTION BUTTONS STRIPS RESPONSIVE TRANSITION */}
              <div className="flex items-center justify-between sm:justify-end gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => executeStatusTransition(selectedContact.id, 'OPEN')}
                    className={`text-[9px] sm:text-[10px] font-black px-2.5 sm:px-4 py-1.5 rounded-lg border transition-all ${currentTab === 'OPEN' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                  >
                    🟢 Open
                  </button>
                  <button
                    onClick={() => executeStatusTransition(selectedContact.id, 'RESOLVED')}
                    className={`text-[9px] sm:text-[10px] font-black px-2.5 sm:px-4 py-1.5 rounded-lg border transition-all ${currentTab === 'RESOLVED' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                  >
                    ⚫ Resolved
                  </button>
                </div>
                <div className="w-px h-5 bg-slate-800 mx-0.5"></div>
                <button onClick={handleDeleteChat} className="bg-rose-950/20 hover:bg-rose-950/50 text-rose-400 font-bold py-1.5 px-2.5 sm:px-3 rounded-lg text-[9px] sm:text-[10px] border border-rose-500/20 transition-all flex items-center gap-1">
                  🗑️ <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>

            {/* TIMELINE VIEWPORTS */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 flex flex-col bg-slate-950/40">
              {chatHistory.map((msg) => {
                const isAgent = msg.sender === 'AGENT';
                const msgText = msg.text_content || msg.textContent || "";
                return (
                  <div key={msg.id} className={`max-w-[85%] sm:max-w-[70%] p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${isAgent ? 'bg-indigo-600 text-white self-end rounded-tr-none' : 'bg-slate-900 text-slate-100 self-start rounded-tl-none border border-slate-800'}`}>
                    <p className="font-medium whitespace-pre-wrap">{msgText}</p>
                    <span className={`text-[8px] font-mono block mt-1.5 text-right font-semibold ${isAgent ? 'text-indigo-200' : 'text-slate-500'}`}>
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* BAR FOOTER ENTRY */}
            <div className="p-3 sm:p-4 bg-slate-900/20 border-t border-slate-800 flex gap-2 items-center flex-shrink-0">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                placeholder={`Type manual response...`}
                className="flex-1 border border-slate-800 bg-slate-950 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 text-xs outline-none focus:border-indigo-500 transition-all text-slate-200 font-semibold min-w-0"
              />
              <button onClick={handleSendReply} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl font-black text-xs shadow-md transition-all flex-shrink-0">
                Send
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-xs font-bold uppercase tracking-wider text-center p-4">
            Select a conversation thread rows index block from left sidebar tab index to explore matrix data streams
          </div>
        )}
      </div>

    </div>
  );
};

export default Inbox;