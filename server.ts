import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini client:", err);
  }
} else {
  console.warn("GEMINI_API_KEY is not configured or uses placeholder. Personalized letter drafting will fallback to highly polished standard templates.");
}

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to persist student data
const DATA_FILE = path.join(process.cwd(), "students_data.json");
const COMM_LOG_FILE = path.join(process.cwd(), "communications_log.json");

// Structure interfaces
interface Course {
  code: string;
  title: string;
  units: number;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
}

interface Student {
  id: string;
  name: string;
  regNumber: string;
  major: string;
  level: '100L' | '200L' | '300L' | '400L' | '500L';
  email: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  courses: Course[];
  status: 'Draft' | 'Pending Verification' | 'Senate Verified' | 'Dispatched';
  senateComments?: string;
  senateVerifiedAt?: string;
  senateVerifiedBy?: string;
  dispatchedAt?: string;
  dispatchedLetter?: string;
}

interface CommLog {
  id: string;
  studentId: string;
  studentName: string;
  regNumber: string;
  recipientName: string;
  recipientEmail: string;
  subject: string;
  content: string;
  timestamp: string;
  status: 'Sent' | 'Failed';
  type: 'Email';
}

// Helper code to map score to letter grade
function calculateGrade(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 70) return 'A';
  if (score >= 60) return 'B';
  if (score >= 50) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

// Initial/Seed Students
const initialStudents: Student[] = [
  {
    id: "stu-1",
    name: "Emeka Chibuike Balogun",
    regNumber: "MTU/CSC/23/1024",
    major: "CSC",
    level: "300L",
    email: "ecbalogun@student.mtu.edu.ng",
    parentName: "Chief Dr. James Balogun",
    parentEmail: "james.balogun.ch@gmail.com",
    parentPhone: "+234 803 123 4567",
    status: "Pending Verification",
    courses: [
      { code: "CSC 301", title: "Structured Programming", units: 3, score: 82, grade: "A" },
      { code: "CSC 311", title: "Algorithms & Complexity Analysis", units: 3, score: 78, grade: "A" },
      { code: "CSC 315", title: "Operating Systems Principles", units: 3, score: 65, grade: "B" },
      { code: "CSC 321", title: "Database Systems & Design", units: 4, score: 71, grade: "A" },
      { code: "MTH 301", title: "Mathematical Methods I", units: 3, score: 55, grade: "C" }
    ]
  },
  {
    id: "stu-2",
    name: "Amina Yusuf Gombe",
    regNumber: "MTU/SWE/23/3409",
    major: "SWE",
    level: "300L",
    email: "aygombe@student.mtu.edu.ng",
    parentName: "Alhaji Yusuf Gombe",
    parentEmail: "yusuf.gombe.k@yahoo.com",
    parentPhone: "+234 802 888 7766",
    status: "Pending Verification",
    courses: [
      { code: "SWE 301", title: "Software Architecture & Design", units: 3, score: 91, grade: "A" },
      { code: "SWE 303", title: "Software Construction & Quality", units: 3, score: 85, grade: "A" },
      { code: "SWE 305", title: "UI/UX Engineering Principles", units: 2, score: 88, grade: "A" },
      { code: "CSC 321", title: "Database Systems & Design", units: 4, score: 74, grade: "A" },
      { code: "GST 311", title: "Entrepreneurship Studies", units: 2, score: 70, grade: "A" }
    ]
  },
  {
    id: "stu-3",
    name: "Olawale Johnson Alao",
    regNumber: "MTU/BCH/23/1085",
    major: "BCH",
    level: "300L",
    email: "ojalao@student.mtu.edu.ng",
    parentName: "Mr. Ebenezer Olusegun Alao",
    parentEmail: "ebenezer.alao.o@gmail.com",
    parentPhone: "+234 815 444 3322",
    status: "Pending Verification",
    courses: [
      { code: "BCH 301", title: "General Biochemistry I", units: 3, score: 48, grade: "D" },
      { code: "BCH 303", title: "Enzymology", units: 3, score: 42, grade: "F" },
      { code: "BCH 305", title: "Metabolism of Nucleic Acids", units: 3, score: 50, grade: "C" },
      { code: "CHM 311", title: "Organic Chemistry III", units: 3, score: 40, grade: "F" }
    ],
    senateComments: "Academic review recommended. Student has failed major organic chemical methods and enzymology modules."
  },
  {
    id: "stu-4",
    name: "Chioma Stephanie Nwachukwu",
    regNumber: "MTU/MCB/22/4112",
    major: "MCB",
    level: "400L",
    email: "csnwachukwu@student.mtu.edu.ng",
    parentName: "Mrs. Beatrice Nwachukwu",
    parentEmail: "beatrice.nwachukwu.s@hotmail.com",
    parentPhone: "+234 703 555 9900",
    status: "Draft",
    courses: [
      { code: "MCB 301", title: "Bacteriology", units: 3, score: 78, grade: "A" },
      { code: "MCB 303", title: "Mycology", units: 3, score: 61, grade: "B" },
      { code: "MCB 305", title: "Microbial Genetics", units: 3, score: 72, grade: "A" },
      { code: "MCB 307", title: "Immunology & Immunochemistry", units: 3, score: 68, grade: "B" }
    ]
  },
  {
    id: "stu-5",
    name: "Tunde Harrison Cole",
    regNumber: "MTU/ECN/24/0911",
    major: "ECN",
    level: "200L",
    email: "thcole@student.mtu.edu.ng",
    parentName: "Pastor Joseph Cole",
    parentEmail: "pastor.jcole.ministries@gmail.com",
    parentPhone: "+234 812 300 4001",
    status: "Senate Verified",
    courses: [
      { code: "ECN 301", title: "Intermediate Microeconomics I", units: 3, score: 76, grade: "A" },
      { code: "ECN 303", title: "Intermediate Macroeconomics I", units: 3, score: 62, grade: "B" },
      { code: "ECN 315", title: "Mathematical Economics", units: 3, score: 69, grade: "B" }
    ],
    senateComments: "Results officially signed and verified by Senate Committee. Student shows excellent mathematical models logic.",
    senateVerifiedAt: "2026-06-15T14:30:22Z",
    senateVerifiedBy: "Senate Registrar Office (Registry Unit)"
  }
];

