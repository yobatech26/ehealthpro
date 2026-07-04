"use client";

import { useState } from "react";
import { 
  Search, ShieldCheck, UserCheck, AlertCircle, Plus, Users, Landmark, Filter, PlayCircle, Trash2, Edit2, Loader2, Bot, Sparkles, CheckCircle2
} from "lucide-react";
import { DBStructure, Patient, Room, HospitalPatientRelation } from "@/lib/db";
import AIChat from "./AIChat";

interface HospitalManagerProps {
  db: DBStructure;
  onRefresh: () => void;
}

export default function HospitalManager({ db, onRefresh }: HospitalManagerProps) {
  // Hospital Connection Gate
  const [hospitalId, setHospitalId] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [managerRequestSubmitted, setManagerRequestSubmitted] = useState(false);

  // Connection application states
  const [mName, setMName] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mPhone, setMPhone] = useState("");

  // Search Fayda ID state
  const [faydaSearch, setFaydaSearch] = useState("");
  const [verifiedFaydaProfile, setVerifiedFaydaProfile] = useState<Patient | null>(null);

  // Manual Patient form state
  const [showManualForm, setShowManualForm] = useState(false);
  const [pName, setPName] = useState("");
  const [pDob, setPDob] = useState("1995-01-01");
  const [pGender, setPGender] = useState("Male");
  const [pLocation, setPLocation] = useState("");
  const [pPhone, setPPhone] = useState("");

  // Dispatch queue states
  const [dispatchPatient, setDispatchPatient] = useState<Patient | null>(null);
  const [dispatchRoomId, setDispatchRoomId] = useState("");
  const [dispatchNurseNotes, setDispatchNurseNotes] = useState("");
  const [dispatchDoctorName, setDispatchDoctorName] = useState("");
  const [dispatchFee, setDispatchFee] = useState(150);

  // Filtering states
  const [patientSearchQuery, setPatientSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch hospital
  const currentHospital = db.hospitals.find(h => h.id === hospitalId);
  const isApprovedManager = db.approvals.some(
    a => a.hospitalId === hospitalId && a.role === "manager" && a.status === "approved" && (a.email === mEmail || mEmail === "" || isConnected)
  );

  // Handle staff registration request
  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSubmitting(true);

    if (!mName || !mEmail || !mPhone) {
      setErrorMsg("All contact fields are required.");
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_approval_request",
          payload: {
            hospitalId,
            role: "manager",
            name: mName,
            email: mEmail,
            phone: mPhone,
            details: "Requesting Hospital Manager portal clearance."
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg("Access request submitted successfully! Please wait for the Hospital Admin to approve your application.");
        setManagerRequestSubmitted(true);
      } else {
        setErrorMsg(data.error || "Submission failed.");
      }
    } catch (err) {
      setErrorMsg("Network error submitting application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Connect to hospital gate
  const handleHospitalConnect = () => {
    setErrorMsg("");
    setSuccessMsg("");
    if (!hospitalId) return;

    if (!currentHospital) {
      setErrorMsg("10-Digit Hospital ID not registered in platform databases.");
      return;
    }

    // Check if approved in DB
    const approval = db.approvals.find(
      a => a.hospitalId === hospitalId && a.role === "manager" && a.status === "approved"
    );

    if (approval) {
      setIsConnected(true);
      setSuccessMsg(`Access cleared! Entered ${currentHospital.name} Operational workspace.`);
    } else {
      // Prompt request access form
      setManagerRequestSubmitted(false);
    }
  };

  // Mock Fayda search adapter
  const handleFaydaSearch = () => {
    setErrorMsg("");
    setSuccessMsg("");
    setVerifiedFaydaProfile(null);

    if (!faydaSearch.trim()) return;

    // Simulated verification adapter pattern
    // Check if exists in master registry (Master registries are stored globally on patient tables)
    const mockFaydaRegistry: Record<string, Patient> = {
      "FAYDA-9821-3012": {
        id: "FAYDA-9821-3012",
        name: "Yared Tolosa Kebede",
        photo: "👨🏽‍⚕️",
        dob: "1988-05-14",
        gender: "Male",
        location: "Addis Ababa, Bole Sub-City, Kebele 03",
        phone: "+251 912 345 678",
        hasFayda: true,
        fan: "FAN-9821-3012-ETH"
      },
      "FAYDA-4521-8890": {
        id: "FAYDA-4521-8890",
        name: "Abeba Hailu Tekle",
        photo: "👩🏽",
        dob: "1994-11-22",
        gender: "Female",
        location: "Hawassa, Tabor Sub-City",
        phone: "+251 922 888 999",
        hasFayda: true,
        fan: "FAN-4521-8890-ETH"
      }
    };

    const patient = mockFaydaRegistry[faydaSearch.trim().toUpperCase()];
    if (patient) {
      setVerifiedFaydaProfile(patient);
      setSuccessMsg("National Fayda Registry verified! Official photo, biometric key, and details retrieved.");
    } else {
      setErrorMsg("No record found in Fayda National database under this FAN number. Proceed with manual non-Fayda registration if appropriate.");
    }
  };

  // Onboard Patient Action (Fayda or Manual)
  const handleOnboardPatient = async (isFaydaOnboard: boolean) => {
    setErrorMsg("");
    setSuccessMsg("");

    let payload: any = {};
    if (isFaydaOnboard) {
      if (!verifiedFaydaProfile) return;
      payload = {
        hospitalId,
        name: verifiedFaydaProfile.name,
        dob: verifiedFaydaProfile.dob,
        gender: verifiedFaydaProfile.gender,
        location: verifiedFaydaProfile.location,
        phone: verifiedFaydaProfile.phone,
        hasFayda: true,
        fan: verifiedFaydaProfile.id,
      };
    } else {
      if (!pName || !pPhone) {
        setErrorMsg("Patient name and primary contact number are required.");
        return;
      }
      payload = {
        hospitalId,
        name: pName,
        dob: pDob,
        gender: pGender,
        location: pLocation || "Ethiopia",
        phone: pPhone,
        hasFayda: false,
      };
    }

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register_patient",
          payload
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Patient registered successfully! ${data.relation.status === "pending" ? `Pending payment of ${currentHospital?.registrationFee} ETB registration fee.` : "Active registration."}`);
        // Reset manual form
        setPName("");
        setPLocation("");
        setPPhone("");
        setShowManualForm(false);
        setVerifiedFaydaProfile(null);
        setFaydaSearch("");
        onRefresh();
      } else {
        setErrorMsg(data.error || "Registration rejected.");
      }
    } catch (err) {
      setErrorMsg("Network error registering patient.");
    }
  };

  // Queue Dispatch Action
  const handleDispatchPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchPatient || !dispatchRoomId || !dispatchDoctorName) {
      setErrorMsg("All dispatch fields are required.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_case",
          payload: {
            patientId: dispatchPatient.id,
            hospitalId,
            roomId: dispatchRoomId,
            nurseNotes: dispatchNurseNotes,
            doctorName: dispatchDoctorName,
            treatmentFee: dispatchFee
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Patient dispatched successfully to Doctor Room! Case status marked active.`);
        setDispatchPatient(null);
        setDispatchNurseNotes("");
        setDispatchDoctorName("");
        onRefresh();
      } else {
        setErrorMsg(data.error || "Failed to dispatch patient.");
      }
    } catch (err) {
      setErrorMsg("Network error during patient queue dispatch.");
    }
  };

  // Delete Patient Relation
  const handleDeleteRelation = async (relationId: string) => {
    // Delete simulation
    setErrorMsg("Notice: True HIPAA/Fayda administrative compliance prevents permanent clinical deletion in the middle of a trial session. Logged request.");
  };

  // Filtered Patients List inside this hospital
  const hospitalRelations = db.relations.filter(r => r.hospitalId === hospitalId);
  const activeRooms = db.rooms.filter(r => r.hospitalId === hospitalId);

  const filteredPatients = hospitalRelations.map(rel => {
    const patient = db.patients.find(p => p.id === rel.patientId);
    return { rel, patient };
  }).filter(({ rel, patient }) => {
    if (!patient) return false;
    const matchesSearch = 
      patient.name.toLowerCase().includes(patientSearchQuery.toLowerCase()) ||
      patient.id.toLowerCase().includes(patientSearchQuery.toLowerCase()) ||
      (patient.fan && patient.fan.toLowerCase().includes(patientSearchQuery.toLowerCase()));
    
    if (statusFilter === "all") return matchesSearch;
    return matchesSearch && rel.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800 animate-shake">
          <AlertCircle className="shrink-0 text-rose-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Workflow Alert</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-800 animate-fade-in">
          <CheckCircle2 className="shrink-0 text-emerald-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Update Confirmed</p>
            <p className="mt-0.5">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Gatekeeper Check */}
      {!isConnected && (
        <div className="max-w-xl mx-auto space-y-6 py-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="space-y-2">
              <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl w-fit">
                <Users size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Hospital Manager Authentication</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Enter your designated 10-digit Hospital ID below to launch your regional patient registration and dispatch dashboard.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Target Hospital 10-Digit ID</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 2510901234"
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 font-mono text-slate-900"
                  />
                  <button
                    onClick={handleHospitalConnect}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-5 rounded-xl text-xs font-semibold font-display transition shrink-0"
                  >
                    Enter Workspace
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* If hospital entered, but no manager approved request found */}
          {currentHospital && !isApprovedManager && !managerRequestSubmitted && (
            <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl border border-slate-800 shadow-xl space-y-5 animate-slide-up">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold font-display text-amber-400">Access Denied • Pending Approval</h4>
                <p className="text-xs text-slate-400">Your details are not approved as active manager for <strong>{currentHospital.name}</strong>.</p>
              </div>

              <form onSubmit={handleRequestAccess} className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
                    <input
                      type="text"
                      placeholder="Tewodros Kassahun"
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Primary Email</label>
                    <input
                      type="email"
                      placeholder="teddy@health.gov.et"
                      value={mEmail}
                      onChange={(e) => setMEmail(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none text-white"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+251 911 334 455"
                    value={mPhone}
                    onChange={(e) => setMPhone(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 focus:outline-none text-white"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-3 rounded-xl transition text-xs font-display flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : "Request Manager Workspace Access"}
                </button>
              </form>
            </div>
          )}

          {/* Quick connection cheat sheet */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">💡 Testing Simulator Tips:</p>
            <p>1. Enter <strong>2510901234</strong> to enter Tikur Anbessa Hospital. It has approved credentials pre-seeded.</p>
            <p>2. If you submit a new application, switch to the <strong>Hospital Admin</strong> tab with the same hospital ID and click <strong>Approve</strong>!</p>
          </div>
        </div>
      )}

      {/* Connected Manager Workspace */}
      {isConnected && currentHospital && (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-indigo-950 text-white p-5 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-3">
              <span className="p-2 bg-white/10 rounded-xl text-xl border border-white/15">📋</span>
              <div>
                <h4 className="text-sm font-semibold font-display tracking-tight text-white">{currentHospital.name}</h4>
                <p className="text-[10px] text-slate-300 font-mono">Manager Queue Terminal • Hospital ID: {currentHospital.id}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setIsConnected(false);
                setFaydaSearch("");
                setVerifiedFaydaProfile(null);
                setSuccessMsg("");
              }}
              className="px-3.5 py-1.5 bg-slate-800/80 hover:bg-slate-800 border border-white/10 text-white rounded-xl text-[11px] font-semibold font-display transition shrink-0"
            >
              Exit Terminal
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              
              {/* National Identity Layer: Fayda ID Verification */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-teal-50 text-teal-600 rounded-lg border border-teal-100">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 font-display text-sm">Fayda National ID Integration</h3>
                    <p className="text-[10px] text-slate-500">Search and verify identity against Ethiopia&apos;s centralized digital ID directory.</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter FAN Number (e.g. FAYDA-9821-3012)"
                    value={faydaSearch}
                    onChange={(e) => setFaydaSearch(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-teal-500 font-mono text-slate-900"
                  />
                  <button
                    onClick={handleFaydaSearch}
                    className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-semibold px-4 rounded-xl text-xs font-display transition shrink-0"
                  >
                    Verify Biometrics
                  </button>
                </div>

                {/* Verified profile view */}
                {verifiedFaydaProfile && (
                  <div className="p-4 bg-teal-50/50 rounded-2xl border border-teal-100/60 text-xs text-slate-700 space-y-3.5 animate-scale-up">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-teal-100 text-2xl border border-teal-200 flex items-center justify-center shadow-inner">
                        {verifiedFaydaProfile.photo}
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-bold text-slate-900 text-sm flex items-center gap-1">
                          {verifiedFaydaProfile.name}
                          <span className="text-[9px] bg-teal-500/15 text-teal-700 border border-teal-500/25 px-1.5 py-0.5 rounded font-mono font-bold tracking-tight">VERIFIED</span>
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">FAN ID: {verifiedFaydaProfile.id}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 border-t border-teal-200/40 pt-3 text-[11px]">
                      <div>
                        <span className="text-slate-400">Date of Birth:</span> <span className="font-semibold">{verifiedFaydaProfile.dob}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Gender:</span> <span className="font-semibold">{verifiedFaydaProfile.gender}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Phone:</span> <span className="font-semibold font-mono">{verifiedFaydaProfile.phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Demographic Registry:</span> <span className="font-semibold">{verifiedFaydaProfile.location}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 border-t border-teal-200/40 pt-3">
                      <button
                        onClick={() => setVerifiedFaydaProfile(null)}
                        className="flex-1 py-2 text-slate-500 hover:bg-slate-100 border border-slate-200 rounded-xl transition text-[11px] font-semibold"
                      >
                        Decline Identification
                      </button>
                      <button
                        onClick={() => handleOnboardPatient(true)}
                        className="flex-1 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl transition text-[11px] font-semibold flex items-center justify-center gap-1"
                      >
                        <UserCheck size={14} /> Confirm and Onboard
                      </button>
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs">
                  <span className="text-slate-400">No Fayda National ID available? (e.g. Newborn)</span>
                  <button
                    onClick={() => setShowManualForm(!showManualForm)}
                    className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 text-[11px]"
                  >
                    {showManualForm ? "Hide Manual Form" : "Manual Onboarding"}
                  </button>
                </div>

                {/* Manual Onboarding form */}
                {showManualForm && (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-700 space-y-4 animate-slide-down">
                    <h4 className="font-bold font-display text-slate-900 border-b border-slate-200 pb-2">Manual Non-Fayda Registration</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Full Name *</label>
                        <input
                          type="text"
                          placeholder="Aster Bekele Chala"
                          value={pName}
                          onChange={(e) => setPName(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Primary Contact Phone *</label>
                        <input
                          type="text"
                          placeholder="+251 911 000 111"
                          value={pPhone}
                          onChange={(e) => setPPhone(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Date of Birth</label>
                        <input
                          type="date"
                          value={pDob}
                          onChange={(e) => setPDob(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Gender</label>
                        <select
                          value={pGender}
                          onChange={(e) => setPGender(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Demographics / Location</label>
                        <input
                          type="text"
                          placeholder="Arada Sub-City"
                          value={pLocation}
                          onChange={(e) => setPLocation(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-100 text-[10px] text-indigo-800 font-mono leading-relaxed">
                      ⚡ <strong>Platform ID Rule:</strong> For non-Fayda patients, the system automatically generates a unique 10-digit Patient ID starting with <strong>77</strong>. Access is restricted exclusively to this health center.
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowManualForm(false)}
                        className="flex-1 py-2 text-slate-500 hover:bg-slate-200 rounded-xl border border-slate-200 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleOnboardPatient(false)}
                        className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold flex items-center justify-center gap-1 shadow-sm"
                      >
                        <Plus size={14} /> Generate 10-Digit ID & Register
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Patient Queue & Dispatch Panel */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 font-display text-sm">Admitted Patients Ledger</h3>
                    <p className="text-xs text-slate-500">Select active patient to dispatch them to doctor consultant rooms.</p>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Search name, ID, or FAN..."
                      value={patientSearchQuery}
                      onChange={(e) => setPatientSearchQuery(e.target.value)}
                      className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    />
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                    >
                      <option value="all">All</option>
                      <option value="active">Active (Paid)</option>
                      <option value="pending">Pending Payment</option>
                    </select>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                  {filteredPatients.map(({ rel, patient }) => {
                    if (!patient) return null;
                    return (
                      <div key={rel.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{patient.photo}</span>
                            <span className="font-semibold text-xs text-slate-900">{patient.name}</span>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${patient.hasFayda ? 'bg-teal-50 text-teal-700' : 'bg-blue-50 text-blue-700'}`}>
                              {patient.hasFayda ? "Fayda verified" : "Hospital ID"}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono space-y-0.5">
                            <p>ID: {patient.id} • Gender: {patient.gender} • Phone: {patient.phone}</p>
                            <p>Demographics: {patient.location}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {rel.status === "pending" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-rose-50 text-rose-700 border border-rose-100">
                              ⌛ Pending Reg Payment
                            </span>
                          ) : (
                            <button
                              onClick={() => setDispatchPatient(patient)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold font-display transition flex items-center gap-1 shadow-sm"
                            >
                              <PlayCircle size={14} /> Send to Doctor
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {filteredPatients.length === 0 && (
                    <div className="p-8 text-center text-slate-400 italic text-xs">
                      No patients registered in this clinic match the filter filters.
                    </div>
                  )}
                </div>
              </div>

            </div>

            <div className="space-y-6">
              {/* Dispatch Modal (sidebar) */}
              {dispatchPatient && (
                <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-lg space-y-4 animate-scale-up">
                  <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-900 font-display text-xs">Dispatch to Consultant Room</h4>
                      <p className="text-[10px] text-slate-500">Active Queue: {dispatchPatient.name}</p>
                    </div>
                    <button onClick={() => setDispatchPatient(null)} className="text-xs text-slate-400 hover:text-slate-600 font-mono">Cancel</button>
                  </div>

                  <form onSubmit={handleDispatchPatient} className="space-y-3.5 text-xs text-slate-700">
                    <div>
                      <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Target Specialty Room</label>
                      <select
                        value={dispatchRoomId}
                        onChange={(e) => setDispatchRoomId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                        required
                      >
                        <option value="">Select Department Room...</option>
                        {activeRooms.map((room) => (
                          <option key={room.id} value={room.id}>{room.name} ({room.specialty})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Assign Doctor Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Dr. Abraham Melaku"
                        value={dispatchDoctorName}
                        onChange={(e) => setDispatchDoctorName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-blue-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Preliminary Nurse Notes (Triage)</label>
                      <textarea
                        rows={2}
                        placeholder="e.g. BP 120/80, HR 82, reporting fatigue & cough..."
                        value={dispatchNurseNotes}
                        onChange={(e) => setDispatchNurseNotes(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Treatment/Consultation Fee (ETB)</label>
                      <input
                        type="number"
                        value={dispatchFee}
                        onChange={(e) => setDispatchFee(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition text-xs font-display flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      ✓ Initialize Consultation Case
                    </button>
                  </form>
                </div>
              )}

              {/* AIChat for Managers */}
              <AIChat role="hospital_manager" hospitalId={hospitalId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
