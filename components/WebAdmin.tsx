"use client";

import { useState } from "react";
import { 
  Building2, Users, Coins, Activity, Clock, Shield, Search, CheckCircle2, XCircle, ArrowRight, Settings 
} from "lucide-react";
import { DBStructure, Hospital, Payment, AuditLog } from "@/lib/db";
import AIChat from "./AIChat";

interface WebAdminProps {
  db: DBStructure;
  onRefresh: () => void;
}

export default function WebAdmin({ db, onRefresh }: WebAdminProps) {
  const [searchTerm, setSearchTerm] = useState("");

  // Aggregate Metrics
  const totalHospitals = db.hospitals.length;
  const activeHospitals = db.hospitals.filter(h => h.status === "active").length;
  const pendingHospitals = db.hospitals.filter(h => h.status === "pending_payment").length;
  const totalRooms = db.rooms.length;
  const totalRegisteredPatients = db.patients.length;
  
  // Calculate earnings
  const paidPayments = db.payments.filter(p => p.status === "paid");
  const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const subscriptionRevenue = paidPayments.filter(p => p.type === "platform_fee").reduce((sum, p) => sum + p.amount, 0);
  const patientRegistrationRevenue = paidPayments.filter(p => p.type === "patient_registration").reduce((sum, p) => sum + p.amount, 0);
  const clinicalRevenue = paidPayments.filter(p => p.type === "treatment_fee").reduce((sum, p) => sum + p.amount, 0);

  const filteredHospitals = db.hospitals.filter(h => 
    h.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    h.id.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* Platform Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">Registered Hospitals</p>
            <h3 className="text-2xl font-bold text-slate-950 font-display mt-1">{totalHospitals}</h3>
            <p className="text-[10px] text-teal-600 font-medium mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span> {activeHospitals} Active Licences
            </p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Building2 size={24} />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">Global Patients Directory</p>
            <h3 className="text-2xl font-bold text-slate-950 font-display mt-1">{totalRegisteredPatients}</h3>
            <p className="text-[10px] text-slate-500 mt-1">Cross-hospital Fayda registry</p>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
            <Users size={24} />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">Total System Revenue</p>
            <h3 className="text-2xl font-bold text-slate-950 font-display mt-1">
              {(totalRevenue).toLocaleString()} <span className="text-xs font-sans font-medium text-slate-500">ETB</span>
            </h3>
            <p className="text-[10px] text-indigo-600 font-medium mt-1">
              {(subscriptionRevenue).toLocaleString()} ETB Subscription
            </p>
          </div>
          <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
            <Coins size={24} />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">Total System Rooms</p>
            <h3 className="text-2xl font-bold text-slate-950 font-display mt-1">{totalRooms}</h3>
            <p className="text-[10px] text-slate-500 mt-1">Average {Math.round(totalRooms/totalHospitals || 0)} rooms per clinic</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Activity size={24} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Hospital Management Directory */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-slate-900 font-display text-base">National Hospital Directory</h3>
              <p className="text-xs text-slate-500">Ethiopian hospital onboarding, billing tier compliance & IDs</p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search Hospital ID or Name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 w-full sm:w-60"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3 font-medium">Hospital Info</th>
                  <th className="px-6 py-3 font-medium">Unique 10-Digit ID</th>
                  <th className="px-6 py-3 font-medium">Billing Plan</th>
                  <th className="px-6 py-3 font-medium">Active Licences</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {filteredHospitals.map((hospital) => {
                  const hospitalRooms = db.rooms.filter(r => r.hospitalId === hospital.id).length;
                  return (
                    <tr key={hospital.id} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center border border-blue-100 text-base">
                            {hospital.logo}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{hospital.name}</p>
                            <p className="text-[10px] text-slate-400">{hospital.contactEmail}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-900">
                        {hospital.id}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-slate-900">{hospital.paidYears} Year(s) Plan</p>
                          <p className="text-[10px] text-slate-400">Expires: {hospital.paidUntil}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-600">
                        {hospitalRooms} / {hospital.roomLimit} Rooms
                      </td>
                      <td className="px-6 py-4">
                        {hospital.status === "active" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <CheckCircle2 size={10} /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-100">
                            <XCircle size={10} /> Pending Fee
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredHospitals.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400 italic">
                      No hospitals found. Add or approve hospitals from the Hospital Admin tab.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Platform Copilot */}
        <div className="flex flex-col">
          <AIChat role="web_admin" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Fee Structure Config (Read-only Showcase) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="font-semibold text-slate-900 font-display text-sm">Global Billing Model</h3>
              <Settings size={16} className="text-slate-400" />
            </div>
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Annual Platform Fee</p>
                <div className="flex items-baseline justify-between mt-1">
                  <h4 className="text-lg font-bold text-slate-900">12,000 ETB / Year</h4>
                  <span className="text-[10px] bg-blue-100 text-blue-800 font-medium px-2 py-0.5 rounded-full">STANDARD</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Enables 5 clinic rooms & 1 manager access token per subscription year.</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Default Patient Registration</p>
                <div className="flex items-baseline justify-between mt-1">
                  <h4 className="text-lg font-bold text-slate-900">200 - 250 ETB</h4>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-medium px-2 py-0.5 rounded-full">ONCE</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Paid once upon first onboarding at any specific hospital.</p>
              </div>
            </div>
          </div>
          <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 text-[11px] text-amber-800 mt-4 leading-relaxed">
            💡 <strong>Pricing Rule enforced:</strong> Access is blocked if the annual subscription expires. Single or multi-year pre-payments are supported securely through Telebirr.
          </div>
        </div>

        {/* Global Real-Time Audit Trails */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 font-display text-sm">Global Audit Log & Security Feed</h3>
              <p className="text-[10px] text-slate-400">Strict ledger logging all healthcare administrative actions</p>
            </div>
            <Shield size={16} className="text-indigo-500" />
          </div>

          <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
            {db.auditLogs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-50/70 hover:bg-slate-50 rounded-xl border border-slate-100 text-xs transition flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-900">{log.actor}</span>
                    <span className="text-[9px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100 uppercase font-mono tracking-wider">
                      {log.action}
                    </span>
                  </div>
                  <p className="text-slate-500 text-[11px]">{log.details}</p>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                  <Clock size={12} />
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
