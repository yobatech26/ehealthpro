"use client";

import { useState, useEffect, useRef } from "react";
import { Bot, Send, Sparkles, Loader2 } from "lucide-react";

interface Message {
  role: "user" | "model";
  content: string;
}

interface AIChatProps {
  role: "web_admin" | "hospital_admin" | "hospital_manager" | "doctor" | "patient";
  hospitalId?: string;
  patientId?: string;
  currentPatientContext?: any;
}

export default function AIChat({ role, hospitalId, patientId, currentPatientContext }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Suggested prompts based on the current active role
  const suggestions = {
    web_admin: [
      "Show platform subscription revenue",
      "Which hospitals are active in Addis Ababa?",
      "Summarize recent security audit logs"
    ],
    hospital_admin: [
      "What is our current revenue from patient fees?",
      "Compare General medicine vs Cardiology room usage",
      "Do we have any pending doctor applications?"
    ],
    hospital_manager: [
      "How many active registered patients do we have?",
      "Help me write a message to pending registration accounts",
      "Which clinical rooms are configured in this health center?"
    ],
    doctor: [
      "Clinical protocols for Acute Bronchitis",
      "Explain stable angina drug interactions",
      "Analyze current patient's clinical history"
    ],
    patient: [
      "When is my next checkup?",
      "Explain my stable angina diagnosis simply",
      "How do I pay my pending treatment fee?"
    ]
  };

  useEffect(() => {
    // Set initial greeting
    let greeting = "";
    if (role === "web_admin") {
      greeting = "Greetings, System Administrator. I am your IB Tech Platform Co-pilot. Ask me about system analytics, billing trends, or hospital onboarding audits.";
    } else if (role === "hospital_admin") {
      greeting = "Welcome, Hospital Director. I am your operational AI assistant. I can help analyze department revenues, monitor active staff approvals, and inspect room capacities.";
    } else if (role === "hospital_manager") {
      greeting = "Welcome, Operations Manager. I can help you with Fayda National ID verification logic, patient registries, checkup scheduling, and dispatch queue layouts.";
    } else if (role === "doctor") {
      greeting = `Consultation Assistant online. ${currentPatientContext ? `I have clinical context loaded for patient: **${currentPatientContext.name}**.` : "Ready to provide localized clinical decision support. Open a patient case to load clinical context."} Ask me about symptom protocols, diagnoses, or treatment plans.`;
    } else {
      greeting = "Hello! I am your personal health companion. I can explain your medical diagnosis simply, remind you of checkup dates, and help you navigate your pending payments.";
    }

    setTimeout(() => {
      setMessages([{ role: "model", content: greeting }]);
    }, 0);
  }, [role, currentPatientContext]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (textToSend?: string) => {
    const promptText = textToSend || input;
    if (!promptText.trim() || loading) return;

    if (!textToSend) setInput("");
    setMessages((prev) => [...prev, { role: "user", content: promptText }]);
    setLoading(true);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          prompt: promptText,
          hospitalId,
          patientId,
          currentPatientContext
        })
      });

      const data = await response.json();
      if (data.success) {
        setMessages((prev) => [...prev, { role: "model", content: data.text }]);
      } else {
        setMessages((prev) => [...prev, { role: "model", content: `System error: ${data.error || "Unable to retrieve AI response."}` }]);
      }
    } catch (err) {
      setMessages((prev) => [...prev, { role: "model", content: "Connection timed out. Please check your network and secrets." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col h-[500px]">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-teal-500/10 text-teal-400 rounded-lg border border-teal-500/20">
            <Bot size={18} className="animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-semibold font-display tracking-tight text-white flex items-center gap-1.5">
              IB Tech AI Copilot
              <span className="text-[10px] bg-teal-400/10 text-teal-400 px-1.5 py-0.5 rounded border border-teal-400/20 font-mono">
                {role.toUpperCase()}
              </span>
            </h4>
            <p className="text-[10px] text-slate-400">Context-insulated medical & platform intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse"></span>
          <span className="text-[10px] text-slate-400 font-mono">ACTIVE</span>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2 max-w-[85%] ${m.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}
          >
            <div
              className={`p-1.5 rounded-lg h-fit ${
                m.role === "user" ? "bg-blue-600 text-white" : "bg-slate-800 text-teal-300 border border-slate-700"
              }`}
            >
              {m.role === "user" ? "👤" : <Sparkles size={14} />}
            </div>
            <div
              className={`p-3 rounded-2xl text-xs leading-relaxed ${
                m.role === "user"
                  ? "bg-blue-600 text-white rounded-tr-none"
                  : "bg-slate-800/80 text-slate-200 border border-slate-700/50 rounded-tl-none"
              }`}
            >
              {m.content.split("\n").map((line, i) => (
                <p key={i} className={i > 0 ? "mt-1.5" : ""}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2 max-w-[85%] mr-auto items-center">
            <div className="p-1.5 rounded-lg bg-slate-800 text-teal-400 border border-slate-700 animate-spin">
              <Loader2 size={14} />
            </div>
            <div className="text-[11px] text-slate-400 italic">Consulting IB Tech AI engine...</div>
          </div>
        )}
      </div>

      {/* Suggestions */}
      <div className="p-3 bg-slate-950/80 border-t border-slate-800/50">
        <p className="text-[10px] text-slate-400 font-medium mb-1.5 flex items-center gap-1">
          <Sparkles size={10} className="text-teal-400" /> Suggested Prompts
        </p>
        <div className="flex flex-wrap gap-1.5">
          {suggestions[role]?.map((s, i) => (
            <button
              key={i}
              onClick={() => handleSend(s)}
              disabled={loading}
              className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-lg border border-slate-700/60 transition text-left truncate max-w-full disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask the ${role.replace("_", " ")} assistant...`}
          disabled={loading}
          className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500/50 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="bg-teal-500 hover:bg-teal-400 text-slate-950 p-2 rounded-xl transition flex items-center justify-center font-bold disabled:opacity-40 disabled:hover:bg-teal-500"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