// Load students from file or use seed
function loadStudents(): Student[] {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error loading students data:", err);
  }
  // Write seed data
  saveStudents(initialStudents);
  return initialStudents;
}

function saveStudents(data: Student[]) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving students data:", err);
  }
}

// Load communications log from file or empty array
function loadCommLog(): CommLog[] {
  try {
    if (fs.existsSync(COMM_LOG_FILE)) {
      const raw = fs.readFileSync(COMM_LOG_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Error loading communications log:", err);
  }
  return [];
}

function saveCommLog(data: CommLog[]) {
  try {
    fs.writeFileSync(COMM_LOG_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving communications log:", err);
  }
}

let students = loadStudents();
let commLog = loadCommLog();

// REST API Endpoints

// Get all students
app.get("/api/students", (req, res) => {
  res.json(students);
});

// Update a student (edit grades / details)
app.put("/api/students/:id", (req, res) => {
  const { id } = req.params;
  const currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  const updatedStudent = {
    ...currentStudents[index],
    ...req.body,
    // Keep consistent types and make sure score changes recalculate letter grades
    id: currentStudents[index].id // Can't change ID
  };

  // Recalculate course grades if course scores were edited
  if (updatedStudent.courses) {
    updatedStudent.courses = updatedStudent.courses.map((c: any) => ({
      ...c,
      grade: calculateGrade(c.score)
    }));
  }

  currentStudents[index] = updatedStudent;
  students = currentStudents;
  saveStudents(students);
  res.json(updatedStudent);
});

// Add a new student record
app.post("/api/students", (req, res) => {
  const currentStudents = loadStudents();
  const { name, regNumber, major, level, email, parentName, parentEmail, parentPhone, courses } = req.body;

  if (!name || !regNumber || !major || !level || !parentEmail || !parentName) {
    return res.status(400).json({ error: "Missing required student metadata" });
  }

  const cleanCourses = (courses || []).map((c: any) => ({
    code: c.code || "CSC XXX",
    title: c.title || "Selected Course",
    units: Number(c.units) || 3,
    score: Number(c.score) || 70,
    grade: calculateGrade(Number(c.score) || 70)
  }));

  const newStudent: Student = {
    id: `stu-${Date.now()}`,
    name,
    regNumber,
    major,
    level,
    email: email || `${name.toLowerCase().replace(/\s+/g, '')}@student.mtu.edu.ng`,
    parentName,
    parentEmail,
    parentPhone: parentPhone || "+234",
    status: "Draft",
    courses: cleanCourses
  };

  currentStudents.push(newStudent);
  students = currentStudents;
  saveStudents(students);
  res.status(201).json(newStudent);
});

// Delete student
app.delete("/api/students/:id", (req, res) => {
  const { id } = req.params;
  let currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }
  currentStudents.splice(index, 1);
  students = currentStudents;
  saveStudents(students);
  res.json({ success: true });
});

// Senate Verification Trigger
app.post("/api/students/:id/verify", (req, res) => {
  const { id } = req.params;
  const { comments, verifiedBy } = req.body;

  const currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  currentStudents[index].status = "Senate Verified";
  currentStudents[index].senateComments = comments || "Approved as presented to Senate Committee.";
  currentStudents[index].senateVerifiedAt = new Date().toISOString();
  currentStudents[index].senateVerifiedBy = verifiedBy || "Dean, School of Computing (on behalf of Senate)";

  students = currentStudents;
  saveStudents(students);
  res.json(currentStudents[index]);
});

// Senate Rejection / Revision Request
app.post("/api/students/:id/reject", (req, res) => {
  const { id } = req.params;
  const { feedback } = req.body;

  const currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  currentStudents[index].status = "Draft";
  currentStudents[index].senateComments = feedback || "Senate requested revision of practical units calculation.";
  delete currentStudents[index].senateVerifiedAt;
  delete currentStudents[index].senateVerifiedBy;

  students = currentStudents;
  saveStudents(students);
  res.json(currentStudents[index]);
});

// Submit results from Draft to Senate queue
app.post("/api/students/:id/submit-to-senate", (req, res) => {
  const { id } = req.params;
  const currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  currentStudents[index].status = "Pending Verification";
  students = currentStudents;
  saveStudents(currentStudents);
  res.json(currentStudents[index]);
});

// GET Communication log
app.get("/api/communications", (req, res) => {
  const currentLog = loadCommLog();
  res.json(currentLog);
});

// Clear Communication logs
app.post("/api/communications/clear", (req, res) => {
  commLog = [];
  saveCommLog([]);
  res.json({ success: true });
});

// Helper: fallback template letter generator
function generateFallbackLetter(student: Student): string {
  const gpa = calculateGPA(student.courses);
  const courseListHtml = student.courses.map(c => 
    `  • ${c.code} - ${c.title} (${c.units} Units): Score ${c.score}% (Grade ${c.grade})`
  ).join("\n");

  const performanceNotes = gpa >= 4.5 
    ? "an exceptional first-class caliber. We offer our heartiest congratulations. Your ward is currently performing at the pinnacle of their capabilities."
    : gpa >= 3.5 
    ? "a highly stable, commendable Second-Class Upper grade profile. We appreciate their dedication and highly support their efforts."
    : gpa >= 2.0
    ? "a Second-Class Lower standard of performance. While adequate, there exists spacious capacity for substantial improvement with focused study and active consultation."
    : "a probation warning standard. Immediate remedial academic therapy and regular mentoring sessions are requested to avert critical disruption.";

  return `MOUNTAIN TOP UNIVERSITY
ACADEMIC REGISTER & REGISTRY CHANCELLERY
------------------------------------------------------------
OFFICIAL TRANSCRIPT NOTIFICATION OF ACADEMIC STANDING

Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

To: ${student.parentName}
Parent/Guardian of ${student.name} (${student.regNumber})
Department of studying / Course: ${student.major}
Level: ${student.level}

Dear Sir/Ma,

We write to officially transmit the certified academic results of your ward, ${student.name}, for the recently concluded semester. These results have been subjected to double-blind grading, verified under the rigorous rules of the University Senate Academic Board, and officially signed and authorized by the Senate Committee on ${student.senateVerifiedAt ? new Date(student.senateVerifiedAt).toLocaleDateString('en-US') : new Date().toLocaleDateString()}.

COURSE PERFORMANCE REVIEW:
------------------------------------------------------------
${courseListHtml}

CUMULATIVE SEMESTER STANDING:
------------------------------------------------------------
• Credits Registered: ${student.courses.reduce((sum, c) => sum + c.units, 0)} Units
• Quality Points Grade Point Average (GPA): ${gpa.toFixed(2)} / 5.00
• Primary Standing Assessment: ${gpa >= 3.5 ? 'EXCELLENT / PASS' : gpa >= 2.0 ? 'SATISFACTORY' : 'ACADEMIC COUNSELING NEEDED'}

SENATE ADMINISTRATIVE COMMENTARY:
------------------------------------------------------------
"${student.senateComments || 'Signed, approved and passed by the academic senate pool.'}"

ACADEMIC PROGRESS ADVISORY:
Based on our pedagogical assessment algorithms, your ward exhibits ${performanceNotes}

To verify this report digitally, you can reference code MTU-REG-${student.id.toUpperCase()}-${student.regNumber.split('/').pop()}. Please direct any official correspondence or requests for clarification to registry@mtu.edu.ng.

We thank you for your continued partnership and investment in your ward's high-fliers academic journey.

Yours faithfully,

Dr. Mrs. Toyin Momodu
University Senate Registrar & Academic Board Coordinator
Mountain Top University, Nigeria.`;
}

// Function to calculate GPA
function calculateGPA(courses: Course[]): number {
  let totalGradePoints = 0;
  let totalUnits = 0;

  const pointsMap = { 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'F': 0 };

  courses.forEach(c => {
    totalGradePoints += pointsMap[c.grade] * c.units;
    totalUnits += c.units;
  });

  return totalUnits > 0 ? totalGradePoints / totalUnits : 0;
}

// Parent Result Email Dispatcher (powered by Gemini AI for customized parent-tailored letters!)
app.post("/api/students/:id/dispatch", async (req, res) => {
  const { id } = req.params;
  const currentStudents = loadStudents();
  const index = currentStudents.findIndex(s => s.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  const student = currentStudents[index];

  if (student.status !== "Senate Verified" && student.status !== "Dispatched") {
    return res.status(400).json({ error: "Results must be verified by the Senate before parent dispatch is authorized." });
  }

  const gpa = calculateGPA(student.courses);
  const coursesDetailString = student.courses.map(c => 
    `- Course: ${c.code} (${c.title}), Units: ${c.units}, Score: ${c.score}%, Grade: ${c.grade}`
  ).join("\n");

  let letterContent = "";
  let subject = `OFFICIAL UNIVERSITY ACADEMIC REPORT: Certified Semester Results for ${student.name}`;

  if (ai) {
    try {
      console.log(`Contacting Gemini (gemini-3.5-flash) to draft highly customized advisory letter for ${student.name}...`);
      const prompt = `You are the University Senate Registry and Head of the Academic Advisory Committee at Mountain Top University, Nigeria (located at Makogi Oba).
Write an exceptionally polished, highly official, authentic academic report and letter to a student's parent communicating their semester results.
The tone must be respectful, formal, supportive, yet rigorous, reflecting academic dignity. Do not use generic corporate language; use high-level Nigerian/Commonwealth collegiate academic styling (such as addressing parents with respect, emphasizing character and learning, and quoting the school motto "In God We Trust" or "Virtus et Doctrina").

STUDENT METADATA:
- Student Name: ${student.name}
- Registration Number: ${student.regNumber}
- Major/Course of Study: ${student.major}
- Current Level: ${student.level}
- Parent Name: ${student.parentName}
- Parent Email: ${student.parentEmail}
- Senate Comments: "${student.senateComments || 'Signed, approved and passed by the university Senate without secondary conditions.'}"
- Senate Committee Verification Signature: "${student.senateVerifiedBy}" verified at ${student.senateVerifiedAt}

ACADEMIC COURSES AND GRADES REPORTED:
${coursesDetailString}

Calculated Semester Grade Point Average (GPA): ${gpa.toFixed(2)} out of 5.00 Maximum scale.

CORE REQUIREMENTS:
- Address the parent politely, using their name (${student.parentName}).
- Explicitly state that these academic results are OFFICIAL and have been formally scrutinized and APPROVED by the University Senate Academic Board before dispatch is authorized.
- Provide a personalized developmental assessment of their performance:
  - If GPA is >=4.5 (First class tier), celebrate highly and encourage keeping up the high flying tempo.
  - If GPA is between 3.5 and 4.49 (Second Class Upper), commend their dedication, identifying their strongest courses and recommending efforts to enter the absolute top tier.
  - If GPA is between 2.0 and 3.49 (Lower tier), give constructive, supportive suggestions on work-study methods, class attendance, and tutorial practices.
  - If GPA is below 2.0 (Probation/Severe tier), address it with absolute academic seriousness and care. Ask the parent to partner with the registry and department advisor to help guide the student, outlining a constructive remedial track, and requesting a physical or virtual conference with the Head of Department.
- Detail the exact courses, unit weight, score percentages, and grades in a neatly spaced plain-text or Markdown table format.
- Conclude with a strong, warm, official signed block from the Academics Board Council and Registry registrar office (signed by Toyin Momodu, Registrar).
- DO NOT invent unasked variables. Remain fully within context.
- Limit output to around 350-500 words of deeply professional, comforting yet rigorous correspondence. Let's make it look like a highly credible letter.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are the Registrar and Academic Communications Specialist for the Mountain Top University Senate. Write detailed, authentic, highly professional academic result notification emails with high-level academic advisory recommendations.",
          temperature: 0.2,
        },
      });

      if (response && response.text) {
        letterContent = response.text;
        console.log("Successfully generated personalized letter using Gemini AI.");
      } else {
        throw new Error("Empty response text from Gemini");
      }
    } catch (err) {
      console.error("Gemini API fail, falling back to clean high-quality structured template:", err);
      letterContent = generateFallbackLetter(student);
    }
  } else {
    // Generate standard pre-matted formal letter
    letterContent = generateFallbackLetter(student);
  }

  // Record mock dispatch in communications registry
  const currentCommLog = loadCommLog();
  const newLog: CommLog = {
    id: `log-${Date.now()}`,
    studentId: student.id,
    studentName: student.name,
    regNumber: student.regNumber,
    recipientName: student.parentName,
    recipientEmail: student.parentEmail,
    subject: subject,
    content: letterContent,
    timestamp: new Date().toISOString(),
    status: 'Sent',
    type: 'Email'
  };

  currentCommLog.unshift(newLog); // Put newest first
  saveCommLog(currentCommLog);

  // Update student dispatch status
  currentStudents[index].status = "Dispatched";
  currentStudents[index].dispatchedAt = new Date().toISOString();
  currentStudents[index].dispatchedLetter = letterContent;
  students = currentStudents;
  saveStudents(students);

  res.json({
    success: true,
    log: newLog,
    student: currentStudents[index]
  });
});

// Vite Middleware Integration for serving client application
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite Development Middleware loaded.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static files serving loaded.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Senate dispatch full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
