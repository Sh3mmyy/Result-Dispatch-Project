import React, { useState, useEffect } from 'react';
import { Student, Course } from '../types';
import { X, Plus, Trash2, Save } from 'lucide-react';

interface StudentFormProps {
  student?: Student | null; // If editing
  onSave: (studentData: Partial<Student>) => Promise<any>;
  onClose: () => void;
}

const DEFAULT_COURSES: Record<string, { code: string; title: string; units: number; score: number }[]> = {
  CSC: [
    { code: "CSC 301", title: "Structured Programming", units: 3, score: 70 },
    { code: "CSC 311", title: "Algorithms & Complexity", units: 3, score: 65 },
    { code: "CSC 315", title: "Operating Systems Principles", units: 3, score: 55 },
    { code: "CSC 321", title: "Database Systems Design", units: 4, score: 80 },
    { code: "MTH 301", title: "Mathematical Methods I", units: 3, score: 60 }
  ],
  SWE: [
    { code: "SWE 301", title: "Software Architecture", units: 3, score: 72 },
    { code: "SWE 303", title: "Software Testing & QA", units: 3, score: 68 },
    { code: "SWE 305", title: "Requirements Engineering", units: 2, score: 75 },
    { code: "CSC 321", title: "Database Systems Design", units: 4, score: 64 },
    { code: "GST 311", title: "Entrepreneurship Studies", units: 2, score: 70 }
  ],
  BCH: [
    { code: "BCH 301", title: "General Biochemistry I", units: 3, score: 75 },
    { code: "BCH 303", title: "Enzymology", units: 3, score: 68 },
    { code: "BCH 305", title: "Metabolism of Nucleic Acids", units: 3, score: 62 },
    { code: "CHM 311", title: "Organic Chemistry III", units: 3, score: 70 }
  ],
  MCB: [
    { code: "MCB 301", title: "Bacteriology", units: 3, score: 72 },
    { code: "MCB 303", title: "Mycology", units: 3, score: 65 },
    { code: "MCB 305", title: "Microbial Genetics", units: 3, score: 71 },
    { code: "MCB 307", title: "Immunology & Immunochemistry", units: 3, score: 74 }
  ],
  ECN: [
    { code: "ECN 301", title: "Intermediate Microeconomic Theory I", units: 3, score: 74 },
    { code: "ECN 303", title: "Intermediate Macroeconomic Theory I", units: 3, score: 68 },
    { code: "ECN 311", title: "History of Economic Thought", units: 3, score: 71 },
    { code: "ECN 315", title: "Mathematical Economics", units: 3, score: 65 }
  ],
  ACC: [
    { code: "ACC 301", title: "Financial Accounting I", units: 3, score: 76 },
    { code: "ACC 303", title: "Cost Accounting I", units: 3, score: 72 },
    { code: "ACC 305", title: "Taxation I", units: 3, score: 68 },
    { code: "ACC 311", title: "Management Accounting I", units: 3, score: 70 }
  ],
  MAC: [
    { code: "MAC 301", title: "Writing for Mass Media", units: 3, score: 80 },
    { code: "MAC 303", title: "Principles of Public Relations", units: 3, score: 75 },
    { code: "MAC 311", title: "Media Law and Ethics", units: 3, score: 72 },
    { code: "MAC 315", title: "Broadcast Journalism", units: 3, score: 68 }
  ],
  MUS: [
    { code: "MUS 301", title: "Rudiments of Music III", units: 3, score: 82 },
    { code: "MUS 303", title: "Harmony & Counterpoint II", units: 3, score: 74 },
    { code: "MUS 305", title: "African Music Theory", units: 2, score: 78 },
    { code: "MUS 321", title: "Applied Music (Instrument/Voice)", units: 3, score: 85 }
  ],
  BUS: [
    { code: "BUS 301", title: "Principles of Management II", units: 3, score: 74 },
    { code: "BUS 303", title: "Organizational Behaviour", units: 3, score: 70 },
    { code: "BUS 305", title: "Marketing Management", units: 3, score: 68 },
    { code: "BUS 315", title: "Business Communication", units: 2, score: 75 }
  ],
  GEL: [
    { code: "GEL 301", title: "Crystallography & Mineralogy", units: 3, score: 68 },
    { code: "GEL 303", title: "Structural Geology", units: 3, score: 71 },
    { code: "GEL 305", title: "Igneous Petrology", units: 3, score: 66 },
    { code: "GEL 311", title: "Field Geology Mapping", units: 4, score: 75 }
  ],
  BTC: [
    { code: "BTC 301", title: "Introduction to Biotechnology", units: 3, score: 73 },
    { code: "BTC 311", title: "Molecular Biology I", units: 3, score: 70 },
    { code: "BTC 313", title: "Genetic Engineering Principles", units: 3, score: 68 },
    { code: "BTC 321", title: "Cell and Tissue Culture", units: 3, score: 72 }
  ],
  CHM: [
    { code: "CHM 301", title: "Inorganic Chemistry III", units: 3, score: 69 },
    { code: "CHM 303", title: "Organic Chemistry III", units: 3, score: 72 },
    { code: "CHM 305", title: "Physical Chemistry III", units: 3, score: 64 },
    { code: "CHM 311", title: "Industrial Chemical Processes", units: 3, score: 70 }
  ],
  ENG: [
    { code: "ENG 301", title: "Modern English Grammar", units: 3, score: 78 },
    { code: "ENG 303", title: "Introduction to Linguistics", units: 3, score: 72 },
    { code: "ENG 311", title: "Nigerian English Literature", units: 3, score: 75 },
    { code: "ENG 315", title: "Creative Writing Workshop", units: 3, score: 80 }
  ]
};

