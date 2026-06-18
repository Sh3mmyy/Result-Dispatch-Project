export interface Course {
  code: string;
  title: string;
  units: number;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
}

export type StudentStatus = 'Draft' | 'Pending Verification' | 'Senate Verified' | 'Dispatched';

export interface Student {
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
  status: StudentStatus;
  senateComments?: string;
  senateVerifiedAt?: string;
  senateVerifiedBy?: string;
  dispatchedAt?: string;
  dispatchedLetter?: string;
}

export interface CommLog {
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
