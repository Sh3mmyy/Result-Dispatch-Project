import React, { useState } from 'react';
import { CommLog } from '../types';
import { Mail, MailOpen, BookOpen, Clock, Reply, ShieldCheck, Printer, Send } from 'lucide-react';

interface ParentInboxProps {
  logs: CommLog[];
  onRefresh: () => void;
  onSendFeedback: (studentId: string, feedbackText: string) => Promise<void>;
  studentsMap: Record<string, any>;
}

export default function ParentInbox({ logs, onRefresh, onSendFeedback, studentsMap }: ParentInboxProps) {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(logs[0]?.id || null);
  const [parentFilter, setParentFilter] = useState<string>("all");
  const [replyText, setReplyText] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  // Extract all unique parent emails/names who have received results for the filtering dropdown
  const uniqueParents = Array.from(new Set(logs.map(log => JSON.stringify({ email: log.recipientEmail, name: log.recipientName }))),
    str => JSON.parse(str)
  );

  const filteredLogs = parentFilter === "all" 
    ? logs 
    : logs.filter(log => log.recipientEmail === parentFilter);

  const selectedLog = logs.find(log => log.id === (selectedLogId || (filteredLogs[0]?.id)));

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedLog) return;

    setIsReplying(true);
    try {
      await onSendFeedback(selectedLog.studentId, `Parent Feedback (${selectedLog.recipientName}): "${replyText}"`);
      setReplySuccess(true);
      setReplyText("");
      setTimeout(() => {
        setReplySuccess(false);
      }, 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsReplying(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-[#FDFCFB] border-4 border-black rounded-none shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden h-[calc(100vh-220px)] flex flex-col">
      {/* Inbox Header */}
      <div className="bg-black text-[#FDFCFB] px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-4 border-black">
        <div>
          <h2 className="text-2xl font-serif italic text-white flex items-center gap-2.5">
            <Mail className="h-6 w-6 text-[#D43F33] stroke-[2]" />
            Parent Mailbox Environment (Academic Dispatch Simulator)
          </h2>
          <p className="text-xs text-white/70 mt-1 font-sans">
            Simulate a parent receiving, viewing, and acknowledging the Academic Senate verified transcript and regulatory briefs.
          </p>
        </div>
        
        {/* Selector lookup */}
        <div className="flex items-center gap-3">
          <label className="text-[10px] text-white font-mono uppercase tracking-wider whitespace-nowrap">Filter Inbox View:</label>
          <select 
            value={parentFilter} 
            onChange={(e) => {
              setParentFilter(e.target.value);
              setSelectedLogId(null); // reset selected
            }}
            className="text-xs bg-white text-black border-2 border-black rounded-none px-3.5 py-1.5 focus:outline-none focus:bg-black focus:text-white cursor-pointer transition-colors font-mono font-black shadow-[2px_2px_0px_0px_rgba(215,63,51,0.5)]"
          >
            <option value="all" className="bg-[#1A1A1A] text-white">📧 View All Records ({logs.length})</option>
            {uniqueParents.map((p, i) => (
              <option key={i} value={p.email} className="bg-[#1A1A1A] text-white">👨‍👩‍👧 {p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 bg-[#F5F4F0] text-center">
          <div className="bg-white border-2 border-black p-5 rounded-none mb-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <Mail className="h-12 w-12 text-[#D43F33] stroke-[1.5]" />
          </div>
          <h3 className="text-xl font-serif italic font-bold text-black">No Dispatched Official Letters</h3>
          <p className="text-xs text-black/60 max-w-sm mt-2 leading-relaxed">
            Scores lists must be audited and verified first by the University Senate Executive Committee, then dispatched from the principal Ledger.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x-4 md:divide-black overflow-hidden bg-white">
          {/* Email List Column info */}
          <div className="w-full md:w-96 flex flex-col bg-[#F5F4F0] h-1/2 md:h-full overflow-y-auto">
            <div className="p-4 bg-black text-white text-[10px] font-mono font-black uppercase tracking-wider flex justify-between items-center border-b border-black">
              <span>Warden Inboxes ({filteredLogs.length} Records)</span>
              <button 
                onClick={onRefresh}
                className="text-[9px] bg-[#D43F33] text-white border border-black px-2 py-0.5 font-bold uppercase transition hover:bg-neutral-800"
              >
                Sync Registry
              </button>
            </div>
            <div className="divide-y divide-black/10">
              {filteredLogs.map((log) => {
                const isSelected = selectedLog?.id === log.id;
                const student = studentsMap[log.studentId];
                return (
                  <button
                    key={log.id}
                    onClick={() => {
                      setSelectedLogId(log.id);
                      setReplyText("");
                    }}
                    className={`w-full text-left p-4 hover:bg-[#FDFCFB] transition-colors flex items-start gap-3 relative cursor-pointer ${
                      isSelected ? 'bg-white border-r-[6px] border-[#D43F33]' : 'bg-[#F5F4F0]/60'
                    }`}
                  >
                    <div className={`mt-1 p-2 border border-black rounded-none ${
                      isSelected ? 'bg-[#D43F33] text-white' : 'bg-white text-black/60'
                    }`}>
                      {isSelected ? <MailOpen className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-mono font-black text-black truncate">
                          {log.recipientName}
                        </span>
                        <span className="text-[9px] font-mono font-bold text-black/50 whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="text-[11px] font-serif italic font-bold text-black truncate">
                        Re: Verified Report Card [{log.studentName}]
                      </div>
                      <p className="text-[10px] font-mono text-black/60 line-clamp-2 leading-relaxed mt-1">
                        Subject of MTU Official Transmittal Sheet verified by Academic Registry...
                      </p>
                      {student && (
                        <div className="mt-2.5">
                          <span className="px-2 py-0.5 border border-black bg-black text-white text-[8px] font-mono font-black uppercase tracking-wider">
                            {student.major} • LEVEL {student.level}
                          </span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email Preview Pane */}
          <div className="flex-1 flex flex-col h-1/2 md:h-full overflow-hidden bg-white">
            {selectedLog ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Email Header Metadata */}
                <div className="p-6 bg-white border-b-2 border-black flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 bg-black text-white border border-black text-[9px] font-mono font-black uppercase tracking-widest flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" /> Formal Transcript Copy
                      </span>
                      <span className="text-black/35 font-bold">|</span>
                      <span className="text-[10px] font-mono font-bold text-black/60 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Sent: {new Date(selectedLog.timestamp).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <h3 className="text-xl font-serif italic font-black text-black mt-2 leading-tight">
                      {selectedLog.subject}
                    </h3>
                    <div className="mt-3.5 space-y-1 text-xs font-mono font-semibold text-black/85">
                      <div>
                        <span className="font-black text-[#D43F33] uppercase">Sender Office:</span> University Senate Academic Registry &lt;registrar-verification@mtu.edu.ng&gt;
                      </div>
                      <div>
                        <span className="font-black text-[#D43F33] uppercase">Recipient Parent:</span> {selectedLog.recipientName} &lt;<span className="underline decoration-black decoration-1">{selectedLog.recipientEmail}</span>&gt;
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handlePrint}
                    className="self-end md:self-center px-4 py-2 border-2 border-black bg-white hover:bg-neutral-50 text-[10px] font-mono font-black uppercase tracking-widest text-[#1A1A1A] transition flex items-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                    title="Print Verification Document"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Letter
                  </button>
                </div>

                {/* Email Content Frame */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#F5F4F0]">
                  <div className="max-w-xl mx-auto bg-white border-2 border-black rounded-none shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-8 md:p-11 relative overflow-hidden print:border-0 print:shadow-none print:p-0">
                    
                    {/* Security Watermark Background Icon */}
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none select-none">
                      <BookOpen className="h-96 w-96 text-black" />
                    </div>

                    {/* MTU Header Graphic Letterhead */}
                    <div className="border-b-[3px] border-black pb-4 mb-6 text-center font-serif">
                      <h4 className="text-base md:text-lg font-black tracking-widest text-black">
                        MOUNTAIN TOP UNIVERSITY
                      </h4>
                      <p className="text-[9px] uppercase font-bold tracking-widest font-mono text-black/60 mt-1">
                        Academic Senate Registry Board • Student Records
                      </p>
                      <p className="text-[7.5px] font-mono text-black/40 mt-0.5">
                        Kilometre 12, Lagos-Ibadan Expressway, Makogi Oba, Ogun State, Nigeria • registry@mtu.edu.ng
                      </p>
                    </div>

                    {/* Official Letter Body */}
                    <div className="text-black text-xs font-sans whitespace-pre-wrap leading-relaxed space-y-4 font-normal">
                      {selectedLog.content}
                    </div>

                    {/* Security Stamp/Signoff Footer Banner */}
                    <div className="mt-8 pt-6 border-t-2 border-black flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] text-black/50 gap-4">
                      <div className="flex items-center gap-1 bg-black text-white px-2.5 py-1 border border-black font-mono font-black text-[9px] uppercase tracking-wider">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#D43F33]" /> GENUINE SENATE TRANSCRIPT
                      </div>
                      <div className="font-mono text-[9px] text-[#1A1A1A] border-2 border-dashed border-black/40 p-1 bg-[#FDFCFB] font-bold">
                        REF NO: MTU-DISP-{selectedLog.id.split('-').pop()?.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {/* Reply Form */}
                  <div className="max-w-xl mx-auto mt-6 bg-[#FCFAF2] border-2 border-black rounded-none p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <h4 className="text-[10px] font-mono font-black uppercase text-black tracking-widest flex items-center gap-2 mb-3">
                      <Reply className="h-3.5 w-3.5 text-[#D43F33] stroke-[2.5]" />
                      Direct Parent Feedback (Notify Academic Advisors)
                    </h4>
                    
                    {replySuccess ? (
                      <div className="p-4 bg-black text-[#FDFCFB] text-xs font-mono font-black rounded-none border-2 border-[#D43F33]">
                        ✓ Your acknowledgement packet comment has been registered on the Academic Advising file registry successfully.
                      </div>
                    ) : (
                      <form onSubmit={handleReplySubmit} className="space-y-3.5">
                        <textarea
                          placeholder={`Reply as parent ${selectedLog.recipientName} (e.g., "Received with thanks. I will sit with my ward to schedule the recommended tutor reviews.")`}
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          className="w-full text-xs placeholder-black/40 bg-white border-2 border-black rounded-none p-3 focus:outline-none focus:bg-black focus:text-white transition-colors resize-none font-mono font-semibold leading-relaxed"
                        ></textarea>
                        
                        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
                          <p className="text-[10px] font-mono font-bold text-black/60">
                            Representative: <span className="underline decoration-1 font-black text-black">{selectedLog.recipientEmail}</span>
                          </p>
                          <button
                            type="submit"
                            disabled={isReplying || !replyText.trim()}
                            className="px-5 py-2.5 bg-black hover:bg-[#D43F33] disabled:opacity-40 disabled:cursor-not-allowed text-white text-[10px] font-mono font-black uppercase tracking-widest rounded-none border-2 border-black cursor-pointer transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:shadow-none"
                          >
                            <Send className="h-3.5 w-3.5 inline mr-1" /> {isReplying ? 'Transmitting...' : 'Submit Feedback'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-black/40 font-mono text-center p-6">
                <p className="text-xs font-black uppercase tracking-wider">Select a formal transmittal sheet to preview</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
