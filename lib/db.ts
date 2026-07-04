import fs from "fs";
import path from "path";

// 1. Interfaces & Types based on Core Requirements
export interface Hospital {
  id: string; // 10-digit unique ID
  name: string;
  logo: string;
  description: string;
  contactEmail: string;
  contactPhone: string;
  telebirrPhone: string;
  status: "pending_payment" | "active";
  paidYears: number;
  paidUntil: string;
  roomLimit: number;
  registrationFee: number; // Patient registration fee in ETB
}

export interface Room {
  id: string;
  hospitalId: string;
  name: string;
  specialty: string;
  isActive: boolean;
}

export interface Patient {
  id: string; // 10-digit or Fayda FAN
  name: string;
  photo: string;
  dob: string;
  gender: string;
  location: string;
  phone: string;
  hasFayda: boolean;
  fan?: string;
}

export interface HospitalPatientRelation {
  id: string;
  hospitalId: string;
  patientId: string;
  hospitalSpecificId: string; // 10-digit ID if non-Fayda
  status: "pending" | "active";
  createdAt: string;
}

export interface Payment {
  id: string;
  hospitalId?: string;
  patientId?: string;
  type: "platform_fee" | "patient_registration" | "treatment_fee";
  amount: number;
  status: "pending" | "paid";
  telebirrPhone: string;
  txRef: string;
  description: string;
  createdAt: string;
  referenceId?: string; // caseRecordId or relationId
}

export interface CaseRecord {
  id: string;
  patientId: string;
  hospitalId: string;
  roomId: string;
  nurseNotes?: string;
  diagnosis?: string;
  treatmentNotes?: string;
  treatmentFee: number;
  feeStatus: "none" | "pending" | "paid";
  status: "pending" | "active" | "completed";
  doctorName: string;
  checkupDate?: string;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  hospitalId: string;
  role: "manager" | "doctor";
  name: string;
  phone: string;
  email: string;
  details: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  details: string;
  hospitalId?: string;
  timestamp: string;
}

export interface AIChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
}

export interface AIChatSession {
  id: string;
  userRole: "web_admin" | "hospital_admin" | "hospital_manager" | "doctor" | "patient";
  hospitalId?: string;
  patientId?: string;
  messages: AIChatMessage[];
  createdAt: string;
}

