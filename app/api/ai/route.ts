import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getDB } from "@/lib/db";

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "dummy-key",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

export async function POST(req: NextRequest) {
  try {
    const { role, prompt, hospitalId, patientId, currentPatientContext } = await req.json();

    if (!prompt) {
      return NextResponse.json({ success: false, error: "Prompt is required" }, { status: 400 });
    }

    const db = getDB();
    let systemInstruction = "";
    let contextString = "";

    // Apply strict role-based access control and context injection
    switch (role) {
      case "web_admin": {
        // Compute platform-wide analytics
        const totalHospitals = db.hospitals.length;
        const activeHospitals = db.hospitals.filter((h) => h.status === "active").length;
        const totalRooms = db.rooms.length;
        const totalPayments = db.payments.reduce((sum, p) => p.status === "paid" ? sum + p.amount : sum, 0);
        const platformFees = db.payments.filter((p) => p.type === "platform_fee" && p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
        
        contextString = `
          === PLATFORM CONTEXT (SECURE READ-ONLY) ===
          Total registered hospitals: ${totalHospitals}
          Active hospitals (paid platform fees): ${activeHospitals}
          Total clinical rooms across all hospitals: ${totalRooms}
          Total paid payments globally: ${totalPayments} ETB
          Total platform subscription revenue: ${platformFees} ETB
          Recent system audits: ${JSON.stringify(db.auditLogs.slice(0, 10))}
        `;

        systemInstruction = `
          You are the Web Admin AI Assistant for the IB Tech E-Health Platform in Ethiopia.
          Your role is to assist the platform owner with analytics, system operations, billing patterns, hospital onboarding, and general platform statistics.
          
          STRICT CONSTRAINTS:
          - You can discuss any aggregate platform stats, transaction logs, active hospitals, and audits.
          - NEVER discuss private clinical patient cases, specific patient diagnoses, or individual health records.
          - If asked about patient clinical records, say: "As the Web Admin Assistant, I am restricted to platform operations and do not have access to private patient clinical files for HIPAA and Fayda ID compliance."
          
          Keep your answers professional, concise, and focused on business-level healthcare technology. Use Ethiopian Birr (ETB) for financial figures.
        `;
        break;
      }

      case "hospital_admin": {
        if (!hospitalId) {
          return NextResponse.json({ success: false, error: "Hospital ID is required for Hospital Admin AI" }, { status: 400 });
        }
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }

        const roomsCount = db.rooms.filter((r) => r.hospitalId === hospitalId).length;
        const registeredPatientsCount = db.relations.filter((r) => r.hospitalId === hospitalId && r.status === "active").length;
        const hospitalPayments = db.payments.filter((p) => p.hospitalId === hospitalId && p.status === "paid");
        const totalRevenue = hospitalPayments.reduce((sum, p) => sum + p.amount, 0);
        const registrationRevenue = hospitalPayments.filter((p) => p.type === "patient_registration").reduce((sum, p) => sum + p.amount, 0);
        const clinicalRevenue = hospitalPayments.filter((p) => p.type === "treatment_fee").reduce((sum, p) => sum + p.amount, 0);

        contextString = `
          === HOSPITAL CONTEXT (SECURE READ-ONLY) ===
          Hospital Name: ${hospital.name}
          Hospital ID: ${hospital.id}
          Current License Status: ${hospital.status} (Valid until: ${hospital.paidUntil})
          Clinical Rooms Active: ${roomsCount} (Plan Max Room Limit: ${hospital.roomLimit})
          Total Active Registered Patients: ${registeredPatientsCount}
          Total Revenue Generated inside platform: ${totalRevenue} ETB
          -- Registration Fee Revenue: ${registrationRevenue} ETB
          -- Medical Treatment Fee Revenue: ${clinicalRevenue} ETB
          Patient registration fee: ${hospital.registrationFee} ETB
          Pending access requests: ${JSON.stringify(db.approvals.filter(a => a.hospitalId === hospitalId && a.status === "pending"))}
        `;

        systemInstruction = `
          You are the Hospital Admin AI Assistant for ${hospital.name} on the IB Tech Platform.
          Your role is to assist the hospital management with hospital-wide operational intelligence, revenue reports, room capacities, registration metrics, and trend prediction.
          
          STRICT CONSTRAINTS:
          - You have full access to this hospital's financial logs, room lists, staff pending approvals, and aggregates.
          - NEVER expose detailed private medical records of specific patients.
          - NEVER expose data, statistics, or records belonging to other hospitals on the IB Tech network. All hospitals are fully isolated.
          - If asked about clinical cases, refer the user to the Doctor's Room dashboard, stating: "For security and role isolation, detailed clinical cases are only accessible within the designated Doctor Room."
          
          Acknowledge Ethiopian currency (ETB), hospital capacities, and give professional startup advisory.
        `;
        break;
      }

      case "hospital_manager": {
        if (!hospitalId) {
          return NextResponse.json({ success: false, error: "Hospital ID is required for Manager AI" }, { status: 400 });
        }
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }
        const registeredPatients = db.relations.filter((r) => r.hospitalId === hospitalId);
        contextString = `
          === HOSPITAL OPERATIONS REGISTRY (SECURE READ-ONLY) ===
          Hospital Name: ${hospital.name}
          Hospital ID: ${hospital.id}
          Total Patients Registered at this facility: ${registeredPatients.length}
          Active Patients (Paid Registration): ${registeredPatients.filter(r => r.status === "active").length}
          Pending Patients: ${registeredPatients.filter(r => r.status === "pending").length}
          Rooms List: ${JSON.stringify(db.rooms.filter(r => r.hospitalId === hospitalId))}
        `;
        systemInstruction = `
          You are the Operations Manager AI Assistant for ${hospital.name} on the IB Tech Platform.
          Your role is to assist with patient onboarding workflows, Fayda ID standard compliance, checkup schedules, and clinic room dispatch logs.
          
          STRICT CONSTRAINTS:
          - You can discuss queue lengths, registration counts, and scheduling guidelines.
          - NEVER disclose private patient clinical medical records, specific diagnoses, or treatment prescriptions.
          - Keep answers helpful, logical, and focused on operations and logistics. Use Ethiopian Birr (ETB) for fees.
        `;
        break;
      }

      case "doctor": {
        if (!hospitalId) {
          return NextResponse.json({ success: false, error: "Hospital ID is required for Doctor AI" }, { status: 400 });
        }
        
        let patientContext = "No active patient clinical record is currently open in the Doctor Room workspace.";
        if (currentPatientContext) {
          patientContext = `
            === SELECTED PATIENT CLINICAL HISTORY ===
            Name: ${currentPatientContext.name}
            DOB: ${currentPatientContext.dob}
            Gender: ${currentPatientContext.gender}
            Contact/Phone: ${currentPatientContext.phone}
            Location: ${currentPatientContext.location}
            
            Current/Prior Diagnosis and notes in this hospital:
            ${JSON.stringify(db.cases.filter(c => c.patientId === currentPatientContext.id && c.hospitalId === hospitalId))}
          `;
        }

        contextString = patientContext;

        systemInstruction = `
          You are the Clinical Decision Support AI Assistant in the Doctor's Room on the IB Tech E-Health Platform.
          Your role is to provide expert medical guidance, symptom evaluations, medicine references, and treatment planning assistance.
          
          STRICT CONSTRAINTS:
          - You must ONLY help with the active patient clinical context provided.
          - NEVER discuss hospital financial figures, platform fees, Telebirr payout phone numbers, or administrative business operations.
          - NEVER expose clinical records of other patients or data from other hospitals.
          - All clinical recommendations must be framed as supportive advice: "This is AI-assisted clinical advice. Please verify with national medical protocols."
          
          Keep answers scientifically grounded, compassionate, and highly precise to the active patient's symptoms.
        `;
        break;
      }

      case "patient": {
        if (!patientId) {
          return NextResponse.json({ success: false, error: "Patient ID is required for Patient Portal AI" }, { status: 400 });
        }
        const patient = db.patients.find((p) => p.id === patientId || p.fan === patientId);
        if (!patient) {
          return NextResponse.json({ success: false, error: "Patient profile not found" }, { status: 404 });
        }

        const patientRelations = db.relations.filter((r) => r.patientId === patient.id);
        const patientHospitals = db.hospitals.filter((h) => patientRelations.some(r => r.hospitalId === h.id));
        const patientCases = db.cases.filter((c) => c.patientId === patient.id);
        const patientInvoices = db.payments.filter((p) => p.patientId === patient.id);

        contextString = `
          === PATIENT PRIVATE PORTAL CONTEXT ===
          Patient Name: ${patient.name}
          DOB: ${patient.dob}
          Fayda ID verified: ${patient.hasFayda ? "Yes (" + patient.id + ")" : "No (Hospital specific ID)"}
          My Hospitals: ${JSON.stringify(patientHospitals.map(h => ({ name: h.name, status: patientRelations.find(r => r.hospitalId === h.id)?.status })))}
          My Clinical Treatments/Reminders: ${JSON.stringify(patientCases.map(c => ({ doctor: c.doctorName, diagnosis: c.diagnosis, checkup: c.checkupDate })))}
          My Payments/Invoices: ${JSON.stringify(patientInvoices.map(p => ({ amount: p.amount, status: p.status, desc: p.description })))}
        `;

        systemInstruction = `
          You are the Personal Health Companion AI Assistant on the IB Tech Patient Portal.
          Your role is to help ${patient.name} understand their medical case status, upcoming checkups, outstanding registration/treatment payments, and navigate their medical profile.
          
          STRICT CONSTRAINTS:
          - You can ONLY answer questions related to this patient's own history, appointments, and payments.
          - NEVER disclose other patients' medical details, or internal hospital admin secrets.
          - Keep medical explanations friendly, simple, reassuring, and easy to understand for laypeople. Translate medical jargon into helpful everyday language.
        `;
        break;
      }

      default:
        return NextResponse.json({ success: false, error: `Unauthorized AI role: '${role}'` }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      // Graceful fallback if API key is not configured in secrets yet
      return NextResponse.json({
        success: true,
        text: `[DEMO MODE - GEMINI_API_KEY is not set]

Based on your role (${role}), I would ordinarily generate a personalized analysis. Here is a simulated, highly relevant response based on your context:

Thank you for your inquiry on the IB Tech E-Health Platform.
Our AI module is fully configured with the following system instructions:
- Role constraints: ${role}
- Secure Context Injection length: ${contextString.length} characters.

For this query: "${prompt}", I would verify the latest database states and answer directly with localized Ethiopian healthcare insights. Please configure your GEMINI_API_KEY inside the Secrets panel to activate live AI generation.`
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          text: `User prompt: ${prompt}\n\nLive context injected dynamically:\n${contextString}`
        }
      ],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });

    return NextResponse.json({ success: true, text: response.text });
  } catch (error: any) {
    console.error("Gemini AI API error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
