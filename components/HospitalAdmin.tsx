"use client";

import { useState } from "react";
import { 
  Building2, Plus, Sparkles, AlertCircle, CheckCircle2, ShieldAlert, Key, Users, Stethoscope, Landmark, LandmarkIcon, Coins, Loader2
} from "lucide-react";
import { DBStructure, Hospital, Room, ApprovalRequest } from "@/lib/db";
import AIChat from "./AIChat";

interface HospitalAdminProps {
  db: DBStructure;
  onRefresh: () => void;
}

export default function HospitalAdmin({ db, onRefresh }: HospitalAdminProps) {
  // Mode selection: "login" or "dashboard"
  const [activeHospitalId, setActiveHospitalId] = useState<string>("");
  const [onboardingMode, setOnboardingMode] = useState(false);

  // Form states for onboarding
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [telebirrPhone, setTelebirrPhone] = useState("");
  const [registrationFee, setRegistrationFee] = useState(250);
  const [logo, setLogo] = useState("🏥");

  // Form states for payment
  const [paymentModal, setPaymentModal] = useState<Hospital | null>(null);
  const [payYears, setPayYears] = useState(1);
  const [payPhone, setPayPhone] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  // Room creation state
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomSpecialty, setNewRoomSpecialty] = useState("General Medicine");
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const currentHospital = db.hospitals.find(h => h.id === activeHospitalId);

  // Onboard Action
  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!name || !contactEmail || !telebirrPhone) {
      setErrorMsg("Please fill out all required fields marked with *.");
      return;
    }

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "onboard_hospital",
          payload: {
            name,
            logo,
            description,
            contactEmail,
            contactPhone,
            telebirrPhone,
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Onboarded successfully! Generated Hospital ID: ${data.hospital.id}`);
        onRefresh();
        // Prompt payment immediately for this new hospital
        setPaymentModal(data.hospital);
        setPayPhone(telebirrPhone);
        setOnboardingMode(false);
      } else {
        setErrorMsg(data.error || "Onboarding failed.");
      }
    } catch (err) {
      setErrorMsg("Network error during onboarding.");
    }
  };

  // Pay Platform Fee via Telebirr
  const handlePayPlatformFee = async () => {
    if (!paymentModal) return;
    setErrorMsg("");
    setIsPaying(true);

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay_hospital_fee",
          payload: {
            hospitalId: paymentModal.id,
            years: payYears,
            telebirrPhone: payPhone || paymentModal.telebirrPhone,
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setSuccessMsg(`Licence successfully activated! Your 10-digit Hospital ID is: ${paymentModal.id}`);
        setActiveHospitalId(paymentModal.id);
        setPaymentModal(null);
        onRefresh();
      } else {
        setErrorMsg(data.error || "Payment processing failed.");
      }
    } catch (err) {
      setErrorMsg("Telebirr gateway integration failed.");
    } finally {
      setIsPaying(false);
    }
  };

  // Staff approvals
  const handleApprovalAction = async (requestId: string, approve: boolean) => {
    setErrorMsg("");
    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_request",
          payload: {
            requestId,
            hospitalId: activeHospitalId,
            approve
          }
        })
      });
      const data = await response.json();
      if (data.success) {
        onRefresh();
      } else {
        setErrorMsg(data.error || "Failed to update staff status.");
      }
    } catch (err) {
      setErrorMsg("Network error updating staff request.");
    }
  };

  // Room Creation
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName) return;
    setErrorMsg("");
    setIsCreatingRoom(true);

    try {
      const response = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_room",
          payload: {
            hospitalId: activeHospitalId,
            name: newRoomName,
            specialty: newRoomSpecialty
          }
        })
      });

      const data = await response.json();
      if (data.success) {
        setNewRoomName("");
        onRefresh();
      } else {
        setErrorMsg(data.error || "Failed to create clinical room.");
      }
    } catch (err) {
      setErrorMsg("Network error creating room.");
    } finally {
      setIsCreatingRoom(false);
    }
  };

  // Hospital Analytics Aggregates
  const hospitalRooms = db.rooms.filter(r => r.hospitalId === activeHospitalId);
  const hospitalApprovals = db.approvals.filter(a => a.hospitalId === activeHospitalId);
  const activeManagers = hospitalApprovals.filter(a => a.role === "manager" && a.status === "approved").length;
  const activeDoctors = hospitalApprovals.filter(a => a.role === "doctor" && a.status === "approved").length;
  
  // Revenue calculations
  const myPaidPayments = db.payments.filter(p => p.hospitalId === activeHospitalId && p.status === "paid");
  const regRevenue = myPaidPayments.filter(p => p.type === "patient_registration").reduce((sum, p) => sum + p.amount, 0);
  const treatRevenue = myPaidPayments.filter(p => p.type === "treatment_fee").reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      {/* Messages */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-xs text-rose-800 animate-shake">
          <AlertCircle className="shrink-0 text-rose-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Operation Restricted</p>
            <p className="mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-800 animate-fade-in">
          <CheckCircle2 className="shrink-0 text-emerald-500 mt-0.5" size={16} />
          <div>
            <p className="font-semibold">Success</p>
            <p className="mt-0.5">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Login Screen / Portal Entry Selector */}
      {!currentHospital && !onboardingMode && !paymentModal && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto py-6">
          {/* Select Hospital Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-2">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl w-fit">
                <Key size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Enter Hospital Admin Terminal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Log in to your existing hospital portal using your registered 10-digit Hospital ID.
              </p>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">10-Digit Hospital ID</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. 2510901234"
                  value={activeHospitalId}
                  onChange={(e) => setActiveHospitalId(e.target.value)}
                  className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  onClick={() => {
                    const found = db.hospitals.find(h => h.id === activeHospitalId);
                    if (found) {
                      if (found.status === "pending_payment") {
                        setPaymentModal(found);
                      } else {
                        setSuccessMsg(`Welcome to ${found.name} Terminal!`);
                      }
                    } else {
                      setErrorMsg("Hospital ID not found in system registers.");
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 rounded-xl text-xs font-semibold font-display transition shrink-0"
                >
                  Enter Portal
                </button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-[11px] text-slate-400">
                Demo Accounts for Testing:<br/>
                • <strong>2510901234</strong> (Tikur Anbessa Hospital - Active)<br/>
                • <strong>2510905678</strong> (St. Paul Hospital - Pending platform fee)
              </p>
            </div>
          </div>

          {/* New Onboard Box */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col justify-between text-white space-y-6">
            <div className="space-y-2">
              <div className="p-3 bg-teal-400/10 text-teal-400 rounded-2xl w-fit border border-teal-400/20">
                <Building2 size={24} />
              </div>
              <h3 className="text-lg font-bold font-display text-teal-300">Register New Hospital / Health Center</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Connect your medical center to Ethiopia&apos;s national digital health system. Register, get custom branding, manage departments, and integrate Telebirr payouts.
              </p>
            </div>

            <button
              onClick={() => setOnboardingMode(true)}
              className="w-full bg-teal-400 hover:bg-teal-300 text-slate-950 py-3.5 rounded-xl text-xs font-bold font-display transition shadow-lg shadow-teal-500/10 text-center"
            >
              Start Onboarding Flow
            </button>
          </div>
        </div>
      )}

      {/* Onboarding Mode Form */}
      {onboardingMode && (
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200/80 shadow-sm max-w-2xl mx-auto">
          <div className="flex justify-between items-center border-b border-slate-100 pb-5 mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Hospital Onboarding Application</h3>
              <p className="text-xs text-slate-500">Provide official details to generate your 10-digit ID</p>
            </div>
            <button
              onClick={() => setOnboardingMode(false)}
              className="text-xs text-slate-400 hover:text-slate-600 font-mono"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleOnboard} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Hospital Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Hawassa Referral Hospital"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Official Contact Email *</label>
                <input
                  type="email"
                  placeholder="e.g. admin@hawassareferral.org"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Representative Phone</label>
                <input
                  type="text"
                  placeholder="e.g. +251 911 223 344"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Telebirr Payout Phone *</label>
                <input
                  type="text"
                  placeholder="e.g. 0911223344"
                  value={telebirrPhone}
                  onChange={(e) => setTelebirrPhone(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Patient Registration Fee (ETB) *</label>
                <input
                  type="number"
                  value={registrationFee}
                  onChange={(e) => setRegistrationFee(Number(e.target.value))}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Branding Logo / Icon Emoji</label>
                <select
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                >
                  <option value="🏥">🏥 General Hospital</option>
                  <option value="🏨">🏨 Specialized Tertiary Clinic</option>
                  <option value="🏢">🏢 Public Health Center</option>
                  <option value="🩺">🩺 Private Consultant</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1.5">Hospital Description & Specialty Focus</label>
              <textarea
                rows={3}
                placeholder="Describe your medical services, departments, and public health target..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-semibold font-display transition shadow-md shadow-blue-500/10"
            >
              Submit & Proceed to Telebirr Payment
            </button>
          </form>
        </div>
      )}

      {/* Telebirr Platform Fee Payment Modal/Screen */}
      {paymentModal && (
        <div className="bg-white p-6 md:p-8 rounded-3xl border-2 border-indigo-600/50 shadow-xl max-w-md mx-auto space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full">
              <LandmarkIcon size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 font-display">Telebirr Merchant Payment</h3>
            <p className="text-xs text-slate-500">Secure Licensing for {paymentModal.name}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3.5 text-xs text-slate-700">
            <div className="flex justify-between font-mono">
              <span className="text-slate-400">Merchant:</span>
              <span className="font-semibold">IB Tech E-Health Corp</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-400">Onboarding ID:</span>
              <span className="font-semibold">{paymentModal.id}</span>
            </div>
            <div className="border-t border-slate-200 my-2 pt-2 flex justify-between items-center">
              <span className="text-slate-500 font-medium">Subscription Term:</span>
              <select
                value={payYears}
                onChange={(e) => setPayYears(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none"
              >
                <option value={1}>1 Year (12,000 ETB)</option>
                <option value={2}>2 Years (24,000 ETB)</option>
                <option value={3}>3 Years (36,000 ETB)</option>
                <option value={4}>4 Years (48,000 ETB)</option>
              </select>
            </div>
            <div className="flex justify-between items-center text-indigo-700 bg-indigo-50/50 p-2.5 rounded-lg font-semibold font-display">
              <span>Total platform fee:</span>
              <span>{(payYears * 12000).toLocaleString()} ETB</span>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Telebirr Payout Phone Number</label>
            <input
              type="text"
              placeholder="e.g. 0911223344"
              value={payPhone}
              onChange={(e) => setPayPhone(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 font-mono text-slate-900"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setPaymentModal(null)}
              className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-600 py-3 rounded-xl text-xs font-semibold font-display transition"
            >
              Cancel
            </button>
            <button
              onClick={handlePayPlatformFee}
              disabled={isPaying}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl text-xs font-semibold font-display transition flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/10"
            >
              {isPaying ? <Loader2 size={14} className="animate-spin" /> : "Verify & Pay"}
            </button>
          </div>
        </div>
      )}

      {/* Active Hospital Admin Workspace */}
      {currentHospital && (
        <div className="space-y-6">
          {/* Active Terminal Header */}
          <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 text-2xl border border-slate-700 flex items-center justify-center">
                {currentHospital.logo}
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold font-display text-white">{currentHospital.name}</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                  <span className="font-mono bg-slate-800 px-2 py-0.5 rounded border border-slate-700">Hospital ID: {currentHospital.id}</span>
                  <span className="text-teal-400 font-medium flex items-center gap-1">
                    <CheckCircle2 size={12} /> Active License
                  </span>
                  <span className="text-slate-400">Paid until: {currentHospital.paidUntil}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setActiveHospitalId("");
                  setSuccessMsg("");
                  setErrorMsg("");
                }}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl text-xs font-semibold font-display transition"
              >
                Log Out Terminal
              </button>
            </div>
          </div>

          {/* Quick Analytics Sub-section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Total Revenue Received</p>
                <h3 className="text-xl font-bold text-slate-950 font-display mt-1">{(regRevenue + treatRevenue).toLocaleString()} ETB</h3>
                <p className="text-[10px] text-emerald-600 font-medium mt-1">✓ Instantly settled to Telebirr Wallet</p>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <Coins size={20} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Registered Staff Seats</p>
                <h3 className="text-xl font-bold text-slate-950 font-display mt-1">{activeManagers + activeDoctors} Approved</h3>
                <p className="text-[10px] text-slate-500 mt-1">{activeManagers} Manager, {activeDoctors} Doctor rooms</p>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Users size={20} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Active Clinical Rooms</p>
                <h3 className="text-xl font-bold text-slate-950 font-display mt-1">{hospitalRooms.length} Active</h3>
                <p className="text-[10px] text-amber-600 font-medium mt-1">Limit: {currentHospital.roomLimit} (Base Plan)</p>
              </div>
              <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
                <Stethoscope size={20} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Staff Requests Approval Terminal */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h3 className="font-semibold text-slate-900 font-display text-sm">Staff & Room Access Approval Requests</h3>
                  <p className="text-xs text-slate-500">Security gatekeeping. Approve managers and doctors before they get clinical credentials.</p>
                </div>

                <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
                  {hospitalApprovals.map((req) => (
                    <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-slate-900">{req.name}</span>
                          <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${req.role === 'doctor' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                            {req.role.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{req.details}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{req.email} • {req.phone}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {req.status === "pending" ? (
                          <>
                            <button
                              onClick={() => handleApprovalAction(req.id, false)}
                              className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => handleApprovalAction(req.id, true)}
                              className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition shadow-sm"
                            >
                              Approve
                            </button>
                          </>
                        ) : (
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${req.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                            {req.status === "approved" ? "Approved" : "Rejected"}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {hospitalApprovals.length === 0 && (
                    <div className="p-8 text-center text-slate-400 italic text-xs">
                      No staff applications on file for this hospital ID.
                    </div>
                  )}
                </div>
              </div>

              {/* Room Config and Specialty Setup */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
                <div>
                  <h3 className="font-semibold text-slate-900 font-display text-sm">Create New Clinical Room</h3>
                  <p className="text-xs text-slate-500">Add operational specialty rooms (Max limit: {currentHospital.roomLimit})</p>
                </div>

                <form onSubmit={handleCreateRoom} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div className="sm:col-span-1">
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Room Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Cardiac Unit B"
                      value={newRoomName}
                      onChange={(e) => setNewRoomName(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                      required
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Specialty Department</label>
                    <select
                      value={newRoomSpecialty}
                      onChange={(e) => setNewRoomSpecialty(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    >
                      <option value="General Medicine">General Medicine</option>
                      <option value="Cardiology">Cardiology</option>
                      <option value="Pediatrics">Pediatrics</option>
                      <option value="Emergency Medicine">Emergency Medicine</option>
                      <option value="Internal Medicine">Internal Medicine</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isCreatingRoom}
                    className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-xl text-xs font-semibold font-display transition h-fit inline-flex items-center justify-center gap-1"
                  >
                    <Plus size={14} /> Create Room
                  </button>
                </form>

                <div className="border-t border-slate-100 pt-4">
                  <p className="text-[11px] font-semibold text-slate-600 mb-2">Registered Rooms Listing:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {hospitalRooms.map((room) => (
                      <div key={room.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-xs text-slate-900">{room.name}</p>
                          <p className="text-[10px] text-slate-400">{room.specialty}</p>
                        </div>
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Hospital Admin AI Copilot */}
            <div className="flex flex-col">
              <AIChat role="hospital_admin" hospitalId={activeHospitalId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
