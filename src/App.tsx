import React, { useState, useEffect } from 'react';
import { Student, CommLog, Course } from './types';
import StudentForm from './components/StudentForm';
import ParentInbox from './components/ParentInbox';
import { 
  Building2, School, GraduationCap, Users, ShieldAlert, CheckCircle, 
  Send, Search, PlusCircle, Filter, Edit, Trash2, Eye, RefreshCw, 
  BookOpen, ChevronRight, MessageSquare, AlertTriangle, UserCheck, 
  UserPlus, MailCheck, BarChart3, HelpCircle, X
} from 'lucide-react';

export default function App() {
  // Main data syncs
  const [students, setStudents] = useState<Student[]>([]);
  const [communications, setCommunications] = useState<CommLog[]>([]);
  
  // App navigation state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ledger' | 'senate' | 'mailbox'>('dashboard');
  
  // Search and Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [majorFilter, setMajorFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Form modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Active Senate Review Workspaces
  const [reviewingStudent, setReviewingStudent] = useState<Student | null>(null);
  const [senateComments, setSenateComments] = useState("");
  const [senateVerifiedBy, setSenateVerifiedBy] = useState("Dean, School of Computing");

  // Email viewing modal for completed dispatches
  const [viewingEmailStudent, setViewingEmailStudent] = useState<Student | null>(null);

  // UI state feedback
  const [loading, setLoading] = useState(true);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Synchronization triggers
  useEffect(() => {
    syncAllData();
  }, []);

  const syncAllData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [resStudents, resComms] = await Promise.all([
        fetch("/api/students"),
        fetch("/api/communications")
      ]);
      
      if (!resStudents.ok || !resComms.ok) {
        throw new Error("Unable to synchronize with institutional database services.");
      }
      
      const studentsData = await resStudents.json();
      const commsData = await resComms.json();
      
      setStudents(studentsData);
      setCommunications(commsData);
    } catch (err: any) {
      setErrorMessage(err?.message || "Connection failure with backend registry service.");
    } finally {
      setLoading(false);
    }
  };

  // Student registration/editing handler
  const handleSaveStudent = async (studentData: Partial<Student>) => {
    try {
      const url = editingStudent ? `/api/students/${editingStudent.id}` : "/api/students";
      const method = editingStudent ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentData)
      });
      
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to record student metadata.");
      }
      
      showSuccessFeedback(editingStudent ? "Student profile successfully modified." : "New student registered on academic register draft files.");
      await syncAllData();
    } catch (err: any) {
      alert(`Error saving student details: ${err.message}`);
      throw err;
    }
  };

  // Submit academic file to Senate agenda
  const handleSubmitToSenate = async (id: string) => {
    try {
      const res = await fetch(`/api/students/${id}/submit-to-senate`, { method: "POST" });
      if (!res.ok) throw new Error("Could not promote record to senate board.");
      showSuccessFeedback("Record successfully logged onto active senate verification agenda.");
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Senate Verdict: Verify Results
  const handleVerifyVerdict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingStudent) return;

    try {
      const res = await fetch(`/api/students/${reviewingStudent.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comments: senateComments,
          verifiedBy: senateVerifiedBy
        })
      });

      if (!res.ok) throw new Error("Could not submit senate verification signoff.");

      showSuccessFeedback(`Senate approval and registration verified for ${reviewingStudent.name}.`);
      setReviewingStudent(null);
      setSenateComments("");
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Senate Verdict: Reject with Audit corrections
  const handleRejectVerdict = async () => {
    if (!reviewingStudent) return;
    try {
      const res = await fetch(`/api/students/${reviewingStudent.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedback: `[Senate Rejection Critique]: ${senateComments || 'Revision of results requested by Senate Committee.'}`
        })
      });

      if (!res.ok) throw new Error("Could not execute senate rejection mandate.");

      showSuccessFeedback("Auditing critique filed. Student record returned to Draft status.");
      setReviewingStudent(null);
      setSenateComments("");
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Parent email dispatcher via Gemini AI and logger
  const handleDispatchOfficialEmail = async (id: string) => {
    setDispatchingId(id);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/students/${id}/dispatch`, { method: "POST" });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Dispatch transmission failed.");
      }
      
      const data = await res.json();
      showSuccessFeedback(`Offical academic letter transmitted to ward parent (${data.student.parentEmail}) via email system.`);
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setDispatchingId(null);
    }
  };

  // Delete student file record
  const handleDeleteStudent = async (id: string, name: string) => {
    if (!confirm(`Are you absolutely certain you want to remove ${name} from the academic registers? This decision is irreversible.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/students/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not expel student record from server.");
      showSuccessFeedback("Student academic file purged.");
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Clear communication logs
  const handleClearCommLog = async () => {
    if (!confirm("Clear all dispatched communication histories? This does not reset student verified status, but drops email mock storage.")) {
      return;
    }
    try {
      await fetch("/api/communications/clear", { method: "POST" });
      showSuccessFeedback("Global dispatched reports backlog cleared clean.");
      await syncAllData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  // Action trigger: Direct feedback from parent reply updates student log
  const handleSendParentFeedback = async (studentId: string, feedbackText: string) => {
    try {
      const student = students.find(s => s.id === studentId);
      if (!student) return;

      const updatedComments = `${student.senateComments ? student.senateComments + '\n' : ''}[Adviser Journal - ${new Date().toLocaleDateString()}]: ${feedbackText}`;
      
      await fetch(`/api/students/${studentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senateComments: updatedComments })
      });

      await syncAllData();
    } catch (err) {
      console.error("Failed to append parent feedback to local record:", err);
    }
  };

  const showSuccessFeedback = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => {
      setActionSuccess(null);
    }, 4500);
  };

  // Core Math GPA calculation helpers
  const calculateGPA = (courses: Course[]): number => {
    if (courses.length === 0) return 0;
    let totalPoints = 0;
    let totalUnits = 0;
    const gradingMap = { 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'F': 0 };

    courses.forEach(c => {
      totalPoints += gradingMap[c.grade] * c.units;
      totalUnits += c.units;
    });

    return totalUnits > 0 ? totalPoints / totalUnits : 0;
  };

  // Filter students based on search string and dropdown constraints
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          student.regNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.parentEmail.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesMajor = majorFilter === 'ALL' || student.major === majorFilter;
    const matchesLevel = levelFilter === 'ALL' || student.level === levelFilter;
    const matchesStatus = statusFilter === 'ALL' || student.status === statusFilter;

    return matchesSearch && matchesMajor && matchesLevel && matchesStatus;
  });

  // KPI Calculations
  const stats = {
    total: students.length,
    drafts: students.filter(s => s.status === 'Draft').length,
    reviewPending: students.filter(s => s.status === 'Pending Verification').length,
    senateVerified: students.filter(s => s.status === 'Senate Verified').length,
    dispatched: students.filter(s => s.status === 'Dispatched').length,
    majorDistribution: students.reduce((acc, curr) => {
      acc[curr.major] = (acc[curr.major] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
    highPerformers: students.filter(s => calculateGPA(s.courses) >= 4.5).length,
    averageGPA: students.length > 0
      ? students.reduce((sum, s) => sum + calculateGPA(s.courses), 0) / students.length
      : 0
  };

  // Build key-value map of students for ParentInbox lookup
  const studentsMap = students.reduce((acc, curr) => {
    acc[curr.id] = curr;
    return acc;
  }, {} as Record<string, Student>);

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-[#1A1A1A] flex flex-col font-sans antialiased border-[8px] md:border-[16px] border-black transition-all">
      {/* Top University Headboard Bulletin style */}
      <header className="border-b-2 border-black py-8 px-4 md:px-8 max-w-7xl w-full mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] uppercase font-extrabold tracking-widest bg-black text-white px-2 py-0.5 font-mono">
                Registry &amp; Senate System
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest border border-black text-black px-2 py-0.5 font-mono">
                MOUNTAIN TOP UNIVERSITY
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-serif italic tracking-tighter leading-none text-black mt-2">
              Result Dispatch
            </h1>
            <p className="text-xs uppercase tracking-widest mt-1.5 font-bold opacity-60">
              ALL COLLEGES &amp; DEPARTMENTS • ACADEMIC SESSION 2023/2024
            </p>
          </div>

          {/* Quick Stats Summary Badges & Controls */}
          <div className="flex items-center gap-4 flex-wrap w-full md:w-auto md:justify-end">
            <button 
              onClick={syncAllData} 
              className="px-3 py-1.5 border border-black bg-white hover:bg-black hover:text-white text-xs font-mono font-bold uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
              title="Synchronize database"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync Base
            </button>
            <div className="border border-black bg-black text-white px-4 py-1.5 flex items-center gap-3">
              <span className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-xs uppercase font-black tracking-widest font-mono text-white">Senate Verified Portal</span>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-mono uppercase opacity-70">Auth Ref: SN-882-02X</p>
              <p className="text-[9px] font-mono text-emerald-600 font-semibold mt-0.5">
                Chamber Queue: {stats.reviewPending} items
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Tab Controller navigation - Solid Minimalist Row */}
      <nav className="border-b-2 border-black max-w-7xl w-full mx-auto select-none">
        <div className="px-4 md:px-8">
          <div className="flex space-x-8 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-4 px-1 text-xs font-black uppercase tracking-widest border-b-[3px] transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'border-black text-black'
                  : 'border-transparent text-neutral-500 hover:text-black hover:border-black/50'
              }`}
            >
              <BarChart3 className="h-4 w-4 stroke-[2]" />
              Administrative Overview
            </button>
            <button
              onClick={() => setActiveTab('ledger')}
              className={`py-4 px-1 text-xs font-black uppercase tracking-widest border-b-[3px] transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeTab === 'ledger'
                  ? 'border-black text-black'
                  : 'border-transparent text-neutral-500 hover:text-black hover:border-black/50'
              }`}
            >
              <BookOpen className="h-4 w-4 stroke-[2]" />
              Student Ledgers ({students.length})
            </button>
            <button
              onClick={() => setActiveTab('senate')}
              className={`py-4 px-1 text-xs font-black uppercase tracking-widest border-b-[3px] transition-all relative whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeTab === 'senate'
                  ? 'border-black text-black'
                  : 'border-transparent text-neutral-500 hover:text-black hover:border-black/50'
              }`}
            >
              <Users className="h-4 w-4 stroke-[2]" />
              Senate Verification Chamber
              {stats.reviewPending > 0 && (
                <span className="absolute -top-1 -right-3.5 bg-[#D43F33] text-white text-[9px] font-mono font-black h-4 w-4 flex items-center justify-center rounded-full">
                  {stats.reviewPending}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('mailbox')}
              className={`py-4 px-1 text-xs font-black uppercase tracking-widest border-b-[3px] transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                activeTab === 'mailbox'
                  ? 'border-black text-black'
                  : 'border-transparent text-neutral-500 hover:text-black hover:border-black/50'
              }`}
            >
              <Send className="h-4 w-4 stroke-[2]" />
              Parent Dispatch Inbox ({communications.length})
            </button>
          </div>
        </div>
      </nav>

      {/* Main Viewport Content frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        
        {/* Dynamic global logs & states info */}
        {actionSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl flex items-center gap-2.5 shadow-xs animate-in slide-in-from-top-3">
            <CheckCircle className="h-4.5 w-4.5 text-emerald-600 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-xl flex items-center justify-between gap-3 shadow-xs animate-in slide-in-from-top-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-4.5 w-4.5 text-rose-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button 
              onClick={() => setErrorMessage(null)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading && students.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <RefreshCw className="h-10 w-10 text-indigo-600 animate-spin mb-4 stroke-[1.5]" />
            <h3 className="text-base font-medium text-slate-700">Connecting to Registry Datastore</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">Establishing handshake and loading certified results sheets...</p>
          </div>
        ) : (
          <>
            {/* TAB VIEW 1: OVERVIEW DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8">
                {/* Visual metric grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none transition-transform hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-[#1A1A1A]/70 tracking-widest font-mono">Senate Rolls (Total)</span>
                      <div className="text-black">
                        <GraduationCap className="h-5 w-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-4xl font-serif italic font-black text-black">{stats.total}</span>
                      <span className="text-[10px] text-[#1A1A1A]/60 font-mono font-bold">Verified &amp; Drafts</span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-black/15 flex flex-wrap gap-1.5 text-[10px] font-mono font-bold max-h-12 overflow-y-auto">
                      {Object.entries(stats.majorDistribution).slice(0, 3).map(([m, count]) => (
                        <span key={m} className="text-black bg-neutral-100 px-1.5 py-0.5 border border-black/20 uppercase">
                          {count} {m}
                        </span>
                      ))}
                      {Object.keys(stats.majorDistribution).length > 3 && (
                        <span className="text-black/50 font-mono text-[9px] self-center">
                          +{Object.keys(stats.majorDistribution).length - 3} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none transition-transform hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-[#1A1A1A]/70 tracking-widest font-mono">Pending Review</span>
                      <div className="text-[#D43F33]">
                        <AlertTriangle className="h-5 w-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-4xl font-serif italic font-black text-[#D43F33] animate-pulse">{stats.reviewPending}</span>
                      <span className="text-[9px] text-[#D43F33] font-black bg-[#D43F33]/10 px-2 py-0.5 border border-[#D43F33]/30 uppercase tracking-widest font-mono">In Chamber</span>
                    </div>
                    <p className="mt-4 text-[10px] leading-relaxed text-[#1A1A1A]/70 font-medium">
                      Requires high-level committee sign-off.
                    </p>
                  </div>

                  <div className="bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none transition-transform hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-[#1A1A1A]/70 tracking-widest font-mono">Letters Transmitted</span>
                      <div className="text-black">
                        <MailCheck className="h-5 w-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-4xl font-serif italic font-black text-black">{stats.dispatched}</span>
                      <span className="text-[10px] text-[#1A1A1A]/60 font-mono font-bold">/ {stats.senateVerified + stats.dispatched} Passed</span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-black/15 text-[10px] font-mono font-bold flex items-center gap-1.5 text-black">
                      <span className="inline-block h-2 w-2 bg-emerald-500 rounded-full"></span>
                      Parent Release Rate: {stats.dispatched > 0 ? `${Math.round((stats.dispatched / (stats.senateVerified + stats.dispatched)) * 100)}%` : '0%'}
                    </div>
                  </div>

                  <div className="bg-white border-2 border-black p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none transition-transform hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-[#1A1A1A]/70 tracking-widest font-mono">Class Standing CGPA</span>
                      <div className="text-[#D43F33]">
                        <UserCheck className="h-5 w-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-4xl font-mono font-black text-black">{stats.averageGPA.toFixed(2)}</span>
                      <span className="text-[10px] p-0.5 border border-black font-bold font-mono">5.00 CGPA</span>
                    </div>
                    <div className="mt-4 pt-3 border-t border-black/15 flex items-center gap-1.5 text-[9px] font-mono font-bold">
                      <span className="px-1.5 py-0.5 bg-neutral-900 text-white font-black">{stats.highPerformers} First Class</span>
                      <span className="opacity-60">Honor Roll Profile</span>
                    </div>
                  </div>
                </div>

                {/* Workflow Roadmap guide - stark retro-poster accent theme */}
                <div className="bg-black text-white p-8 md:p-10 border-[6px] border-black rounded-none relative overflow-hidden shadow-[8px_8px_0px_0px_rgba(212,63,51,1)]">
                  <div className="absolute right-[-40px] bottom-[-40px] opacity-[0.06] pointer-events-none w-1/3 flex items-center justify-center">
                    <Building2 className="h-72 w-72" />
                  </div>
                  <div className="border-b border-white/20 pb-6">
                    <span className="px-2.5 py-1 bg-[#D43F33] text-white text-[10px] font-bold uppercase tracking-widest font-mono">
                      Result Dispatch Workflow Roadmap
                    </span>
                    <h3 className="text-3xl md:text-5xl font-serif italic mt-4 text-white font-semibold">
                      Institutional Result Verification &amp; Delivery
                    </h3>
                    <p className="text-xs text-white/70 max-w-2xl mt-2 leading-relaxed font-sans">
                      This formal register system is design-hardened to prevent results leakage. No grade values are released to any ward parent until verified cryptographically by the academic senate board.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mt-8 md:divide-x md:divide-white/10">
                    <div className="space-y-2 md:pr-4">
                      <div className="flex items-center gap-3">
                        <span className="font-serif italic text-2xl text-[#D43F33]">01</span>
                        <h4 className="text-xs uppercase font-mono font-black tracking-widest text-white">Draft Sheets</h4>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed font-sans">
                        Course lecturers enter and modify local grade files. These remain strictly locked pending high table agenda promotion.
                      </p>
                    </div>
                    
                    <div className="space-y-2 md:px-4">
                      <div className="flex items-center gap-3">
                        <span className="font-serif italic text-2xl text-[#D43F33]">02</span>
                        <h4 className="text-xs uppercase font-mono font-black tracking-widest text-[#D43F33]">Senate Audit</h4>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed font-sans">
                        The Senate board audit exam scores, author counseling recommendations, and sign reviews using credentials.
                      </p>
                    </div>

                    <div className="space-y-2 md:px-4">
                      <div className="flex items-center gap-3">
                        <span className="font-serif italic text-2xl text-[#D43F33]">03</span>
                        <h4 className="text-xs uppercase font-mono font-black tracking-widest text-white">AI Lettering</h4>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed font-sans">
                        The registry utilizes server-side Gemini 3.5 AI instances to compose polite, formal briefs detailing individual marks logs.
                      </p>
                    </div>

                    <div className="space-y-2 md:pl-4">
                      <div className="flex items-center gap-3">
                        <span className="font-serif italic text-2xl text-[#D43F33]">04</span>
                        <h4 className="text-xs uppercase font-mono font-black tracking-widest text-emerald-400">Dispatch</h4>
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed font-sans">
                        Letters reach the simulator mailbox environment instantly. Parents read reports and acknowledge receiving transcripts.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Performance Graphics and Highlights */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Department Breakdown */}
                  <div className="bg-white border-2 border-black p-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none flex flex-col">
                    <h3 className="text-[10px] font-black uppercase text-black/60 tracking-widest font-mono mb-6">Department Demographics</h3>
                    <div className="flex-1 flex flex-col justify-center space-y-5">
                      {Object.entries(stats.majorDistribution).length === 0 ? (
                        <div className="text-center font-mono text-xs text-black/40 py-6">No department data loaded</div>
                      ) : (
                        Object.entries(stats.majorDistribution).slice(0, 4).map(([dept, count], index) => {
                          const percentage = (stats.total as number) > 0 ? ((count as number) / (stats.total as number)) * 100 : 0;
                          // Cycle colors for variety
                          const barColors = ['bg-black', 'bg-[#D43F33]', 'bg-neutral-600', 'bg-neutral-400'];
                          const colorClass = barColors[index % barColors.length];

                          return (
                            <div key={dept}>
                              <div className="flex justify-between text-xs font-bold text-[#1A1A1A] mb-1.5 font-mono">
                                <span className="uppercase">{dept} Department</span>
                                <span className="font-bold">{count} Enrolled</span>
                              </div>
                              <div className="w-full bg-white border border-black h-3 overflow-hidden rounded-none">
                                <div 
                                  className={`${colorClass} h-full transition-all duration-500 rounded-none`} 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}

                      <div className="pt-4 border-t border-black/10 flex items-center justify-between text-[10px] font-mono font-bold text-[#1A1A1A]/60">
                        <span>DEPARTMENTS ONLINE: {Object.keys(stats.majorDistribution).length}</span>
                        <span>MTU REGISTRY SECURE</span>
                      </div>
                    </div>
                  </div>

                  {/* Standing performance breakdown */}
                  <div className="bg-white border-2 border-black p-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none flex flex-col">
                    <h3 className="text-[10px] font-black uppercase text-black/60 tracking-widest font-mono mb-6">Elite Standing Audit</h3>
                    <div className="flex-1 flex flex-col justify-center space-y-6">
                      {/* First Class Grade ratio */}
                      <div>
                        <div className="flex justify-between text-xs font-bold text-[#1A1A1A] mb-2 font-mono">
                          <span>First Class Honors (CGPA ≥ 4.5)</span>
                          <span className="font-black text-black">{stats.highPerformers} ({stats.total > 0 ? Math.round((stats.highPerformers / stats.total) * 100) : 0}%)</span>
                        </div>
                        <div className="w-full bg-white border border-black h-3 overflow-hidden rounded-none">
                          <div 
                            className="bg-black h-full transition-all duration-500 rounded-none" 
                            style={{ width: `${stats.total > 0 ? (stats.highPerformers / stats.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Ordinary Passes */}
                      <div>
                        <div className="flex justify-between text-xs font-bold text-[#1A1A1A] mb-2 font-mono">
                          <span>Satisfactory Pass (CGPA &lt; 4.5)</span>
                          <span className="font-black text-[#D43F33]">{stats.total - stats.highPerformers} ({stats.total > 0 ? Math.round(((stats.total - stats.highPerformers) / stats.total) * 100) : 0}%)</span>
                        </div>
                        <div className="w-full bg-white border border-black h-3 overflow-hidden rounded-none">
                          <div 
                            className="bg-[#D43F33] h-full transition-all duration-500 rounded-none" 
                            style={{ width: `${stats.total > 0 ? ((stats.total - stats.highPerformers) / stats.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-1 text-[10px] font-mono leading-relaxed text-[#1A1A1A]/60 font-bold">
                        Calculated using standard mathematical normalization on active database records.
                      </div>
                    </div>
                  </div>

                  {/* Operational Quick Benchmarks */}
                  <div className="bg-white border-2 border-black p-8 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] rounded-none flex flex-col justify-between">
                    <div>
                      <h3 className="text-[10px] font-black uppercase text-black/60 tracking-widest font-mono mb-2">Registry Control Bench</h3>
                      <p className="text-xs text-[#1A1A1A]/70 mb-6 leading-relaxed">
                        Control administrative mock servers data files, or reset global dispatch records backlog for pristine validation testing.
                      </p>
                    </div>
                    <div className="space-y-4 pt-4 border-t border-black/10">
                      <button
                        onClick={() => setActiveTab('ledger')}
                        className="w-full p-3 text-xs font-mono font-black uppercase text-black border-2 border-black hover:bg-black hover:text-white rounded-none text-left flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>Enroll Student Grades</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      
                      <button
                        onClick={handleClearCommLog}
                        className="w-full p-3 text-xs font-mono font-black uppercase text-[#D43F33] hover:text-white bg-white hover:bg-[#D43F33] border-2 border-[#D43F33] rounded-none text-left cursor-pointer transition-colors"
                      >
                        🧹 Clean/Reset Parents Dispatched
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB VIEW 2: 学生 Ledger REGISTRY */}
            {activeTab === 'ledger' && (
              <div className="bg-white border-4 border-black rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                {/* Filters block toolbar - Print style */}
                <div className="p-6 bg-[#FDFCFB] border-b-2 border-black flex flex-col gap-4">
                  <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                    {/* Search box with solid box outline */}
                    <div className="relative flex-1 max-w-xl">
                      <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-black" />
                      <input
                        type="text"
                        placeholder="Search student rolls (Name, Reg, Parent email...)"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 text-xs bg-white border-2 border-black rounded-none focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-bold"
                      />
                    </div>

                    {/* Actions tools - Red heavy button */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setEditingStudent(null);
                          setIsFormOpen(true);
                        }}
                        className="px-6 py-3 bg-[#D43F33] hover:bg-black text-white text-xs font-black uppercase tracking-widest rounded-none border-2 border-black transition-colors uppercase cursor-pointer flex items-center justify-center gap-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none w-full lg:w-auto"
                      >
                        <PlusCircle className="h-4.5 w-4.5 stroke-[2.5]" /> Enroll Student Results SHEET
                      </button>
                    </div>
                  </div>

                  {/* Filter elements - Segmented labels layout */}
                  <div className="flex items-center gap-4 flex-wrap text-xs font-bold text-black pt-2 border-t border-black/10">
                    <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-mono text-black opacity-60">
                      <Filter className="h-3.5 w-3.5 stroke-[2]" /> Filter list:
                    </span>

                    {/* Major */}
                    <select
                      value={majorFilter}
                      onChange={(e) => setMajorFilter(e.target.value)}
                      className="bg-white border-2 border-black rounded-none px-3 py-1.5 text-[10px] text-black focus:outline-none focus:bg-black focus:text-white transition-colors cursor-pointer font-mono font-bold uppercase"
                    >
                      <option value="ALL">All Departments</option>
                      {Object.keys(stats.majorDistribution).map(m => (
                        <option key={m} value={m}>{m} Department</option>
                      ))}
                    </select>

                    {/* Level */}
                    <select
                      value={levelFilter}
                      onChange={(e) => setLevelFilter(e.target.value)}
                      className="bg-white border-2 border-black rounded-none px-3 py-1.5 text-[10px] text-black focus:outline-none focus:bg-black focus:text-white transition-colors cursor-pointer font-mono font-bold uppercase"
                    >
                      <option value="ALL">All Levels</option>
                      <option value="100L">100 Level</option>
                      <option value="200L">200 Level</option>
                      <option value="300L">300 Level</option>
                      <option value="400L">400 Level</option>
                      <option value="500L">500 Level</option>
                    </select>

                    {/* Status */}
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="bg-white border-2 border-black rounded-none px-3 py-1.5 text-[10px] text-black focus:outline-none focus:bg-black focus:text-white transition-colors cursor-pointer font-mono font-bold uppercase"
                    >
                      <option value="ALL">All Verification Statuses</option>
                      <option value="Draft">Draft (Not Sent to Senate)</option>
                      <option value="Pending Verification">Verification Agenda Queue</option>
                      <option value="Senate Verified">Verified (Ready for parent)</option>
                      <option value="Dispatched">Dispatched to Parents</option>
                    </select>
                  </div>
                </div>

                {/* Database Table layout - Stark lined list */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y-2 divide-black">
                    <thead className="bg-[#1A1A1A] text-white font-mono uppercase tracking-widest text-[9px]">
                      <tr>
                        <th className="p-4 border-r border-black/20 text-white font-black">Student &amp; Registration ID</th>
                        <th className="p-4 border-r border-black/20 text-white font-black">Department &amp; Level</th>
                        <th className="p-4 border-r border-black/20 text-white font-black">Cumulative CGPA</th>
                        <th className="p-4 border-r border-black/20 text-white font-black">Senate Status Pipeline</th>
                        <th className="p-4 border-r border-black/20 text-white font-black">Parent Contact Details</th>
                        <th className="p-4 text-center text-white font-black">Verdicts &amp; Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-b border-black divide-black/10 font-bold">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-16 text-center text-black/50 font-serif italic text-base">
                            No student academic records match the specified query filters.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((student) => {
                          const gpa = calculateGPA(student.courses);
                          const totalUnits = student.courses.reduce((sum, c) => sum + c.units, 0);
                          return (
                            <tr key={student.id} className="hover:bg-neutral-50/70 odd:bg-[#FDFCFB]/50 transition-colors">
                              {/* Metadata columns */}
                              <td className="p-4 border-r border-black/10">
                                <div className="font-serif italic text-base text-black font-semibold">{student.name}</div>
                                <div className="font-mono text-[10px] text-black/60 mt-1 uppercase tracking-wider">{student.regNumber}</div>
                              </td>

                              <td className="p-4 border-r border-black/10">
                                <div className="flex items-center gap-1.5">
                                  <span className={`px-2.5 py-0.5 border border-black text-[9px] font-mono font-black uppercase tracking-wider inline-block ${
                                    student.major === 'CSC' ? 'bg-black text-white' : 'bg-[#D43F33] text-white'
                                  }`}>
                                    {student.major}
                                  </span>
                                  <span className="text-black/30 text-[10px]">|</span>
                                  <span className="text-[10px] font-mono font-black text-black">{student.level} LEVEL</span>
                                </div>
                              </td>

                              <td className="p-4 border-r border-black/10">
                                <div className="flex items-baseline gap-2">
                                  <span className="font-mono font-black text-black text-base">{gpa.toFixed(2)}</span>
                                  <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 border border-black font-black leading-none ${
                                    gpa >= 4.5 ? 'bg-black text-white' :
                                    gpa >= 3.5 ? 'bg-neutral-105 text-black' :
                                    gpa >= 2.0 ? 'bg-white text-black' : 'bg-[#D43F33] text-white'
                                  }`}>
                                    {gpa >= 4.5 ? '1st Class' : gpa >= 3.5 ? '2nd Upper' : gpa >= 2.0 ? 'Pass' : 'Probation'}
                                  </span>
                                </div>
                                <div className="text-[9px] font-mono text-black/50 mt-1 uppercase tracking-tight">{student.courses.length} EXAMS • {totalUnits} UNITS</div>
                              </td>

                              {/* Status indicator badge */}
                              <td className="p-4 border-r border-black/10">
                                {student.status === 'Draft' && (
                                  <span className="px-2.5 py-1 border border-black text-black bg-white text-[9px] font-black font-mono uppercase tracking-wider inline-flex items-center gap-1">
                                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-400"></span> Draft
                                  </span>
                                )}
                                {student.status === 'Pending Verification' && (
                                  <span className="px-2.5 py-1 border border-black text-black bg-yellow-400 text-[9px] font-black font-mono uppercase tracking-wider inline-flex items-center gap-1 animate-pulse">
                                    <span className="h-1.5 w-1.5 rounded-full bg-black"></span> Pending Review
                                  </span>
                                )}
                                {student.status === 'Senate Verified' && (
                                  <span className="px-2.5 py-1 bg-black text-white text-[9px] font-mono font-black uppercase tracking-widest inline-flex items-center gap-1.5 border-l-4 border-green-400">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-400"></span> Verified ok
                                  </span>
                                )}
                                {student.status === 'Dispatched' && (
                                  <span className="px-2.5 py-1 bg-[#D43F33] text-white text-[9px] font-mono font-black uppercase tracking-widest inline-flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-white"></span> Dispatched
                                  </span>
                                )}
                              </td>

                              {/* Sub heading comments and parent details log */}
                              <td className="p-4 text-[11px] border-r border-black/10 text-black max-w-xs">
                                <div className="font-bold text-black truncate">{student.parentName}</div>
                                <div className="font-mono text-[10px] text-black/55 truncate mt-0.5">{student.parentEmail}</div>
                                {student.dispatchedAt && (
                                  <div className="text-[10px] font-mono uppercase text-[#D43F33] font-black mt-1.5">
                                    ✓ Dispatched: {new Date(student.dispatchedAt).toLocaleDateString()}
                                  </div>
                                )}
                              </td>

                              {/* Operations controls block - Brutalist black boxes */}
                              <td className="p-4">
                                <div className="flex flex-col gap-2 items-stretch max-w-[190px] mx-auto">
                                  {/* State-based main primary CTA toggle */}
                                  {student.status === 'Draft' && (
                                    <button
                                      onClick={() => handleSubmitToSenate(student.id)}
                                      className="py-1.5 px-3 bg-black hover:bg-neutral-800 text-white text-[9px] font-mono font-black uppercase tracking-wider border border-black rounded-none cursor-pointer transition-colors text-center shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
                                    >
                                      Submit to Senate Queue
                                    </button>
                                  )}

                                  {student.status === 'Pending Verification' && (
                                    <button
                                      onClick={() => {
                                        setReviewingStudent(student);
                                        setSenateComments(student.senateComments || "");
                                      }}
                                      className="py-2 px-3 bg-black hover:bg-neutral-800 text-white text-[9px] font-mono font-black uppercase tracking-widest border border-black rounded-none cursor-pointer transition-colors text-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
                                    >
                                      OVERSIGHT CHAMBER AUDIT
                                    </button>
                                  )}

                                  {student.status === 'Senate Verified' && (
                                    <button
                                      onClick={() => handleDispatchOfficialEmail(student.id)}
                                      disabled={dispatchingId === student.id}
                                      className="py-2 px-3 bg-[#D43F33] hover:bg-black text-white text-[9px] font-mono font-black uppercase tracking-widest border border-black rounded-none cursor-pointer transition-colors text-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none disabled:bg-neutral-300 disabled:shadow-none disabled:border-neutral-300 pointer-events-auto"
                                    >
                                      {dispatchingId === student.id ? (
                                        <span className="flex items-center justify-center gap-1.5">
                                          <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping"></span> Drafting letter...
                                        </span>
                                      ) : (
                                        <span className="flex items-center justify-center gap-1">
                                          <Send className="h-3 w-3" /> Dispatch Parent Email
                                        </span>
                                      )}
                                    </button>
                                  )}

                                  {student.status === 'Dispatched' && (
                                    <button
                                      onClick={() => setViewingEmailStudent(student)}
                                      className="py-1.5 px-3 bg-white hover:bg-neutral-100 text-black border-2 border-black rounded-none text-[9px] font-mono font-black uppercase tracking-wider cursor-pointer transition-colors shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                                    >
                                      <Eye className="h-3 w-3 inline mr-1" /> View Official Transcript
                                    </button>
                                  )}

                                  {/* Secondary modifications (edit/expel) row */}
                                  <div className="flex justify-between mt-1 text-[9px] font-mono uppercase tracking-wide border-t border-black/10 pt-1.5 text-black">
                                    <button
                                      onClick={() => {
                                        setEditingStudent(student);
                                        setIsFormOpen(true);
                                      }}
                                      className="hover:text-[#D43F33] font-bold flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Edit className="h-2.5 w-2.5" /> Edit Profile
                                    </button>
                                    <button
                                      onClick={() => handleDeleteStudent(student.id, student.name)}
                                      className="hover:text-[#D43F33] font-bold flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Trash2 className="h-2.5 w-2.5" /> Expel
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB VIEW 3: SENATE VERIFICATION CHAMBER */}
            {activeTab === 'senate' && (
              <div className="space-y-8">
                {/* Board Room info banner - High Contrast Artistic Poster styling */}
                <div className="bg-black border-[6px] border-[#D43F33] p-8 text-[#FDFCFB] rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
                  <div>
                    <h3 className="text-2xl md:text-3xl font-serif italic text-white flex items-center gap-3">
                      <Users className="h-6 w-6 text-[#D43F33] stroke-[2.5]" />
                      Academic Senate Committee Executive Session
                    </h3>
                    <p className="text-xs text-white/70 max-w-xl mt-3 leading-relaxed font-sans">
                      This formal portal is strictly restricted to Academic Senate Committee chairs and members. Review raw academic scores drafts submitted by the School of Computing Registrar, insert regulatory guidelines, sign with credentials verification, and authorize AI parent transmission.
                    </p>
                  </div>
                  <div className="flex-shrink-0 bg-[#D43F33] text-white px-5 py-4 border-2 border-black rounded-none shadow-[3px_3px_0px_0px_rgba(255,255,255,1)] font-mono text-center">
                    <div className="text-[9px] font-black uppercase tracking-widest text-[#1A1A1A]">Senate Authority Status</div>
                    <div className="font-mono font-black text-sm mt-1 uppercase tracking-wide">SESSION ACTIVE</div>
                  </div>
                </div>

                {/* Queue of reviews represented as a stark document package list */}
                <div className="bg-white border-4 border-black rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
                  <div className="p-5 bg-black border-b border-black text-white font-mono flex justify-between items-center">
                    <h4 className="text-[10px] font-black uppercase tracking-wider">
                      Senate Review Agenda Items ({students.filter(s => s.status === 'Pending Verification').length} Pending Board Session)
                    </h4>
                    <span className="text-[10px] font-bold bg-[#D43F33] text-white px-2 py-0.5">HIGH TABLE PREVIEW</span>
                  </div>

                  <div className="divide-y-2 divide-black">
                    {students.filter(s => s.status === 'Pending Verification').length === 0 ? (
                      <div className="p-16 text-center text-[#1A1A1A]/60 flex flex-col items-center justify-center bg-white">
                        <CheckCircle className="h-12 w-12 text-[#D43F33] mb-4 stroke-[2]" />
                        <h4 className="text-lg font-serif italic font-bold text-black font-semibold">Chamber Docket is Cleared</h4>
                        <p className="text-xs text-black/60 mt-2 max-w-sm leading-relaxed font-sans">
                          All submitted departmental scores sheets have successfully undergone senate validation and are cleared for parent transmittal letter delivery.
                        </p>
                      </div>
                    ) : (
                      students.filter(s => s.status === 'Pending Verification').map(student => {
                        const gpa = calculateGPA(student.courses);
                        return (
                          <div key={student.id} className="p-6 flex flex-col md:flex-row items-stretch justify-between gap-8 hover:bg-[#FDFCFB] odd:bg-neutral-50/40 transition">
                            <div className="space-y-3">
                              <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 border border-black bg-black text-white text-[9px] font-mono font-black uppercase tracking-wider">
                                  {student.major} DEPT
                                </span>
                                <span className="text-[10px] font-mono font-black text-black opacity-60">{student.level} LEVEL</span>
                              </div>
                              <h3 className="text-xl font-serif italic text-black font-black leading-tight">
                                {student.name}
                              </h3>
                              <p className="text-xs font-mono text-black/60 font-bold uppercase">{student.regNumber} • Parent Warden: {student.parentName} ({student.parentEmail})</p>
                              
                              {/* Inline mini result cards */}
                              <div className="flex gap-2 flex-wrap pt-2">
                                {student.courses.map((c, i) => (
                                  <span key={i} className="px-2.5 py-1 bg-white border border-black text-[10px] font-mono text-black font-bold flex items-center gap-1.5" title={c.title}>
                                    <strong>{c.code}:</strong> {c.score}% ({c.grade})
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-col justify-between items-end gap-6 min-w-[240px] border-l md:border-l-2 md:border-black/10 md:pl-6">
                              <div className="text-right w-full">
                                <div className="text-[9px] font-mono font-black text-black/50 uppercase tracking-widest">Calculated GPA</div>
                                <div className="text-3xl font-serif italic font-black text-black mt-1">{gpa.toFixed(2)}</div>
                                <div className="text-[9px] font-mono font-black text-[#D43F33] uppercase tracking-wider mt-1">
                                  {gpa >= 4.5 ? '🏆 FIRST CLASS MODEL' : gpa >= 3.5 ? 'SECOND CLASS UPPER' : gpa >= 2.0 ? 'SATISFACTORY STANDING' : '⚠️ HIGH RISK PROBATION'}
                                </div>
                              </div>

                              <button
                                onClick={() => {
                                  setReviewingStudent(student);
                                  setSenateComments(student.senateComments || "");
                                }}
                                className="w-full py-3 bg-black hover:bg-[#D43F33] text-white text-[10px] font-mono font-black uppercase tracking-widest rounded-none transition-colors border-2 border-black text-center cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
                              >
                                Review, Write Comment &amp; Approve
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB VIEW 4: PARENT LOG DISPATCH SYSTEM AND EMAIL CLIENT SIMULATOR */}
            {activeTab === 'mailbox' && (
              <ParentInbox 
                logs={communications} 
                onRefresh={syncAllData} 
                onSendFeedback={handleSendParentFeedback}
                studentsMap={studentsMap}
              />
            )}
          </>
        )}
      </main>

      {/* FOOTER ACADEMIC STATEMENTS */}
      <footer className="bg-[#1A1A1A] text-white/50 mt-auto border-t-[6px] border-black py-8 font-mono">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-xs gap-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#D43F33] stroke-[2]" />
            <span className="font-medium text-white/80">© 2026 Federal University of Technology, Akure, School of Computing Registry.</span>
          </div>
          <div className="flex items-center gap-4 text-[9px] font-black uppercase tracking-widest text-[#D43F33]">
            <span>VIRTUS ET DOCTRINA</span>
            <span className="text-white/20">•</span>
            <span className="text-white/70">SECURE DISPATCH TERMINAL</span>
          </div>
        </div>
      </footer>

      {/* MODAL 1: STUDENT PROFILE FORM (ADD AND EDIT) */}
      {isFormOpen && (
        <StudentForm
          student={editingStudent}
          onSave={handleSaveStudent}
          onClose={() => {
            setIsFormOpen(false);
            setEditingStudent(null);
          }}
        />
      )}
      {reviewingStudent && (
        <div className="fixed inset-0 bg-[#1A1A1A]/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#FDFCFB] border-[6px] border-black rounded-none shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header banner brand */}
            <div className="bg-black pb-6 p-6 text-[#FDFCFB] relative border-b-4 border-[#D43F33]">
              <div className="absolute right-6 top-6 bg-[#D43F33] text-white p-2 border border-black">
                <School className="h-5 w-5 stroke-[2]" />
              </div>
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#D43F33] border border-[#D43F33] px-2.5 py-0.5 inline-block">
                Official Senate Reviewing Docket
              </span>
              <h3 className="text-2xl font-serif italic mt-3 font-semibold text-white">
                Review Result Record sheets: <span className="text-white underline decoration-[#D43F33] decoration-2">{reviewingStudent.name}</span>
              </h3>
              <p className="text-[10px] font-mono uppercase tracking-wide text-white/60 mt-1">{reviewingStudent.regNumber} • Department of {reviewingStudent.major === "CSC" ? "Computer Science" : "Software Engineering"}</p>
            </div>

            {/* Layout parameters */}
            <form onSubmit={handleVerifyVerdict} className="p-6 space-y-6">
              <div className="space-y-3">
                <h4 className="text-[10px] font-mono font-black uppercase text-black/60 tracking-widest">
                  Verified Exam Grades Record Cards
                </h4>
                
                {/* Result cards grid with heavy border */}
                <div className="border-2 border-black rounded-none overflow-hidden bg-white">
                  <table className="w-full text-left text-xs divide-y border-b border-black divide-black">
                    <thead className="bg-[#1A1A1A] text-white font-mono text-[9px] uppercase tracking-wider">
                      <tr>
                        <th className="p-2.5 border-r border-black/20 text-white font-black">Code</th>
                        <th className="p-2.5 border-r border-black/20 text-white font-black">Course Name</th>
                        <th className="p-2.5 border-r border-black/20 text-white font-black">Units</th>
                        <th className="p-2.5 border-r border-black/20 text-white font-black">Score</th>
                        <th className="p-2.5 text-center text-white font-black">Audit Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10 font-mono font-semibold text-[11px] text-black">
                      {reviewingStudent.courses.map((c, i) => (
                        <tr key={i} className="hover:bg-neutral-50">
                          <td className="p-2.5 border-r border-black/10 font-bold text-[#D43F33]">{c.code}</td>
                          <td className="p-2.5 border-r border-black/10 truncate max-w-[200px] text-black font-sans">{c.title}</td>
                          <td className="p-2.5 border-r border-black/10 text-black/70">{c.units} Credits</td>
                          <td className="p-2.5 border-r border-black/10 font-bold">{c.score}%</td>
                          <td className="p-2.5 text-center">
                            <span className={`px-2 py-0.5 border border-black text-[9px] font-black uppercase ${
                              c.grade === 'A' ? 'bg-black text-white' :
                              c.grade === 'B' ? 'bg-neutral-100 text-black' :
                              c.grade === 'C' ? 'bg-[#FDFCFB] text-black border-dashed' : 
                              'bg-[#D43F33] text-white'
                            }`}>
                              {c.grade}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-between items-center bg-black text-[#FDFCFB] p-4 border-2 border-black">
                  <span className="text-[10px] font-mono uppercase font-black text-white/60 tracking-wider">Calculated Transcript CGPA</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-black text-white">{calculateGPA(reviewingStudent.courses).toFixed(2)} / 5.00</span>
                    <span className="text-white/30">|</span>
                    <span className="text-[10px] font-serif italic font-bold text-[#D43F33]">
                      {calculateGPA(reviewingStudent.courses) >= 4.5 ? '1st Class division' : calculateGPA(reviewingStudent.courses) >= 3.5 ? '2nd Upper division' : 'Pass division'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Senate Official Decisions */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-mono font-black uppercase tracking-widest text-black mb-1 flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5 text-[#D43F33] stroke-[2]" />
                    Senate Resolution &amp; Parent Advisory Directive <span className="text-[#D43F33] font-bold">*</span>
                  </label>
                  <p className="text-[10px] text-black/60 mb-2 leading-relaxed">Compose personalized advisory guidelines outlining specific remedial strategies or celebratory praise. These are compiled using server Gemini models and sent instantly to the ward parent.</p>
                  <textarea
                    placeholder='e.g., "Senate officially signs off on results. Congratulations on first-class performance. Ward recommended for HOD credit list," or "Parent counseling advised due to failure in MATH code." '
                    rows={3}
                    value={senateComments}
                    onChange={(e) => setSenateComments(e.target.value)}
                    className="w-full text-xs bg-white border-2 border-black rounded-none p-3 focus:outline-none focus:bg-black focus:text-white transition-colors resize-none font-mono font-bold leading-relaxed"
                    required
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono font-black uppercase tracking-widest text-black mb-1">Senate Signoff Credentials</label>
                    <input
                      type="text"
                      value={senateVerifiedBy}
                      onChange={(e) => setSenateVerifiedBy(e.target.value)}
                      className="w-full text-xs bg-white border-2 border-black rounded-none p-2.5 focus:outline-none focus:bg-black focus:text-white transition-colors font-mono font-black"
                      placeholder="e.g. Registrar Of Council / School Dean"
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <p className="text-[9px] text-black/60 leading-relaxed font-mono">
                      * Validation records a cryptographic timesheet log, signs student profile registry, and releases the ward file packet immediately for parent communication.
                    </p>
                  </div>
                </div>
              </div>

              {/* Verdict buttons */}
              <div className="pt-4 border-t border-black/10 flex flex-col sm:flex-row justify-between items-center gap-4">
                <button
                  type="button"
                  onClick={handleRejectVerdict}
                  title="Expel back to Draft sheet with correction criticism"
                  className="w-full sm:w-auto px-5 py-2.5 text-[10px] font-mono font-black uppercase text-[#D43F33] hover:text-white bg-white hover:bg-[#D43F33] border-2 border-[#D43F33] rounded-none cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(212,63,51,0.2)]"
                >
                  ✖ Reject &amp; Request Audit
                </button>

                <div className="flex gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setReviewingStudent(null);
                      setSenateComments("");
                    }}
                    className="px-5 py-2.5 text-[10px] font-mono font-black uppercase text-black bg-white border-2 border-black rounded-none hover:bg-neutral-100 cursor-pointer w-full sm:w-auto text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 text-[10px] font-mono font-black uppercase text-white bg-black hover:bg-[#D43F33] border-2 border-black rounded-none cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none w-full sm:w-auto text-center"
                  >
                    ✓ Authorize Verification SIGN-OFF
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: VIEW DISPATCHED OFFICIAL EMAIL DETAILS */}
      {viewingEmailStudent && (
        <div className="fixed inset-0 bg-[#1A1A1A]/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[#FDFCFB] border-[6px] border-black rounded-none shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[calc(100vh-80px)]">
            <div className="bg-black text-[#FDFCFB] p-5 flex items-center justify-between border-b-4 border-[#D43F33]">
              <div>
                <span className="text-[9px] font-mono font-black uppercase bg-[#D43F33] text-white px-2.5 py-0.5 border border-black inline-block">
                  ✓ DISPATCHED TO PARENT EMAIL
                </span>
                <h3 className="text-xl font-serif italic text-white font-black mt-1">Official Academic Sheet: {viewingEmailStudent.name}</h3>
              </div>
              <button 
                onClick={() => setViewingEmailStudent(null)}
                className="text-white/70 hover:text-[#D43F33] p-1.5 hover:bg-neutral-800 border border-transparent hover:border-black transition cursor-pointer"
              >
                <X className="h-6 w-6 stroke-[2]" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto bg-[#F5F4F0] space-y-6">
              <div className="p-4 bg-white border-2 border-black rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-1.5 text-xs font-mono font-semibold text-black">
                <div><span className="font-black text-[#D43F33] uppercase">Parent Recipient:</span> {viewingEmailStudent.parentName} ({viewingEmailStudent.parentEmail})</div>
                <div><span className="font-black text-[#D43F33] uppercase">Transmission Log:</span> {viewingEmailStudent.dispatchedAt ? new Date(viewingEmailStudent.dispatchedAt).toLocaleString() : 'N/A'}</div>
                <div><span className="font-black text-[#D43F33] uppercase">Verified GPA Score:</span> <span className="font-bold underline decoration-2 decoration-black">{calculateGPA(viewingEmailStudent.courses).toFixed(2)} / 5.00</span></div>
              </div>

              {/* Letterhead Frame */}
              <div className="bg-white border-2 border-black rounded-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] p-8 max-w-xl mx-auto relative overflow-hidden font-sans text-xs text-black leading-relaxed whitespace-pre-wrap">
                {/* Visual Watermark */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.03] select-none pointer-events-none">
                  <Building2 className="h-72 w-72" />
                </div>
                
                {/* Header Graphic */}
                <div className="border-b-[3px] border-black pb-4 mb-6 text-center font-bold text-black font-serif">
                  <h4 className="text-base font-black tracking-tight uppercase">FEDERAL UNIVERSITY OF TECHNOLOGY, AKURE</h4>
                  <p className="text-[9px] uppercase tracking-widest font-mono text-black/60 mt-1">School of Computing Registrar Office</p>
                </div>

                {viewingEmailStudent.dispatchedLetter || "Transcript generation content corrupt on registry cache. Trigger Redispatch from ledger controller tab."}
              </div>
            </div>

            <div className="p-4 bg-white border-t-2 border-black flex justify-end">
              <button
                onClick={() => setViewingEmailStudent(null)}
                className="px-6 py-3 bg-black hover:bg-[#D43F33] border-2 border-black text-white text-[10px] font-mono font-black uppercase tracking-widest rounded-none cursor-pointer transition-colors shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
              >
                Close Copy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
