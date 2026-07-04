"use client";

import { useState } from "react";
import { 
  User, Search, Landmark, Calendar, FileText, CheckCircle2, ShieldAlert, Coins, RefreshCw, Bot, Sparkles, AlertCircle, ArrowRight
} from "lucide-react";
import { DBStructure, Patient, HospitalPatientRelation, Payment, CaseRecord } from "@/lib/db";
import AIChat from "./AIChat";

interface PatientPortalProps {
  db: DBStructure;
  onRefresh: () => void;
}

export default function PatientPortal({ db, onRefresh }: PatientPortalProps) {
  // Gatekeeper states
  const [patientIdInput, setPatientIdInput] = useState("");
  const [activePatient, setActivePatient] = useState<Patient | null>(null);

  // Active hospital focus (custom portal design)
  const [activeHospitalId, setActiveHospitalId] = useState<string>("");

  // Telebirr simulation states
  const [paymentModal, setPaymentModal] = useState<{
    type: "patient_registration" | "treatment_fee";
    amount: number;
    referenceId: string; // relationId or caseId
    description: string;
  } | null>(null);

  const [payPhone, setPayPhone] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Handle Login / Identity Verification
  const handleVerifyIdentity = () => {
    setErrorMsg("");
    setSuccessMsg("");
    setActivePatient(null);
    setActiveHospitalId("");

    if (!patientIdInput.trim()) return;

    // Search patient in DB master index
    const patient = db.patients.find(
      p => p.id === patientIdInput.trim() || (p.fan && p.fan === patientIdInput.trim())
    );

    if (patient) {
      setActivePatient(patient);
      setPayPhone(patient.phone);
      setSuccessMsg(`Welcome back, ${patient.name}! Biometrics verified.`);
    } else {
      setErrorMsg("Patient credentials not found. Please register at any health center via Hospital Manager.");
    }
  };

  // Pay Patient Registration or Treatment Fee via Telebirr
  const handlePayTelebirr = async () => {
    if (!paymentModal || !activePatient) return;
    setErrorMsg("");
    setIsPaying(true);

    try {
      const action = paymentModal.type === "patient_registration" ? "pay_patient_registration" : "pay_treatment_fee";
      const payload = paymentModal.type === "patient_registration" 
        ? { relationId: paymentModal.referenceId, telebirrPhone: payPhone }
        : { caseId: paymentModal.referenceId, telebirrPhone: payPhone };

      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          payload
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Payment completed! Verified via Telebirr gateway. Wallet debited: ${paymentModal.amount} ETB.`);
        setPaymentModal(null);
        onRefresh();
      } else {
        setErrorMsg(data.error || "Payment verification failed.");
      }
    } catch (err) {
      setErrorMsg("Telebirr interface failure.");
    } finally {
      setIsPaying(false);
    }
  };

  // Compute records for the logged-in patient
  const patientRelations = activePatient 
    ? db.relations.filter(r => r.patientId === activePatient.id) 
    : [];

  const registeredHospitals = activePatient 
    ? db.hospitals.filter(h => {
        const relation = patientRelations.find(r => r.hospitalId === h.id);
        if (!relation) return false;
        // Non-Fayda patients can only see the hospital where their ID was generated
        if (!activePatient.hasFayda) {
          return relation.hospitalSpecificId === activePatient.id;
        }
        return true;
      })
    : [];

  const patientCases = activePatient 
    ? db.cases.filter(c => c.patientId === activePatient.id) 
    : [];

  const patientPayments = activePatient 
    ? db.payments.filter(p => p.patientId === activePatient.id) 
    : [];

  const activeHospital = db.hospitals.find(h => h.id === activeHospitalId);

  return (
    <div className="space-y-6">
      {/* Messages */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800 animate-shake">
          <AlertCircle className="shrink-0 text-rose-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Security Gate</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-800 animate-fade-in">
          <CheckCircle2 className="shrink-0 text-emerald-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Authenticated</p>
            <p className="mt-0.5">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Identity Gate */}
      {!activePatient && (
        <div className="max-w-md mx-auto space-y-6 py-6 animate-scale-up">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="space-y-2 text-center">
              <div className="mx-auto p-4 bg-blue-50 text-blue-600 rounded-2xl w-fit">
                <User size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">My Patient Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Log in to check your medical cases, prescriptions, scheduled checkups, or pay pending fees.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Fayda FAN or 10-Digit Patient ID</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. FAYDA-9821-3012 or 10-digit ID"
                    value={patientIdInput}
                    onChange={(e) => setPatientIdInput(e.target.value)}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-mono text-slate-900"
                  />
                  <button
                    onClick={handleVerifyIdentity}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-5 rounded-xl text-xs font-semibold font-display transition shrink-0"
                  >
                    Login
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-700">💡 Simulator Logins:</p>
            <p>• <strong>FAYDA-9821-3012</strong> (Yared Tolosa - Fayda verified - Tikur Anbessa)</p>
            <p>• <strong>FAYDA-4521-8890</strong> (Abeba Hailu - Fayda verified - St. Paul&apos;s)</p>
            <p>• <strong>PT-77625103</strong> (Aster Bekele - Manual 10-digit Patient ID)</p>
          </div>
        </div>
      )}

      {/* Simulated Telebirr Patient Payment Form */}
      {paymentModal && activePatient && (
        <div className="bg-white p-6 rounded-3xl border-2 border-teal-500 shadow-xl max-w-sm mx-auto space-y-5 animate-scale-up">
          <div className="flex flex-col items-center text-center space-y-1.5">
            <div className="p-3 bg-teal-50 text-teal-600 rounded-full">
              <Landmark size={24} />
            </div>
            <h4 className="font-bold text-slate-900 font-display text-sm">Telebirr Wallet Checkout</h4>
            <p className="text-[11px] text-slate-500">Fast clinical payment processing</p>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-2">
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-400">Payment Type:</span>
              <span className="font-semibold">{paymentModal.type === 'patient_registration' ? 'Registration Fee' : 'Treatment/Medical Fee'}</span>
            </div>
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-400">Item:</span>
              <span className="font-semibold truncate max-w-[200px]">{paymentModal.description}</span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between items-center font-bold text-teal-700 text-sm">
              <span>Amount due:</span>
              <span>{paymentModal.amount} ETB</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Your Telebirr Account Phone</label>
            <input
              type="text"
              placeholder="e.g. 0912345678"
              value={payPhone}
              onChange={(e) => setPayPhone(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none font-mono"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setPaymentModal(null)}
              className="flex-1 py-2 text-slate-500 border border-slate-200 rounded-xl font-semibold text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handlePayTelebirr}
              disabled={isPaying}
              className="flex-1 bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold py-2 rounded-xl transition text-xs flex items-center justify-center gap-1"
            >
              {isPaying ? <RefreshCw size={12} className="animate-spin" /> : "Pay via Telebirr"}
            </button>
          </div>
        </div>
      )}

      {/* Patient Workspace */}
      {activePatient && !paymentModal && (
        <div className="space-y-6">
          {/* Patient Card */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-2xl flex items-center justify-center border border-blue-100">
                {activePatient.photo}
              </div>
              <div className="space-y-0.5">
                <h4 className="font-bold text-slate-900 font-display text-sm">{activePatient.name}</h4>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-400 font-mono">
                  <span>ID: {activePatient.id}</span>
                  <span>•</span>
                  <span>FAN: {activePatient.fan || "Non-Fayda ID"}</span>
                  <span>•</span>
                  <span>Gender: {activePatient.gender}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setActivePatient(null);
                setActiveHospitalId("");
                setSuccessMsg("");
              }}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold font-display transition shrink-0"
            >
              Logout Portal
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              
              {/* Linked Hospitals List */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <div>
                  <h3 className="font-semibold text-slate-900 font-display text-sm">My Registered Hospitals</h3>
                  <p className="text-[10px] text-slate-500">Hospitals linked to your identity on the national exchange</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {registeredHospitals.map((hospital) => {
                    const relation = patientRelations.find(r => r.hospitalId === hospital.id);
                    const isPending = relation?.status === "pending";

                    return (
                      <div 
                        key={hospital.id} 
                        className={`p-4 rounded-2xl border transition flex flex-col justify-between space-y-3.5 ${
                          activeHospitalId === hospital.id 
                            ? "bg-blue-50/50 border-blue-500/30" 
                            : "bg-slate-50/50 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{hospital.logo}</span>
                            <div>
                              <p className="font-bold text-slate-900 text-xs">{hospital.name}</p>
                              <p className="text-[9px] text-slate-400 font-mono">ID: {hospital.id}</p>
                            </div>
                          </div>
                          
                          {isPending ? (
                            <span className="text-[9px] bg-rose-50 text-rose-700 border border-rose-100 font-bold px-1.5 py-0.5 rounded">PENDING FEE</span>
                          ) : (
                            <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-1.5 py-0.5 rounded">ACTIVE</span>
                          )}
                        </div>

                        {isPending ? (
                          <button
                            onClick={() => setPaymentModal({
                              type: "patient_registration",
                              amount: hospital.registrationFee,
                              referenceId: relation!.id,
                              description: `Registration fee at ${hospital.name}`
                            })}
                            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2 rounded-lg text-[10px] transition text-center shadow-sm"
                          >
                            Pay Registration Fee ({hospital.registrationFee} ETB) via Telebirr
                          </button>
                        ) : (
                          <button
                            onClick={() => setActiveHospitalId(hospital.id)}
                            className="w-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold py-2 rounded-lg text-[10px] transition text-center flex items-center justify-center gap-1"
                          >
                            Enter Hospital Portal <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  {registeredHospitals.length === 0 && (
                    <div className="col-span-2 p-6 text-center text-slate-400 italic text-xs">
                      No hospitals found. Let a Hospital Manager register your patient record first.
                    </div>
                  )}
                </div>
              </div>

              {/* Specific Hospital Custom Experience */}
              {activeHospital && (
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden animate-slide-up">
                  {/* Branding Header */}
                  <div className="p-5 bg-gradient-to-r from-blue-950 to-slate-900 border-b border-slate-800 text-white flex justify-between items-start gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl p-1 bg-white/10 rounded-lg">{activeHospital.logo}</span>
                      <div>
                        <h4 className="font-bold font-display text-sm text-white">{activeHospital.name}</h4>
                        <p className="text-[10px] text-slate-300 font-mono">My Medical History • Contact: {activeHospital.contactPhone}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setActiveHospitalId("")} 
                      className="text-[10px] text-slate-400 hover:text-white font-mono"
                    >
                      Hide Custom Portal
                    </button>
                  </div>

                  {/* Diagnoses, Prescriptions & Invoices */}
                  <div className="p-5 space-y-6">
                    
                    {/* Diagnostic Records */}
                    <div className="space-y-3">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1">
                        <FileText size={12} /> My Medical Case Records
                      </p>

                      <div className="space-y-3 max-h-[250px] overflow-y-auto">
                        {patientCases.filter(c => c.hospitalId === activeHospitalId).map((cs) => (
                          <div key={cs.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-2">
                            <div className="flex justify-between items-center flex-wrap gap-2 border-b border-slate-200/50 pb-1.5">
                              <div>
                                <span className="font-bold text-slate-900 text-xs">Diagnosis: {cs.diagnosis || "Under evaluation"}</span>
                                <p className="text-[9px] text-slate-400">Physician: {cs.doctorName}</p>
                              </div>
                              {cs.checkupDate && (
                                <span className="text-[9px] bg-indigo-50 border border-indigo-150 text-indigo-700 font-bold px-1.5 py-0.5 rounded flex items-center gap-1 font-mono">
                                  <Calendar size={10} /> Checkup: {cs.checkupDate}
                                </span>
                              )}
                            </div>

                            {cs.treatmentNotes && (
                              <p className="text-[11px] text-slate-600 bg-white p-2 rounded border border-slate-100 leading-relaxed">
                                💊 <strong>Prescription & Instructions:</strong> {cs.treatmentNotes}
                              </p>
                            )}

                            {/* Payment Status for this Treatment */}
                            {cs.treatmentFee > 0 && (
                              <div className="flex items-center justify-between bg-slate-100 p-2 rounded">
                                <span className="text-[10px] font-mono text-slate-500">Treatment Fee: {cs.treatmentFee} ETB</span>
                                {cs.feeStatus === "paid" ? (
                                  <span className="text-[9px] text-emerald-700 font-bold font-mono">✓ PAID via Telebirr</span>
                                ) : (
                                  <button
                                    onClick={() => setPaymentModal({
                                      type: "treatment_fee",
                                      amount: cs.treatmentFee,
                                      referenceId: cs.id,
                                      description: `Medical treatment fee for ${cs.diagnosis}`
                                    })}
                                    className="bg-teal-500 hover:bg-teal-600 text-slate-950 font-bold px-2 py-0.5 rounded text-[9px] transition"
                                  >
                                    Pay {cs.treatmentFee} ETB via Telebirr
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                        {patientCases.filter(c => c.hospitalId === activeHospitalId).length === 0 && (
                          <div className="text-center text-slate-400 italic text-xs py-4 bg-slate-50 rounded-xl">
                            No medical diagnostics filed under this hospital profile yet.
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* Patient Assistant Copilot */}
            <div className="flex flex-col">
              <AIChat role="patient" patientId={activePatient.id} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
