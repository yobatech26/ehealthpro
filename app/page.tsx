"use client";

import { useState, useEffect } from "react";
import { 
  Activity, Building2, Users, Stethoscope, User, ShieldCheck, Heart, ArrowRight, CheckCircle2, ChevronRight, HelpCircle, Coins, RefreshCw, Layers
} from "lucide-react";
import { DBStructure } from "@/lib/db";
import WebAdmin from "@/components/WebAdmin";
import HospitalAdmin from "@/components/HospitalAdmin";
import HospitalManager from "@/components/HospitalManager";
import DoctorRoom from "@/components/DoctorRoom";
import PatientPortal from "@/components/PatientPortal";

export default function HomePage() {
  const [db, setDb] = useState<DBStructure | null>(null);
  const [activeRole, setActiveRole] = useState<"landing" | "web_admin" | "hospital_admin" | "hospital_manager" | "doctor" | "patient">("landing");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSimulatorHelper, setShowSimulatorHelper] = useState(true);

  // Load Database State from Server API
  const fetchDatabase = async () => {
    // Force asynchronous execution to avoid synchronous setState calls in useEffect
    await Promise.resolve();
    try {
      setRefreshing(true);
      const response = await fetch("/api/db");
      const data = await response.json();
      if (data.success) {
        setDb(data.db);
      }
    } catch (err) {
      console.error("Failed to load platform database:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDatabase();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (loading || !db) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-4 border-white/5 border-t-cyan-500 animate-spin"></div>
          <span className="absolute inset-0 flex items-center justify-center text-xs">🇪🇹</span>
        </div>
        <div className="text-center space-y-1">
          <h3 className="text-sm font-bold text-white font-display">IB Tech E-Health Engine</h3>
          <p className="text-xs text-slate-400">Loading Ethiopia&apos;s National Health Registry...</p>
        </div>
      </div>
    );
  }

  // Aggregate global stats for Landing
  const totalHospitals = db.hospitals.length;
  const activePatients = db.relations.filter(r => r.status === "active").length;
  const totalTransactions = db.payments.filter(p => p.status === "paid").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#020617] text-slate-100 relative pb-12 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-950/20 via-slate-950 to-slate-950">
      
      {/* Premium Gradient Top-bar */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-cyan-400 to-violet-600"></div>

      {/* Primary Navigation / Header */}
      <header className="border-b border-white/10 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40 px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveRole("landing")}>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <span className="text-white font-black text-xl italic font-display">IB</span>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 font-display leading-none">Tech E-Health</h1>
              <p className="text-[9px] text-cyan-400 font-semibold uppercase tracking-[0.15em] leading-none mt-1">National Health Registry</p>
            </div>
          </div>

          {/* Quick Active Stats (Tablet/Desktop) */}
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-400 border-l border-white/10 pl-6">
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Fayda Server: <strong className="text-emerald-400">Online</strong></span>
            </div>
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
              <span>Telebirr Gateway: <strong className="text-cyan-400">Active</strong></span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            <button
              onClick={fetchDatabase}
              disabled={refreshing}
              className="p-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition flex items-center gap-1.5 text-xs font-semibold disabled:opacity-50"
              title="Refresh database state"
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Sync DB</span>
            </button>
            
            {activeRole !== "landing" && (
              <button
                onClick={() => setActiveRole("landing")}
                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-bold font-display rounded-xl shadow-lg shadow-blue-500/20 transition"
              >
                Back to Home
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Floating Demo Simulator Helper Coach */}
      {showSimulatorHelper && (
        <div className="fixed bottom-4 right-4 z-50 bg-slate-950 text-slate-100 p-4 rounded-2xl max-w-sm border border-slate-800 shadow-2xl flex flex-col space-y-2.5 animate-slide-up">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[10px] font-mono tracking-widest text-teal-400 font-bold uppercase">🇪🇹 CO-PILOT SIMULATOR</span>
            <button 
              onClick={() => setShowSimulatorHelper(false)} 
              className="text-slate-500 hover:text-slate-300 text-xs font-mono font-bold"
            >
              Hide
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Test the entire platform workflow end-to-end:
          </p>
          <div className="space-y-1.5 text-[10px] text-slate-400 font-mono">
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">1</span>
              <span>Onboard & pay yearly license in <strong>Hospital Admin</strong>.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">2</span>
              <span>Submit clinical & manager applications.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">3</span>
              <span>Approve requests inside your <strong>Hospital Admin</strong>.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">4</span>
              <span>Verify Fayda ID & register patient in <strong>Manager</strong>.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">5</span>
              <span>Open consulting diagnostic rooms in <strong>Doctor Room</strong>.</span>
            </p>
            <p className="flex items-center gap-1.5">
              <span className="w-4 h-4 bg-slate-800 text-teal-400 border border-slate-700 flex items-center justify-center rounded-full font-bold">6</span>
              <span>Pay fees, checkups, & use AI in <strong>Patient Portal</strong>!</span>
            </p>
          </div>
        </div>
      )}

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:px-6">

        {/* 1. LANDING PAGE & PORTAL ROUTER */}
        {activeRole === "landing" && (
          <div className="space-y-12">
            
            {/* Visual Branding Banner (Ethiopian Inspired Curves & Gradients) */}
            <div className="relative bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 rounded-[32px] overflow-hidden p-6 sm:p-10 text-white shadow-xl border border-slate-800/80">
              {/* Abstract Background Ornaments */}
              <div className="absolute right-0 top-0 opacity-15 select-none pointer-events-none text-[150px]">
                🩺
              </div>
              <div className="absolute left-1/4 bottom-0 opacity-10 select-none pointer-events-none text-[120px]">
                🇪🇹
              </div>
              
              {/* Hero Contents */}
              <div className="max-w-2xl space-y-4 relative z-10">
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-teal-400/10 text-teal-300 rounded-full text-[10px] font-mono border border-teal-400/20 uppercase tracking-widest font-bold">
                  🇪🇹 MODERNIZING ETHIOPIAN HEALTHCARE
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold font-display leading-tight text-white tracking-tight">
                  IB Tech E-Health Platform
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                  Connecting Patients, Hospitals, Clinicians, and Global Administrators on one secure, unified exchange. Built to transform Ethiopian healthcare infrastructure with Fayda ID identity verification and Telebirr payments.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="text-center sm:text-left bg-white/5 border border-white/10 p-3 rounded-2xl">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Health Centers</span>
                    <p className="text-lg font-bold text-teal-300 font-display mt-0.5">{totalHospitals}</p>
                  </div>
                  <div className="text-center sm:text-left bg-white/5 border border-white/10 p-3 rounded-2xl">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Active Patients</span>
                    <p className="text-lg font-bold text-teal-300 font-display mt-0.5">{activePatients}</p>
                  </div>
                  <div className="text-center sm:text-left bg-white/5 border border-white/10 p-3 rounded-2xl">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Telebirr Settled</span>
                    <p className="text-lg font-bold text-teal-300 font-display mt-0.5">{totalTransactions} Tx</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Portal Entry Selector (Bento Grid of the 5 roles) */}
            <div className="space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h3 className="text-xl font-bold font-display text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Role-Based Operational Suites</h3>
                <p className="text-xs text-slate-400">Select any role below to simulate and interact with that department workspace.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Card 1: Web Admin */}
                <div 
                  onClick={() => setActiveRole("web_admin")}
                  className="group bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:border-blue-500/50 shadow-xl hover:shadow-blue-500/5 transition duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-2xl w-fit group-hover:scale-105 border border-blue-500/20 transition">
                      <Layers size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white font-display text-sm flex items-center justify-between">
                        1. Web Admin Portal
                        <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition" />
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Control the entire platform. Monitor hospitals, adjust annual subscriptions, manage security policy, and review logs.
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 p-2 rounded-xl text-slate-400 font-mono">
                    STATS: {totalHospitals} Onboarded Facilities
                  </div>
                </div>

                {/* Card 2: Hospital Admin */}
                <div 
                  onClick={() => setActiveRole("hospital_admin")}
                  className="group bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:border-indigo-500/50 shadow-xl hover:shadow-indigo-500/5 transition duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-2xl w-fit group-hover:scale-105 border border-indigo-500/20 transition">
                      <Building2 size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white font-display text-sm flex items-center justify-between">
                        2. Hospital Admin Suite
                        <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition" />
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Register a hospital, pay annual platform fees via Telebirr, configure clinic rooms, and approve staff access requests.
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 p-2 rounded-xl text-slate-400 font-mono">
                    REVENUE: Settles directly to Telebirr Wallet
                  </div>
                </div>

                {/* Card 3: Hospital Manager */}
                <div 
                  onClick={() => setActiveRole("hospital_manager")}
                  className="group bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:border-cyan-500/50 shadow-xl hover:shadow-cyan-500/5 transition duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-3 bg-teal-500/10 text-teal-400 rounded-2xl w-fit group-hover:scale-105 border border-teal-500/20 transition">
                      <Users size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white font-display text-sm flex items-center justify-between">
                        3. Hospital Manager Desk
                        <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition" />
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Verify Patient biometrics with national Fayda ID registry, onboard non-Fayda patients, and dispatch patients to doctor queues.
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 p-2 rounded-xl text-slate-400 font-mono">
                    IDENTITY: Real-time Fayda verification check
                  </div>
                </div>

                {/* Card 4: Doctor Room */}
                <div 
                  onClick={() => setActiveRole("doctor")}
                  className="group bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:border-violet-500/50 shadow-xl hover:shadow-violet-500/5 transition duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-3 bg-violet-500/10 text-violet-400 rounded-2xl w-fit group-hover:scale-105 border border-violet-500/20 transition">
                      <Stethoscope size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white font-display text-sm flex items-center justify-between">
                        4. Doctor&apos;s Consultant Suite
                        <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition" />
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Manage clinical queues. Review patient clinical files, input diagnoses, file prescriptions, set fees, and schedule checkups.
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 p-2 rounded-xl text-slate-400 font-mono">
                    ALERTS: Auto missed-appointment detection
                  </div>
                </div>

                {/* Card 5: Patient Portal */}
                <div 
                  onClick={() => setActiveRole("patient")}
                  className="group bg-slate-900/40 backdrop-blur-md p-6 rounded-3xl border border-white/10 hover:border-emerald-500/50 shadow-xl hover:shadow-emerald-500/5 transition duration-300 cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl w-fit group-hover:scale-105 border border-emerald-500/20 transition">
                      <User size={22} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white font-display text-sm flex items-center justify-between">
                        5. My Patient Portal
                        <ChevronRight size={16} className="text-slate-400 group-hover:translate-x-1 transition" />
                      </h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                        Check prescriptions, pay pending registration & clinical treatment fees via Telebirr, and check checkup calendars.
                      </p>
                    </div>
                  </div>
                  <div className="text-[10px] bg-white/5 border border-white/5 p-2 rounded-xl text-slate-400 font-mono">
                    PORTABILITY: View all hospitals linked to your FAN
                  </div>
                </div>

                {/* Simulated Ethiopian Health Card Widget */}
                <div className="bg-gradient-to-br from-indigo-950/40 via-slate-900 to-indigo-950/40 p-6 rounded-3xl border border-white/10 hover:border-cyan-500/30 transition duration-300 shadow-xl flex flex-col justify-between text-white">
                  <div className="space-y-1">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-mono font-bold tracking-widest text-teal-400">FAYDA BIOMETRIC ID</span>
                      <span className="text-xs">🇪🇹</span>
                    </div>
                    <p className="text-slate-400 text-[10px] font-mono mt-1">Ethiopian National Identity Standard</p>
                  </div>
                  
                  <div className="py-2">
                    <div className="w-10 h-10 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/20 flex items-center justify-center text-xl">
                      ⚡
                    </div>
                    <p className="text-xs font-semibold mt-2 text-slate-200 font-display">Central Biometric Vault</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Instant cross-hospital medical passport securely linked to your FAN.</p>
                  </div>

                  <div className="border-t border-white/5 pt-2 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                    <span>STATUS: GATEWAY CONFIGURED</span>
                    <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-pulse"></span>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 2. ROLE DIRECT WORKSPACES */}
        {activeRole === "web_admin" && (
          <WebAdmin db={db} onRefresh={fetchDatabase} />
        )}

        {activeRole === "hospital_admin" && (
          <HospitalAdmin db={db} onRefresh={fetchDatabase} />
        )}

        {activeRole === "hospital_manager" && (
          <HospitalManager db={db} onRefresh={fetchDatabase} />
        )}

        {activeRole === "doctor" && (
          <DoctorRoom db={db} onRefresh={fetchDatabase} />
        )}

        {activeRole === "patient" && (
          <PatientPortal db={db} onRefresh={fetchDatabase} />
        )}

      </main>

      {/* Elegant minimalist footer */}
      <footer className="mt-12 text-center text-slate-500 text-xs border-t border-white/5 pt-6">
        <p>© 2026 IB Tech E-Health Platform. All Rights Reserved. Authorized by Ethiopian Ministry of Health.</p>
      </footer>
    </div>
  );
}
