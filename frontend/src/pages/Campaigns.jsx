import React, { useState } from 'react';
import axiosInstance from 'axios';
import * as XLSX from 'xlsx';

const Campaigns = () => {
  const activeCompanyId = localStorage.getItem("companyId") || "1";

  const [fileData, setFileData] = useState([]); // Array of clean unique contacts
  const [messageContent, setMessageContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [successStatus, setSuccessStatus] = useState(false);

  // 🔥 CORE FILTER MECHANISM: Validates rules (Removes duplicates, drops empty numbers, fallbacks empty names)
  const processRawContacts = (rawRows) => {
    const seenPhones = new Set();
    const cleanUniqueList = [];

    for (let row of rawRows) {
      // Columns normalize matching layers
      let rawName = row.Name || row.name || row.ClientName || row.customer_name || "";
      let rawPhone = String(row.Phone || row.phone || row.Number || row.Whatsapp || row.phone_number || "").replace(/[^0-9]/g, '');

      // 🚫 RULE 2: If phone number is missing, strictly skip this row/contact
      if (!rawPhone || rawPhone.trim() === "" || rawPhone.length < 10) {
        continue;
      }

      // 🚫 RULE 1: If phone number is already processed in this file, drop the duplicate entry
      if (seenPhones.has(rawPhone)) {
        continue;
      }

      // 🚫 RULE 3: If number exists but name is empty, fallback to "Customer" so message still delivers
      let finalName = rawName.trim() === "" ? "Customer" : rawName.trim();

      // Lock tracking keys
      seenPhones.add(rawPhone);
      cleanUniqueList.push({ name: finalName, phone: rawPhone });
    }

    return cleanUniqueList;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileExtension = file.name.split('.').pop().toLowerCase();

    // EXCEL SHEET LOADER (.xlsx / .xls)
    if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const rawData = XLSX.utils.sheet_to_json(ws);

          // 🔥 Run the core validation mapping rules
          const uniqueList = processRawContacts(rawData);
          setFileData(uniqueList);
        } catch (err) {
          alert("Error reading Excel data columns structure.");
        }
      };
      reader.readAsBinaryString(file);
    }
    // PLAIN CSV / TXT FILE LOADER
    else if (fileExtension === 'csv' || fileExtension === 'txt') {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target.result;
        const lines = text.split(/\r?\n/);
        const rawData = lines.map(line => {
          const parts = line.split(',');
          return {
            name: parts[0]?.trim() || "",
            phone: parts[1]?.trim() || ""
          };
        });

        // 🔥 Run the core validation mapping rules
        const uniqueList = processRawContacts(rawData);
        setFileData(uniqueList);
      };
      reader.readAsText(file);
    } else {
      alert("Please upload an Excel (.xlsx, .xls) or CSV text file!");
    }
  };

  const handleLaunchCampaign = async () => {
    if (fileData.length === 0) {
      alert("🚨 No valid contacts loaded! Please upload a sheet with non-empty phone numbers.");
      return;
    }
    if (!messageContent.trim()) {
      alert("🚨 Message content content template cannot be blank!");
      return;
    }

    setLoading(true);
    setSuccessStatus(false);

    try {
      const usageRes = await axiosInstance.get('http://localhost:8080/api/company/usage', {
        headers: { 'X-Company-Id': activeCompanyId }
      });

      const currentUsed = usageRes.data.totalContactsCreated || 0;
      const maxLimit = usageRes.data.maxContacts || 200;

      if (currentUsed + fileData.length > maxLimit) {
        alert(`🚨 Limit Exceeded: This file contains ${fileData.length} unique messages, but remaining quota is only ${maxLimit - currentUsed}! Please upgrade plan.`);
        setLoading(false);
        return;
      }

      // Send sanitized array to backend matrix
      await axiosInstance.post('http://localhost:8080/api/contacts/broadcast', {
        contacts: fileData,
        messageTemplate: messageContent.trim()
      }, {
        headers: { 'X-Company-Id': activeCompanyId }
      });

      setSuccessStatus(true);
      setMessageContent('');
      setFileData([]);
    } catch (err) {
      console.error(err);
      alert("Failed to initialize campaign pipelines.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-slate-900 min-h-full font-sans text-slate-100">
      <div className="mb-6">
        <h2 className="text-2xl font-black text-white">Launch Campaign</h2>
        <p className="text-xs text-slate-400 mt-1">Upload an Excel (.xlsx) or CSV data sheet file below to trigger automated custom message dispatch pipelines.</p>
      </div>

      <div className="space-y-6 max-w-2xl bg-slate-950/40 p-6 rounded-2xl border border-slate-800">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Select Contacts File (Excel / CSV / TXT):</label>
          <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 p-3 rounded-xl">
            <input
              type="file"
              accept=".xlsx, .xls, .csv, .txt"
              onChange={handleFileChange}
              className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 w-full cursor-pointer"
            />
          </div>
          {fileData.length > 0 && (
            <p className="text-xs text-emerald-400 font-bold mt-2">📊 Filtered Queue: {fileData.length} clean unique rows ready for dispatch.</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Message Content Template:</label>
          <textarea
            rows="5"
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            placeholder="Use {{name}} for dynamic name swapping layers..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 outline-none focus:border-emerald-500 transition-all font-medium leading-relaxed resize-none"
          />
        </div>

        <button
          onClick={handleLaunchCampaign}
          disabled={loading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-800 text-white font-black py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/30"
        >
          {loading ? "⚙️ Dispatching Clean Streaming Pipelines..." : "🚀 Launch Bulk Campaign"}
        </button>

        {successStatus && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-xl text-xs font-bold text-emerald-400">
            ✅ Campaign initialization pipeline successfully launched! Unique rows processed and quota updated.
          </div>
        )}
      </div>
    </div>
  );
};

export default Campaigns;