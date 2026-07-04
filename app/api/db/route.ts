import { NextRequest, NextResponse } from "next/server";
import { getDB, saveDB, logAction, DBStructure, Hospital, Room, Patient, HospitalPatientRelation, Payment, CaseRecord, ApprovalRequest } from "@/lib/db";

// Helper to generate unique 10-digit numeric ID
function generate10DigitId(prefix = "251"): string {
  const digits = Math.floor(1000000 + Math.random() * 9000000).toString();
  return `${prefix}${digits}`;
}

export async function GET(req: NextRequest) {
  try {
    const db = getDB();
    return NextResponse.json({ success: true, db });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, payload } = body;
    const db = getDB();

    if (!action) {
      return NextResponse.json({ success: false, error: "Action is required" }, { status: 400 });
    }

    switch (action) {
      case "onboard_hospital": {
        const { name, logo, description, contactEmail, contactPhone, telebirrPhone, paidYears } = payload;
        if (!name || !contactEmail || !telebirrPhone) {
          return NextResponse.json({ success: false, error: "Hospital name, email, and Telebirr phone are required" }, { status: 400 });
        }

        const hospitalId = generate10DigitId("251");
        const newHospital: Hospital = {
          id: hospitalId,
          name,
          logo: logo || "🏥",
          description: description || "Ethiopian healthcare provider onboarded on IB Tech.",
          contactEmail,
          contactPhone: contactPhone || "",
          telebirrPhone,
          status: "pending_payment", // Starts pending platform fee payment
          paidYears: 0,
          paidUntil: new Date().toISOString().split("T")[0],
          roomLimit: 5, // Starter tier room limit
          registrationFee: 200, // Default patient registration fee
        };

        db.hospitals.push(newHospital);
        saveDB(db);

        logAction(
          "Hospital Admin (" + name + ")",
          "Hospital Onboarding Started",
          `Hospital profile initiated. Pending annual platform access fee. Generated Hospital ID: ${hospitalId}`,
          hospitalId
        );

        return NextResponse.json({ success: true, hospital: newHospital });
      }

      case "pay_hospital_fee": {
        const { hospitalId, years, telebirrPhone } = payload;
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }

        const costPerYear = 12000;
        const totalCost = costPerYear * years;
        const txRef = `TX-TELEBIRR-${Math.floor(1000000 + Math.random() * 9000000)}`;

        // Update hospital status
        hospital.status = "active";
        hospital.paidYears += Number(years);
        hospital.roomLimit = hospital.paidYears * 5; // e.g., 5 rooms per paid year limit
        
        const existingPaidUntil = new Date(hospital.paidUntil).getTime() > Date.now() 
          ? new Date(hospital.paidUntil) 
          : new Date();
        existingPaidUntil.setFullYear(existingPaidUntil.getFullYear() + Number(years));
        hospital.paidUntil = existingPaidUntil.toISOString().split("T")[0];

        // Record payment log
        const payment: Payment = {
          id: `pay-${Date.now()}`,
          hospitalId,
          type: "platform_fee",
          amount: totalCost,
          status: "paid",
          telebirrPhone,
          txRef,
          description: `Paid ${years} year(s) platform access fee at ${costPerYear} ETB/year.`,
          createdAt: new Date().toISOString(),
        };

        db.payments.unshift(payment);
        saveDB(db);

        logAction(
          "Hospital Admin (" + hospital.name + ")",
          "Platform Fee Paid",
          `Successfully paid ${totalCost} ETB for ${years} year(s) access. Active until ${hospital.paidUntil}. TxRef: ${txRef}`,
          hospitalId
        );

        return NextResponse.json({ success: true, hospital, payment });
      }

      case "submit_approval_request": {
        const { hospitalId, role, name, phone, email, details } = payload;
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }

        // Check if hospital room limit reached (for doctor roles)
        if (role === "doctor") {
          const approvedDoctorRoomsCount = db.approvals.filter(
            (r) => r.hospitalId === hospitalId && r.role === "doctor" && r.status === "approved"
          ).length;
          if (approvedDoctorRoomsCount >= hospital.roomLimit) {
            return NextResponse.json({
              success: false,
              error: `Room limit reached. This hospital is subscribed to a plan allowing max ${hospital.roomLimit} active doctor rooms. Upgrade your platform access tier.`
            }, { status: 400 });
          }
        }

        const newRequest: ApprovalRequest = {
          id: `req-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          hospitalId,
          role,
          name,
          phone,
          email,
          details: details || `Requesting access to ${hospital.name} as ${role}`,
          status: "pending",
          createdAt: new Date().toISOString(),
        };

        db.approvals.push(newRequest);
        saveDB(db);

        logAction(
          `${role === "doctor" ? "Doctor" : "Manager"} Applicant`,
          "Access Request Submitted",
          `Submitted access request for ${name} (${email}) as ${role}`,
          hospitalId
        );

        return NextResponse.json({ success: true, request: newRequest });
      }

      case "approve_request": {
        const { requestId, hospitalId, approve } = payload;
        const request = db.approvals.find((r) => r.id === requestId);
        if (!request) {
          return NextResponse.json({ success: false, error: "Approval request not found" }, { status: 404 });
        }

        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }

        if (approve) {
          // Double check room limit if approving a doctor
          if (request.role === "doctor") {
            const approvedDoctorRoomsCount = db.approvals.filter(
              (r) => r.hospitalId === hospitalId && r.role === "doctor" && r.status === "approved"
            ).length;
            if (approvedDoctorRoomsCount >= hospital.roomLimit) {
              return NextResponse.json({
                success: false,
                error: `Cannot approve. Room limit of ${hospital.roomLimit} active doctor rooms has been reached. Please contact Web Admin to upgrade plan.`
              }, { status: 400 });
            }

            // Create Doctor's Room entity automatically
            const roomId = `room-${Date.now()}`;
            const newRoom: Room = {
              id: roomId,
              hospitalId,
              name: `${request.name}'s Consultant Room`,
              specialty: request.details || "General Clinical Medicine",
              isActive: true,
            };
            db.rooms.push(newRoom);
          }

          request.status = "approved";
          logAction(
            "Hospital Admin (" + hospital.name + ")",
            "Staff Request Approved",
            `Approved ${request.name} as active ${request.role}`,
            hospitalId
          );
        } else {
          request.status = "rejected";
          logAction(
            "Hospital Admin (" + hospital.name + ")",
            "Staff Request Rejected",
            `Rejected access for ${request.name} as ${request.role}`,
            hospitalId
          );
        }

        saveDB(db);
        return NextResponse.json({ success: true, request });
      }

      case "register_patient": {
        const { hospitalId, name, photo, dob, gender, location, phone, hasFayda, fan, patientId } = payload;
        if (!name || !phone) {
          return NextResponse.json({ success: false, error: "Patient name and contact phone are required" }, { status: 400 });
        }

        let patient: Patient | undefined;
        let generatedId = patientId || "";

        if (hasFayda) {
          if (!fan) {
            return NextResponse.json({ success: false, error: "Fayda FAN number is required for national ID registration" }, { status: 400 });
          }
          // Check if patient already exists in master directory
          patient = db.patients.find((p) => p.fan === fan || p.id === fan);
          if (!patient) {
            // Register patient globally
            generatedId = fan;
            patient = {
              id: fan,
              name,
              photo: photo || "👤",
              dob: dob || "1990-01-01",
              gender: gender || "Male",
              location: location || "Ethiopia",
              phone,
              hasFayda: true,
              fan,
            };
            db.patients.push(patient);
          }
        } else {
          // Manual Registration without Fayda
          // Check if existing ID is provided, otherwise generate a unique 10-digit ID
          if (generatedId) {
            patient = db.patients.find((p) => p.id === generatedId);
          }
          if (!patient) {
            generatedId = generate10DigitId("77");
            patient = {
              id: generatedId,
              name,
              photo: photo || "👤",
              dob: dob || "1990-01-01",
              gender: gender || "Male",
              location: location || "Ethiopia",
              phone,
              hasFayda: false,
            };
            db.patients.push(patient);
          }
        }

        // Check if already registered in this specific hospital
        let relation = db.relations.find(
          (r) => r.hospitalId === hospitalId && r.patientId === patient!.id
        );

        if (relation) {
          if (relation.status === "active") {
            return NextResponse.json({
              success: false,
              error: `Patient is already registered and ACTIVE at this hospital. No repeated registration allowed.`
            }, { status: 400 });
          }
          return NextResponse.json({
            success: true,
            patient,
            relation,
            message: "Patient registration is pending payment."
          });
        }

        // Create new relation (Starts pending until registration fee paid)
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        const regFee = hospital ? hospital.registrationFee : 200;

        const relationId = `rel-${Date.now()}`;
        relation = {
          id: relationId,
          hospitalId,
          patientId: patient.id,
          hospitalSpecificId: hasFayda ? patient.id : generatedId,
          status: regFee > 0 ? "pending" : "active", // active directly if fee is 0
          createdAt: new Date().toISOString(),
        };
        db.relations.push(relation);

        // Generate pending Telebirr invoice if fee > 0
        if (regFee > 0) {
          const payment: Payment = {
            id: `pay-reg-${Date.now()}`,
            hospitalId,
            patientId: patient.id,
            type: "patient_registration",
            amount: regFee,
            status: "pending",
            telebirrPhone: phone,
            txRef: "TX-TELEBIRR-PENDING",
            description: `Patient registration fee for ${name} at ${hospital?.name || "Hospital"}`,
            createdAt: new Date().toISOString(),
            referenceId: relationId,
          };
          db.payments.unshift(payment);
        }

        saveDB(db);

        logAction(
          "Hospital Manager",
          "Patient Registered",
          `Registered ${name} (${hasFayda ? "Fayda ID" : "Manual 10-digit ID"}). Status: ${regFee > 0 ? "Pending Payment" : "Active"}`,
          hospitalId
        );

        return NextResponse.json({ success: true, patient, relation });
      }

      case "pay_patient_registration": {
        const { relationId, telebirrPhone } = payload;
        const relation = db.relations.find((r) => r.id === relationId);
        if (!relation) {
          return NextResponse.json({ success: false, error: "Patient registration relation not found" }, { status: 404 });
        }

        const patient = db.patients.find((p) => p.id === relation.patientId);
        const hospital = db.hospitals.find((h) => h.id === relation.hospitalId);

        if (relation.status === "active") {
          return NextResponse.json({ success: false, error: "Registration is already active" }, { status: 400 });
        }

        // Find the pending payment invoice
        const payment = db.payments.find(
          (p) => p.referenceId === relationId && p.type === "patient_registration" && p.status === "pending"
        );

        const txRef = `TX-TELEBIRR-${Math.floor(1000000 + Math.random() * 9000000)}`;

        if (payment) {
          payment.status = "paid";
          payment.txRef = txRef;
          payment.telebirrPhone = telebirrPhone || payment.telebirrPhone;
        }

        relation.status = "active";
        saveDB(db);

        logAction(
          "Patient (" + (patient?.name || "Unknown") + ")",
          "Registration Fee Paid",
          `Paid registration fee to ${hospital?.name}. Verified via Telebirr. TxRef: ${txRef}`,
          relation.hospitalId
        );

        return NextResponse.json({ success: true, relation, payment });
      }

      case "create_room": {
        const { hospitalId, name, specialty } = payload;
        const hospital = db.hospitals.find((h) => h.id === hospitalId);
        if (!hospital) {
          return NextResponse.json({ success: false, error: "Hospital not found" }, { status: 404 });
        }

        // Validate active rooms against plan limits
        const existingRoomsCount = db.rooms.filter((r) => r.hospitalId === hospitalId && r.isActive).length;
        if (existingRoomsCount >= hospital.roomLimit) {
          return NextResponse.json({
            success: false,
            error: `Plan limit reached. Your hospital is configured to allow a maximum of ${hospital.roomLimit} active clinical rooms. Upgrade your platform access plan with Web Admin.`
          }, { status: 400 });
        }

        const newRoom: Room = {
          id: `room-${Date.now()}`,
          hospitalId,
          name,
          specialty: specialty || "General Medicine",
          isActive: true,
        };

        db.rooms.push(newRoom);
        saveDB(db);

        logAction(
          "Hospital Admin",
          "Clinical Room Created",
          `Created clinical room: ${name} (Specialty: ${specialty})`,
          hospitalId
        );

        return NextResponse.json({ success: true, room: newRoom });
      }

      case "create_case": {
        const { patientId, hospitalId, roomId, nurseNotes, doctorName, diagnosis, treatmentNotes, treatmentFee, checkupDate } = payload;
        if (!patientId || !hospitalId || !roomId || !doctorName) {
          return NextResponse.json({ success: false, error: "Patient ID, Room ID, and Doctor Name are required" }, { status: 400 });
        }

        const caseId = `case-${Date.now()}`;
        const newCase: CaseRecord = {
          id: caseId,
          patientId,
          hospitalId,
          roomId,
          nurseNotes: nurseNotes || "",
          diagnosis: diagnosis || "",
          treatmentNotes: treatmentNotes || "",
          treatmentFee: Number(treatmentFee || 0),
          feeStatus: Number(treatmentFee) > 0 ? "pending" : "none",
          status: "active",
          doctorName,
          checkupDate: checkupDate || undefined,
          createdAt: new Date().toISOString(),
        };

        db.cases.unshift(newCase);

        // If there's a treatment fee, generate a pending invoice
        if (Number(treatmentFee) > 0) {
          const patient = db.patients.find((p) => p.id === patientId);
          const payment: Payment = {
            id: `pay-treatment-${Date.now()}`,
            hospitalId,
            patientId,
            type: "treatment_fee",
            amount: Number(treatmentFee),
            status: "pending",
            telebirrPhone: patient?.phone || "",
            txRef: "TX-TELEBIRR-PENDING",
            description: `Treatment & medical fee for case diagnosis in room.`,
            createdAt: new Date().toISOString(),
            referenceId: caseId,
          };
          db.payments.unshift(payment);
        }

        saveDB(db);

        logAction(
          `Doctor (${doctorName})`,
          "Clinical Case Registered",
          `Opened patient case record. Diagnosis: ${diagnosis || "Under evaluation"}. Treatment Fee: ${treatmentFee} ETB`,
          hospitalId
        );

        return NextResponse.json({ success: true, case: newCase });
      }

      case "pay_treatment_fee": {
        const { caseId, telebirrPhone } = payload;
        const caseRecord = db.cases.find((c) => c.id === caseId);
        if (!caseRecord) {
          return NextResponse.json({ success: false, error: "Case record not found" }, { status: 404 });
        }

        const patient = db.patients.find((p) => p.id === caseRecord.patientId);
        const payment = db.payments.find(
          (p) => p.referenceId === caseId && p.type === "treatment_fee" && p.status === "pending"
        );

        const txRef = `TX-TELEBIRR-${Math.floor(1000000 + Math.random() * 9000000)}`;

        if (payment) {
          payment.status = "paid";
          payment.txRef = txRef;
          payment.telebirrPhone = telebirrPhone || payment.telebirrPhone;
        }

        caseRecord.feeStatus = "paid";
        saveDB(db);

        logAction(
          "Patient (" + (patient?.name || "Unknown") + ")",
          "Treatment Fee Paid",
          `Successfully paid treatment fee of ${caseRecord.treatmentFee} ETB via Telebirr. TxRef: ${txRef}`,
          caseRecord.hospitalId
        );

        return NextResponse.json({ success: true, case: caseRecord, payment });
      }

      case "complete_case": {
        const { caseId, doctorName } = payload;
        const caseRecord = db.cases.find((c) => c.id === caseId);
        if (!caseRecord) {
          return NextResponse.json({ success: false, error: "Case record not found" }, { status: 404 });
        }

        caseRecord.status = "completed";
        saveDB(db);

        logAction(
          `Doctor (${doctorName || caseRecord.doctorName})`,
          "Case Completed",
          `Clinical case resolved and marked completed for patient.`,
          caseRecord.hospitalId
        );

        return NextResponse.json({ success: true, case: caseRecord });
      }

      case "add_audit_log": {
        const { actor, action: logActionStr, details, hospitalId } = payload;
        const log = logAction(actor, logActionStr, details, hospitalId);
        return NextResponse.json({ success: true, log });
      }

      default:
        return NextResponse.json({ success: false, error: `Action '${action}' is not supported.` }, { status: 400 });
    }
  } catch (error: any) {
    console.error("API error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
