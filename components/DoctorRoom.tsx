"use client";

import { useState } from "react";
import { 
  Stethoscope, ShieldAlert, ArrowRight, Activity, Users, PlusCircle, CheckSquare, Clock, Heart, Plus, Edit3, Bot, Sparkles, CheckCircle2, AlertCircle, Loader2
} from "lucide-react";
import { DBStructure, Patient, Room, CaseRecord } from "@/lib/db";
import AIChat from "./AIChat";

interface DoctorRoomProps {
  db: DBStructure;
  onRefresh: () => void;
}

export default function DoctorRoom({ db, onRefresh }: DoctorRoomProps) {
  // Pure stable timestamp to prevent impure Date.now() warnings during rendering
  const [now] = useState(() => Date.now());

  // Gatekeepers
  const [hospitalId, setHospitalId] = useState("");
  const [activeRoomId, setActiveRoomId] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [doctorRequestSubmitted, setDoctorRequestSubmitted] = useState(false);

  // Connection form states
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docPhone, setDocPhone] = useState("");
  const [specialtyDetails, setSpecialtyDetails] = useState("General Medicine");

  // Selection states
  const [selectedCase, setSelectedCase] = useState<CaseRecord | null>(null);

  // Form states for diagnosing
  const [diagnosis, setDiagnosis] = useState("");
  const [treatmentNotes, setTreatmentNotes] = useState("");
  const [treatmentFee, setTreatmentFee] = useState(250);
  const [checkupDate, setCheckupDate] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Entities lookup
  const currentHospital = db.hospitals.find(h => h.id === hospitalId);
  const activeRooms = db.rooms.filter(r => r.hospitalId === hospitalId && r.isActive);
  const selectedRoom = db.rooms.find(r => r.id === activeRoomId);

  // Validate approval status
  const isApprovedDoctor = db.approvals.some(
    a => a.hospitalId === hospitalId && a.role === "doctor" && a.status === "approved" && (a.name === docName || docName === "" || isConnected)
  );

  // Submit doctor credentials application
  const handleRequestDoctorAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSubmitting(true);

    if (!docName || !docEmail || !docPhone) {
      setErrorMsg("Please fill out all doctor information fields.");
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
            role: "doctor",
            name: docName,
            email: docEmail,
            phone: docPhone,
            details: specialtyDetails
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Clinical application submitted to ${currentHospital?.name}! Hospital Admin will verify credentials.`);
        setDoctorRequestSubmitted(true);
      } else {
        setErrorMsg(data.error || "Submission failed.");
      }
    } catch (err: any) {
      setErrorMsg("Network error during application submission.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Launch Suite
  const handleLaunchSuite = () => {
    setErrorMsg("");
    setSuccessMsg("");

    if (!hospitalId || !activeRoomId) {
      setErrorMsg("Please enter Hospital ID and select an active clinical room.");
      return;
    }

    if (!currentHospital) {
      setErrorMsg("Hospital ID is not registered.");
      return;
    }

    setIsConnected(true);
    setSuccessMsg(`Clinical suite online: Room ${selectedRoom?.name || "Consultation"}`);
  };

  // Diagnose Patient Case
  const handleDiagnose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase) return;

    setErrorMsg("");
    setSuccessMsg("");

    try {
      // Create or Update Case details
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_case",
          payload: {
            patientId: selectedCase.patientId,
            hospitalId: selectedCase.hospitalId,
            roomId: selectedCase.roomId,
            nurseNotes: selectedCase.nurseNotes,
            doctorName: docName || selectedCase.doctorName,
            diagnosis,
            treatmentNotes,
            treatmentFee,
            checkupDate
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        // Complete the old pending case if updating
        await fetch("/api/db", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete_case",
            payload: {
              caseId: selectedCase.id,
              doctorName: docName || selectedCase.doctorName
            }
          })
        });

        setSuccessMsg(`Clinical diagnosis recorded and synced! Telebirr invoice for ${treatmentFee} ETB sent to patient's portal.`);
        setSelectedCase(null);
        setDiagnosis("");
        setTreatmentNotes("");
        setCheckupDate("");
        onRefresh();
      } else {
        setErrorMsg(data.error || "Failed to update clinical record.");
      }
    } catch (err) {
      setErrorMsg("Network error writing diagnosis.");
    }
  };

  // Complete consultation directly
  const handleCloseCaseDirectly = async (caseId: string) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_case",
          payload: {
            caseId,
            doctorName: "Dr. Melaku"
          }
        })
      });
      const data = await response.json();
      if (data.success) {
        setSuccessMsg("Case marked completed and moved to hospital archives.");
        setSelectedCase(null);
        onRefresh();
      } else {
        setErrorMsg(data.error || "Failed to complete case.");
      }
    } catch (err) {
      setErrorMsg("Network error completing case.");
    }
  };

  // Lists cases assigned to this specific room that are active/pending
  const roomCases = db.cases.filter(
    c => c.hospitalId === hospitalId && c.roomId === activeRoomId && c.status === "active"
  );

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800 animate-shake">
          <AlertCircle className="shrink-0 text-rose-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Clinical Alert</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-800 animate-fade-in">
          <CheckCircle2 className="shrink-0 text-emerald-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Workflow Synced</p>
            <p className="mt-0.5">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Clinical Entrance Selector */}
      {!isConnected && (
        <div className="max-w-xl mx-auto space-y-6 py-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="space-y-2">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl w-fit">
                <Stethoscope size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Doctor Room Access Terminal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Connect your room to an onboarded health facility. Choose your designated consulting department to start diagnostic reviews.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">10-Digit Hospital ID</label>
                <input
                  type="text"
                  placeholder="e.g. 2510901234"
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 font-mono text-slate-900"
                />
              </div>

              {currentHospital && (
                <div className="space-y-1.5 animate-slide-down">
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Choose Active Clinical Room</label>
                  <select
                    value={activeRoomId}
                    onChange={(e) => setActiveRoomId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Select Room...</option>
                    {activeRooms.map((room) => (
                      <option key={room.id} value={room.id}>{room.name} ({room.specialty})</option>
                    ))}
                  </select>
                </div>
              )}

              <button
                onClick={handleLaunchSuite}
                className="w-full bg-slate-950 hover:bg-slate-900 text-white font-bold py-3 rounded-xl transition text-xs font-display flex items-center justify-center gap-1.5"
              >
                Launch Clinical Workspace
              </button>
            </div>
          </div>

          {/* Prompt Application Form if Hospital exists but Doctor credentials are not approved */}
          {currentHospital && activeRoomId && !isApprovedDoctor && !doctorRequestSubmitted && (
            <div className="bg-slate-950 text-slate-100 p-6 rounded-3xl border border-slate-800 shadow-2xl space-y-4 animate-slide-up">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold font-display text-indigo-400">Clinical Verification Required</h4>
                <p className="text-xs text-slate-400">Please apply to get active credentials inside <strong>{currentHospital.name}</strong>.</p>
              </div>

              <form onSubmit={handleRequestDoctorAccess} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Doctor/Specialist Name</label>
                    <input
                      type="text"
                      placeholder="Dr. Abraham Melaku"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Contact Email</label>
                    <input
                      type="email"
                      placeholder="abraham@tikuranbessa.edu.et"
                      value={docEmail}
                      onChange={(e) => setDocEmail(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Mobile Phone</label>
                    <input
                      type="text"
                      placeholder="+251 911 445 566"
                      value={docPhone}
                      onChange={(e) => setDocPhone(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Specialty Department</label>
                    <select
                      value={specialtyDetails}
                      onChange={(e) => setSpecialtyDetails(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none"
                    >
                      <option value="Cardiology">Cardiology</option>
                      <option value="Pediatrics">Pediatrics</option>
                      <option value="General Medicine">General Medicine</option>
                      <option value="Emergency Medicine">Emergency Medicine</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-xl transition text-xs flex items-center justify-center gap-1.5"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : "Apply for Clinical Credentials"}
                </button>
              </form>
            </div>
          )}

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">💡 Testing Simulator Tips:</p>
            <p>1. Pre-seeded Hospital: <strong>2510901234</strong> (Tikur Anbessa)</p>
            <p>2. Selectable Pre-seeded Room: Choose <strong>Pediatrics Room 3</strong> or <strong>Cardiac Unit A</strong> (already contains waiting patients!)</p>
          </div>
        </div>
      )}

      {/* Connected Doctor Suite Dashboard */}
      {isConnected && currentHospital && selectedRoom && (
        <div className="space-y-6">
          {/* Dashboard Header */}
          <div className="bg-slate-900 text-white p-5 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg">
                🩺
              </div>
              <div>
                <h4 className="text-sm font-semibold font-display tracking-tight text-white">{selectedRoom.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono">{currentHospital.name} • Specialty: {selectedRoom.specialty}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setIsConnected(false);
                setSelectedCase(null);
                setSuccessMsg("");
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl text-xs font-semibold font-display transition shrink-0"
            >
              Close Workspace
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Consultation queue */}
            <div className="lg:col-span-2 space-y-6">
              
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 font-display text-sm">Active Waiting Room Queue</h3>
                    <p className="text-[10px] text-slate-500">Patients dispatched by hospital triage, ordered by arrival.</p>
                  </div>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-150 font-bold px-2 py-0.5 rounded-full font-mono">
                    {roomCases.length} WAITING
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {roomCases.map((cs) => {
                    const patient = db.patients.find(p => p.id === cs.patientId);
                    if (!patient) return null;

                    // Evaluate missed appointment alerts
                    // If case is active and checkupDate has passed!
                    const isMissedCheckup = cs.checkupDate && new Date(cs.checkupDate).getTime() < now;

                    return (
                      <div key={cs.id} className="p-4 hover:bg-slate-50/50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{patient.photo}</span>
                            <span className="font-bold text-xs text-slate-900">{patient.name}</span>
                            <span className="text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">DOB: {patient.dob}</span>
                          </div>
                          {cs.nurseNotes && (
                            <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100 leading-relaxed font-sans">
                              📝 <strong>Triage Notes:</strong> {cs.nurseNotes}
                            </p>
                          )}
                          
                          {isMissedCheckup && (
                            <div className="inline-flex items-center gap-1 text-[10px] text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded font-medium">
                              <ShieldAlert size={10} /> ⚠️ Missed Visit Alert! Scheduled for {cs.checkupDate}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedCase(cs);
                              setDiagnosis(cs.diagnosis || "");
                              setTreatmentNotes(cs.treatmentNotes || "");
                              setTreatmentFee(cs.treatmentFee || 250);
                              setCheckupDate(cs.checkupDate || "");
                            }}
                            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold font-display transition shadow-sm"
                          >
                            Diagnose & Treat
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {roomCases.length === 0 && (
                    <div className="p-10 text-center text-slate-400 italic text-xs">
                      No patients currently assigned to this clinical room. Dispatch some waiting patients from the Hospital Manager workspace!
                    </div>
                  )}
                </div>
              </div>

              {/* Consultation Workspace (Active selected case) */}
              {selectedCase && (
                <div className="bg-white p-6 rounded-3xl border border-indigo-200/80 shadow-md space-y-6 animate-scale-up">
                  <div className="border-b border-slate-100 pb-4 flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-slate-900 font-display text-sm">Active Consultation Workspace</h3>
                      <p className="text-xs text-slate-500">Evaluating Patient record</p>
                    </div>
                    <button
                      onClick={() => setSelectedCase(null)}
                      className="text-xs text-slate-400 hover:text-slate-600 font-mono"
                    >
                      Close Folder
                    </button>
                  </div>

                  <form onSubmit={handleDiagnose} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Primary Clinical Diagnosis *</label>
                        <input
                          type="text"
                          placeholder="e.g. Mild stable angina / Acute bronchitis"
                          value={diagnosis}
                          onChange={(e) => setDiagnosis(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 font-medium"
                          required
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Medical Treatment Fee (ETB) *</label>
                        <input
                          type="number"
                          value={treatmentFee}
                          onChange={(e) => setTreatmentFee(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 font-mono font-semibold"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Prescriptions, Dosage & Medical Instructions</label>
                      <textarea
                        rows={3}
                        placeholder="e.g. Take Paracetamol 500mg three times daily after meals, hydrate thoroughly..."
                        value={treatmentNotes}
                        onChange={(e) => setTreatmentNotes(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Schedule Next Checkup Date (Optional)</label>
                      <input
                        type="date"
                        value={checkupDate}
                        onChange={(e) => setCheckupDate(e.target.value)}
                        className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none font-mono text-slate-700"
                      />
                    </div>

                    <div className="flex gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => handleCloseCaseDirectly(selectedCase.id)}
                        className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl font-semibold text-xs"
                      >
                        Skip Treatment (Mark Resolved)
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-xs shadow-md shadow-indigo-500/10"
                      >
                        ✓ Commit Diagnosis & File Invoice
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Doctor AI Assistant */}
            <div className="flex flex-col">
              <AIChat 
                role="doctor" 
                hospitalId={hospitalId} 
                currentPatientContext={selectedCase ? db.patients.find(p => p.id === selectedCase.patientId) : null} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