export default function StudentForm({ student, onSave, onClose }: StudentFormProps) {
  const [name, setName] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [major, setMajor] = useState<string>('CSC');
  const [isCustomMajor, setIsCustomMajor] = useState(false);
  const [customMajorText, setCustomMajorText] = useState("");
  const [level, setLevel] = useState<'100L' | '200L' | '300L' | '400L' | '500L'>('300L');
  const [email, setEmail] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [courses, setCourses] = useState<Omit<Course, 'grade'>[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (student) {
      setName(student.name);
      setRegNumber(student.regNumber);
      setLevel(student.level);
      setEmail(student.email);
      setParentName(student.parentName);
      setParentEmail(student.parentEmail);
      setParentPhone(student.parentPhone);
      
      const presetKeys = Object.keys(DEFAULT_COURSES);
      if (presetKeys.includes(student.major)) {
        setMajor(student.major);
        setIsCustomMajor(false);
      } else {
        setMajor("CUSTOM");
        setIsCustomMajor(true);
        setCustomMajorText(student.major);
      }

      setCourses(student.courses.map(c => ({
        code: c.code,
        title: c.title,
        units: c.units,
        score: c.score
      })));
    } else {
      loadPresetCourses('CSC');
    }
  }, [student]);

  const loadPresetCourses = (selectedMajor: string) => {
    const presets = DEFAULT_COURSES[selectedMajor];
    if (presets) {
      setCourses(presets.map(p => ({
        code: p.code,
        title: p.title,
        units: p.units,
        score: p.score
      })));
    } else {
      setCourses([]);
    }
  };

  const handleMajorSelectChange = (newMajor: string) => {
    if (newMajor === "CUSTOM") {
      setMajor("CUSTOM");
      setIsCustomMajor(true);
      if (!student) {
        setCourses([]);
      }
    } else {
      setMajor(newMajor);
      setIsCustomMajor(false);
      if (!student) {
        loadPresetCourses(newMajor);
      }
    }
  };

  const handleAddCourse = () => {
    setCourses([...courses, { code: "", title: "", units: 3, score: 70 }]);
  };

  const handleRemoveCourse = (index: number) => {
    const next = [...courses];
    next.splice(index, 1);
    setCourses(next);
  };

  const handleCourseFieldChange = (index: number, field: string, value: any) => {
    const next = [...courses];
    next[index] = {
      ...next[index],
      [field]: field === 'units' || field === 'score' ? Number(value) : value
    };
    setCourses(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !regNumber.trim() || !parentName.trim() || !parentEmail.trim()) {
      setError("Please fill out all mandatory fields: Student Name, Reg Number, Parent Name, Parent Email.");
      return;
    }

    // Verify course arrays
    for (let c of courses) {
      if (!c.code.trim() || !c.title.trim()) {
        setError("All course records must have a valid code (e.g. CSC 301) and course description.");
        return;
      }
      if (c.score < 0 || c.score > 100) {
        setError("Course marks score must reside strictly between 0 and 100%.");
        return;
      }
    }

    setSaving(true);
    setError(null);

    const payload = {
      name,
      regNumber,
      major: isCustomMajor ? customMajorText : major,
      level,
      email: email || `${name.toLowerCase().replace(/\s+/g, '')}@student.mtu.edu.ng`,
      parentName,
      parentEmail,
      parentPhone,
      courses
    };

    try {
      await onSave(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to record student. Please check input parameters.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#1A1A1A]/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-[#FDFCFB] border-[6px] border-black rounded-none shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header toolbar */}
        <div className="bg-black px-6 py-5 flex items-center justify-between border-b-4 border-[#D43F33]">
          <h3 className="text-white font-serif italic text-xl font-black">
            {student ? `Modify Academic Profile: ${student.name}` : `Enroll New Student Record (Senate Board File)`}
          </h3>
          <button 
            onClick={onClose}
            className="text-white/75 hover:text-[#D43F33] hover:bg-neutral-800 border border-transparent hover:border-black p-1.5 transition cursor-pointer"
          >
            <X className="h-6 w-6 stroke-[2]" />
          </button>
        </div>

        {/* Layout Workspace */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(100vh-140px)] space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-50 border-2 border-[#D43F33] text-black text-xs font-mono font-black">
              ⚠️ Warning: {error}
            </div>
          )}

          {/* Section 1: Demographics */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-[#D43F33] border-b border-[#D43F33]/20 pb-1">
              1. Student Academic Demographics
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">
                  Full Student Name <span className="text-[#D43F33] font-black">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Samuel Adewale Kolawole"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">
                  Registration Number <span className="text-[#D43F33] font-black">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. MTU/CSC/23/1020"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                  className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">Academic Department</label>
                <div className="space-y-2">
                  <select
                    value={major}
                    onChange={(e) => handleMajorSelectChange(e.target.value)}
                    className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold cursor-pointer"
                  >
                    <option value="CSC">Computer Science (CSC) - CBAS</option>
                    <option value="SWE">Software Engineering (SWE) - CBAS</option>
                    <option value="BCH">Biochemistry (BCH) - CBAS</option>
                    <option value="MCB">Microbiology (MCB) - CBAS</option>
                    <option value="ECN">Economics (ECN) - CHMS</option>
                    <option value="ACC">Accounting (ACC) - CHMS</option>
                    <option value="MAC">Mass Communication (MAC) - CHMS</option>
                    <option value="MUS">Music (MUS) - CHMS</option>
                    <option value="BUS">Business Administration (BUS) - CHMS</option>
                    <option value="GEL">Geology (GEL) - CBAS</option>
                    <option value="BTC">Biotechnology (BTC) - CBAS</option>
                    <option value="CHM">Industrial Chemistry (CHM) - CBAS</option>
                    <option value="ENG">English (ENG) - CHMS</option>
                    <option value="CUSTOM">✎ Custom Department (Enter details...)</option>
                  </select>

                  {isCustomMajor && (
                    <input
                      type="text"
                      placeholder="e.g. Political Science (POL)"
                      value={customMajorText}
                      onChange={(e) => setCustomMajorText(e.target.value.toUpperCase())}
                      className="w-full text-xs bg-white border-2 border-[#D43F33] rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                      required
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">Current Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as any)}
                    className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold cursor-pointer"
                  >
                    <option value="100L" className="bg-[#1A1A1A] text-white">100 Level</option>
                    <option value="200L" className="bg-[#1A1A1A] text-white">200 Level</option>
                    <option value="300L" className="bg-[#1A1A1A] text-white">300 Level</option>
                    <option value="400L" className="bg-[#1A1A1A] text-white">400 Level</option>
                    <option value="500L" className="bg-[#1A1A1A] text-white">500 Level</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">University Email</label>
                  <input
                    type="email"
                    placeholder="Auto-generated if empty"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          <hr className="border-black/10" />

          {/* Section 2: Parent/Guardian Info */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-[#D43F33] border-b border-[#D43F33]/20 pb-1">
              2. Parent/Guardian Primary Contact
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">
                  Parent Name <span className="text-[#D43F33] font-black">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chief Samuel Kolawole"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">
                  Parent Email Address <span className="text-[#D43F33] font-black">*</span>
                </label>
                <input
                  type="email"
                  placeholder="e.g. s.kolawole@gmail.com"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono font-black uppercase tracking-wider text-black mb-1">Parent Phone Line</label>
                <input
                  type="text"
                  placeholder="e.g. +234 803 000 1122"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                />
              </div>
            </div>
          </div>

          <hr className="border-black/10" />

          {/* Section 3: Course Results Grid table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-[#D43F33]">
                3. Course Registration &amp; Semester Marks
              </h4>
              <button
                type="button"
                onClick={handleAddCourse}
                className="text-xs bg-black text-white px-3 py-1.5 font-bold uppercase tracking-wide flex items-center gap-1 hover:bg-[#D43F33] transition-colors font-mono border border-black cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
              >
                <Plus className="h-3.5 w-3.5" /> Add Course Code
              </button>
            </div>

            <div className="border-2 border-black rounded-none overflow-hidden">
              <table className="w-full text-left text-xs divide-y divide-black">
                <thead className="bg-[#1A1A1A] text-white font-mono text-[9px] uppercase tracking-wider font-black">
                  <tr>
                    <th className="p-3 w-32 border-r border-black/20">Course Code</th>
                    <th className="p-3 border-r border-black/20">Course Title</th>
                    <th className="p-3 w-20 border-r border-black/20">Units</th>
                    <th className="p-3 w-28 border-r border-black/20">Marks (0-100)</th>
                    <th className="p-3 w-16 border-r border-black/20 text-center">Grade</th>
                    <th className="p-3 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10 font-mono">
                  {courses.map((course, idx) => {
                    // Quick calculate grade letter display mapping
                    const gradeLetter = course.score >= 70 ? 'A' : course.score >= 60 ? 'B' : course.score >= 50 ? 'C' : course.score >= 45 ? 'D' : 'F';
                    return (
                      <tr key={idx} className="hover:bg-[#FDFCFB]">
                        <td className="p-2 border-r border-black/10">
                          <input
                            type="text"
                            placeholder="CSC 301"
                            value={course.code}
                            onChange={(e) => handleCourseFieldChange(idx, 'code', e.target.value)}
                            className="w-full text-xs bg-white border border-black rounded-none p-1.5 focus:outline-none focus:bg-black focus:text-white font-mono font-bold uppercase transition-colors"
                          />
                        </td>
                        <td className="p-2 border-r border-black/10">
                          <input
                            type="text"
                            placeholder="Structured Programming"
                            value={course.title}
                            onChange={(e) => handleCourseFieldChange(idx, 'title', e.target.value)}
                            className="w-full text-xs bg-white border border-black rounded-none p-1.5 focus:outline-none focus:bg-black focus:text-white font-sans font-medium transition-colors"
                          />
                        </td>
                        <td className="p-2 border-r border-black/10">
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={course.units}
                            onChange={(e) => handleCourseFieldChange(idx, 'units', e.target.value)}
                            className="w-full text-xs bg-white border border-black rounded-none p-1.5 focus:outline-none focus:bg-black focus:text-white font-mono font-bold transition-colors"
                          />
                        </td>
                        <td className="p-2 border-r border-black/10">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={course.score}
                            onChange={(e) => handleCourseFieldChange(idx, 'score', e.target.value)}
                            className="w-full text-xs bg-white border border-black rounded-none p-1.5 focus:outline-none focus:bg-black focus:text-white font-mono font-bold transition-colors"
                          />
                        </td>
                        <td className="p-3 text-center border-r border-black/10">
                          <span className={`px-2.5 py-0.5 border border-black text-[9px] font-mono font-black uppercase text-center ${
                            gradeLetter === 'A' ? 'bg-black text-white' :
                            gradeLetter === 'B' ? 'bg-neutral-150 text-black' :
                            gradeLetter === 'C' ? 'border-dashed text-black bg-white' :
                            'bg-[#D43F33] text-white'
                          }`}>
                            {gradeLetter}
                          </span>
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveCourse(idx)}
                            className="text-black hover:text-[#D43F33] p-1.5 border border-transparent hover:border-[#D43F33] rounded-none hover:bg-neutral-150 transition cursor-pointer"
                            title="Remove Course row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {courses.length === 0 && (
              <div className="p-6 bg-white border-2 border-dashed border-black/40 text-center text-xs font-mono font-bold text-black/50">
                ⚠️ Click &quot;Add Course Code&quot; above to initialize scores lists.
              </div>
            )}
          </div>

          {/* Action triggers */}
          <div className="pt-4 border-t border-black/15 flex justify-end gap-3.5">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-[10px] font-mono font-black uppercase text-black bg-white border-2 border-black rounded-none hover:bg-neutral-100 cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-black hover:bg-[#D43F33] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-mono font-black uppercase tracking-widest rounded-none border-2 border-black cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
            >
              <Save className="h-4 w-4 inline mr-1" />
              {saving ? 'Recording Data...' : student ? 'Save Changes' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