// Global DB Structure
export interface DBStructure {
  hospitals: Hospital[];
  rooms: Room[];
  patients: Patient[];
  relations: HospitalPatientRelation[];
  payments: Payment[];
  cases: CaseRecord[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLog[];
  chats: AIChatSession[];
}

const DB_PATH = path.join(process.cwd(), "lib", "database.json");

// Initial Seed Data (Realistic Ethiopian Health-Tech Startup Context)
const initialData: DBStructure = {
  hospitals: [
    {
      id: "2510901234",
      name: "Tikur Anbessa (Black Lion) Specialized Hospital",
      logo: "🏨",
      description: "Ethiopia's largest tertiary referral hospital and primary clinical training center in Addis Ababa.",
      contactEmail: "admin@tikuranbessa.edu.et",
      contactPhone: "+251 111 234 567",
      telebirrPhone: "0911223344",
      status: "active",
      paidYears: 1,
      paidUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split("T")[0],
      roomLimit: 10,
      registrationFee: 250,
    },
    {
      id: "2510905678",
      name: "St. Paul's Hospital Millennium Medical College",
      logo: "🏥",
      description: "A leading public referral hospital located in Addis Ababa, providing top-notch healthcare.",
      contactEmail: "contact@sphmmc.edu.et",
      contactPhone: "+251 112 750 125",
      telebirrPhone: "0911445566",
      status: "pending_payment",
      paidYears: 0,
      paidUntil: new Date().toISOString().split("T")[0],
      roomLimit: 5,
      registrationFee: 200,
    }
  ],
  rooms: [
    { id: "room-1", hospitalId: "2510901234", name: "Pediatrics Room 3", specialty: "Pediatrics", isActive: true },
    { id: "room-2", hospitalId: "2510901234", name: "Cardiac Unit A", specialty: "Cardiology", isActive: true },
    { id: "room-3", hospitalId: "2510901234", name: "Emergency Triage", specialty: "Emergency Medicine", isActive: true },
    { id: "room-4", hospitalId: "2510905678", name: "General OPD 1", specialty: "General Medicine", isActive: true }
  ],
  patients: [
    {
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
    {
      id: "FAYDA-4521-8890",
      name: "Abeba Hailu Tekle",
      photo: "👩🏽",
      dob: "1994-11-22",
      gender: "Female",
      location: "Hawassa, Tabor Sub-City",
      phone: "+251 922 888 999",
      hasFayda: true,
      fan: "FAN-4521-8890-ETH"
    },
    {
      id: "PT-77625103", // Hospital generated 10-digit ID
      name: "Aster Bekele Chala (Newborn)",
      photo: "👶🏽",
      dob: "2026-06-10",
      gender: "Female",
      location: "Addis Ababa, Arada Sub-City",
      phone: "+251 911 000 111",
      hasFayda: false
    }
  ],
  relations: [
    {
      id: "rel-1",
      hospitalId: "2510901234",
      patientId: "FAYDA-9821-3012",
      hospitalSpecificId: "FAYDA-9821-3012",
      status: "active",
      createdAt: "2026-06-20T10:00:00.000Z"
    },
    {
      id: "rel-2",
      hospitalId: "2510901234",
      patientId: "PT-77625103",
      hospitalSpecificId: "PT-77625103",
      status: "active",
      createdAt: "2026-06-25T11:30:00.000Z"
    },
    {
      id: "rel-3",
      hospitalId: "2510905678",
      patientId: "FAYDA-4521-8890",
      hospitalSpecificId: "FAYDA-4521-8890",
      status: "pending",
      createdAt: "2026-07-02T15:45:00.000Z"
    }
  ],
  payments: [
    {
      id: "pay-1",
      hospitalId: "2510901234",
      type: "platform_fee",
      amount: 12000,
      status: "paid",
      telebirrPhone: "0911223344",
      txRef: "TX-TELEBIRR-8837190",
      description: "Annual IB Tech Platform Access Fee - 1 Year",
      createdAt: "2026-06-01T09:00:00.000Z"
    },
    {
      id: "pay-2",
      hospitalId: "2510901234",
      patientId: "FAYDA-9821-3012",
      type: "patient_registration",
      amount: 250,
      status: "paid",
      telebirrPhone: "+251 912 345 678",
      txRef: "TX-TELEBIRR-9102931",
      description: "Patient registration fee at Tikur Anbessa Hospital",
      createdAt: "2026-06-20T10:05:00.000Z",
      referenceId: "rel-1"
    },
    {
      id: "pay-3",
      hospitalId: "2510905678",
      patientId: "FAYDA-4521-8890",
      type: "patient_registration",
      amount: 200,
      status: "pending",
      telebirrPhone: "+251 922 888 999",
      txRef: "TX-TELEBIRR-PENDING",
      description: "Patient registration fee at St. Paul's Hospital",
      createdAt: "2026-07-02T15:45:00.000Z",
      referenceId: "rel-3"
    }
  ],
  cases: [
    {
      id: "case-1",
      patientId: "FAYDA-9821-3012",
      hospitalId: "2510901234",
      roomId: "room-2",
      nurseNotes: "BP 130/85, HR 72, complaining of mild chest pain on exertion.",
      diagnosis: "Mild Stable Angina, early-stage hypertension",
      treatmentNotes: "Prescribed Amlodipine 5mg once daily. Referred to cardiac outpatient follow-up. Scheduled checkup in 2 weeks.",
      treatmentFee: 350,
      feeStatus: "paid",
      status: "completed",
      doctorName: "Dr. Abraham Melaku (Senior Cardiologist)",
      checkupDate: "2026-07-10",
      createdAt: "2026-06-20T10:15:00.000Z"
    },
    {
      id: "case-2",
      patientId: "PT-77625103",
      hospitalId: "2510901234",
      roomId: "room-1",
      nurseNotes: "Temp 38.5C, mild cough, irritable.",
      diagnosis: "Acute Bronchitis (Pediatric)",
      treatmentNotes: "Amoxicillin syrup, paracetamol, hydration guidance. Regular clinical checkup in 5 days.",
      treatmentFee: 150,
      feeStatus: "pending",
      status: "active",
      doctorName: "Dr. Helen Solomon (Pediatrician)",
      checkupDate: "2026-07-03", // Passed checkup date -> missed visit alert!
      createdAt: "2026-06-28T14:00:00.000Z"
    }
  ],
  approvals: [
    {
      id: "req-1",
      hospitalId: "2510901234",
      role: "manager",
      name: "Tewodros Kassahun",
      phone: "+251 911 334 455",
      email: "teddy@health.gov.et",
      details: "Requesting manager access to register patients in Tikur Anbessa.",
      status: "approved",
      createdAt: "2026-06-02T11:00:00.000Z"
    },
    {
      id: "req-2",
      hospitalId: "2510901234",
      role: "doctor",
      name: "Dr. Abraham Melaku",
      phone: "+251 911 445 566",
      email: "abraham@tikuranbessa.edu.et",
      details: "Requesting Clinical access for Cardiology Room.",
      status: "approved",
      createdAt: "2026-06-03T09:30:00.000Z"
    },
    {
      id: "req-3",
      hospitalId: "2510901234",
      role: "doctor",
      name: "Dr. Helen Solomon",
      phone: "+251 911 778 899",
      email: "helen@tikuranbessa.edu.et",
      details: "Requesting Clinical access for Pediatrics Room.",
      status: "approved",
      createdAt: "2026-06-12T10:00:00.000Z"
    },
    {
      id: "req-4",
      hospitalId: "2510905678",
      role: "manager",
      name: "Makeda Wolde",
      phone: "+251 920 112 233",
      email: "makeda@stpaul.edu.et",
      details: "Requesting manager access to manage St. Paul's Patient Registration.",
      status: "pending",
      createdAt: "2026-07-03T16:00:00.000Z"
    }
  ],
  auditLogs: [
    {
      id: "log-1",
      actor: "Global Web Admin",
      action: "System Launch",
      details: "IB Tech E-Health Platform Initialized with Core Seeding",
      timestamp: "2026-06-01T00:00:00.000Z"
    },
    {
      id: "log-2",
      actor: "Hospital Admin (Tikur Anbessa)",
      action: "Platform Payment",
      details: "Paid 12,000 ETB via Telebirr for 1 year platform access license.",
      hospitalId: "2510901234",
      timestamp: "2026-06-01T09:05:00.000Z"
    },
    {
      id: "log-3",
      actor: "Hospital Manager (Tewodros)",
      action: "Patient Registration",
      details: "Registered Yared Tolosa Kebede with verified Fayda ID: FAYDA-9821-3012",
      hospitalId: "2510901234",
      timestamp: "2026-06-20T10:00:00.000Z"
    }
  ],
  chats: []
};

// 2. Load / Save Database Operations
export function getDB(): DBStructure {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2), "utf8");
      return initialData;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    console.error("Error reading database:", error);
    return initialData;
  }
}

export function saveDB(data: DBStructure): void {
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (error) {
    console.error("Error writing database:", error);
  }
}

// 3. Mutation Operations
export function logAction(actor: string, action: string, details: string, hospitalId?: string) {
  const db = getDB();
  const log: AuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    actor,
    action,
    details,
    hospitalId,
    timestamp: new Date().toISOString()
  };
  db.auditLogs.unshift(log);
  saveDB(db);
  return log;
}
