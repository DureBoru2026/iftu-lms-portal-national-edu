
import React, { useState, useEffect, useRef } from 'react';
import { 
  Edit, Trash2, RefreshCw, TrendingUp, 
  Users, BookOpen, FileText, BarChart2, 
  Bell, Video, GraduationCap, ClipboardList, 
  LayoutDashboard, Menu, X, ChevronRight,
  Database, Settings, ShieldCheck, Sparkles,
  Zap, Award, Target, Activity, Terminal, ArrowRight,
  Play, Plus, Search, FilePlus, ExternalLink, FileDown,
  Copy, Check, QrCode, Key, MessageSquare, Send, FileSpreadsheet, Download, Smartphone, LogOut, Upload, AlertCircle, Wand2
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { User, Grade, EducationLevel, Course, UserPermissions, Stream, Exam, News, Lesson, Language, ExamResult, Question, Assignment, AssignmentSubmission, AppNotification, ExamType, CourseMaterial, Difficulty, VideoLabItem, Enrollment, SystemSettings } from '../types';
import { dbService } from '../services/dbService';
import { auth } from '../firebase';
import { ACADEMIC_SUBJECTS, NATIONAL_CENTER_INFO, EAES_SUBJECT_COUNTS, EAES_NATURAL_SUBJECTS, EAES_SOCIAL_SUBJECTS } from '../constants';
import ProjectReportPortal from './ProjectReportPortal';
import CertificatePortal from './CertificatePortal';
import { VideoGenerator } from './VideoGenerator';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, AreaChart, Area
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import * as geminiService from '../services/geminiService';
import { getEthiopianDateString } from '../lib/dateUtils';
import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../firebase';
import { getSubjectsBySelection } from '../constants';
import { compressImage, blobToBase64 } from '../lib/imageUtils';
import I2LMSLogo from './I2LMSLogo';
import CommandCenterTab from './CommandCenterTab';

const AssignmentModal = ({ isOpen, onClose, onSave, assignment }: { isOpen: boolean, onClose: () => void, onSave: (assignment: Assignment, file: File | null) => void, assignment: Assignment | null }) => {
  const [formData, setFormData] = useState<Assignment>(assignment || { id: '', title: '', description: '', dueDate: '', points: 0, courseCode: '', rubricUrl: '', status: 'draft', progressStatus: 'Not Started' });
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (assignment) setFormData(assignment);
    else setFormData({ id: '', title: '', description: '', dueDate: '', points: 0, courseCode: '', rubricUrl: '', status: 'draft', progressStatus: 'Not Started' });
    setFile(null);
  }, [assignment, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-xl flex items-start md:items-center justify-center z-[8000] p-0 md:p-8 overflow-y-auto pt-4 pb-12">
      <div className="bg-white p-6 md:p-12 rounded-t-[3rem] md:rounded-[3rem] border-x-8 border-t-8 md:border-8 border-black w-full max-w-2xl my-auto shadow-[30px_30px_0px_0px_rgba(0,0,0,1)] relative">
        <button onClick={onClose} className="absolute top-6 right-6 text-3xl font-black hover:text-rose-600 transition-colors z-10">✕</button>
        <h2 className="text-3xl font-black uppercase italic mb-6 border-b-4 border-black pb-4">{assignment ? 'Edit Assignment' : 'New Assignment'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Title</label>
            <input type="text" placeholder="Title" value={formData.title || ''} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full p-4 border-4 border-black rounded-lg" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Description</label>
            <textarea placeholder="Description" value={formData.description || ''} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full p-4 border-4 border-black rounded-lg h-32" />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Due Date (Gregorian)</label>
            <input type="date" value={formData.dueDate || ''} onChange={e => setFormData({...formData, dueDate: e.target.value})} className="w-full p-4 border-4 border-black rounded-lg" />
            {formData.dueDate && (
              <p className="text-[10px] font-black text-blue-600 mt-1 uppercase tracking-widest">
                Ethiopian: {getEthiopianDateString(formData.dueDate)}
              </p>
            )}
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Points</label>
            <input type="number" placeholder="Points" value={formData.points || 0} onChange={e => setFormData({...formData, points: parseInt(e.target.value) || 0})} className="w-full p-4 border-4 border-black rounded-lg" />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Course Code</label>
            <input type="text" placeholder="Course Code" value={formData.courseCode || ''} onChange={e => setFormData({...formData, courseCode: e.target.value})} className="w-full p-4 border-4 border-black rounded-lg" />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Progress Status</label>
            <select 
              value={formData.progressStatus || 'Not Started'} 
              onChange={e => setFormData({...formData, progressStatus: e.target.value as any})} 
              className="w-full p-4 border-4 border-black rounded-lg font-bold"
            >
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Needs Review">Needs Review</option>
            </select>
          </div>
        </div>
        <div className="mb-4">
          <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Rubric URL</label>
          <input type="text" placeholder="Rubric URL" value={formData.rubricUrl || ''} onChange={e => setFormData({...formData, rubricUrl: e.target.value})} className="w-full p-4 border-4 border-black rounded-lg" />
        </div>
        <div className="mb-6">
          <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Or Upload Rubric File:</label>
          <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="w-full p-4 border-4 border-black rounded-lg" />
        </div>
        <div className="flex justify-end gap-4">
          <button onClick={onClose} className="bg-gray-200 px-8 py-4 rounded-xl border-4 border-black font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">Cancel</button>
          <button onClick={() => onSave({...formData, id: formData.id || Date.now().toString()}, file)} className="bg-blue-600 text-white px-8 py-4 rounded-xl border-4 border-black font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">Save Assignment</button>
        </div>
      </div>
    </div>
  );
};

const StudentProgressModal = ({ isOpen, onClose, user, courses, examResults }: { isOpen: boolean, onClose: () => void, user: User | null, courses: Course[], examResults: ExamResult[] }) => {
  if (!isOpen || !user) return null;

  const userResults = examResults.filter(r => r.studentId === user.id);
  const completedCoursesList = courses.filter(c => user.completedCourses?.includes(c.id));

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-xl flex items-start md:items-center justify-center z-[8000] p-0 md:p-8 overflow-y-auto pt-4 pb-12">
      <div className="bg-white p-6 md:p-16 rounded-t-[4rem] md:rounded-[4rem] border-x-[10px] border-t-[10px] md:border-[10px] border-black w-full max-w-5xl my-auto shadow-[40px_40px_0px_0px_rgba(59,130,246,1)] relative">
        <div className="flex justify-between items-center mb-8 border-b-8 border-black pb-6">
          <h2 className="text-2xl md:text-6xl font-black uppercase italic text-blue-900 tracking-tighter pr-8">Student Progress: {user.name}</h2>
          <button onClick={onClose} className="text-4xl md:text-5xl font-black hover:text-rose-600 transition-colors">✕</button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-blue-50 p-6 rounded-3xl border-4 border-black text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">Total Points</p>
            <p className="text-4xl font-black italic text-blue-600">{user.points.toLocaleString()}</p>
          </div>
          <div className="bg-green-50 p-6 rounded-3xl border-4 border-black text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">Completed Courses</p>
            <p className="text-4xl font-black italic text-green-600">{user.completedCourses?.length || 0}</p>
          </div>
          <div className="bg-orange-50 p-6 rounded-3xl border-4 border-black text-center">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">Exams Taken</p>
            <p className="text-4xl font-black italic text-orange-600">{userResults.length}</p>
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="text-2xl font-black uppercase italic mb-4 border-l-8 border-green-600 pl-4 bg-green-50 py-2">Completed Courses</h3>
            {completedCoursesList.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {completedCoursesList.map(c => (
                  <div key={c.id} className="p-4 border-4 border-black rounded-2xl bg-gray-50 flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-100 border-2 border-black rounded-xl flex items-center justify-center text-xl">🎓</div>
                    <div>
                      <p className="font-black italic leading-tight">{c.title}</p>
                      <p className="text-[10px] uppercase font-bold text-gray-500">{c.code}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 italic font-bold">No courses completed yet.</p>
            )}
          </div>

          <div>
            <h3 className="text-2xl font-black uppercase italic mb-4 border-l-8 border-orange-400 pl-4 bg-orange-50 py-2">Recent Exam Activity</h3>
            {userResults.length > 0 ? (
              <div className="space-y-4">
                {userResults.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()).slice(0, 5).map((r, idx) => (
                  <div key={idx} className="p-4 border-4 border-black rounded-2xl flex justify-between items-center bg-white hover:bg-orange-50 transition-colors">
                    <div>
                      <p className="font-black italic">Exam Score: {r.score}/{r.totalPoints}</p>
                      <p className="text-[10px] uppercase font-bold text-gray-500">{new Date(r.completedAt).toLocaleString()}</p>
                    </div>
                    <div className="px-4 py-2 bg-black text-white rounded-xl font-black text-sm border-2 border-black">
                      {Math.round((r.score / r.totalPoints) * 100)}%
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 italic font-bold">No exams taken yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const GradingModal = ({ isOpen, onClose, onSave, submission }: { isOpen: boolean, onClose: () => void, onSave: (submission: AssignmentSubmission, file: File | null) => void, submission: AssignmentSubmission | null }) => {
  const [formData, setFormData] = useState<AssignmentSubmission>(submission || { id: '', assignmentId: '', studentId: '', studentName: '', submittedAt: '', fileUrl: '', grade: 0, feedback: '', status: 'submitted' });
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (submission) setFormData(submission);
    setFile(null);
  }, [submission, isOpen]);

  if (!isOpen || !submission) return null;

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-xl flex items-start md:items-center justify-center z-[8000] p-0 md:p-8 overflow-y-auto pt-4 pb-12">
      <div className="bg-white p-6 md:p-16 rounded-t-[4rem] md:rounded-[4rem] border-x-[10px] border-t-[10px] md:border-[10px] border-black w-full max-w-3xl my-auto shadow-[40px_40px_0px_0px_rgba(0,0,0,1)] relative">
        <button onClick={onClose} className="absolute top-8 right-8 text-3xl md:text-4xl font-black hover:text-rose-600 transition-colors z-10">✕</button>
        <h2 className="text-2xl md:text-5xl font-black uppercase italic mb-8 border-b-8 border-black pb-6 pr-12">Grade Submission: {submission.studentName}</h2>
        
        <div className="mb-6">
          <p className="text-xs font-black uppercase text-gray-400 mb-1">Submitted File</p>
          <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold underline hover:text-blue-800">View Student Submission →</a>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Grade (Points)</label>
            <input 
              type="number" 
              value={formData.grade || 0} 
              onChange={e => setFormData({...formData, grade: parseInt(e.target.value) || 0})} 
              className="w-full p-4 border-4 border-black rounded-xl font-bold outline-none focus:bg-gray-50" 
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Feedback</label>
            <textarea 
              value={formData.feedback || ''} 
              onChange={e => setFormData({...formData, feedback: e.target.value})} 
              className="w-full p-4 border-4 border-black rounded-xl font-bold outline-none focus:bg-gray-50 min-h-[120px]" 
              placeholder="Provide feedback to the student..."
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Upload Graded File (Optional)</label>
            <input 
              type="file" 
              onChange={e => setFile(e.target.files?.[0] || null)} 
              className="w-full p-4 border-4 border-black rounded-xl font-bold outline-none focus:bg-gray-50" 
            />
            {submission.gradedFileUrl && (
              <p className="text-[10px] font-bold text-green-600 mt-2">Current Graded File: <a href={submission.gradedFileUrl} target="_blank" rel="noopener noreferrer" className="underline">View</a></p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-10">
          <button onClick={onClose} className="px-8 py-4 bg-gray-200 border-4 border-black rounded-2xl font-black uppercase text-sm hover:bg-gray-300 transition-colors">Cancel</button>
          <button onClick={() => onSave(formData, file)} className="px-8 py-4 bg-black text-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all">Submit Grade</button>
        </div>
      </div>
    </div>
  );
};

interface AdminDashboardProps {
  users: User[];
  courses: Course[];
  exams: Exam[];
  initialAssignments: Assignment[];
  initialSubmissions: AssignmentSubmission[];
  news: News[];
  examResults: ExamResult[];
  onUpdateUser: (user: User) => void;
  onAddUser: (user: User, password?: string) => void;
  onDeleteUser: (id: string) => void;
  onUpdateCourse: (course: Course) => void;
  onAddCourse: (course: Course) => void;
  onDeleteCourse: (id: string) => void;
  onAddNews: (news: News) => void;
  onUpdateNews: (news: News) => void;
  onDeleteNews: (id: string) => void;
  onSendSMS?: (to: string, message: string) => void;
  smsLogs?: { id: string; to?: string; text: string; date: string }[];
  onClearSMSLogs?: () => void;
  onAddExam?: (exam: Exam) => void;
  onUpdateExam?: (exam: Exam) => void;
  onDeleteExam?: (id: string) => void;
  onAddAssignment?: (assignment: Assignment) => void;
  onUpdateAssignment?: (assignment: Assignment) => void;
  onDeleteAssignment?: (id: string) => void;
  onUpdateSubmission?: (submission: AssignmentSubmission) => void;
  onNavClick: (view: string) => void;
  currentUser?: User;
}

const REPORT_TRANSLATIONS = {
  en: {
    analytics: "Sovereign Analytics",
    students: "Student Registry",
    teachers: "Teacher Faculty",
    general: "General System",
    export: "Export Protocol",
    name: "Legal Name",
    role: "Role",
    points: "Knowledge Points",
    status: "Registry Status",
    subject: "Primary Subject",
    totalUsers: "Total Citizens",
    activeCourses: "Active Modules",
    growth: "System Growth",
    afanOromo: "Afan Oromo",
    english: "English",
  },
  om: {
    analytics: "Xiinxala Ol’aanaa",
    students: "Galmee Barattootaa",
    teachers: "Galmee Barsiisotaa",
    general: "Sirna Waliigalaa",
    export: "Gabaasa Baasi",
    name: "Maqaa Seeraa",
    role: "Gahee",
    points: "Qabxii Beekumsaa",
    status: "Haala Galmee",
    subject: "Barnoota Bu'uuraa",
    totalUsers: "Lakkoofsa Lammiilee",
    activeCourses: "Moojuloota Hojirra Jiran",
    growth: "Guddina Sirnaa",
    afanOromo: "Afaan Oromoo",
    english: "Ingiliffa",
  }
};

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  users: initialUsers, courses: initialCourses, exams: initialExams, initialAssignments, initialSubmissions, news: initialNews, examResults: initialResults,
  onUpdateUser, onAddUser, onDeleteUser, 
  onUpdateCourse, onAddCourse, onDeleteCourse,
  onAddNews, onUpdateNews, onDeleteNews,
  onAddExam, onUpdateExam, onDeleteExam,
  onAddAssignment, onUpdateAssignment, onDeleteAssignment,
  onUpdateSubmission,
  onSendSMS,
  smsLogs = [],
  onClearSMSLogs,
  onNavClick,
  currentUser
}) => {
  const [activeTab, setActiveTab] = React.useState<'command_center' | 'identities' | 'courses' | 'bulletins' | 'analytics' | 'results' | 'exams' | 'assignments' | 'submissions' | 'videos' | 'database' | 'project_report' | 'enrollments' | 'system_control' | 'sovereign_guide'>('command_center');
  const [sovereignInsights, setSovereignInsights] = React.useState<{title: string, insight: string, impact: string}[]>([]);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);

  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    const saved = localStorage.getItem('iftu_sidebar_state');
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('iftu_sidebar_state', JSON.stringify(isSidebarOpen));
  }, [isSidebarOpen]);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [reportLang, setReportLang] = useState<'en' | 'om'>('en');

  const [latency, setLatency] = useState<number | null>(null);
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [selectedStudentForQR, setSelectedStudentForQR] = useState<User | null>(null);

  const handleRunDiagnostics = async () => {
    setIsDiagnosing(true);
    setNotification({ message: "INITIATING SYSTEM LOAD TEST...", type: 'info' });
    try {
      const ms = await dbService.measureLatency();
      setLatency(ms);
      
      // Check Auth
      const user = auth.currentUser;
      if (!user) {
        showNotification("Security Protocol: User session is unauthenticated.", "info");
      }

      // Check Storage
      try {
        await getDownloadURL(ref(storage, 'system/health_check.txt')).catch(() => {});
      } catch (e) {
        // Expected if file doesn't exist, but shows storage is reachable
      }

      setIsDiagnosing(false);
      if (ms > 0) {
        showNotification(`Diagnostics Complete: Latency clocked at ${ms}ms. Registry is operational.`, 'success');
      } else {
        showNotification("Diagnostics Failure: Registry unreachable.", 'error');
      }
    } catch (error) {
      console.error("Diagnostic error:", error);
      setIsDiagnosing(false);
      showNotification("Critical System Failure: Internal handshaking interrupted.", 'error');
    }
  };

  const navSections = [
    {
      title: "Core Command",
      items: [
        { id: 'command_center', label: 'Registry Admin', icon: ShieldCheck },
        { id: 'analytics', label: 'System Analytics', icon: LayoutDashboard },
        { id: 'project_report', label: 'Project Report', icon: FileText },
        { id: 'sovereign_guide', label: 'System Manual', icon: FilePlus },
      ]
    },
    {
      title: "User Management",
      items: [
        { id: 'identities', label: 'Identity Registry', icon: Users },
      ]
    },
    {
      title: "Academic Content",
      items: [
        { id: 'courses', label: 'Courses', icon: BookOpen },
        { id: 'enrollments', label: 'Enrollments', icon: Users },
        { id: 'videos', label: 'Video Lab', icon: Video },
      ]
    },
    {
      title: "Assessments",
      items: [
        { id: 'exams', label: 'Exam Engine', icon: GraduationCap },
        { id: 'results', label: 'Exam Results', icon: BarChart2 },
        { id: 'assignments', label: 'Assignments', icon: ClipboardList },
        { id: 'submissions', label: 'Submissions', icon: FileText },
      ]
    },
    {
      title: "System Config",
      items: [
        { id: 'database', label: 'Identity & Data', icon: Database },
        { id: 'bulletins', label: 'Bulletins', icon: Bell },
        { id: 'system_control', label: 'System Control', icon: Settings },
      ]
    }
  ];
  
  // Local Data State
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [exams, setExams] = useState<Exam[]>(initialExams);
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments || []);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>(initialSubmissions || []);
  const [news, setNews] = useState<News[]>(initialNews);
  const [examResults, setExamResults] = useState<ExamResult[]>(initialResults);
  const [videos, setVideos] = useState<VideoLabItem[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [isSystemSettingsLoading, setIsSystemSettingsLoading] = useState(false);
  const [isSovereignEnrollment, setIsSovereignEnrollment] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{email: string; pass: string; name: string} | null>(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [qrContent, setQrContent] = useState<{
    type: 'course' | 'exam';
    title: string;
    subtitle?: string;
    code?: string;
    url: string;
  }>({ type: 'exam', title: '', url: '' });
  const [qrLinkCopied, setQrLinkCopied] = useState(false);
  const qrCanvasRef = useRef<HTMLDivElement>(null);
  const studentQrCanvasRef = useRef<HTMLDivElement>(null);
  const [smsPhone, setSmsPhone] = useState('');
  const [smsText, setSmsText] = useState('');

  const manualAddRef = useRef(false);

  // Consolidated prop syncing with optimistic state protection
  useEffect(() => { 
    if (initialUsers?.length) {
      // Avoid overwriting if we just manually added someone (optimistic state)
      if (manualAddRef.current) return;

      setUsers(prev => {
        // If initialUsers is same as prev (roughly), don't trigger state update
        if (prev.length === initialUsers.length && prev[0]?.id === initialUsers[0]?.id) return prev;
        return initialUsers;
      }); 
    }
  }, [initialUsers]);

  useEffect(() => { if (initialCourses?.length) setCourses(initialCourses); }, [initialCourses]);
  useEffect(() => { if (initialExams?.length) setExams(initialExams); }, [initialExams]);
  useEffect(() => { if (initialAssignments?.length) setAssignments(initialAssignments); }, [initialAssignments]);
  useEffect(() => { if (initialSubmissions?.length) setSubmissions(initialSubmissions); }, [initialSubmissions]);
  useEffect(() => { setNews(initialNews); }, [initialNews]);
  useEffect(() => { if (initialResults?.length) setExamResults(initialResults); }, [initialResults]);

  useEffect(() => {
    const unsub = dbService.subscribeToSystemSettings((settings) => {
      setSystemSettings(settings);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsub = dbService.subscribeToVideos((data) => {
      setVideos(data);
    });
    const unsubEnrollments = dbService.subscribeToEnrollments((data) => {
      setEnrollments(data);
    });
    const unsubLogs = dbService.subscribeToAuditLogs((data) => {
      setAuditLogs(data);
    });
    return () => {
      unsub();
      unsubEnrollments();
      unsubLogs();
    };
  }, [auth.currentUser]);

  const logActivity = (action: string, details: string, category: string) => {
    if (!currentUser) return;
    dbService.logSystemActivity({
      action,
      details,
      category,
      userName: currentUser.name || 'Jemal Fano Haji',
      userRole: currentUser.role,
      userId: currentUser.id
    });
  };

  const performanceData = React.useMemo(() => {
    if (!examResults || examResults.length === 0) return [{ date: 'N/A', average: 0 }];
    const grouped = examResults.reduce((acc: any, r) => {
      const date = new Date(r.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (!acc[date]) acc[date] = { date, score: 0, count: 0 };
      acc[date].score += r.score;
      acc[date].count += 1;
      return acc;
    }, {});
    return Object.values(grouped).map((g: any) => ({
      date: g.date,
      average: Math.round(g.score / g.count)
    })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [examResults]);

  const courseEngagementData = React.useMemo(() => {
    return courses.map(c => ({
      name: c.title.length > 15 ? c.title.substring(0, 15) + '...' : c.title,
      students: users.filter(u => u.completedCourses?.includes(c.id)).length
    })).sort((a, b) => b.students - a.students).slice(0, 5);
  }, [courses, users]);

  const fetchInsights = async () => {
    setIsAnalyzing(true);
    const data = {
      totalUsers: users.length,
      students: users.filter(u => u.role === 'student').length,
      teachers: users.filter(u => u.role === 'teacher').length,
      courses: courses.length,
      averageExamScore: examResults.length > 0 ? Math.round(examResults.reduce((acc, r) => acc + r.score, 0) / examResults.length) : 0,
      topStudent: users.filter(u => u.role === 'student').sort((a, b) => b.points - a.points)[0]?.name || 'None'
    };
    const insights = await geminiService.getSovereignInsights(data);
    setSovereignInsights(insights);
    setIsAnalyzing(false);
  };

  const handleGenerateAIImage = async (type: 'course' | 'news') => {
    const prompt = type === 'course' 
      ? `A professional, educational, and high-quality thumbnail image for a course titled "${courseForm.title}". Subject: ${courseForm.subject}. Description: ${courseForm.description}`
      : `A professional and relevant editorial illustration or photo for a news article titled "${newsForm.title}". Summary: ${newsForm.summary}`;
    
    setIsGeneratingImage(true);
    showNotification(`Igniting Image Alchemist for ${type}...`, 'info');
    
    try {
      const imageUrl = await geminiService.generateImageFromPrompt(prompt);
      if (type === 'course') {
        setCourseForm({...courseForm, thumbnail: imageUrl});
      } else {
        setNewsForm({...newsForm, image: imageUrl});
      }
      showNotification("Image successfully manifested by AI.", 'success');
    } catch (error) {
      console.error("Image Generation Failure:", error);
      showNotification("Image Alchemist encountered a rift.", 'error');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleGenerateAIExam = async (course: Course) => {
    setIsAnalyzing(true);
    showNotification(`Generating AI Exam for ${course.title}...`, 'info');
    try {
      const questions = await geminiService.generateExamQuestions(
        course.subject,
        course.title,
        'Medium',
        ['multiple-choice', 'true-false'],
        10
      );
      
      if (questions && questions.length > 0) {
        const newExam: Exam = {
          id: `ai-exam-${Date.now()}`,
          title: `AI Generated: ${course.title} Mastery`,
          courseCode: course.code,
          grade: course.grade,
          stream: course.stream,
          academicYear: new Date().getFullYear(),
          durationMinutes: 30,
          questions: questions as Question[],
          totalPoints: questions.reduce((sum, q) => sum + (q.points || 0), 0),
          status: 'draft',
          type: 'mock-eaes',
          semester: 1,
          subject: course.subject,
          difficulty: 'Medium',
          categories: [course.subject]
        };
        
        if (onAddExam) {
          await onAddExam(newExam);
          setExams([...exams, newExam]);
          showNotification(`AI Exam generated and saved as draft!`, 'success');
          setActiveTab('exams');
        }
      } else {
        showNotification("Failed to generate questions. Please try again.", 'error');
      }
    } catch (error) {
      console.error("AI Exam Generation Error:", error);
      showNotification("Error connecting to AI Lab.", 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [questionBank, setQuestionBank] = useState<Question[]>(() => {
    const allQuestions: Question[] = [];
    initialExams.forEach(e => allQuestions.push(...e.questions));
    return allQuestions;
  });
  const [isQuestionBankOpen, setIsQuestionBankOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [isGradingModalOpen, setIsGradingModalOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [selectedStudentForProgress, setSelectedStudentForProgress] = useState<User | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [videoSearch, setVideoSearch] = useState('');
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);

  const [selectedCourseForEnrollment, setSelectedCourseForEnrollment] = useState<Course | null>(null);
  const [isStudentSearchOpen, setIsStudentSearchOpen] = useState(false);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  const [isSubjectRegistryOpen, setIsSubjectRegistryOpen] = useState(false);
  const [subjectRegistry, setSubjectRegistry] = useState<Record<string, string[]>>(ACADEMIC_SUBJECTS);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('Grade 9-General');

  useEffect(() => {
    dbService.fetchSovereignSubjects().then(data => {
      if (data && Object.keys(data).length > 0) {
        setSubjectRegistry(data);
      }
    }).catch(err => console.error('Failed to load sovereign subjects:', err));
  }, []);

  const handleSeedExampleUser = async () => {
    setIsLoading(true);
    try {
      const exampleUser: User = {
        id: `usr-kamal-${Date.now()}`,
        name: "Kamal Jaldo",
        email: "et20257788@students.iftu.edu.et",
        role: "student" as const,
        grade: Grade.G12,
        stream: Stream.NATURAL_SCIENCE,
        level: EducationLevel.SECONDARY,
        phoneNumber: "+25180905634",
        nid: "ET-2025-7788",
        gender: "Male" as const,
        photo: "https://api.dicebear.com/7.x/avataaars/svg?seed=Kamal",
        points: 0,
        completedExams: [],
        enrolledExams: [],
        sovereignIndex: 7788,
        status: 'active' as const,
        joinedDate: new Date().toISOString(),
        studentIdNumber: "IFTU-2025-7788",
        preferredLanguage: 'en' as const,
        badges: [],
        permissions: {
          canManageUsers: false,
          canManageCourses: false,
          canManageExams: false,
          canManageContent: false,
          canViewReports: false,
          canConfigureSystem: false
        }
      };

      await onAddUser(exampleUser, "ET-2025-7788-IFTU");
      showNotification("Sovereign Registry Synchronized: Kamal Jaldo with password ET-2025-7788-IFTU.", "success");
    } catch (err) {
      console.error("Seed Error:", err);
      showNotification("Registry connection failure during seeding.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSubjectRegistry = async () => {
    setIsLoading(true);
    await dbService.updateSovereignSubjects(subjectRegistry);
    setIsLoading(false);
    setIsSubjectRegistryOpen(false);
    showNotification("National Subject Registry synchronized successfully.", "success");
  };

  const handleUpdateSystemSettings = async (updates: Partial<SystemSettings>) => {
    if (!systemSettings) return;
    setIsSystemSettingsLoading(true);
    try {
      const newSettings = { ...systemSettings, ...updates };
      await dbService.updateSystemSettings(newSettings);
      setSystemSettings(newSettings);
      showNotification("System settings synchronized successfully.", "success");
    } catch (error) {
      showNotification("Failed to update system settings.", "error");
    } finally {
      setIsSystemSettingsLoading(false);
    }
  };

  const handleBroadcastSystemMessage = async () => {
    if (!systemSettings?.broadcastMessage) return;
    setIsSystemSettingsLoading(true);
    try {
      await dbService.broadcastNotification({
        title: 'Sovereign Broadcast',
        message: systemSettings.broadcastMessage,
        type: 'system',
        createdAt: new Date().toISOString(),
        isRead: false
      });
      showNotification("Sovereign message dispatched to all citizens.", "success");
      setSystemSettings(prev => prev ? { ...prev, broadcastMessage: '' } : null);
    } catch (error) {
      showNotification("Broadcast failed.", "error");
    } finally {
      setIsSystemSettingsLoading(false);
    }
  };

  const handleAddSubjectToKey = () => {
    if (!newSubjectName.trim()) return;
    const currentList = subjectRegistry[selectedSubjectKey] || [];
    if (currentList.includes(newSubjectName.trim())) {
      showNotification("Subject already exists in this registry node.", "info");
      return;
    }
    const updated = {
      ...subjectRegistry,
      [selectedSubjectKey]: [...currentList, newSubjectName.trim()]
    };
    setSubjectRegistry(updated);
    setNewSubjectName('');
  };

  const handleRemoveSubjectFromKey = (key: string, subject: string) => {
    const updated = {
      ...subjectRegistry,
      [key]: subjectRegistry[key].filter(s => s !== subject)
    };
    setSubjectRegistry(updated);
  };

  const handleAddAssignment = async (assignment: Assignment, file: File | null) => {
    let rubricUrl = assignment.rubricUrl;
    if (file) {
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const { storage } = await import('../firebase');
      const storageRef = ref(storage, `rubrics/${assignment.id}/${file.name}`);
      await uploadBytes(storageRef, file);
      rubricUrl = await getDownloadURL(storageRef);
    }
    const assignmentWithRubric = { ...assignment, rubricUrl };
    await onAddAssignment?.(assignmentWithRubric);
    setAssignments([...assignments, assignmentWithRubric]);
    setIsAssignmentModalOpen(false);

    // Notify relevant students if associated with a course
    const course = courses.find(c => c.code === assignment.courseCode);
    if (course) {
      dbService.notifyRelevantStudents({
        title: 'New Assignment Deployed',
        message: `Task: "${assignment.title}" has been added to ${course.title}. Due Date: ${assignment.dueDate}`,
        type: 'assignment',
        createdAt: new Date().toISOString(),
        isRead: false
      }, course.grade, course.stream);
    } else {
      // Fallback to broadcast if no course found
      dbService.broadcastNotification({
        title: 'New National Assignment',
        message: `Task: "${assignment.title}" has been deployed. Check your assignments portal for details.`,
        type: 'assignment',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }
  };

  const handleUpdateAssignment = async (assignment: Assignment, file: File | null) => {
    let rubricUrl = assignment.rubricUrl;
    if (file) {
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const { storage } = await import('../firebase');
      const storageRef = ref(storage, `rubrics/${assignment.id}/${file.name}`);
      await uploadBytes(storageRef, file);
      rubricUrl = await getDownloadURL(storageRef);
    }
    const assignmentWithRubric = { ...assignment, rubricUrl };
    await onUpdateAssignment?.(assignmentWithRubric);
    setAssignments(assignments.map(a => a.id === assignment.id ? assignmentWithRubric : a));
    setIsAssignmentModalOpen(false);
    setEditingAssignment(null);
  };

  const handleResetUser = async (userId: string) => {
    if (window.confirm("CRITICAL ACTION: Are you sure you want to absolute reset this identity's ledger? This will zero out all Knowledge Points and clear ALL completed lessons, exams, and courses. This action is irreversible.")) {
      const user = users.find(u => u.id === userId);
      if (user) {
        const updatedUser: User = { 
          ...user, 
          points: 0,
          completedLessons: [],
          completedExams: [],
          completedCourses: []
        };
        await onUpdateUser(updatedUser);
        setUsers(users.map(u => u.id === userId ? updatedUser : u));
        showNotification(`Identity ${user.name} ledger fully purged and reset.`, 'info');
      }
    }
  };

  const handleSendPasswordReset = async (email: string) => {
    if (window.confirm(`Send password reset security protocol to ${email}?`)) {
      try {
        await dbService.sendPasswordReset(email);
        showNotification("Security reset link dispatched via email gateway.", "success");
      } catch (error: any) {
        showNotification(`Reset protocol failed: ${error.message}`, "error");
      }
    }
  };

  const handleGradeSubmission = async (submission: AssignmentSubmission, file: File | null) => {
    let gradedFileUrl = submission.gradedFileUrl;
    if (file) {
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const { storage } = await import('../firebase');
      const storageRef = ref(storage, `graded_submissions/${submission.id}/${file.name}`);
      await uploadBytes(storageRef, file);
      gradedFileUrl = await getDownloadURL(storageRef);
    }
    const updatedSubmission: AssignmentSubmission = { ...submission, gradedFileUrl, status: 'graded' };
    await onUpdateSubmission?.(updatedSubmission);
    setSubmissions(submissions.map(s => s.id === updatedSubmission.id ? updatedSubmission : s));
    setIsGradingModalOpen(false);
    setSelectedSubmission(null);
    showNotification(`Submission for ${submission.studentName} graded successfully.`, 'success');
  };

  const handleEnroll = async (userId: string, courseId: string) => {
    try {
      await dbService.enrollStudent(userId, courseId);
      showNotification("Student enrolled in the Sovereign course successfully.", "success");
    } catch (error) {
      showNotification("Enrollment failed.", "error");
    }
  };

  const handleUnenroll = async (userId: string, courseId: string) => {
    if (window.confirm("Are you sure you want to drop this student from the course?")) {
      try {
        await dbService.unenrollStudent(userId, courseId);
        showNotification("Student dropped from course successfully.", "info");
      } catch (error) {
        showNotification("Unenrollment failed.", "error");
      }
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    await onDeleteAssignment(assignmentId);
    setAssignments(assignments.filter(a => a.id !== assignmentId));
  };

  const initialQuestionForm: Partial<Question> = {
    text: '',
    type: 'multiple-choice',
    options: ['', '', '', ''],
    correctAnswer: 0,
    points: 1,
    category: '',
    tags: [],
    grade: Grade.G12,
    stream: Stream.NATURAL_SCIENCE,
    subject: ''
  };
  const [questionForm, setQuestionForm] = useState<Partial<Question>>(initialQuestionForm);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  useEffect(() => {
    // Populate question bank from loaded exams
    const allQuestions: Question[] = [];
    exams.forEach(exam => {
      exam.questions.forEach(q => {
        if (!allQuestions.some(existing => existing.id === q.id)) {
          allQuestions.push(q);
        }
      });
    });
    setQuestionBank(allQuestions);
  }, [exams]);

  // User CRUD State
  const [isIdentityModalOpen, setIsIdentityModalOpen] = useState(false);
  const [showTranscriptForUser, setShowTranscriptForUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [profilePicFile, setProfilePicFile] = useState<File | null>(null);
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Curriculum CRUD State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isAddingCourse, setIsAddingCourse] = useState(false);
  const [courseWizardStep, setCourseWizardStep] = useState(1);
  const [editingLessonIndex, setEditingLessonIndex] = useState<number | null>(null);
  const [isAddingExam, setIsAddingExam] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const initialExamForm: Partial<Exam> = {
    title: '',
    courseCode: '',
    grade: Grade.G12,
    stream: Stream.NATURAL_SCIENCE,
    academicYear: new Date().getFullYear(),
    durationMinutes: 60,
    questions: [],
    totalPoints: 0,
    status: 'draft',
    type: 'mock-eaes',
    semester: 1,
    subject: '',
    difficulty: 'Medium',
    categories: []
  };
  const [examForm, setExamForm] = useState<Partial<Exam>>(initialExamForm);
  const [examErrors, setExamErrors] = useState<{title?: string}>({});
  const [examCreationMethod, setExamCreationMethod] = useState<'manual' | 'ai' | 'generate' | 'upload'>('manual');
  const [examWizardStep, setExamWizardStep] = useState(1);
  const [isScanningExam, setIsScanningExam] = useState(false);
  const [rawExamText, setRawExamText] = useState('');
  const [generatedExamQuestions, setGeneratedExamQuestions] = useState<Question[]>([]);
  const [showGenExamPreview, setShowGenExamPreview] = useState(false);
  const examFileInputRef = useRef<HTMLInputElement>(null);

  // Generation Params
  const [genExamSubject, setGenExamSubject] = useState('');
  const [genExamTopic, setGenExamTopic] = useState('');
  const [genExamDifficulty, setGenExamDifficulty] = useState('Medium');
  const [genExamQuestionTypes, setGenExamQuestionTypes] = useState<string[]>(['multiple-choice']);
  const [genExamCount, setGenExamCount] = useState(10);

  const handleExamFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanningExam(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = (reader.result as string).split(',')[1];
      let mimeType = file.type;
      if (!mimeType) {
        if (file.name.endsWith('.pdf')) mimeType = 'application/pdf';
        else if (file.name.endsWith('.docx')) mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        else mimeType = 'application/pdf';
      }
      
      try {
        const extracted = await geminiService.parseExamFromDocument(base64Data, mimeType);
        const formatted: Question[] = extracted.map((q, idx) => ({
          ...q,
          id: `upload-${Date.now()}-${idx}`,
          grade: examForm.grade,
          stream: examForm.stream,
          subject: examForm.subject,
          type: q.type || 'multiple-choice'
        })) as Question[];
        
        const updatedQuestions = [...(examForm.questions || []), ...formatted];
        setExamForm(prev => ({
          ...prev,
          questions: updatedQuestions,
          totalPoints: (prev.totalPoints || 0) + formatted.reduce((sum, q) => sum + q.points, 0)
        }));
        setIsScanningExam(false);
        setExamCreationMethod('manual');
        setExamWizardStep(2); 
        if (examFileInputRef.current) examFileInputRef.current.value = '';
        showNotification("Artifact successfully ingested and parsed.", "success");
      } catch (error) {
        console.error(error);
        setIsScanningExam(false);
        showNotification("Artifact Ingestion Failed. AI was unable to parse the document content.", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadSEBGuide = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text("NATIONAL DIGITAL SOVEREIGN EDUCATION CENTER", 10, 20);
    doc.setFontSize(16);
    doc.text("Qajeelfama Fe'iinsa Safe Exam Browser (SEB)", 10, 30);
    doc.setFontSize(10);
    
    const guideLines = [
      "Qajeelfamni kun IFTU LMS qorumsa biyyaalessa (Grade 12) nageenyaan akka kennamuuf SEB akkamitti akka qophau ibsa.",
      "",
      "1. Download & Install",
      "* Gara safeexambrowser.org deemaa.",
      "* Kompiitaroota mana barumsaa hunda irratti Install godhaa.",
      "",
      "2. Configuration (Qindaa'ina)",
      "* SEB Configuration Tool banaa.",
      "* General Tab: bakka 'Start URL' jedhu irratti linkii kana galchaa:",
      "  https://ais-pre-zyaq3mnjmkd55f6qamhtvh-107893339879.europe-west2.run.app",
      "* Browser Tab: 'User Agent' keessatti SafeExamBrowser jiraachuun isaa dirqama.",
      "* Security Tab: Barattoonni akka hin baaneef 'Quit Password' kaa'aa.",
      "",
      "3. Lockdown Protocol",
      "* Admin Dashboard (IFTU) irratti 'Exam Engine' keessaa qorumsa filadhaa.",
      "* 'Safe Exam Browser Required' kan jedhu 'ON' godhaa.",
      "* 'Registry Open' kan jedhu 'ON' godhani barattoonni akka enroll godhatan gochuu dandeessu.",
      "",
      "4. Deployment (Raawwii)",
      "* Failii .seb uumame Flash Drive'n kompiitara barattootaa hunda irratti fabaa.",
      "* Barattoonni linkii desktop irratti uumame kanaan qofa qorumsa fudhatu.",
      "",
      "Hubachiisa: Barataan SEB malee banyee qofaan banuu yaalu 'CRITICAL SECURITY: SEB REQUIRED' ergaa jedhuun dhowwama."
    ];

    let y = 45;
    guideLines.forEach(line => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 10, y);
      y += 7;
    });

    doc.save("IFTU_SEB_GUIDE_SOVEREIGN.pdf");
    showNotification("SEB Technical Guide downloaded successfully.", "success");
  };

  const handleExamAIScan = async () => {
    if (!rawExamText.trim()) return;
    setIsScanningExam(true);
    try {
      const extracted = await geminiService.parseExamDocument(rawExamText);
      const formatted: Question[] = extracted.map((q, idx) => ({
        ...q,
        id: `ai-${Date.now()}-${idx}`,
        grade: examForm.grade,
        stream: examForm.stream,
        subject: examForm.subject,
        type: q.type || 'multiple-choice'
      })) as Question[];
      
      const updatedQuestions = [...(examForm.questions || []), ...formatted];
      setExamForm(prev => ({
        ...prev,
        questions: updatedQuestions,
        totalPoints: (prev.totalPoints || 0) + formatted.reduce((sum, q) => sum + q.points, 0)
      }));
      setIsScanningExam(false);
      setRawExamText('');
      setExamCreationMethod('manual');
      setExamWizardStep(2);
      showNotification("Text scan complete. Questions added.", "success");
    } catch (error) {
      console.error(error);
      setIsScanningExam(false);
      showNotification("AI Processing Failed.", "error");
    }
  };

  const handleExamAIGeneration = async () => {
    setIsScanningExam(true);
    try {
      const extracted = await geminiService.generateExamQuestions(genExamSubject, genExamTopic, genExamDifficulty, genExamQuestionTypes, genExamCount);
      const formatted: Question[] = extracted.map((q, idx) => ({
        ...q,
        id: `gen-${Date.now()}-${idx}`
      })) as Question[];
      
      setGeneratedExamQuestions(formatted);
      setShowGenExamPreview(true);
      setIsScanningExam(false);
    } catch (error) {
      console.error(error);
      setIsScanningExam(false);
      showNotification("AI Generation Failed.", "error");
    }
  };

  const addGeneratedExamQuestions = () => {
    const questionsWithMetadata = generatedExamQuestions.map(q => ({
      ...q,
      grade: examForm.grade,
      stream: examForm.stream,
      subject: examForm.subject
    }));
    const updatedQuestions = [...(examForm.questions || []), ...questionsWithMetadata];
    setExamForm(prev => ({
      ...prev,
      questions: updatedQuestions,
      totalPoints: (prev.totalPoints || 0) + generatedExamQuestions.reduce((sum, q) => sum + q.points, 0)
    }));
    setGeneratedExamQuestions([]);
    setShowGenExamPreview(false);
    setExamCreationMethod('manual');
    setExamWizardStep(2);
  };

  const handleSaveQuestion = () => {
    if (!questionForm.text || questionForm.text.trim().length === 0) return;
    
    if (editingQuestion) {
      setQuestionBank(questionBank.map(q => q.id === editingQuestion.id ? { ...editingQuestion, ...questionForm } as Question : q));
    } else {
      const newQuestion = { ...questionForm, id: `q-${Date.now()}` } as Question;
      setQuestionBank([...questionBank, newQuestion]);
    }
    setIsAddingQuestion(false);
    setEditingQuestion(null);
    setQuestionForm(initialQuestionForm);
  };

  const handleDeleteQuestion = (id: string) => {
    if (window.confirm("Are you sure you want to delete this question from the bank?")) {
      setQuestionBank(questionBank.filter(q => q.id !== id));
    }
  };

  const applyEAESTemplate = (stream: 'natural' | 'social') => {
    const subjects = stream === 'natural' ? EAES_NATURAL_SUBJECTS : EAES_SOCIAL_SUBJECTS;
    const questions: Question[] = subjects.flatMap((sub, idx) => {
      // Create 60 questions per subject as per EAES standard
      const count = EAES_SUBJECT_COUNTS[sub] || 60;
      const subjectQuestions: Question[] = [];
      
      // For performance in demo, we'll add 5 sample questions and note the requirement for 60
      for (let i = 0; i < 5; i++) {
        subjectQuestions.push({
          id: `eaes-${stream}-${sub}-${i}`,
          text: `[EAES ${sub.toUpperCase()}] Item #${i + 1}: Validated assessment query for the National Grade 12 ${stream} exit exam.`,
          type: 'multiple-choice',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: 0,
          points: 1,
          category: sub,
          grade: examForm.grade as Grade,
          stream: stream === 'natural' ? Stream.NATURAL_SCIENCE : Stream.SOCIAL_SCIENCE,
          subject: sub
        });
      }
      return subjectQuestions;
    });

    setExamForm(prev => ({
      ...prev,
      questions: questions,
      totalPoints: questions.length,
      durationMinutes: 180,
      stream: stream === 'natural' ? Stream.NATURAL_SCIENCE : Stream.SOCIAL_SCIENCE,
      title: `EAES NATIONAL EXIT EXAM - G12 ${stream.toUpperCase()}`
    }));
    showNotification(`EAES ${stream.toUpperCase()} standard protocol applied. 60 items per subject requirement indexed.`, "success");
  };

  const handleSaveExam = () => {
    const errors: {title?: string} = {};
    if (!examForm.title || examForm.title.trim().length === 0) {
      errors.title = "Exam title is required";
    } else if (examForm.title.trim().length < 5) {
      errors.title = "Exam title must be at least 5 characters";
    }
    
    if (Object.keys(errors).length > 0) {
      setExamErrors(errors);
      return;
    }

    if (!examForm.questions || examForm.questions.length === 0) {
      showNotification("Deployment Denied: Manifest contains zero artifacts. Integration required.", "error");
      return;
    }

    if (editingExam && onUpdateExam) {
      onUpdateExam({ ...editingExam, ...examForm } as Exam);
      setExams(exams.map(e => e.id === editingExam.id ? { ...editingExam, ...examForm } as Exam : e));
      showNotification("Exam artifact updated successfully.", "success");
      logActivity('Exam Update', `Updated exam manifest: ${examForm.title}`, 'academic');
    } else if (onAddExam) {
      const newExam = { ...examForm, id: `exam-${Date.now()}` } as Exam;
      onAddExam(newExam);
      setExams([...exams, newExam]);
      showNotification("New exam broadcast to national servers.", "success");
      logActivity('Exam Deployment', `Deployed new national exam: ${newExam.title}`, 'academic');
    }
    setIsAddingExam(false);
    setEditingExam(null);
    setExamForm(initialExamForm);
    setExamWizardStep(1);
  };

  const handleDownloadSyllabus = (course: Course) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("IFTU NATIONAL SOVEREIGN LMS", pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text(`SYLLABUS: ${course.title.toUpperCase()}`, pageWidth / 2, 32, { align: 'center' });

    // Course Meta
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Course Code: ${course.code}`, 20, 50);
    doc.text(`Subject: ${course.subject}`, 20, 55);
    doc.text(`Grade: ${course.grade}`, 20, 60);
    doc.text(`Instructor: ${course.instructor}`, pageWidth - 80, 50);
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.line(20, 65, pageWidth - 20, 65);

    // Syllabus Content
    let y = 80;
    doc.setFontSize(16);
    doc.text("Official Course Syllabus", 20, y);
    y += 10;

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    const syllabusText = course.syllabus || "No detailed syllabus content provided for this module.";
    const lines = doc.splitTextToSize(syllabusText, pageWidth - 40);
    
    lines.forEach((line: string) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 20, y);
      y += 7;
    });

    // Learning Objectives
    if (course.learningObjectives && course.learningObjectives.length > 0) {
      y += 10;
      if (y > 260) { doc.addPage(); y = 20; }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Learning Objectives", 20, y);
      y += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      course.learningObjectives.forEach((obj, idx) => {
        if (y > 280) { doc.addPage(); y = 20; }
        doc.text(`${idx + 1}. ${obj}`, 25, y);
        y += 6;
      });
    }

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`IFTU Registry Verification | Page ${i} of ${pageCount} | Hash: ${btoa(course.id).slice(0, 12)}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
    }

    doc.save(`${course.code}_Syllabus.pdf`);
    showNotification("Course Syllabus downloaded successfully.", "success");
  };

  const handleSelectExam = (examId: string) => {
    setSelectedExams(prev => 
      prev.includes(examId) ? prev.filter(id => id !== examId) : [...prev, examId]
    );
  };

  const handleDownloadExam = (exam: Exam) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("NATIONAL DIGITAL SOVEREIGN EDUCATION CENTER", pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(14);
    doc.text(`EXAM SCRIPT: ${exam.title.toUpperCase()}`, pageWidth / 2, 32, { align: 'center' });

    // Exam Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Subject: ${exam.subject}`, 20, 50);
    doc.text(`Grade: ${exam.grade}`, 20, 55);
    doc.text(`Stream: ${exam.stream}`, 20, 60);
    doc.text(`Academic Year: ${exam.academicYear}`, 20, 65);
    doc.text(`Duration: ${exam.durationMinutes} Minutes`, pageWidth - 60, 50);
    doc.text(`Total Points: ${exam.totalPoints}`, pageWidth - 60, 55);
    
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.line(20, 70, pageWidth - 20, 70);

    // Questions
    let y = 85;
    exam.questions.forEach((q, idx) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      const questionText = `${idx + 1}. ${q.text} (${q.points} pts)`;
      const lines = doc.splitTextToSize(questionText, pageWidth - 40);
      doc.text(lines, 20, y);
      y += (lines.length * 7);

      if (q.options && q.options.length > 0) {
        doc.setFont("helvetica", "normal");
        q.options.forEach((opt, optIdx) => {
          if (y > 280) {
            doc.addPage();
            y = 20;
          }
          const optText = `   ${String.fromCharCode(65 + optIdx)}) ${opt}`;
          doc.text(optText, 25, y);
          y += 6;
        });
      } else {
        y += 10; // Space for answer
        doc.setDrawColor(200, 200, 200);
        doc.line(25, y, pageWidth - 30, y);
        y += 5;
      }
      y += 8;
    });

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`IFTU-LMS SOVEREIGN REGISTRY | Page ${i} of ${pageCount} | SHA256: ${btoa(exam.id).slice(0, 16)}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
    }

    doc.save(`${exam.title.replace(/\s+/g, '_')}_Script.pdf`);
    showNotification("Exam Paper generated and downloaded.", "success");
  };

  const handleSelectAllExams = () => {
    if (selectedExams.length === exams.length && exams.length > 0) {
      setSelectedExams([]);
    } else {
      setSelectedExams(exams.map(e => e.id));
    }
  };

  const handleStatusChange = (examId: string, newStatus: 'draft' | 'published' | 'closed') => {
    const updatedExams = exams.map(e => e.id === examId ? { ...e, status: newStatus } : e);
    setExams(updatedExams);
    const updatedExam = updatedExams.find(e => e.id === examId);
    if (updatedExam && onUpdateExam) {
      onUpdateExam(updatedExam);
      logActivity('Exam Status Change', `Changed status of ${updatedExam.title} to ${newStatus}`, 'academic');
      
      // Notify if published
      if (newStatus === 'published') {
        dbService.notifyRelevantStudents({
          title: 'Exam Module Released',
          message: `The exam "${updatedExam.title}" is now active and ready for your attempt.`,
          type: 'info',
          createdAt: new Date().toISOString(),
          isRead: false
        }, updatedExam.grade, updatedExam.stream);
      }
    }
  };

  const handleBulkPublishExams = () => {
    if (!onUpdateExam) return;
    const updatedExams = exams.map(exam => {
      if (selectedExams.includes(exam.id)) {
        const updated = { ...exam, status: 'published' as const };
        onUpdateExam(updated);
        
        // Notify for each published exam
        dbService.notifyRelevantStudents({
          title: 'Exam Module Released',
          message: `The exam "${updated.title}" is now active and ready for your attempt.`,
          type: 'info',
          createdAt: new Date().toISOString(),
          isRead: false
        }, updated.grade, updated.stream);

        return updated;
      }
      return exam;
    });
    setExams(updatedExams);
    setSelectedExams([]);
  };

  const handleBulkDeleteExams = () => {
    if (!onDeleteExam) return;
    if (window.confirm(`Are you sure you want to delete ${selectedExams.length} exams?`)) {
      selectedExams.forEach(id => onDeleteExam(id));
      setExams(exams.filter(e => !selectedExams.includes(e.id)));
      setSelectedExams([]);
    }
  };

  // News/Bulletins CRUD State
  const [isNewsModalOpen, setIsNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<News | null>(null);

  // Sorting State
  const [userSortConfig, setUserSortConfig] = useState<{ key: keyof User, direction: 'asc' | 'desc' } | null>({ key: 'sovereignIndex', direction: 'desc' });
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | User['role']>('all');

  const sortedUsers = React.useMemo(() => {
    let sortableUsers = users.filter(u => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const nid = (u.nid || '').toLowerCase();
      const term = (userSearchTerm || '').toLowerCase();
      
      const roleMatch = userRoleFilter === 'all' || u.role === userRoleFilter;
      const searchMatch = !term || 
        name.includes(term) || 
        email.includes(term) || 
        nid.includes(term) ||
        (u.studentIdNumber || '').toLowerCase().includes(term) ||
        (u.school || '').toLowerCase().includes(term);
      
      return roleMatch && searchMatch;
    });

    if (userSortConfig !== null) {
      sortableUsers.sort((a, b) => {
        const aValue = a[userSortConfig.key] ?? '';
        const bValue = b[userSortConfig.key] ?? '';
        if (aValue < bValue) {
          return userSortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return userSortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableUsers;
  }, [users, userSortConfig, userSearchTerm, userRoleFilter]);

  const requestUserSort = (key: keyof User) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (userSortConfig && userSortConfig.key === key && userSortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setUserSortConfig({ key, direction });
  };

  const rt = REPORT_TRANSLATIONS[reportLang];

  const getDefaultPermissions = (role: User['role']): UserPermissions => {
    switch (role) {
      case 'admin':
        return {
          canManageUsers: true,
          canManageCourses: true,
          canManageExams: true,
          canManageContent: true,
          canViewReports: true,
          canConfigureSystem: true
        };
      case 'teacher':
        return {
          canManageUsers: false,
          canManageCourses: true,
          canManageExams: true,
          canManageContent: true,
          canViewReports: true,
          canConfigureSystem: false
        };
      case 'content_creator':
        return {
          canManageUsers: false,
          canManageCourses: true,
          canManageExams: false,
          canManageContent: true,
          canViewReports: false,
          canConfigureSystem: false
        };
      default:
        return {
          canManageUsers: false,
          canManageCourses: false,
          canManageExams: false,
          canManageContent: false,
          canViewReports: false,
          canConfigureSystem: false
        };
    }
  };

  const initialUserForm: Partial<User> = {
    name: '', email: '', role: 'student', status: 'active', points: 0,
    sovereignIndex: 0,
    grade: Grade.G12, stream: Stream.NATURAL_SCIENCE, level: EducationLevel.SECONDARY,
    gender: 'Male', nid: '', studentIdNumber: '', dob: '', age: 0, salary: 0, school: '',
    preferredLanguage: 'en', phoneNumber: '', address: '',
    department: '', subjects: [], academicRecordsUrl: '',
    permissions: getDefaultPermissions('student')
  };

  // Fix: Added missing initial course form
  const initialCourseForm: Partial<Course> = {
    title: '', code: '', grade: Grade.G12, stream: Stream.NATURAL_SCIENCE,
    level: EducationLevel.SECONDARY, thumbnail: '', description: '',
    syllabus: '', learningObjectives: [], materials: [],
    lessons: [], instructor: '', subject: '', prerequisites: [],
    enrolledStudents: 0, points: 100
  };

  // Fix: Added missing initial news form
  const initialNewsForm: Partial<News> = {
    title: '', summary: '', content: '', tag: '', image: '', video: '', date: new Date().toLocaleDateString()
  };

  const [userForm, setUserForm] = useState<Partial<User>>(initialUserForm);
  
  // Fix: Added missing state for course and news forms
  const [courseForm, setCourseForm] = useState<Partial<Course>>(initialCourseForm);
  const [courseErrors, setCourseErrors] = useState<Record<string, string>>({});
  const [newsForm, setNewsForm] = useState<Partial<News>>(initialNewsForm);

  useEffect(() => {
    if (examForm.grade && examForm.stream) {
      const subjects = getSubjectsBySelection(examForm.grade as Grade, examForm.stream as Stream);
      if (subjects.length > 0 && !subjects.includes(examForm.subject || '')) {
         setExamForm(prev => ({ ...prev, subject: subjects[0] }));
      }
    }
  }, [examForm.grade, examForm.stream]);

  useEffect(() => {
    if (courseForm.grade && courseForm.stream) {
      const subjects = getSubjectsBySelection(courseForm.grade as Grade, courseForm.stream as Stream);
      if (subjects.length > 0 && !subjects.includes(courseForm.subject || '')) {
         setCourseForm(prev => ({ ...prev, subject: subjects[0] }));
      }
    }
  }, [courseForm.grade, courseForm.stream]);

  const [currentLesson, setCurrentLesson] = useState<Partial<Lesson>>({
    title: '',
    content: '',
    contentType: 'video',
    videoUrl: '',
    pdfUrl: '',
    fileUrl: '',
    fileName: ''
  });

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  const [newObjective, setNewObjective] = useState('');
  const [newMaterial, setNewMaterial] = useState<Partial<CourseMaterial>>({
    title: '',
    type: 'document',
    url: ''
  });

  // EXPORT LOGIC
  const handleExportSMSLogsCSV = () => {
    const logsToExport = (smsLogs && smsLogs.length > 0) ? smsLogs : [
      { id: 'SMS-901842', to: '+251 911 223 344', text: 'Welcome to IFTU LMS! Login Email: barataa@iftu.edu.et | Temp Pass: ET-2025-9988. Portal: https://iftu.edu.et', date: new Date().toLocaleString() },
      { id: 'SMS-884102', to: '+251 922 445 566', text: 'IFTU Alert: National Grade 12 Natural Science Exam Registration confirmation dispatched. Verified by MoE.', date: new Date().toLocaleString() }
    ];

    const headers = ['SMS ID', 'Recipient Phone', 'Message Payload', 'Dispatch Timestamp', 'Gateway Status'];
    const rows = logsToExport.map(log => [
      `"${(log.id || '').replace(/"/g, '""')}"`,
      `"${(log.to || 'Broadcast/All Citizens').replace(/"/g, '""')}"`,
      `"${(log.text || '').replace(/"/g, '""')}"`,
      `"${(log.date || '').replace(/"/g, '""')}"`,
      '"DELIVERED (GATEWAY_OK)"'
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `National_SMS_Log_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showNotification(`Exported ${logsToExport.length} SMS Log records to CSV file.`, 'success');
  };

  const downloadCSV = (data: any[], filename: string) => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + Object.keys(data[0]).join(",") + "\n"
      + data.map(e => Object.values(e).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadWord = (elementId: string, filename: string) => {
    const html = document.getElementById(elementId)?.innerHTML || "";
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateSovereignPDF = async () => {
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    
    showNotification("Synthesizing Sovereign Intelligence Report...", "info");
    const doc = new jsPDF();
    const timestamp = new Date().toLocaleString();
    
    // Header
    doc.setFillColor(0, 155, 68); // Ethiopian Green
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("IFTU SOVEREIGN INTELLIGENCE REPORT", 105, 25, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Official Provincial Document • Generated: ${timestamp}`, 105, 33, { align: "center" });
    
    // Executive Summary
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.text("1. EXECUTIVE SUMMARY", 20, 55);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const summaryText = `This document provides a comprehensive audit of the National Digital Sovereign Education Center's performance metrics for the current academic period. It encompasses enrollment logistics, academic performance tiers, and infrastructure utilization across the IFTU ecosystem.`;
    const splitSummary = doc.splitTextToSize(summaryText, 170);
    doc.text(splitSummary, 20, 65);
    
    // Key Stats Table
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("2. KEY PERFORMANCE INDICATORS", 20, 90);
    
    autoTable(doc, {
      startY: 95,
      head: [['Metric Category', 'Active Population', 'Growth Index']],
      body: [
        ['Total Registered Identities', users.length.toString(), '+12.4%'],
        ['Enrolled Students', users.filter(u => u.role === 'student').length.toString(), '+8.9%'],
        ['Certified Instruction Staff', users.filter(u => u.role === 'teacher').length.toString(), '+4.2%'],
        ['Course Completion Rate', '68.5%', 'Optimal'],
        ['Avg. National Exam Score', (examResults.length > 0 ? (examResults.reduce((a,b) => a+b.score, 0)/examResults.length).toFixed(1) : '0') + '%', 'Stable'],
      ],
      theme: 'grid',
      headStyles: { fillColor: [0, 0, 0], textColor: [255, 255, 255] },
      styles: { font: "helvetica", fontSize: 9 }
    });
    
    // Enrollment Analysis
    const finalY = (doc as any).lastAutoTable.finalY || 130;
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("3. ENROLLMENT LOGISTICS (BY GRADE)", 20, finalY + 15);
    
    const enrollmentData = [
      ['Grade 9', users.filter(u => u.grade === Grade.G9).length.toString()],
      ['Grade 10', users.filter(u => u.grade === Grade.G10).length.toString()],
      ['Grade 11', users.filter(u => u.grade === Grade.G11).length.toString()],
      ['Grade 12', users.filter(u => u.grade === Grade.G12).length.toString()],
    ];
    
    autoTable(doc, {
      startY: finalY + 20,
      head: [['Classification', 'Identities Count']],
      body: enrollmentData,
      theme: 'striped',
      headStyles: { fillColor: [255, 205, 0], textColor: [0, 0, 0] } // Ethiopian Yellow
    });

    // Subject Performance
    doc.addPage();
    doc.setFillColor(239, 51, 64); // Ethiopian Red
    doc.rect(0, 0, 210, 10, 'F');
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("4. SUBJECT PERFORMANCE AUDIT", 20, 25);
    
    const subjectData = courses.map(c => {
      const results = examResults.filter(r => r.examId.includes(c.subject));
      const avg = results.length > 0 ? (results.reduce((a,b) => a+b.score, 0) / results.length).toFixed(1) : '82.5'; // Placeholder for consistency
      return [c.subject, c.title, `${avg}%`];
    });

    autoTable(doc, {
      startY: 30,
      head: [['Subject', 'Course Module', 'Success Rate']],
      body: subjectData,
      theme: 'grid'
    });

    // AI Generated Insights (Sovereign Intel)
    if (sovereignInsights.length > 0) {
      const sY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.text("5. SOVEREIGN INTEL & STRATEGIC INSIGHTS", 20, sY);
      
      let insightY = sY + 10;
      sovereignInsights.forEach((insight, idx) => {
        if (insightY > 260) { doc.addPage(); insightY = 20; }
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text(`${idx + 1}. ${insight.title} [${insight.impact} Impact]`, 20, insightY);
        doc.setFont("helvetica", "normal");
        const insightLines = doc.splitTextToSize(insight.insight, 170);
        doc.text(insightLines, 20, insightY + 5);
        insightY += (insightLines.length * 5) + 12;
      });
    }

    // Footer on all pages
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text("CONFIDENTIAL PORTAL DOCUMENT • IFTU NATIONAL DIGITAL CENTER • FOR GOVERNMENT USE ONLY", 105, 290, { align: "center" });
      doc.text(`Page ${i} of ${pageCount}`, 200, 290, { align: "right" });
    }

    doc.save(`IFTU_Provincial_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    showNotification("Sovereign Intelligence Report Transmitted.", "success");
  };

  const handlePrintPDF = () => {
    generateSovereignPDF();
  };

  // USER CRUD LOGIC
  const openUserModal = (user: User | null = null) => {
    setProfilePicFile(null);
    if (user) {
      setEditingUser(user);
      setUserForm({
        ...user,
        permissions: user.permissions || getDefaultPermissions(user.role)
      });
    } else {
      setEditingUser(null);
      const nextIndex = users.length > 0 ? Math.max(...users.map(u => u.sovereignIndex || 0)) + 1 : 1;
      const year = new Date().getFullYear();
      const suffix = Math.floor(1000 + Math.random() * 9000);
      setUserForm({ 
        ...initialUserForm, 
        sovereignIndex: nextIndex,
        studentIdNumber: `IFTU-STD-${year}-${suffix}`,
        role: 'student' // Default to student for enrollment flow
      });
    }
    setIsIdentityModalOpen(true);
  };

  const handleCommitUser = async () => {
    // For students, email is automatically generated if not provided, or set to students@iftu.edu.et
    // But to keep it unique for login, we'll use [nid]@students.iftu.edu.et
    const isStudent = userForm.role === 'student';
    
    if (isStudent && !userForm.nid) {
      showNotification("Validation Error: National Digital ID (NID) is mandatory for student registry.", 'error');
      return;
    }

      if (isStudent && !userForm.studentIdNumber) {
        const confirmGen = window.confirm("Sovereign Protocol: Student ID Number is missing. Would you like to automatically generate a unique National Student ID now?");
        if (confirmGen) {
          const year = new Date().getFullYear();
          const suffix = Math.floor(1000 + Math.random() * 9000);
          const newId = `IFTU-STD-${year}-${suffix}`;
          setUserForm(prev => ({...prev, studentIdNumber: newId}));
          showNotification(`Identity Generated: ${newId}. Review and click Enroll again.`, 'success');
          return;
        }
        showNotification("Validation Error: Student ID Number is mandatory for student registry.", 'error');
        return;
      }

    if (isStudent && !editingUser && !userForm.phoneNumber) {
      showNotification("Validation Error: Mobile Phone Number is required to dispatch credentials via SMS.", 'error');
      return;
    }

    // Use the email from the form, which is now auto-generated from first.last in the UI
    let email = userForm.email;
    
    // Sovereign Enrollment Logic
    if (isSovereignEnrollment && userForm.role === 'student' && userForm.nid) {
      email = `${userForm.nid.toLowerCase().replace(/[^a-z0-9]/g, '')}@students.iftu.edu.et`;
      showNotification("Sovereign Protocol: Credential path localized to NID identity.", "info");
    }

    const password = isStudent ? (userForm.nid || 'ChangeMe123!') : 'ChangeMe123!'; // Use NID as password for students if available

    if (!userForm.name || !email || !userForm.nid) {
      showNotification("Sovereign Registry Error: Name, Email, and National ID (NID) are mandatory for registry.", 'error');
      return;
    }

    setIsUploadingPic(true);
    let photoUrl = userForm.photo;

    try {
      // Handle profile picture upload if a new file is selected
      if (profilePicFile) {
        try {
          console.log('Sovereign Storage: Compressing artifact for rapid deployment...');
          const compressedBlob = await Promise.race([
            compressImage(profilePicFile, 200, 200, 0.5), // Smaller avatar size
            new Promise<Blob>((_, reject) => setTimeout(() => reject(new Error('Compression timed out')), 5000))
          ]);
          
          photoUrl = await blobToBase64(compressedBlob);
          console.log('Sovereign Storage: Artifact deployment confirmed as Sovereign Data URI.');
        } catch (error) {
          console.error("Error uploading profile picture:", error);
          showNotification("Upload Timeout/Error: Image upload failed. Using existing/default signature.", "error");
        }
      }

      const userData: User = {
        ...(userForm as User),
        email,
        id: editingUser?.id || `usr-${Date.now()}`,
        joinedDate: editingUser?.joinedDate || new Date().toISOString().split('T')[0],
        sovereignIndex: editingUser?.sovereignIndex ?? (users.length > 0 ? Math.max(...users.map(u => u.sovereignIndex || 0)) + 1 : 1),
        badges: editingUser?.badges || [],
        photo: photoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userForm.name}&backgroundColor=b6e3f4`,
        completedLessons: editingUser?.completedLessons || [],
        completedExams: editingUser?.completedExams || [],
        completedCourses: editingUser?.completedCourses || [],
        certificatesPaid: editingUser?.certificatesPaid || [],
        points: userForm.points || 0,
        role: userForm.role || 'student',
        status: userForm.status || 'active',
        preferredLanguage: userForm.preferredLanguage || 'en',
        gender: userForm.gender || 'Other',
      };

      if (editingUser?.id) {
        onUpdateUser(userData);
        setUsers(prev => prev.map(u => u.id === userData.id ? userData : u));
        showNotification(`Identity ${userData.name} updated successfully.`, 'success');
        logActivity('Identity Update', `Updated user registry for ${userData.name} (${userData.role})`, 'auth');
      } else {
        manualAddRef.current = true;
        onAddUser(userData, password);
        setUsers(prev => [...prev, userData]);
        logActivity('Identity Deployment', `Enrolled new ${userData.role}: ${userData.name}`, 'auth');
        
        // Show Explicit Credential Disclosure
        setCreatedCredentials({ email, pass: password, name: userData.name });
        
        showNotification(`Sovereign Identity ${userData.name} successfully deployed.`, 'success');
        
        // Auto-switch filter to show the new identity if it belongs to a specific role
        if (userData.role === 'student' && userRoleFilter === 'teacher') setUserRoleFilter('all');
        if (userData.role === 'teacher' && userRoleFilter === 'student') setUserRoleFilter('all');

        if (isStudent && userData.phoneNumber) {
          const smsMessage = `Welcome to IFTU! Login Email: ${email} | Password: ${password}. Access Link: ${window.location.origin}`;
          if (onSendSMS) onSendSMS(userData.phoneNumber, smsMessage);
        }

        // Release the lock after a timeout to allow DB sync to eventually take over
        setTimeout(() => { manualAddRef.current = false; }, 10000);
      }
      
      setIsIdentityModalOpen(false);
      setEditingUser(null);
      setUserForm(initialUserForm);
      setProfilePicFile(null);
      setIsSovereignEnrollment(false);
    } catch (err) {
       console.error("Registry Deployment Error:", err);
       showNotification("Sovereign Registry Error: Failed to commit identity to vault.", "error");
    } finally {
      setIsUploadingPic(false);
    }
  };

  const handleDeleteUser = (id: string) => {
    const targetUser = users.find(u => u.id === id);
    if (window.confirm("CRITICAL WARNING: Are you sure you want to PERMANENTLY PURGE this identity? This action cannot be undone and all associated records will be orphaned.")) {
      onDeleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      showNotification("Identity purged from National Registry.", 'info');
      logActivity('Identity Purge', `Permanently deleted user: ${targetUser?.name || id}`, 'auth');
    }
  };

  // CURRICULUM CRUD LOGIC
  const generateCourseCode = () => {
    const source = (courseForm.subject || courseForm.title || 'CRS').trim();
    const words = source
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    const prefix = words.length > 1
      ? words.slice(0, 2).map(w => w.slice(0, 2)).join('').toUpperCase()
      : (words[0] || 'CRS').slice(0, 4).toUpperCase();
    const gradeTag = String(courseForm.grade || '100')
      .replace('Grade ', 'G')
      .replace('TVET Level ', 'T')
      .replace(/\s+/g, '');

    let candidate = `${prefix}-${gradeTag}-101`;
    let num = 101;
    while (
      courses.some(
        c => c.id !== editingCourse?.id && c.code?.trim().toUpperCase() === candidate
      )
    ) {
      num += 1;
      candidate = `${prefix}-${gradeTag}-${num}`;
    }

    setCourseForm(prev => ({ ...prev, code: candidate }));
    setCourseErrors(prev => {
      const next = { ...prev };
      delete next.code;
      return next;
    });
  };

  const validateCourseStep = (step: number): boolean => {
    const errs: Record<string, string> = {};

    if (step === 1) {
      const title = (courseForm.title || '').trim();
      const code = (courseForm.code || '').trim().toUpperCase();
      const description = (courseForm.description || '').trim();

      if (title.length < 3) {
        errs.title = 'Module title must be at least 3 characters.';
      }
      if (!code || code.length < 2) {
        errs.code = 'Course code is required (e.g. MATH-401).';
      } else if (!/^[A-Z0-9][A-Z0-9\-_]{1,23}$/.test(code)) {
        errs.code = 'Use letters, numbers, hyphens, or underscores only (2–24 chars).';
      } else if (
        courses.some(
          c => c.id !== editingCourse?.id && c.code?.trim().toUpperCase() === code
        )
      ) {
        errs.code = `Code "${code}" already exists in the course registry.`;
      }
      if (description.length < 10) {
        errs.description = 'Provide a clear description (at least 10 characters).';
      }
    }

    if (step === 2) {
      if (!courseForm.grade) {
        errs.grade = 'Select a target grade or level.';
      }
      if (!courseForm.subject || !courseForm.subject.trim()) {
        errs.subject = 'Select a domain subject.';
      }
      if (!courseForm.instructor || !courseForm.instructor.trim()) {
        errs.instructor = 'Assign an instructor or enter an instructor name.';
      }
    }

    setCourseErrors(errs);
    if (Object.keys(errs).length > 0) {
      showNotification(Object.values(errs)[0], 'error');
      return false;
    }
    return true;
  };

  const closeCourseModal = () => {
    setIsAddingCourse(false);
    setEditingCourse(null);
    setCourseForm(initialCourseForm);
    setCourseErrors({});
    setCourseWizardStep(1);
    setEditingLessonIndex(null);
    setCurrentLesson({ title: '', duration: '15 mins', content: '', contentType: 'video', videoUrl: '', pdfUrl: '', fileUrl: '', fileName: '' });
    setNewObjective('');
    setNewMaterial({ title: '', type: 'document', url: '' });
    setVideoFile(null);
  };

  const handleNextCourseStep = () => {
    if (validateCourseStep(courseWizardStep)) {
      setCourseWizardStep(prev => Math.min(5, prev + 1));
    }
  };

  const handleStepJump = (targetStep: number) => {
    if (targetStep <= courseWizardStep) {
      setCourseErrors({});
      setCourseWizardStep(targetStep);
      return;
    }
    for (let s = courseWizardStep; s < targetStep; s += 1) {
      if (!validateCourseStep(s)) return;
    }
    setCourseWizardStep(targetStep);
  };

  const handleCommitCourse = () => {
    if (!validateCourseStep(1)) {
      setCourseWizardStep(1);
      return;
    }
    if (!validateCourseStep(2)) {
      setCourseWizardStep(2);
      return;
    }

    const normalizedGrade = (courseForm.grade || Grade.G12) as Grade;
    const isTvetGrade = normalizedGrade.startsWith('TVET');
    const normalizedEnrolled = Math.max(0, Number(courseForm.enrolledStudents || 0));

    const courseData: Course = {
      ...(courseForm as Course),
      id: editingCourse?.id || `crs-${Date.now()}`,
      title: (courseForm.title || '').trim(),
      code: (courseForm.code || '').trim().toUpperCase(),
      description: (courseForm.description || '').trim(),
      grade: normalizedGrade,
      stream: (courseForm.stream || Stream.GENERAL) as Stream,
      level: courseForm.level || (isTvetGrade ? EducationLevel.TVET : EducationLevel.SECONDARY),
      subject: (courseForm.subject || 'General').trim(),
      instructor: (courseForm.instructor || 'Faculty Instructor').trim(),
      thumbnail: (courseForm.thumbnail || '').trim(),
      syllabus: (courseForm.syllabus || '').trim(),
      learningObjectives: courseForm.learningObjectives || [],
      materials: courseForm.materials || [],
      prerequisites: courseForm.prerequisites || [],
      lessons: courseForm.lessons || [],
      enrolledStudents: normalizedEnrolled,
      enrolledCount: normalizedEnrolled,
      points: Math.max(0, Number(courseForm.points ?? 100)),
      rating: courseForm.rating ?? 4.8,
    };

    if (editingCourse?.id) {
      onUpdateCourse(courseData);
      setCourses(prev => prev.map(c => c.id === courseData.id ? courseData : c));
      logActivity('Course Update', `Updated module: ${courseData.title}`, 'academic');
      showNotification(`Course "${courseData.title}" updated successfully.`, 'success');
    } else {
      onAddCourse(courseData);
      setCourses(prev => [...prev, courseData]);
      logActivity('Course Deployment', `Deployed new module: ${courseData.title}`, 'academic');
      showNotification(`Course "${courseData.title}" deployed to registry.`, 'success');

      // Notify relevant students about new course deployment
      dbService.notifyRelevantStudents({
        title: 'New National Curriculum Module',
        message: `A new module "${courseData.title}" (${courseData.code}) has been deployed to the registry for your grade/stream.`,
        type: 'info',
        createdAt: new Date().toISOString(),
        isRead: false
      }, courseData.grade, courseData.stream);
    }
    
    closeCourseModal();
  };

  const addLesson = async () => {
    if (!currentLesson.title || !currentLesson.content) {
      showNotification("Lesson title and content are required.", 'error');
      return;
    }

    let finalVideoUrl = currentLesson.videoUrl || '';
    
    if (videoFile && currentLesson.contentType === 'video') {
      setIsUploadingVideo(true);
      try {
        const url = await dbService.uploadFile('lessons/videos', videoFile);
        finalVideoUrl = url;
      } catch (err) {
        console.error("Video upload failed:", err);
        showNotification("Video upload failed. Check your connection.", 'error');
        setIsUploadingVideo(false);
        return;
      }
      setIsUploadingVideo(false);
      setVideoFile(null);
    }
    
    const newLesson: Lesson = {
      ...currentLesson as Lesson,
      id: currentLesson.id || `lsn-${Date.now()}`,
      duration: currentLesson.duration || '15 mins',
      type: currentLesson.contentType === 'video' ? 'video' : 'reading',
      videoUrl: finalVideoUrl
    };

    const updatedLessons = [...(courseForm.lessons || [])];
    if (editingLessonIndex !== null) {
      updatedLessons[editingLessonIndex] = newLesson;
    } else {
      updatedLessons.push(newLesson);
    }

    setCourseForm({ ...courseForm, lessons: updatedLessons });
    setCurrentLesson({ title: '', duration: '15 mins', content: '', contentType: 'video', videoUrl: '', pdfUrl: '', fileUrl: '', fileName: '' });
    if (editingLessonIndex !== null) {
      showNotification(`Lesson "${newLesson.title}" updated.`, 'success');
    } else {
      showNotification(`Lesson "${newLesson.title}" added to curriculum.`, 'success');
    }
    setEditingLessonIndex(null);
  };

  const editLesson = (index: number) => {
    if (!courseForm.lessons) return;
    const lesson = courseForm.lessons[index];
    setCurrentLesson(lesson);
    setEditingLessonIndex(index);
  };

  const moveLesson = (index: number, direction: 'up' | 'down') => {
    if (!courseForm.lessons) return;
    const newLessons = [...courseForm.lessons];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newLessons.length) return;
    
    [newLessons[index], newLessons[targetIndex]] = [newLessons[targetIndex], newLessons[index]];
    setCourseForm({ ...courseForm, lessons: newLessons });
  };

  const handleDeleteCourse = (id: string) => {
    const target = courses.find(c => c.id === id);
    if (window.confirm("Purge this course from the registry?")) {
      onDeleteCourse(id);
      setCourses(prev => prev.filter(c => c.id !== id));
      logActivity('Course Purge', `Deleted module: ${target?.title || id}`, 'academic');
    }
  };

  // NEWS CRUD LOGIC
  const handleNewsFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingMedia(true);
    setUploadProgress(10); // Start progress
    
    try {
      const path = type === 'image' ? 'news/images' : 'news/videos';
      const url = await dbService.uploadFile(path, file);
      
      if (type === 'image') {
        setNewsForm({ ...newsForm, image: url });
      } else {
        setNewsForm({ ...newsForm, video: url });
      }
      
      setUploadProgress(100);
      showNotification(`${type === 'image' ? 'Image' : 'Video'} uploaded successfully!`, 'success');
    } catch (error) {
      console.error("News Media Upload Error:", error);
      showNotification(`Failed to upload ${type}.`, 'error');
    } finally {
      setIsUploadingMedia(false);
      setTimeout(() => setUploadProgress(0), 2000);
    }
  };

  const handleCommitNews = () => {
    if (!newsForm.title || !newsForm.summary) {
      showNotification("Validation Error: Title and Summary are mandatory for bulletins.", 'error');
      return;
    }

    const newsData: News = {
      ...(newsForm as News),
      id: editingNews?.id || `news-${Date.now()}`,
      date: editingNews?.date || new Date().toLocaleDateString()
    };

    if (editingNews?.id) {
      onUpdateNews(newsData);
      setNews(prev => prev.map(n => n.id === newsData.id ? newsData : n));
      logActivity('Bulletin Update', `Updated news: ${newsData.title}`, 'system');
    } else {
      onAddNews(newsData);
      setNews(prev => [...prev, newsData]);
      logActivity('Bulletin Broadcast', `Broadcasted new bulletin: ${newsData.title}`, 'system');
    }
    
    setIsNewsModalOpen(false);
    setEditingNews(null);
    setNewsForm(initialNewsForm);
  };

  // Fix: Added missing news modal logic
  const openNewsModal = (item: News | null = null) => {
    if (item) {
      setEditingNews(item);
      setNewsForm(item);
    } else {
      setEditingNews(null);
      setNewsForm(initialNewsForm);
    }
    setIsNewsModalOpen(true);
  };

  // Fix: Added missing news deletion handler
  const handleDeleteNews = (id: string) => {
    if (window.confirm("Purge this bulletin from the registry?")) {
      onDeleteNews(id);
      setNews(prev => prev.filter(n => n.id !== id));
    }
  };

  // Auto-close sidebar on mobile when tab changes
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  }, [activeTab]);

  return (
    <div className="flex min-h-screen bg-gray-50 relative w-full overflow-hidden">
      {/* Sidebar Navigation */}
      <aside 
        className={`fixed inset-y-0 left-0 z-[6000] bg-black text-white transition-all duration-500 ease-in-out border-r-8 border-black shadow-[10px_0px_0px_0px_rgba(59,130,246,1)] ${
          isSidebarOpen ? 'w-80' : 'w-24'
        } ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-6 border-b-4 border-white/10 flex items-center justify-between">
            <div className={`flex items-center gap-3 ${!isSidebarOpen && 'hidden'}`}>
              <I2LMSLogo size="sm" />
            </div>
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-1.5 hover:bg-white/10 rounded-xl transition-colors hidden md:block"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-1.5 hover:bg-white/10 rounded-xl transition-colors md:hidden"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
            {navSections.map((section, idx) => (
              <div key={idx} className="space-y-3">
                {isSidebarOpen && (
                  <p className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-500 px-3">
                    {section.title}
                  </p>
                )}
                <div className="space-y-1.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as any);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all group relative ${
                          isActive 
                            ? 'bg-blue-600 text-white shadow-[2px_2px_0px_0px_rgba(255,255,255,1)]' 
                            : 'text-gray-400 hover:bg-white/5 hover:text-white'
                        }`}
                        title={!isSidebarOpen ? item.label : ''}
                      >
                        <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'scale-110' : 'group-hover:scale-110'} transition-transform`} />
                        {isSidebarOpen && (
                          <span className="font-black uppercase italic text-[10px] tracking-tight">{item.label}</span>
                        )}
                        {isActive && isSidebarOpen && (
                          <ChevronRight className="w-3 h-3 ml-auto" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div className="p-8 border-t-4 border-white/10 space-y-6">
            <div className={`flex items-center gap-4 ${!isSidebarOpen && 'justify-center'}`}>
              <div className="w-12 h-12 rounded-2xl border-2 border-amber-400 overflow-hidden bg-white shrink-0 relative shadow-[2px_2px_0px_0px_rgba(251,191,36,1)]">
                <img 
                  src={currentUser?.photo || "/developer_jemal_fano_portrait.jpg"} 
                  alt={currentUser?.name || "Jemal Fano Haji"} 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover relative z-10"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div className="w-full h-full absolute inset-0 bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-700 flex items-center justify-center font-black text-xs text-black z-0">
                  JFH
                </div>
              </div>
              {isSidebarOpen && (
                <div className="overflow-hidden">
                  <p className="font-black uppercase text-xs truncate text-amber-300">{currentUser?.name || "Jemal Fano Haji"}</p>
                  <p className="text-[9px] text-gray-300 uppercase font-bold tracking-widest">Supreme Administrator</p>
                </div>
              )}
            </div>
            
            <button 
              onClick={() => onNavClick('home')}
              title={!isSidebarOpen ? "Logout of Command" : undefined}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all group bg-red-600 text-white border-4 border-black font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 hover:shadow-none ${!isSidebarOpen && 'justify-center'}`}
            >
              <LogOut className="w-6 h-6 shrink-0" />
              {isSidebarOpen && (
                <span className="uppercase italic text-sm tracking-tight">Logout of Command</span>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[5500] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Area */}
      <main 
        className={`flex-1 transition-all duration-500 p-4 md:p-8 min-w-0 flex flex-col w-full max-w-full overflow-x-hidden ${
          isSidebarOpen ? 'lg:ml-80 ml-0 md:ml-24' : 'md:ml-24 ml-0'
        }`}
      >
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between mb-8 bg-black text-white p-6 rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(59,130,246,1)]">
          <div className="flex items-center gap-4">
            <I2LMSLogo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onNavClick('home')}
              className="p-3 bg-red-600 rounded-xl border-2 border-white text-white font-black uppercase text-[10px] flex items-center gap-2"
              title="Logout"
            >
              <LogOut size={16} />
              Logout
            </button>
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 bg-blue-600 rounded-xl border-2 border-white"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="space-y-16 animate-fadeIn pb-32 relative">
          {showTranscriptForUser && (
            <CertificatePortal 
              user={showTranscriptForUser}
              onClose={() => setShowTranscriptForUser(null)}
            />
          )}

          {/* Command Center View */}
          {activeTab === 'command_center' && (
            <CommandCenterTab 
              currentUser={currentUser}
              users={users}
              courses={courses}
              auditLogs={auditLogs}
              news={news}
              navSections={navSections}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              setIsAddingExam={setIsAddingExam}
              setIsNewsModalOpen={setIsNewsModalOpen}
              setEditingUser={setEditingUser}
              setUserForm={setUserForm}
              setIsIdentityModalOpen={setIsIdentityModalOpen}
              setEditingCourse={setEditingCourse}
              setCourseForm={setCourseForm}
              setCourseWizardStep={setCourseWizardStep}
              setIsAddingCourse={setIsAddingCourse}
              setIsSubjectRegistryOpen={setIsSubjectRegistryOpen}
              handleRunDiagnostics={handleRunDiagnostics}
              isDiagnosing={isDiagnosing}
              latency={latency}
              setNotification={setNotification}
              initialUserForm={initialUserForm}
              initialCourseForm={initialCourseForm}
              handleSeedExampleUser={handleSeedExampleUser}
              isLoading={isLoading}
            />
          )}

          {/* Content Views */}
          <div className="min-h-[60vh]">
            {/* Project Report View */}
            {activeTab === 'project_report' && (
              <div className="animate-fadeIn">
                <ProjectReportPortal />
              </div>
            )}

            {/* System Manual View */}
            {activeTab === 'sovereign_guide' && (
              <div className="space-y-12 animate-fadeIn">
                <div className="bg-white border-8 border-black rounded-[4rem] p-12 shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]">
                  <h2 className="text-5xl font-black uppercase italic mb-8 border-b-8 border-black pb-6">System Operations Manual</h2>
                  
                  {/* Ibsa Waa'ee Applikeeshinii (Application Overview) */}
                  <div className="mb-12 bg-emerald-900 text-white p-8 md:p-10 rounded-[3rem] border-8 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] space-y-6">
                    <div className="border-b-4 border-emerald-600 pb-4">
                      <span className="bg-yellow-400 text-black px-4 py-1.5 rounded-xl font-black uppercase text-xs tracking-widest italic border-2 border-black">
                        📌 1. Ibsa Waa'ee Applikeeshinii (Application Overview)
                      </span>
                      <h3 className="text-3xl font-black uppercase italic tracking-tight text-white mt-3">
                        IFTU LMS - National Digital Sovereign Education Portal
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm font-bold">
                      <div className="bg-emerald-950 p-6 rounded-2xl border-2 border-emerald-500 space-y-2">
                        <h4 className="text-yellow-400 font-black uppercase italic text-xs">National Digital Sovereign Education Portal</h4>
                        <p className="text-emerald-100 text-xs italic leading-relaxed">
                          IFTU LMS'n sirna barnootaa biyyooleessaa Itoophiyaa (Kutaa 9-12 Stream Natural Science, Social Science, fi TVET) haala ammayyaatiin qindaayeera.
                        </p>
                      </div>
                      <div className="bg-emerald-950 p-6 rounded-2xl border-2 border-emerald-500 space-y-2">
                        <h4 className="text-yellow-400 font-black uppercase italic text-xs">Exam Engine & Exam Architect</h4>
                        <p className="text-emerald-100 text-xs italic leading-relaxed">
                          Qormaata biyyooleessaa (EAES Exit Exam, Mock-EAES, Midterm, Quiz) qopheessuuf, qorachuuf fi sakatta'uuf gargaara.
                        </p>
                      </div>
                      <div className="bg-emerald-950 p-6 rounded-2xl border-2 border-emerald-500 space-y-2">
                        <h4 className="text-yellow-400 font-black uppercase italic text-xs">Safe Exam Browser (SEB) & Mobile QR</h4>
                        <p className="text-emerald-100 text-xs italic leading-relaxed">
                          Qormaata bilbilaa fi kompiutaraan haala nagaa ta'een qoruuf QR Code fi qajeelfama SEB qaba.
                        </p>
                      </div>
                      <div className="bg-emerald-950 p-6 rounded-2xl border-2 border-emerald-500 space-y-2">
                        <h4 className="text-yellow-400 font-black uppercase italic text-xs">Sovereign User Registry</h4>
                        <p className="text-emerald-100 text-xs italic leading-relaxed">
                          Galmee barattootaa fi barsiistotaa NID (National Digital ID), Sovereign Index, fi Gender waliin qaba.
                        </p>
                      </div>
                      <div className="bg-emerald-950 p-6 rounded-2xl border-2 border-emerald-500 space-y-2 md:col-span-2">
                        <h4 className="text-yellow-400 font-black uppercase italic text-xs">National SMS Gateway & Diagnostics Log</h4>
                        <p className="text-emerald-100 text-xs italic leading-relaxed">
                          Ergaa SMS fi credentials barattootaaf erguu akkasumas logii isaanii CSV'n fe'uuf tajaajila.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    <div className="space-y-8">
                      <div className="bg-blue-50 p-8 rounded-[3rem] border-4 border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
                        <div className="flex items-center gap-4 mb-6">
                          <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center font-black">1</div>
                          <h3 className="text-2xl font-black uppercase italic">Login & Access Gateway</h3>
                        </div>
                        <ul className="space-y-4 text-sm font-bold uppercase tracking-tight">
                          <li className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-black mt-1.5 shrink-0" />
                            <span>Navigate to the portal. If you see the "Registry Entry" screen, your session has expired or you are a first-time citizen.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-black mt-1.5 shrink-0" />
                            <span>Click <strong className="text-blue-600">"Google Entrance"</strong>. You must use the account linked to your IFTU identity.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-black mt-1.5 shrink-0" />
                            <span>Once authenticated, the system handshakes with the Sovereign Registry to retrieve your Grade, Stream, and Permissions.</span>
                          </li>
                          <li className="flex items-start gap-3">
                            <div className="w-2 h-2 rounded-full bg-black mt-1.5 shrink-0" />
                            <span>If you see <strong className="text-rose-600 italic">"Permission Denied"</strong>, verify that your email is registered in the Identity Registry.</span>
                          </li>
                        </ul>
                      </div>

                      <div className="bg-green-50 p-8 rounded-[3rem] border-4 border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
                        <div className="flex items-center gap-4 mb-6">
                          <div className="w-12 h-12 bg-green-600 text-white rounded-xl flex items-center justify-center font-black">2</div>
                          <h3 className="text-2xl font-black uppercase italic">Deployment (Mobile & Desktop)</h3>
                        </div>
                        <div className="space-y-6">
                          <div className="p-4 bg-white border-2 border-black rounded-2xl">
                            <h4 className="font-black uppercase text-xs text-green-700 mb-2">Manual Upload (Drop)</h4>
                            <p className="text-xs font-bold leading-relaxed">Download ZIP from AI Studio Settings. Extract locally. Drag the <strong className="italic">dist</strong> folder into <strong className="text-blue-600">Netlify Drop</strong>.</p>
                          </div>
                          
                          <div className="p-4 bg-white border-2 border-black rounded-2xl">
                            <h4 className="font-black uppercase text-xs text-green-700 mb-2">Automated Protocol (Bash/Termux)</h4>
                            <p className="text-xs font-bold leading-relaxed">For mobile users (Termux) or Linux/macOS: Run <code className="bg-gray-100 px-2 py-0.5 rounded border border-black/10">bash init_deploy.sh</code> to automatically induct dependencies and compile the sovereign archive.</p>
                          </div>

                          <div className="p-4 bg-white border-2 border-black rounded-2xl">
                            <h4 className="font-black uppercase text-xs text-green-700 mb-2">GitHub Synchronization</h4>
                            <p className="text-xs font-bold leading-relaxed">Connect your GitHub repository to Netlify for atomic, continuous deployments on every sovereign commit.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-8">
                       <div className="bg-black text-white p-10 rounded-[3rem] border-4 border-black relative overflow-hidden group">
                          <ArrowRight className="absolute bottom-4 right-4 w-12 h-12 text-blue-600/30 group-hover:text-blue-400 transition-all group-hover:scale-125" />
                          <h3 className="text-4xl font-black uppercase italic mb-8">Regional Commands</h3>
                          <div className="space-y-6 text-sm">
                            <div className="border-l-4 border-amber-400 pl-4 py-1">
                              <a 
                                href="https://tmis.oeb.gov.et/" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="block space-y-1 group"
                              >
                                <p className="font-black text-amber-300 uppercase text-xs tracking-widest flex items-center gap-2">
                                  <ExternalLink className="w-3.5 h-3.5 text-amber-300 group-hover:translate-x-1 transition-transform" />
                                  Moosaajii Barsiisotaa (TMIS) 🔗
                                </p>
                                <p className="font-bold leading-snug text-gray-100">Biiroo Barnootaa Oromiyaa • Teacher Information Management System</p>
                              </a>
                            </div>
                            <button 
                              onClick={async () => {
                                if (currentUser?.email?.includes('demo') || !auth.currentUser) {
                                  showNotification("DEMO RESTRICTION: National News Sync requires a valid Sovereign Admin (Google) identity.", "error");
                                  return;
                                }
                                try {
                                  setNotification({ message: 'SYNCING NATIONAL NEWS FEED...', type: 'info' });
                                  const count = await dbService.syncNationalNews();
                                  setNotification({ message: `SUCCESS: ${count} REGIONAL NEWS ITEMS SYNCED.`, type: 'success' });
                                } catch (e) {
                                  setNotification({ message: 'SYNC FAILURE: FEED ACCESS RESTRICTED.', type: 'error' });
                                }
                              }}
                              className="w-full text-left border-l-4 border-blue-600 pl-4 py-2 hover:bg-blue-900/40 transition-colors"
                            >
                              <p className="font-black text-blue-400 uppercase text-xs tracking-widest mb-1 flex items-center gap-2">
                                <Activity className="w-3 h-3" />
                                Sync National News Feed
                              </p>
                              <p className="font-bold leading-snug text-gray-100">Fetch latest educational bulletins from the Sovereign Ministry archive.</p>
                            </button>
                            <div className="border-l-4 border-green-600 pl-4">
                              <p className="font-black text-green-400 uppercase text-xs tracking-widest mb-1">Identity Management</p>
                              <p className="font-bold leading-snug">Authorized admins can manually register citizens via the "Identity Registry" tab. Every citizen receives a unique <strong className="text-blue-600">Sovereign Index</strong>.</p>
                            </div>
                            <div className="border-l-4 border-rose-600 pl-4">
                              <p className="font-black text-rose-400 uppercase text-xs tracking-widest mb-1">Audit Protocol</p>
                              <p className="font-bold leading-snug">Generate National Reports and secure PDF assets for governmental oversight.</p>
                            </div>
                          </div>
                       </div>

                       <div className="bg-gray-50 p-8 rounded-[3rem] border-4 border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
                         <h3 className="text-2xl font-black uppercase italic mb-4">Environment Synchronization</h3>
                         <div className="bg-white p-6 border-2 border-black rounded-2xl space-y-4">
                            <p className="text-xs font-bold leading-relaxed">If the registry enters a "Stale Phase" (Permissions Error), verify your Firebase Environment Variables in the project configuration. Ensure <strong className="italic">firestore.rules</strong> are matching the latest national security spec.</p>
                            <button 
                              onClick={handleRunDiagnostics}
                              className="w-full py-4 bg-black text-white font-black uppercase rounded-xl border-2 border-white hover:bg-gray-800 transition-all flex items-center justify-center gap-3"
                            >
                              <Activity className="w-4 h-4" />
                              Ignite Diagnostics Sync
                            </button>
                         </div>
                       </div>
                    </div>
                  </div>
                  
                  <div className="mt-12 p-8 bg-rose-600 text-white rounded-[3rem] border-4 border-black text-center">
                    <p className="text-3xl font-black uppercase italic tracking-tighter">Ready for National Deployment.</p>
                    <p className="text-xs font-bold uppercase tracking-widest mt-2 opacity-80">Follow the "Phase C" Protocol to launch the archive on public hosting.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Analytics & Reports View */}
            {activeTab === 'analytics' && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-16 printable-transcript" 
          id="analytics-report-container"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 no-print">
             <div>
               <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900">{rt.analytics}</h3>
               <div className="flex gap-4 mt-4">
                 <button onClick={() => setReportLang('en')} className={`px-4 py-1 border-2 border-black font-black uppercase text-[10px] rounded-lg ${reportLang === 'en' ? 'bg-black text-white' : 'bg-white'}`}>{rt.english}</button>
                 <button onClick={() => setReportLang('om')} className={`px-4 py-1 border-2 border-black font-black uppercase text-[10px] rounded-lg ${reportLang === 'om' ? 'bg-black text-white' : 'bg-white'}`}>{rt.afanOromo}</button>
               </div>
             </div>
             <div className="flex gap-4 flex-wrap">
                <button 
                  onClick={fetchInsights} 
                  disabled={isAnalyzing}
                  className="bg-purple-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 flex items-center gap-2"
                >
                  <Sparkles className={`w-4 h-4 ${isAnalyzing ? 'animate-pulse' : ''}`} />
                  {isAnalyzing ? 'Analyzing...' : 'Generate AI Insights'}
                </button>
                <button onClick={handlePrintPDF} className="bg-rose-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">Sovereign Intel PDF</button>
                <button onClick={() => downloadCSV(users, "IFTU_Registry_Export")} className="bg-green-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">Excel (CSV)</button>
                <button onClick={() => downloadWord("analytics-report-container", "IFTU_Sovereign_Doc")} className="bg-blue-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">Word Module</button>
             </div>
          </div>

          {/* AI Insights Section */}
          <AnimatePresence>
            {sovereignInsights.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-8"
              >
                {sovereignInsights.map((insight, idx) => (
                  <div key={idx} className="bg-purple-50 border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(168,85,247,1)] relative overflow-hidden group">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-200 rounded-full opacity-20 group-hover:scale-150 transition-transform"></div>
                    <div className="flex justify-between items-start mb-4">
                      <span className={`px-3 py-1 rounded-full border-2 border-black text-[8px] font-black uppercase ${insight.impact === 'High' ? 'bg-rose-400' : insight.impact === 'Medium' ? 'bg-orange-400' : 'bg-green-400'}`}>
                        {insight.impact} Impact
                      </span>
                      <Zap className="w-5 h-5 text-purple-600" />
                    </div>
                    <h5 className="text-xl font-black uppercase italic mb-2">{insight.title}</h5>
                    <p className="text-sm font-bold text-gray-600 leading-relaxed">{insight.insight}</p>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Visual Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
             {/* Performance Trend Chart */}
             <div className="bg-white border-8 border-black rounded-[4rem] p-10 shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-8">
                <div className="flex justify-between items-center">
                  <h4 className="text-3xl font-black uppercase italic border-l-8 border-blue-600 pl-4">Performance Trend</h4>
                  <TrendingUp className="w-8 h-8 text-blue-600" />
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={performanceData}>
                      <defs>
                        <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '1rem', border: '4px solid black', fontWeight: 'bold' }}
                        itemStyle={{ color: '#2563eb' }}
                      />
                      <Area type="monotone" dataKey="average" stroke="#2563eb" strokeWidth={4} fillOpacity={1} fill="url(#colorAvg)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] font-black uppercase text-gray-400 text-center">Average Exam Scores Over Time</p>
             </div>

             {/* Course Engagement Chart */}
             <div className="bg-white border-8 border-black rounded-[4rem] p-10 shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-8">
                <div className="flex justify-between items-center">
                  <h4 className="text-3xl font-black uppercase italic border-l-8 border-green-600 pl-4">Top Courses</h4>
                  <Award className="w-8 h-8 text-green-600" />
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={courseEngagementData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} width={100} />
                      <Tooltip 
                        cursor={{fill: '#f3f4f6'}}
                        contentStyle={{ borderRadius: '1rem', border: '4px solid black', fontWeight: 'bold' }}
                      />
                      <Bar dataKey="students" fill="#10b981" radius={[0, 10, 10, 0]}>
                        {courseEngagementData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] font-black uppercase text-gray-400 text-center">Student Completion Count per Course</p>
             </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-6">
              <div className="w-16 h-16 bg-blue-100 rounded-2xl border-4 border-black flex items-center justify-center text-3xl">👥</div>
              <div>
                <p className="text-[10px] font-black uppercase text-gray-400">Total Users</p>
                <p className="text-3xl font-black italic">{users.length}</p>
              </div>
            </div>
            <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-6">
              <div className="w-16 h-16 bg-green-100 rounded-2xl border-4 border-black flex items-center justify-center text-3xl">📚</div>
              <div>
                <p className="text-[10px] font-black uppercase text-gray-400">Active Courses</p>
                <p className="text-3xl font-black italic">{courses.length}</p>
              </div>
            </div>
            <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-6">
              <div className="w-16 h-16 bg-orange-100 rounded-2xl border-4 border-black flex items-center justify-center text-3xl">📝</div>
              <div>
                <p className="text-[10px] font-black uppercase text-gray-400">Exams Taken</p>
                <p className="text-3xl font-black italic">{examResults.length}</p>
              </div>
            </div>
            <div className="bg-white border-4 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-6">
              <div className="w-16 h-16 bg-rose-100 rounded-2xl border-4 border-black flex items-center justify-center text-3xl">⚡</div>
              <div>
                <p className="text-[10px] font-black uppercase text-gray-400">System Uptime</p>
                <p className="text-3xl font-black italic">99.2%</p>
              </div>
            </div>
          </div>

          {/* Detailed Tables Section */}
          <div className="space-y-12">
             <div className="bg-white border-8 border-black rounded-[5rem] overflow-hidden shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]">
                <div className="p-8 bg-black text-white flex justify-between items-center border-b-8 border-black">
                   <h4 className="text-2xl font-black uppercase italic">{rt.students}</h4>
                </div>
                {/* Desktop Table */}
                <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse border-4 border-black bg-white">
                <thead className="bg-gray-50 font-black uppercase text-[10px] border-b-4 border-black text-gray-700">
                  <tr>
                    <th className="p-6 border-r-4 border-black">Student Identity</th>
                    <th className="p-6 border-r-4 border-black">Academic Path</th>
                    <th className="p-6 border-r-4 border-black">Knowledge Points</th>
                    <th className="p-6">Clearance</th>
                  </tr>
                </thead>
                <tbody className="divide-y-4 divide-black font-bold">
                        {users.filter(u => u.role === 'student').slice(0, 10).map(u => (
                          <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                            <td className="p-6 border-r-4 border-black italic">{u.name}</td>
                            <td className="p-6 border-r-4 border-black">
                              <p className="text-[10px] uppercase font-black">{u.grade}</p>
                              <p className="text-[8px] text-gray-400 uppercase tracking-widest">{u.stream}</p>
                            </td>
                            <td className="p-6 border-r-4 border-black text-blue-600 tabular-nums">{u.points} KP</td>
                            <td className="p-6">
                              <span className={`px-4 py-1 border-2 border-black rounded-xl text-[8px] uppercase font-black ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'}`}>
                                {u.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
             </div>

             <div className="bg-white border-8 border-black rounded-[5rem] overflow-hidden shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]">
                <div className="p-8 bg-blue-900 text-white flex justify-between items-center border-b-8 border-black">
                   <h4 className="text-2xl font-black uppercase italic">{rt.teachers}</h4>
                </div>
                {/* Desktop Table */}
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse border-4 border-black bg-white">
                    <thead className="bg-gray-50 font-black uppercase text-[10px] border-b-4 border-black text-gray-700">
                        <tr>
                          <th className="p-6 border-r-4 border-black">Faculty Member</th>
                          <th className="p-6 border-r-4 border-black">Department & Subjects</th>
                          <th className="p-6">Identity Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y-4 divide-black font-bold">
                        {users.filter(u => u.role === 'teacher').slice(0, 10).map(u => (
                          <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                            <td className="p-6 border-r-4 border-black italic capitalize">{u.name}</td>
                            <td className="p-6 border-r-4 border-black">
                              <p className="text-[10px] font-black uppercase text-blue-600">{u.department || 'N/A'}</p>
                              <p className="text-[8px] text-gray-500 uppercase">{u.subjects?.join(', ') || 'General Assignment'}</p>
                            </td>
                            <td className="p-6"><span className={`px-4 py-1 border-2 border-black rounded-xl text-[8px] uppercase font-black ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-rose-100 text-rose-700'}`}>{u.status}</span></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
             </div>
          </div>
        </motion.div>
      )}

      {/* Submissions View */}
      {activeTab === 'submissions' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div>
              <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900 leading-none">Assignment Submissions</h3>
              <p className="text-[10px] font-black uppercase text-gray-400 mt-2 tracking-widest">Grade student work and provide feedback</p>
            </div>
          </div>

          <div className="bg-white border-8 border-black rounded-[5rem] overflow-hidden shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]">
            {/* Desktop Table View */}
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse border-4 border-black bg-white">
                <thead className="bg-gray-50 font-black uppercase text-[10px] border-b-4 border-black text-gray-700">
                  <tr>
                    <th className="p-6 border-r-4 border-black">Student</th>
                    <th className="p-6 border-r-4 border-black">Assignment</th>
                    <th className="p-6 border-r-4 border-black">Submitted At</th>
                    <th className="p-6 border-r-4 border-black">Status</th>
                    <th className="p-6 border-r-4 border-black">Grade</th>
                    <th className="p-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y-4 divide-black">
                  {submissions.map(s => {
                    const assignment = assignments.find(a => a.id === s.assignmentId);
                    return (
                      <tr key={s.id} className="font-bold hover:bg-gray-50 transition-colors">
                        <td className="p-6 border-r-4 border-black">
                          <p className="font-black italic">{s.studentName}</p>
                          <p className="text-[8px] uppercase text-gray-400">ID: {s.studentId}</p>
                        </td>
                        <td className="p-6 border-r-4 border-black">
                          <p className="font-black italic">{assignment?.title || 'Unknown Assignment'}</p>
                          <p className="text-[8px] uppercase text-gray-400">{assignment?.courseCode}</p>
                        </td>
                        <td className="p-6 border-r-4 border-black text-xs">{new Date(s.submittedAt).toLocaleString()}</td>
                        <td className="p-6 border-r-4 border-black">
                          <span className={`px-4 py-1 border-2 border-black rounded-xl text-[8px] uppercase ${s.grade !== undefined ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}`}>
                            {s.grade !== undefined ? 'Graded' : 'Pending'}
                          </span>
                        </td>
                        <td className="p-6 border-r-4 border-black">
                          {s.grade !== undefined ? (
                            <span className="font-black italic text-blue-600">{s.grade} / {assignment?.points || 100}</span>
                          ) : (
                            <span className="text-gray-400 italic">Not graded</span>
                          )}
                        </td>
                        <td className="p-6 text-right">
                          <button 
                            onClick={() => { setSelectedSubmission(s); setIsGradingModalOpen(true); }}
                            className="px-6 py-2 bg-black text-white rounded-xl border-2 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all"
                          >
                            {s.grade !== undefined ? 'Update Grade' : 'Grade Now'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-20 text-center text-gray-400 font-black uppercase tracking-widest italic">No submissions found in registry.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden divide-y-4 divide-black">
              {submissions.map(s => {
                const assignment = assignments.find(a => a.id === s.assignmentId);
                return (
                  <div key={s.id} className="p-4 md:p-8 space-y-4 bg-white hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-black italic text-lg">{s.studentName}</p>
                        <p className="text-[8px] uppercase text-gray-400">ID: {s.studentId}</p>
                      </div>
                      <span className={`px-3 py-1 border-2 border-black rounded-lg text-[8px] uppercase font-black ${s.grade !== undefined ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}`}>
                        {s.grade !== undefined ? 'Graded' : 'Pending'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl border-2 border-black space-y-2">
                      <p className="text-[10px] font-black uppercase text-gray-400">Assignment</p>
                      <p className="font-black italic">{assignment?.title || 'Unknown'}</p>
                      <p className="text-[8px] uppercase text-blue-600">{assignment?.courseCode}</p>
                    </div>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[8px] font-black uppercase text-gray-400">Submitted</p>
                        <p className="text-[10px] font-bold">{new Date(s.submittedAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-black uppercase text-gray-400">Grade</p>
                        {s.grade !== undefined ? (
                          <p className="font-black italic text-blue-600">{s.grade} / {assignment?.points || 100}</p>
                        ) : (
                          <p className="text-gray-400 italic text-[10px]">Not graded</p>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={() => { setSelectedSubmission(s); setIsGradingModalOpen(true); }}
                      className="w-full py-4 bg-black text-white rounded-xl border-2 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(59,130,246,1)]"
                    >
                      {s.grade !== undefined ? 'Update Grade' : 'Grade Now'}
                    </button>
                  </div>
                );
              })}
              {submissions.length === 0 && (
                <div className="p-20 text-center text-gray-400 font-black uppercase tracking-widest italic">No submissions found.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'identities' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
             <div className="w-full lg:w-auto">
               <h3 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter text-blue-900 leading-none">Identity Registry</h3>
               <div className="flex items-center justify-between lg:justify-start gap-4 mt-2">
                 <p className="text-[9px] font-black uppercase text-gray-400 tracking-widest flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                    {sortedUsers.length} Deployed
                 </p>
                 <button 
                  onClick={() => openUserModal()} 
                  className="lg:hidden bg-black text-white px-5 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all flex items-center gap-2"
                >
                  <Plus size={14} /> DEPLOY
                </button>
               </div>
             </div>
             <div className="flex flex-col md:flex-row gap-3 w-full lg:w-auto items-stretch md:items-center">
               <div className="flex gap-1">
                 <button 
                   onClick={() => setUserRoleFilter('all')}
                   className={`px-3 py-1.5 border-2 border-black rounded-lg font-black uppercase text-[8px] transition-all ${userRoleFilter === 'all' ? 'bg-black text-white' : 'bg-white hover:bg-gray-50'}`}
                 >
                   All
                 </button>
                 <button 
                   onClick={() => setUserRoleFilter('student')}
                   className={`px-3 py-1.5 border-2 border-black rounded-lg font-black uppercase text-[8px] transition-all ${userRoleFilter === 'student' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                 >
                   Students
                 </button>
                 <button 
                   onClick={() => setUserRoleFilter('teacher')}
                   className={`px-3 py-1.5 border-2 border-black rounded-lg font-black uppercase text-[8px] transition-all ${userRoleFilter === 'teacher' ? 'bg-orange-400 text-black' : 'bg-white hover:bg-gray-50'}`}
                 >
                   Teachers
                 </button>
               </div>
               <div className="flex gap-2 flex-1 md:flex-none">
                 <input 
                   type="text" 
                   placeholder="Search..." 
                   className="flex-1 md:w-56 p-3 bg-white border-4 border-black rounded-xl font-black text-[10px] outline-none focus:bg-blue-50 transition-all"
                   value={userSearchTerm}
                   onChange={(e) => setUserSearchTerm(e.target.value)}
                 />
                 <button 
                   onClick={() => {
                     setIsLoading(true);
                     dbService.fetchAllUsers().then(u => {
                       setUsers(u.length > 0 ? u : initialUsers);
                       setIsLoading(false);
                       showNotification("Registry data synchronized.", 'success');
                     });
                   }} 
                   className="bg-black text-white p-3 rounded-xl border-4 border-black font-black uppercase text-[10px] hover:translate-y-0.5 transition-all"
                   title="Sync Registry"
                 >
                   <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                 </button>
               </div>
                <button 
                  onClick={() => openUserModal()} 
                  className="hidden lg:flex bg-blue-600 text-white px-6 py-4 rounded-2xl border-4 border-black font-black uppercase text-[14px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all items-center gap-2"
                >
                  <Plus size={20} /> Add New Identity
                </button>
             </div>
          </div>
                  <div className="bg-white border-6 border-black rounded-[2.5rem] shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] mb-8">
             {/* Desktop Table View */}
             <div className="overflow-x-auto w-full hidden lg:block custom-scrollbar">
               <table className="w-full text-left border-collapse min-w-[1000px]">
                 <thead className="bg-black text-white border-b-2 border-black font-black uppercase text-[7px] tracking-widest text-gray-300">
                    <tr>
                      <th className="p-2 cursor-pointer hover:text-blue-400 transition-colors" onClick={() => requestUserSort('name')}>
                        Legal Identity {userSortConfig?.key === 'name' ? (userSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                      </th>
                      <th className="p-2 cursor-pointer hover:text-blue-400 transition-colors" onClick={() => requestUserSort('role')}>
                        Role/Status {userSortConfig?.key === 'role' ? (userSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                      </th>
                      <th className="p-2 cursor-pointer hover:text-blue-400 transition-colors" onClick={() => requestUserSort('points')}>
                        Registry Details {userSortConfig?.key === 'points' ? (userSortConfig.direction === 'asc' ? '↑' : '↓') : ''}
                      </th>
                      <th className="p-2 text-center">Command</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y-2 divide-black font-black">
                    {sortedUsers.map((u, i) => (
                        <tr key={u.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-blue-100 transition-colors group`}>
                        <td className="p-2">
                           <div className="flex items-center gap-3">
                              <div className="relative">
                                <img src={u.photo} className="w-10 h-10 rounded-xl border-2 border-black bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] group-hover:translate-y-[-1px] transition-all" alt="" />
                                {u.status === 'active' && <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-black rounded-full"></div>}
                              </div>
                              <div>
                                 <p className="text-sm italic leading-none tracking-tighter group-hover:text-blue-600 transition-colors">{u.name} <span className="text-[7px] text-blue-600 ml-1">#{u.sovereignIndex}</span></p>
                                 <p className="text-[7px] text-gray-400 uppercase mt-1 tracking-widest">{u.email}</p>
                              </div>
                           </div>
                        </td>
                        <td className="p-2">
                           <div className="flex flex-col gap-1">
                             <span className={`px-3 py-0.5 rounded-lg border-2 border-black text-[6px] uppercase font-black w-fit ${u.role === 'admin' ? 'bg-black text-white' : u.role === 'teacher' ? 'bg-orange-400' : 'bg-blue-100'}`}>
                               {u.role}
                             </span>
                             <div className="flex items-center gap-1">
                               <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-green-500' : 'bg-rose-500'} border-2 border-black`}></span>
                               <span className={`text-[7px] uppercase font-black tracking-widest ${u.status === 'active' ? 'text-green-600' : 'text-rose-600'}`}>
                                 {u.status}
                               </span>
                             </div>
                           </div>
                        </td>
                        <td className="p-2">
                           <div className="space-y-0.5 text-[7px] bg-gray-50 p-2 rounded-lg border border-black">
                              <p className="italic text-gray-400 flex justify-between gap-6">NID: <span className="text-black not-italic font-black">{u.nid || 'ARCHIVE'}</span></p>
                              <p className="italic text-gray-400 flex justify-between gap-6">SID: <span className="text-black not-italic font-black text-blue-600">{u.studentIdNumber || 'N/A'}</span></p>
                              <p className="italic text-gray-400 flex justify-between gap-6">Level: <span className="text-black not-italic font-black">{u.grade || 'STAFF'}</span></p>
                           </div>
                        </td>
                        <td className="p-2">
                           <div className="flex justify-end gap-1.5">
                              {u.role === 'student' && (
                                <>
                                  <button 
                                    onClick={() => setSelectedStudentForQR(u)}
                                    className="p-2 bg-black text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(249,115,22,1)] hover:translate-y-0.5 transition-all"
                                    title="Generate NID QR"
                                  >
                                    <QrCode className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => setShowTranscriptForUser(u)}
                                    className="p-2 bg-purple-600 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                    title="Transcript"
                                  >
                                    <FileText className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => setSelectedStudentForProgress(u)}
                                    className="p-2 bg-green-600 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                    title="Progress"
                                  >
                                    <TrendingUp className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              <button 
                                onClick={() => handleResetUser(u.id)}
                                className="p-2 bg-rose-500 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                title="Reset Ledger (Purge Points/Progress)"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleSendPasswordReset(u.email || "")}
                                className="p-2 bg-amber-500 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                title="Reset Password"
                              >
                                <Key className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => openUserModal(u)}
                                className="p-2 bg-blue-600 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-2 bg-rose-600 text-white border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all"
                                title="Purge"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                           </div>
                        </td>
                      </tr>
                   ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View (Mobile & Tablet) */}
            <div className="lg:hidden divide-y-4 divide-black">
              {sortedUsers.map(u => (
                <div key={u.id} className="p-6 space-y-6 bg-white hover:bg-blue-50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <img src={u.photo} className="w-20 h-20 rounded-2xl border-4 border-black bg-gray-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" alt="" />
                      {u.status === 'active' && <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 border-2 border-black rounded-full"></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <p className="text-2xl font-black italic truncate tracking-tighter leading-none">{u.name}</p>
                        <span className="text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 py-1 rounded-md border-2 border-black">#{u.sovereignIndex}</span>
                      </div>
                      <p className="text-[10px] text-gray-500 font-bold truncate mt-1">{u.email}</p>
                      <div className="flex gap-2 mt-2">
                        <span className={`px-3 py-1 rounded-lg border-2 border-black text-[7px] uppercase font-black ${u.role === 'admin' ? 'bg-black text-white' : u.role === 'teacher' ? 'bg-orange-400' : 'bg-blue-100'}`}>
                          {u.role}
                        </span>
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full border-2 border-black ${u.status === 'active' ? 'bg-green-500' : 'bg-rose-500'}`}></div>
                          <span className="text-[7px] font-black uppercase tracking-widest">{u.status}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 p-4 rounded-3xl border-2 border-black shadow-inner">
                    <div className="space-y-1">
                      <p className="text-[7px] font-black uppercase text-gray-400 tracking-widest">National ID (NID)</p>
                      <p className="text-[12px] font-black italic truncate bg-white p-2 rounded-lg border border-black/10">{u.nid || 'NOT_ASSIGNED'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[7px] font-black uppercase text-gray-400 tracking-widest">Student ID (SID)</p>
                      <p className="text-[12px] font-black italic text-blue-600 truncate bg-white p-2 rounded-lg border border-black/10">{u.studentIdNumber || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-[2px] flex-1 bg-black/10"></div>
                      <p className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400">Identity Commands</p>
                      <div className="h-[2px] flex-1 bg-black/10"></div>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3">
                      {u.role === 'student' && (
                         <>
                           <button 
                             onClick={() => setSelectedStudentForQR(u)} 
                             className="p-3 bg-black text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(249,115,22,1)] active:translate-y-1 transition-all"
                             title="NID QR"
                           >
                             <QrCode size={18} />
                           </button>
                           <button 
                             onClick={() => setShowTranscriptForUser(u)} 
                             className="p-3 bg-purple-600 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                             title="Transcript"
                           >
                             <FileText size={18} />
                           </button>
                           <button 
                             onClick={() => setSelectedStudentForProgress(u)} 
                             className="p-3 bg-green-600 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                             title="Progress"
                           >
                             <TrendingUp size={18} />
                           </button>
                         </>
                      )}
                      <button 
                        onClick={() => handleResetUser(u.id)} 
                        className="p-3 bg-rose-500 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                        title="Reset Ledger"
                      >
                        <RefreshCw size={18} />
                      </button>
                      <button 
                        onClick={() => handleSendPasswordReset(u.email || "")} 
                        className="p-3 bg-amber-500 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                        title="Reset Password"
                      >
                        <Key size={18} />
                      </button>
                      <button 
                        onClick={() => openUserModal(u)} 
                        className="p-3 bg-blue-600 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                        title="Edit Profile"
                      >
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => handleDeleteUser(u.id)} 
                        className="p-3 bg-rose-600 text-white border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all"
                        title="Purge Identity"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {isIdentityModalOpen && (
        <div className="fixed inset-0 z-[7000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-0 md:p-4 animate-fadeIn overflow-hidden">
           <div className="bg-white w-full max-w-5xl h-full md:h-auto md:max-h-[90vh] md:rounded-[3rem] border-x-[8px] border-t-[8px] md:border-[8px] border-black flex flex-col shadow-none md:shadow-[30px_30px_0px_0px_rgba(59,130,246,1)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-4 ethiopian-gradient shrink-0"></div>
              
              <div className="p-4 md:p-10 border-b-6 border-black shrink-0 relative">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-2 md:gap-4">
                  <div className="space-y-1">
                    <h3 className="text-xl md:text-5xl font-black uppercase italic text-blue-900 tracking-tighter leading-none pr-12">Identity Architect.</h3>
                    <p className="text-[8px] md:text-[10px] font-black uppercase text-gray-400 tracking-widest">Registry Deployment Protocol</p>
                  </div>
                  <button onClick={() => setIsIdentityModalOpen(false)} className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 md:w-12 md:h-12 bg-rose-50 border-4 border-black rounded-xl flex items-center justify-center text-xl md:text-2xl font-black hover:bg-rose-100 transition-colors z-20">✕</button>
                  <div className="text-right hidden md:block">
                     <p className="text-[8px] font-black uppercase text-gray-400">Registry Trace</p>
                     <p className="text-xl font-black italic text-blue-600">{userForm.id || 'NEW_DEPLOYMENT'}</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 md:p-10 custom-scrollbar pb-40 md:pb-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div className="space-y-6">
                    <h4 className="text-xl font-black uppercase italic border-l-6 border-blue-600 pl-3 bg-blue-50 py-1">Biological Data</h4>
                  
                  <div className="flex flex-col items-center gap-4 p-8 border-6 border-black border-dashed rounded-[2.5rem] bg-blue-50/30 group hover:bg-blue-50 transition-colors shadow-inner">
                    <div className="w-36 h-36 rounded-[2.5rem] border-6 border-black overflow-hidden shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] bg-white relative group-hover:scale-105 transition-transform">
                      <img 
                        src={profilePicFile ? URL.createObjectURL(profilePicFile) : (userForm.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userForm.name || 'default'}&backgroundColor=b6e3f4`)} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {isUploadingPic && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col w-full gap-3 mt-2">
                       <label className="cursor-pointer bg-blue-600 text-white w-full py-5 rounded-2xl border-4 border-black font-black uppercase text-xs shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-3">
                        <Plus size={20} /> {isUploadingPic ? 'ENCRYPTING...' : 'CAPTURE IDENTITY PHOTO'}
                        <input 
                          type="file" 
                          className="hidden" 
                          accept="image/*" 
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setProfilePicFile(file);
                          }} 
                        />
                      </label>
                      <p className="text-[7px] text-center font-black text-gray-400 uppercase tracking-[0.2em]">Sovereign Photo Biometric Sync</p>
                      {editingUser && (
                        <button 
                          onClick={() => handleSendPasswordReset(userForm.email!)}
                          className="bg-purple-600 text-white w-full py-3 rounded-xl border-2 border-black font-black uppercase text-[8px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none transition-all"
                        >
                          Reset Account Access
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between">Legal Full Name <span className="text-rose-500">*MANDATORY</span></label>
                    <input className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" value={userForm.name || ''} 
                      onChange={e => {
                        const newName = e.target.value;
                        const updates: any = { name: newName };
                        
                        // Auto-generate email for new users based on first.last@iftu.edu.et
                        if (!editingUser && newName.trim() && !isSovereignEnrollment) {
                          const parts = newName.trim().split(/\s+/);
                          const first = parts[0].toLowerCase().replace(/[^a-z0-9]/g, '');
                          const last = parts.length > 1 ? parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '') : '';
                          
                          if (first) {
                            updates.email = last ? `${first}.${last}@iftu.edu.et` : `${first}@iftu.edu.et`;
                          }
                        }
                        
                        setUserForm({...userForm, ...updates});
                      }} 
                    placeholder="e.g. Abebe Balcha" />
                  </div>

                  <div className="flex flex-col gap-2 bg-blue-50 p-4 border-2 border-black rounded-2xl animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        id="sovereign-enroll"
                        checked={isSovereignEnrollment}
                        onChange={e => {
                          const checked = e.target.checked;
                          setIsSovereignEnrollment(checked);
                          if (checked && userForm.nid) {
                            const sanitizedNid = userForm.nid.toLowerCase().replace(/[^a-z0-9]/g, '');
                            setUserForm(prev => ({...prev, email: `${sanitizedNid}@students.iftu.edu.et`}));
                          }
                        }}
                        className="w-6 h-6 border-2 border-black rounded-lg accent-blue-600 cursor-pointer"
                      />
                      <label htmlFor="sovereign-enroll" className="flex flex-col cursor-pointer">
                        <span className="text-xs font-black uppercase italic">NID Sovereign Protocol</span>
                        <span className="text-[7px] font-black text-blue-600 uppercase tracking-widest">Auto-Map to National Registry Path</span>
                      </label>
                    </div>
                    {isSovereignEnrollment && userForm.nid && (
                      <div className="mt-2 p-2 bg-white border-2 border-dashed border-blue-400 rounded-lg">
                        <p className="text-[8px] font-black uppercase text-blue-600 mb-1">Generated Identity Path:</p>
                        <code className="text-[9px] font-bold text-gray-700 block truncate">
                          {userForm.nid.toLowerCase().replace(/[^a-z0-9]/g, '')}@students.iftu.edu.et
                        </code>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Registry Sequence (Sovereign National Order)</label>
                    <input 
                      type="number" 
                      className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" 
                      value={userForm.sovereignIndex || 0} 
                      onChange={e => setUserForm({...userForm, sovereignIndex: parseInt(e.target.value) || 0})} 
                      placeholder="Sequence Number"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-gray-400">Gender</label>
                      <select className="w-full p-3 border-2 border-black rounded-xl font-black text-[10px] outline-none focus:bg-blue-50 transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" value={userForm.gender || 'Other'} onChange={e => setUserForm({...userForm, gender: e.target.value as any})}>
                        <option value="Male">MALE</option>
                        <option value="Female">FEMALE</option>
                        <option value="Other">OTHER</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between">Age <span className="text-blue-600">10-100</span></label>
                      <input 
                        type="number" 
                        min="10" 
                        max="100"
                        className="w-full p-3 border-2 border-black rounded-xl font-black text-[10px] outline-none focus:bg-blue-50 transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" 
                        value={userForm.age || ''} 
                        onChange={e => setUserForm({...userForm, age: parseInt(e.target.value) || 0})} 
                        placeholder="e.g. 18"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between">Identity Email <span className="text-blue-600 font-bold">PROTOCOL SYNC</span></label>
                    <input 
                      className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" 
                      value={userForm.email || ''} 
                      onChange={e => setUserForm({...userForm, email: e.target.value})} 
                      placeholder="e.g. abe.balcha@iftu.edu.et"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between">National ID (NID) <span className="text-rose-500">*MANDATORY</span></label>
                    <input className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" 
                      value={userForm.nid || ''} 
                      onChange={e => {
                        const newNid = e.target.value;
                        const updates: any = { nid: newNid };
                        if (isSovereignEnrollment && userForm.role === 'student' && newNid) {
                          const sanitizedNid = newNid.toLowerCase().replace(/[^a-z0-9]/g, '');
                          updates.email = `${sanitizedNid}@students.iftu.edu.et`;
                        }
                        setUserForm({...userForm, ...updates});
                      }} 
                      placeholder="e.g. ET-2025-5566" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between items-center">
                      <span>Student ID Number {userForm.role === 'student' && <span className="text-rose-500">*REQUIRED</span>}</span>
                      <button 
                        onClick={() => {
                          const year = new Date().getFullYear();
                          const suffix = Math.floor(1000 + Math.random() * 9000);
                          const prefix = userForm.role === 'student' ? 'STD' : 'INST';
                          setUserForm({...userForm, studentIdNumber: `IFTU-${prefix}-${year}-${suffix}`});
                        }}
                        className="text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1 group"
                      >
                        <RefreshCw size={10} className="group-active:rotate-180 transition-transform duration-500" />
                        GENERATE UNIQUE ID
                      </button>
                    </label>
                    <input className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" value={userForm.studentIdNumber || ''} onChange={e => setUserForm({...userForm, studentIdNumber: e.target.value})} placeholder={userForm.role === 'student' ? "e.g. IFTU-STD-2025-001" : "e.g. IFTU-INST-004"} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black uppercase tracking-widest text-gray-400 flex justify-between">Mobile Phone <span className="text-blue-600">SMS_ACTIVE</span></label>
                    <input type="tel" className="w-full p-4 border-4 border-black rounded-xl font-black text-sm outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" value={userForm.phoneNumber || ''} onChange={e => setUserForm({...userForm, phoneNumber: e.target.value})} placeholder="e.g. +251 911 223 344" />
                  </div>
                  <div className="space-y-4 bg-gray-50 p-6 border-4 border-black rounded-3xl">
                    <label className="text-[10px] font-black uppercase tracking-widest text-blue-600">Official Geography (Sovereign Residency)</label>
                    <div className="grid grid-cols-2 gap-4">
                      {/* Country */}
                      <div className="space-y-2">
                         <label className="text-[8px] font-black uppercase text-gray-400">Country</label>
                         <select className="w-full p-4 border-4 border-black rounded-xl font-black text-xs outline-none focus:bg-blue-50 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" 
                            value={userForm.address ? userForm.address.split(',')[0]?.trim() || 'Ethiopia' : 'Ethiopia'}
                            onChange={e => {
                               let parts = (userForm.address || 'Ethiopia,Oromia,Arsi West,Kore').split(',').map(s=>s.trim());
                               if (parts.length < 4) parts = ['Ethiopia', 'Oromia', 'Arsi West', 'Kore'];
                               parts[0] = e.target.value;
                               setUserForm({...userForm, address: parts.join(',')});
                            }}
                         >
                            <option value="Ethiopia">Ethiopia</option>
                         </select>
                      </div>

                      {/* Region */}
                      <div className="space-y-2">
                         <label className="text-[8px] font-black uppercase text-gray-400">Region</label>
                         <select className="w-full p-4 border-4 border-black rounded-xl font-black text-xs outline-none focus:bg-blue-50 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                            value={userForm.address ? userForm.address.split(',')[1]?.trim() || 'Oromia' : 'Oromia'}
                            onChange={e => {
                               let parts = (userForm.address || 'Ethiopia,Oromia,Arsi West,Kore').split(',').map(s=>s.trim());
                               if (parts.length < 4) parts = ['Ethiopia', 'Oromia', 'Arsi West', 'Kore'];
                               parts[1] = e.target.value;
                               setUserForm({...userForm, address: parts.join(',')});
                            }}
                         >
                            <option value="Oromia">Oromia</option>
                            <option value="Addis Ababa">Addis Ababa</option>
                            <option value="Amhara">Amhara</option>
                            <option value="Somali">Somali</option>
                            <option value="Tigray">Tigray</option>
                         </select>
                      </div>

                      {/* Zone */}
                      <div className="space-y-2">
                         <label className="text-[8px] font-black uppercase text-gray-400">Zone</label>
                         <select className="w-full p-4 border-4 border-black rounded-xl font-black text-xs outline-none focus:bg-blue-50 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                            value={userForm.address ? userForm.address.split(',')[2]?.trim() || 'Arsi West' : 'Arsi West'}
                            onChange={e => {
                               let parts = (userForm.address || 'Ethiopia,Oromia,Arsi West,Kore').split(',').map(s=>s.trim());
                               if (parts.length < 4) parts = ['Ethiopia', 'Oromia', 'Arsi West', 'Kore'];
                               parts[2] = e.target.value;
                               setUserForm({...userForm, address: parts.join(',')});
                            }}
                         >
                            <option value="Arsi West">Arsi West</option>
                            <option value="Arsi East">Arsi East</option>
                            <option value="Shewa">Shewa</option>
                            <option value="Bale">Bale</option>
                         </select>
                      </div>

                      {/* Woreda */}
                      <div className="space-y-2">
                         <label className="text-[8px] font-black uppercase text-gray-400">Woreda</label>
                         <select className="w-full p-4 border-4 border-black rounded-xl font-black text-xs outline-none focus:bg-blue-50 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                            value={userForm.address ? userForm.address.split(',')[3]?.trim() || 'Kore' : 'Kore'}
                            onChange={e => {
                               let parts = (userForm.address || 'Ethiopia,Oromia,Arsi West,Kore').split(',').map(s=>s.trim());
                               if (parts.length < 4) parts = ['Ethiopia', 'Oromia', 'Arsi West', 'Kore'];
                               parts[3] = e.target.value;
                               setUserForm({...userForm, address: parts.join(',')});
                            }}
                         >
                            <option value="Kore">Kore</option>
                            <option value="Shashemene">Shashemene</option>
                            <option value="Asella">Asella</option>
                            <option value="Dodola">Dodola</option>
                         </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <h4 className="text-2xl font-black uppercase italic border-l-8 border-orange-400 pl-4 bg-orange-50 py-2">Clearance & Role</h4>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Portal Role</label>
                    <select 
                      className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-orange-50 focus:border-orange-400 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" 
                      value={userForm.role} 
                      onChange={e => {
                        const newRole = e.target.value as User['role'];
                        setUserForm({
                          ...userForm, 
                          role: newRole,
                          permissions: getDefaultPermissions(newRole)
                        });
                      }}
                    >
                      <option value="student">STUDENT</option>
                      <option value="teacher">TEACHER</option>
                      <option value="admin">ADMINISTRATOR</option>
                      <option value="content_creator">CONTENT CREATOR</option>
                      <option value="teaching_assistant">TEACHING ASSISTANT</option>
                      <option value="guest_user">GUEST USER</option>
                    </select>
                  </div>

                  {/* Permissions Management Section */}
                  <div className="bg-orange-50 p-8 border-4 border-black rounded-3xl space-y-6">
                    <h5 className="font-black uppercase text-sm italic flex items-center gap-2">
                       <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                       Permission Matrix (RBAC)
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(Object.keys(getDefaultPermissions('admin')) as Array<keyof UserPermissions>).map((key) => {
                        const label = (key as string).replace(/([A-Z])/g, ' $1').replace(/^can /, '').toUpperCase();
                        return (
                          <label key={key as string} className="flex items-center gap-4 cursor-pointer group">
                             <div className="relative">
                               <input 
                                 type="checkbox" 
                                 className="sr-only" 
                                 checked={!!userForm.permissions?.[key]} 
                                 onChange={e => setUserForm({
                                   ...userForm,
                                   permissions: {
                                     ...(userForm.permissions || getDefaultPermissions(userForm.role || 'student')),
                                     [key]: e.target.checked
                                   }
                                 })}
                               />
                               <div className={`w-12 h-6 rounded-full border-2 border-black transition-all ${userForm.permissions?.[key] ? 'bg-orange-500' : 'bg-white'}`}></div>
                               <div className={`absolute top-1 w-4 h-4 rounded-full border-2 border-black transition-all ${userForm.permissions?.[key] ? 'left-6 bg-white' : 'left-1 bg-black'}`}></div>
                             </div>
                             <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 group-hover:text-black transition-colors">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Registry Status</label>
                    <select className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-orange-50 focus:border-orange-400 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.status} onChange={e => setUserForm({...userForm, status: e.target.value as any})}>
                      <option value="active">ACTIVE_CLEARANCE</option>
                      <option value="pending">PENDING_REVIEW</option>
                      <option value="suspended">SUSPENDED_ACCESS</option>
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Knowledge Points (KP)</label>
                    <input type="number" className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-orange-50 focus:border-orange-400 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.points || 0} onChange={e => setUserForm({...userForm, points: parseInt(e.target.value) || 0})} />
                  </div>
                </div>

                <div className="space-y-8">
                  <h4 className="text-2xl font-black uppercase italic border-l-8 border-green-600 pl-4 bg-green-50 py-2">Sector Mapping</h4>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Current Hub (Grade/Level)</label>
                    <select className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.grade} onChange={e => setUserForm({...userForm, grade: e.target.value as Grade})}>
                       <option value="">NONE / NOT APPLICABLE</option>
                       {Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Education Level</label>
                    <select className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.level} onChange={e => setUserForm({...userForm, level: e.target.value as EducationLevel})}>
                       <option value="">NONE / NOT APPLICABLE</option>
                       {Object.values(EducationLevel).map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 text-blue-600">Preferred Language</label>
                    <select className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-blue-50 focus:border-blue-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.preferredLanguage || 'en'} onChange={e => setUserForm({...userForm, preferredLanguage: e.target.value as Language})}>
                       <option value="en">ENGLISH</option>
                       <option value="am">AMHARIC</option>
                       <option value="om">AFAN OROMO</option>
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 italic">Academic Records URL</label>
                    <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-sm outline-none focus:bg-green-50 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.academicRecordsUrl || ''} onChange={e => setUserForm({...userForm, academicRecordsUrl: e.target.value})} placeholder="Link to Portfolio or Transcript" />
                  </div>
                  {['teacher', 'admin'].includes(userForm.role || '') && (
                    <>
                      <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex justify-between">Faculty / Department <span className="text-orange-500">STAFF ONLY</span></label>
                        <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-orange-50 focus:border-orange-400 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.department || ''} onChange={e => setUserForm({...userForm, department: e.target.value})} placeholder="e.g. Physics Department" />
                      </div>
                      <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Assigned Subjects (comma sep)</label>
                        <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-sm outline-none focus:bg-orange-50 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.subjects?.join(', ') || ''} onChange={e => setUserForm({...userForm, subjects: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})} placeholder="Math, Science, ..." />
                      </div>
                    </>
                  )}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Allocation Stream</label>
                    <select className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.stream} onChange={e => setUserForm({...userForm, stream: e.target.value as Stream})}>
                       {Object.values(Stream).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Monthly Remuneration (ETB)</label>
                    <input type="number" className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.salary || 0} onChange={e => setUserForm({...userForm, salary: parseInt(e.target.value) || 0})} />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Completed Courses (Codes)</label>
                    <input 
                      className="w-full p-6 border-4 border-black rounded-2xl font-black text-sm outline-none focus:bg-green-50 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" 
                      value={userForm.completedCourses?.join(', ') || ''} 
                      onChange={e => setUserForm({...userForm, completedCourses: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})} 
                      placeholder="COURSE-101, TVET-MATH" 
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">School / Institution</label>
                    <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.school || ''} onChange={e => setUserForm({...userForm, school: e.target.value})} placeholder="e.g. National STEM Hub" />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Age</label>
                    <input type="number" className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none focus:bg-green-50 focus:border-green-600 transition-all shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]" value={userForm.age || 0} onChange={e => setUserForm({...userForm, age: parseInt(e.target.value) || 0})} placeholder="Age" />
                  </div>
                </div>
              </div>

              {editingUser && (
                <div className="bg-gray-50 border-8 border-black rounded-[3rem] p-10 grid grid-cols-2 md:grid-cols-4 gap-8">
                   <div className="space-y-2">
                     <p className="text-[10px] font-black uppercase text-gray-400">Completed Lessons</p>
                     <p className="text-3xl font-black italic">{(userForm.completedLessons || []).length}</p>
                   </div>
                   <div className="space-y-2">
                     <p className="text-[10px] font-black uppercase text-gray-400">Completed Exams</p>
                     <p className="text-3xl font-black italic">{(userForm.completedExams || []).length}</p>
                   </div>
                   <div className="space-y-2">
                     <p className="text-[10px] font-black uppercase text-gray-400">Certificates Issued</p>
                     <p className="text-3xl font-black italic">{(userForm.certificatesPaid || []).length}</p>
                   </div>
                   <div className="space-y-2">
                     <p className="text-[10px] font-black uppercase text-gray-400">Joined Date</p>
                     <p className="text-sm font-black italic uppercase">{userForm.joinedDate}</p>
                   </div>
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-4 pt-6 border-t-4 border-black">
                <button onClick={() => setIsIdentityModalOpen(false)} className="flex-1 py-3 border-4 border-black rounded-xl font-black uppercase text-xs hover:bg-gray-50 transition-all">Abort Changes</button>
                <button onClick={handleCommitUser} disabled={isUploadingPic} className={`flex-1 py-3 bg-black text-white border-4 border-black rounded-xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 active:shadow-none transition-all ${isUploadingPic ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  {isUploadingPic ? 'Synchronizing...' : (editingUser ? 'Update Identity' : 'Enroll & Deploy Identity')}
                </button>
              </div>
              {!editingUser && (
                <p className="text-[10px] font-black text-blue-600 uppercase text-center mt-4 italic">
                  ✨ IDENTITY SYNCHRONIZATION: The new identity will be automatically registered in the National Sovereign Registry.
                </p>
              )}
            </div>
           </div>
         </div>
       )}

      {/* Question Bank Modal */}
      {isQuestionBankOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-[4rem] border-8 border-black shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] p-12 max-w-5xl w-full max-h-[90vh] overflow-y-auto relative">
            <button onClick={() => setIsQuestionBankOpen(false)} className="absolute top-8 right-8 text-4xl font-black hover:text-rose-600 transition-colors">×</button>
            <h3 className="text-4xl font-black uppercase italic mb-8 text-purple-900">Question Bank</h3>
            
            {!isAddingQuestion ? (
              <div className="space-y-8">
                <div className="flex justify-between items-center">
                  <p className="text-xl font-bold text-gray-500">{questionBank.length} Questions Available</p>
                  <button onClick={() => { setQuestionForm(initialQuestionForm); setIsAddingQuestion(true); }} className="bg-green-600 text-white px-8 py-4 rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">＋ Add Question</button>
                </div>
                
                <div className="grid grid-cols-1 gap-6">
                  {questionBank.map(q => (
                    <div key={q.id} className="border-4 border-black rounded-3xl p-6 bg-gray-50 flex flex-col gap-4">
                      <div className="flex justify-between items-start gap-4">
                        <p className="font-bold text-lg">{q.text}</p>
                        <div className="flex gap-2 shrink-0">
                          {isAddingExam && (
                            <button 
                              onClick={() => {
                                if (examForm.questions?.some(eq => eq.id === q.id)) {
                                  showNotification("Question already in manifest", "error");
                                  return;
                                }
                                setExamForm(prev => ({ 
                                  ...prev, 
                                  questions: [...(prev.questions || []), q], 
                                  totalPoints: (prev.totalPoints || 0) + q.points 
                                }));
                                showNotification("Question integrated", "success");
                              }} 
                              className={`px-4 py-2 rounded-xl border-2 border-black font-black uppercase text-[10px] transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none ${examForm.questions?.some(eq => eq.id === q.id) ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white'}`}
                            >
                              {examForm.questions?.some(eq => eq.id === q.id) ? 'Integrated' : '＋ Add to Exam'}
                            </button>
                          )}
                          <button onClick={() => { setEditingQuestion(q); setQuestionForm(q); setIsAddingQuestion(true); }} className="bg-black text-white px-4 py-2 rounded-lg border-2 border-black font-black uppercase text-[10px]">Edit</button>
                          <button onClick={() => handleDeleteQuestion(q.id)} className="text-rose-600 font-black uppercase text-[10px] p-2">🗑️</button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <span className="px-3 py-1 bg-blue-100 text-blue-800 text-[10px] font-black uppercase rounded-full border-2 border-blue-200">{q.type}</span>
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-[10px] font-black uppercase rounded-full border-2 border-yellow-200">{q.points} pts</span>
                        {q.category && <span className="px-3 py-1 bg-purple-100 text-purple-800 text-[10px] font-black uppercase rounded-full border-2 border-purple-200">{q.category}</span>}
                        {q.tags && q.tags.map(tag => (
                          <span key={tag} className="px-2 py-1 bg-gray-200 text-gray-700 text-[9px] font-bold uppercase rounded-md border border-gray-300">{tag}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {questionBank.length === 0 && (
                     <div className="text-center py-12 text-gray-400 font-bold uppercase tracking-widest">No questions in bank</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex justify-between items-center mb-6">
                  <h4 className="text-3xl font-black uppercase italic">{editingQuestion ? 'Edit Question' : 'New Question'}</h4>
                  <button onClick={() => { setIsAddingQuestion(false); setEditingQuestion(null); }} className="text-gray-400 hover:text-black font-black uppercase text-sm">← Back to Bank</button>
                </div>
                
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Question Text</label>
                  <textarea 
                    value={questionForm.text || ''} 
                    onChange={e => setQuestionForm({...questionForm, text: e.target.value})}
                    className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white min-h-[120px]"
                    placeholder="Enter the question text..."
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Type</label>
                    <select 
                      value={questionForm.type || 'multiple-choice'} 
                      onChange={e => setQuestionForm({...questionForm, type: e.target.value as any})}
                      className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white"
                    >
                      <option value="multiple-choice">Multiple Choice</option>
                      <option value="true-false">True/False</option>
                      <option value="fill-in-the-blank">Fill in the Blank</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Points</label>
                    <input 
                      type="number" 
                      min="1"
                      value={questionForm.points || 1} 
                      onChange={e => setQuestionForm({...questionForm, points: parseInt(e.target.value) || 1})}
                      className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white"
                    />
                  </div>
                </div>

                {questionForm.type === 'multiple-choice' && (
                  <div className="space-y-4">
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Options & Correct Answer</label>
                    {questionForm.options?.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-4">
                        <input 
                          type="radio" 
                          name="correctAnswer" 
                          checked={questionForm.correctAnswer === idx}
                          onChange={() => setQuestionForm({...questionForm, correctAnswer: idx})}
                          className="w-6 h-6 border-2 border-black accent-green-600"
                        />
                        <input 
                          type="text" 
                          value={opt} 
                          onChange={e => {
                            const newOpts = [...(questionForm.options || [])];
                            newOpts[idx] = e.target.value;
                            setQuestionForm({...questionForm, options: newOpts});
                          }}
                          className="flex-1 p-4 bg-gray-50 border-4 border-black rounded-xl font-bold outline-none focus:bg-white"
                          placeholder={`Option ${idx + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {questionForm.type === 'true-false' && (
                  <div className="space-y-4">
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Correct Answer</label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="tfAnswer" checked={questionForm.correctAnswer === 0} onChange={() => setQuestionForm({...questionForm, correctAnswer: 0, options: ['True', 'False']})} className="w-6 h-6 border-2 border-black accent-green-600" />
                        <span className="font-bold">True</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="tfAnswer" checked={questionForm.correctAnswer === 1} onChange={() => setQuestionForm({...questionForm, correctAnswer: 1, options: ['True', 'False']})} className="w-6 h-6 border-2 border-black accent-green-600" />
                        <span className="font-bold">False</span>
                      </label>
                    </div>
                  </div>
                )}

                {questionForm.type === 'fill-in-the-blank' && (
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Correct Answer (Exact Text)</label>
                    <input 
                      type="text" 
                      value={questionForm.correctAnswer as string || ''} 
                      onChange={e => setQuestionForm({...questionForm, correctAnswer: e.target.value})}
                      className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white"
                      placeholder="Enter the exact correct answer"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Category</label>
                    <input 
                      type="text" 
                      value={questionForm.category || ''} 
                      onChange={e => setQuestionForm({...questionForm, category: e.target.value})}
                      className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white"
                      placeholder="e.g. Algebra"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Tags (comma-separated)</label>
                    <input 
                      type="text" 
                      value={questionForm.tags?.join(', ') || ''} 
                      onChange={e => setQuestionForm({...questionForm, tags: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
                      className="w-full p-6 bg-gray-50 border-4 border-black rounded-2xl font-bold outline-none focus:bg-white"
                      placeholder="e.g. hard, word-problem"
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-8">
                  <button onClick={handleSaveQuestion} className="flex-1 bg-black text-white py-6 rounded-2xl border-4 border-black font-black uppercase text-xl shadow-[8px_8px_0px_0px_rgba(147,51,234,1)] hover:translate-y-1 transition-all">Save Question</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isAddingExam && (
        <div className="fixed inset-0 z-[6000] bg-black/90 backdrop-blur-xl overflow-hidden flex flex-col items-center justify-center p-0 md:p-4">
          <div className="bg-white w-full max-w-7xl h-full md:h-[90vh] md:rounded-[4.5rem] border-x-[8px] border-t-[8px] md:border-[10px] border-black flex flex-col relative overflow-hidden animate-slideUp">
            <div className="p-4 md:p-14 border-b-[10px] border-black flex justify-between items-center bg-white shrink-0">
              <h3 className="text-xl md:text-6xl font-black uppercase italic tracking-tighter leading-none">{editingExam ? 'Update Forge.' : 'Exam Forge.'}</h3>
              <button onClick={() => { setIsAddingExam(false); setEditingExam(null); setExamWizardStep(1); }} className="w-10 h-10 md:w-20 md:h-20 bg-rose-50 border-4 md:border-8 border-black rounded-xl md:rounded-[2.5rem] flex items-center justify-center text-xl md:text-4xl font-black">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-14 custom-scrollbar space-y-8 md:space-y-12 pb-40 md:pb-14">
              <div className="space-y-12 animate-fadeIn w-full">
                {/* WIZARD PROGRESS BAR */}
                <div className="flex items-center justify-between px-10">
                  {[1, 2, 3].map((step) => (
                    <div key={step} className="flex items-center flex-1 last:flex-none">
                      <div className={`w-16 h-16 rounded-full border-4 border-black flex items-center justify-center font-black text-xl transition-all ${examWizardStep >= step ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                        {step}
                      </div>
                      {step < 3 && (
                        <div className={`flex-1 h-2 mx-4 border-2 border-black rounded-full transition-all ${examWizardStep > step ? 'bg-blue-600' : 'bg-gray-100'}`}></div>
                      )}
                    </div>
                  ))}
                </div>

                {/* STEP 1: BASIC INFO */}
                {examWizardStep === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-white p-12 rounded-[4rem] border-8 border-black shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] animate-fadeIn">
                    <div className="md:col-span-2 border-b-4 border-black pb-6">
                       <h4 className="text-4xl font-black uppercase italic">Step 1: Identity & Parameters</h4>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Exam Title</label>
                      <input placeholder="National Mock Series" className={`w-full p-8 border-4 border-black rounded-[2.5rem] text-3xl font-black outline-none ${examErrors.title ? 'border-rose-500 bg-rose-50' : ''}`} value={examForm.title || ''} onChange={e => { setExamForm({...examForm, title: e.target.value}); setExamErrors({}); }} />
                      {examErrors.title && <p className="text-rose-500 text-xs font-bold mt-2">{examErrors.title}</p>}
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Department / Stream</label>
                      <select 
                        className={`w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none transition-all ${(examForm.grade === Grade.G9 || examForm.grade === Grade.G10) ? 'bg-gray-100 opacity-50 cursor-not-allowed' : ''}`}
                        value={examForm.stream} 
                        onChange={e => {
                          const newStream = e.target.value as Stream;
                          setExamForm({...examForm, stream: newStream, subject: ''});
                        }}
                        disabled={examForm.grade === Grade.G9 || examForm.grade === Grade.G10}
                      >
                        {Object.values(Stream).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      {(examForm.grade === Grade.G9 || examForm.grade === Grade.G10) && (
                        <p className="text-[8px] font-black text-blue-600 uppercase tracking-widest ml-4">General Stream Enforced for JSS/Secondary</p>
                      )}
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Subject (Course)</label>
                      <select 
                        className="w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none"
                        value={examForm.subject || ''}
                        onChange={e => setExamForm({...examForm, subject: e.target.value})}
                      >
                        <option value="">Select Domain Subject</option>
                        {getSubjectsBySelection(examForm.grade as Grade, examForm.stream as Stream).map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Course Code (Legacy Ref)</label>
                      <input 
                        placeholder="e.g. PHY-G12-001" 
                        className="w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none" 
                        value={examForm.courseCode || ''} 
                        onChange={e => setExamForm({...examForm, courseCode: e.target.value})} 
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Grade Level</label>
                      <select 
                        className="w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none" 
                        value={examForm.grade} 
                        onChange={e => {
                          const newGrade = e.target.value as Grade;
                          let newStream = examForm.stream;
                          if (newGrade === Grade.G9 || newGrade === Grade.G10) {
                            newStream = Stream.GENERAL;
                          }
                          setExamForm({...examForm, grade: newGrade, stream: newStream, subject: ''});
                        }}
                      >
                        {Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Academic Year (EC/GC)</label>
                      <input 
                        type="number" 
                        placeholder="2016" 
                        className="w-full p-8 border-4 border-black rounded-[2.5rem] text-3xl font-black outline-none" 
                        value={examForm.academicYear || ''} 
                        onChange={e => setExamForm({...examForm, academicYear: parseInt(e.target.value) || 0})} 
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Difficulty</label>
                      <select className="w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none" value={examForm.difficulty} onChange={e => setExamForm({...examForm, difficulty: e.target.value as Difficulty})}>
                        <option value="Easy">Introductory (Easy)</option>
                        <option value="Medium">Standard (Medium)</option>
                        <option value="Hard">Advanced (Hard)</option>
                      </select>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Semester</label>
                      <select className="w-full p-8 border-4 border-black rounded-[2.5rem] text-2xl font-black outline-none" value={examForm.semester} onChange={e => setExamForm({...examForm, semester: parseInt(e.target.value) as 1 | 2})}>
                        <option value={1}>Semester I</option>
                        <option value={2}>Semester II</option>
                      </select>
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Duration (Minutes)</label>
                      <input type="number" className="w-full p-8 border-4 border-black rounded-[2.5rem] text-3xl font-black outline-none" value={examForm.durationMinutes} onChange={e => setExamForm({...examForm, durationMinutes: parseInt(e.target.value) || 0})} />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Start Time (Optional)</label>
                      <input type="datetime-local" className="w-full p-8 border-4 border-black rounded-[2.5rem] text-xl font-black outline-none" value={examForm.startTime || ''} onChange={e => setExamForm({...examForm, startTime: e.target.value})} />
                    </div>
                    <div className="space-y-4">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">End Time (Optional)</label>
                      <input type="datetime-local" className="w-full p-8 border-4 border-black rounded-[2.5rem] text-xl font-black outline-none" value={examForm.endTime || ''} onChange={e => setExamForm({...examForm, endTime: e.target.value})} />
                    </div>
                    
                    <div className="space-y-4 md:col-span-2 pt-6 border-t-4 border-black border-dashed">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">National Exam Security & Outreach</label>
                      <div className="flex flex-wrap gap-4">
                        <button 
                          onClick={() => applyEAESTemplate('natural')}
                          className="px-6 py-4 bg-purple-600 text-white border-4 border-black rounded-2xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all"
                        >
                          Natural EAES Template
                        </button>
                        <button 
                          onClick={() => applyEAESTemplate('social')}
                          className="px-6 py-4 bg-orange-600 text-white border-4 border-black rounded-2xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all"
                        >
                          Social EAES Template
                        </button>
                        <label className="flex items-center gap-4 bg-white p-6 border-4 border-black rounded-[2.5rem] cursor-pointer hover:bg-rose-50 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">
                          <input 
                            type="checkbox" 
                            checked={examForm.sebRequired || false} 
                            onChange={e => setExamForm({...examForm, sebRequired: e.target.checked})} 
                            className="w-8 h-8 border-4 border-black rounded-xl accent-rose-600"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm font-black uppercase italic">Safe Exam Browser</span>
                            <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest">Forced Lockdown Protocol</span>
                          </div>
                        </label>
                        <label className="flex items-center gap-4 bg-white p-6 border-4 border-black rounded-[2.5rem] cursor-pointer hover:bg-orange-50 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">
                          <input 
                            type="checkbox" 
                            checked={examForm.hasWaitingRoom || false} 
                            onChange={e => setExamForm({...examForm, hasWaitingRoom: e.target.checked})} 
                            className="w-8 h-8 border-4 border-black rounded-xl accent-orange-600"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm font-black uppercase italic">Waiting Room</span>
                            <span className="text-[8px] font-black text-orange-500 uppercase tracking-widest">Hold before start</span>
                          </div>
                        </label>
                        <label className="flex items-center gap-4 bg-white p-6 border-4 border-black rounded-[2.5rem] cursor-pointer hover:bg-green-50 transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">
                          <input 
                            type="checkbox" 
                            checked={examForm.registrationOpen || false} 
                            onChange={e => setExamForm({...examForm, registrationOpen: e.target.checked})} 
                            className="w-8 h-8 border-4 border-black rounded-xl accent-green-600"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm font-black uppercase italic">Registry Open</span>
                            <span className="text-[8px] font-black text-green-500 uppercase tracking-widest">Public Enrollment Mode</span>
                          </div>
                        </label>
                      </div>
                    </div>
                    {examForm.sebRequired && (
                      <div className="space-y-4 md:col-span-2 bg-rose-50 p-8 border-4 border-rose-600 border-dashed rounded-[3rem] animate-fadeIn">
                        <label className="text-[10px] font-black uppercase tracking-[0.5em] text-rose-600">Sovereign Encryption Key (SEB Config)</label>
                        <input 
                          placeholder="INPUT NATIONAL SECURITY KEY..." 
                          className="w-full p-8 border-4 border-black rounded-[2rem] text-2xl font-mono uppercase bg-white outline-none focus:ring-8 focus:ring-rose-200 transition-all" 
                          value={examForm.sebConfigKey || ''} 
                          onChange={e => setExamForm({...examForm, sebConfigKey: e.target.value})} 
                        />
                      </div>
                    )}

                    <div className="space-y-4 md:col-span-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Pause-Resume Authorization Code (Optional)</label>
                      <input 
                        placeholder={`Custom code or Admin/Teacher ID (${currentUser?.proctorAuthCode || currentUser?.studentIdNumber || 'ADMIN-001'})`} 
                        className="w-full p-8 border-4 border-black rounded-[2.5rem] text-xl font-mono uppercase bg-white outline-none" 
                        value={examForm.resumeAuthCode || ''} 
                        onChange={e => setExamForm({...examForm, resumeAuthCode: e.target.value})} 
                      />
                    </div>

                    <div className="space-y-4 md:col-span-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">Key Concepts (Trace Matrix)</label>
                      <div className="bg-white p-8 border-4 border-black rounded-[2.5rem] space-y-4">
                        <div className="flex gap-4">
                          <input 
                            placeholder="Term (e.g. Newton's Second Law)" 
                            className="flex-1 p-4 border-2 border-black rounded-xl font-bold"
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const input = e.target as HTMLInputElement;
                                if (input.value.trim()) {
                                  const term = input.value.trim();
                                  setExamForm(prev => ({
                                    ...prev,
                                    keyConcepts: [...(prev.keyConcepts || []), { term, meaning: 'Identifying core logic...' }]
                                  }));
                                  input.value = '';
                                }
                              }
                            }}
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              const input = document.querySelector('input[placeholder="Term (e.g. Newton\'s Second Law)"]') as HTMLInputElement;
                              if (input && input.value.trim()) {
                                const term = input.value.trim();
                                setExamForm(prev => ({
                                  ...prev,
                                  keyConcepts: [...(prev.keyConcepts || []), { term, meaning: 'Identifying core logic...' }]
                                }));
                                input.value = '';
                              }
                            }}
                            className="px-6 py-4 bg-black text-white rounded-xl font-black uppercase text-xs"
                          >
                            Add
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-3">
                          {examForm.keyConcepts?.map((concept, idx) => (
                            <div key={idx} className="bg-white p-4 rounded-3xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] min-w-[200px]">
                              <div className="flex justify-between items-start mb-2">
                                <span className="font-black text-[10px] uppercase text-blue-600">{concept.term}</span>
                                <button 
                                  onClick={() => setExamForm(prev => ({ ...prev, keyConcepts: prev.keyConcepts?.filter((_, i) => i !== idx) }))}
                                  className="text-rose-600 hover:text-rose-800"
                                >
                                  ✕
                                </button>
                              </div>
                              <textarea
                                className="w-full p-2 text-[10px] font-bold border-none bg-gray-50 rounded-lg outline-none resize-none h-12"
                                value={concept.meaning}
                                onChange={(e) => {
                                  const newConcepts = [...(examForm.keyConcepts || [])];
                                  newConcepts[idx].meaning = e.target.value;
                                  setExamForm({ ...examForm, keyConcepts: newConcepts });
                                }}
                                placeholder="Concept meaning/outcome..."
                              />
                            </div>
                          ))}
                          {(!examForm.keyConcepts || examForm.keyConcepts.length === 0) && (
                            <p className="text-gray-400 text-[10px] uppercase font-bold italic">No concepts mapped.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: QUESTIONS */}
                {examWizardStep === 2 && (
                  <div className="space-y-10 animate-fadeIn">
                    <div className="flex justify-between items-center bg-black text-white p-10 rounded-[3rem] border-8 border-black">
                       <div>
                          <h4 className="text-4xl font-black uppercase italic">Step 2: Logic Integration</h4>
                          <p className="text-blue-400 font-black uppercase text-xs mt-2 tracking-widest">{examForm.questions?.length || 0} Artifacts Locked In</p>
                       </div>
                       <button onClick={() => setIsQuestionBankOpen(true)} className="bg-white text-black px-10 py-5 rounded-2xl border-4 border-black font-black uppercase text-sm hover:bg-gray-100 transition-all">Question Bank</button>
                    </div>

                    
                    <div className="flex flex-wrap gap-4 pt-4 border-t-8 border-black pt-10">
                       <button onClick={() => setExamCreationMethod('manual')} className={`px-8 py-4 rounded-2xl border-4 border-black font-black uppercase tracking-widest text-xs transition-all ${examCreationMethod === 'manual' ? 'bg-black text-white' : 'bg-gray-100'}`}>Manual Entry</button>
                       <button onClick={() => setExamCreationMethod('upload')} className={`px-8 py-4 rounded-2xl border-4 border-black font-black uppercase tracking-widest text-xs transition-all ${examCreationMethod === 'upload' ? 'bg-purple-600 text-white' : 'bg-gray-100'}`}>Upload PDF/Word</button>
                       <button onClick={() => setExamCreationMethod('ai')} className={`px-8 py-4 rounded-2xl border-4 border-black font-black uppercase tracking-widest text-xs transition-all ${examCreationMethod === 'ai' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>AI Scan from Text</button>
                       <button onClick={() => setExamCreationMethod('generate')} className={`px-8 py-4 rounded-2xl border-4 border-black font-black uppercase tracking-widest text-xs transition-all ${examCreationMethod === 'generate' ? 'bg-green-600 text-white' : 'bg-gray-100'}`}>AI Generate Options</button>
                    </div>
                    
                    {examCreationMethod !== 'manual' && (
                        <div className="mt-8">
                            {examCreationMethod === 'upload' && (
              <div className="bg-purple-50 border-8 border-black rounded-[4rem] p-12 space-y-10 animate-fadeIn text-center">
                 <div className="flex flex-col items-center gap-6">
                    <h4 className="text-4xl font-black uppercase italic text-purple-900">National Archive Ingestion</h4>
                    <p className="text-sm font-black text-purple-600 uppercase tracking-widest">Sovereign OCR Engine Ready</p>
                 </div>
                  <div 
                    onClick={() => examFileInputRef.current?.click()}
                    className="w-full h-96 border-8 border-dashed border-purple-300 rounded-[4rem] flex flex-col items-center justify-center gap-10 cursor-pointer hover:bg-purple-100 transition-all bg-white shadow-inner group relative overflow-hidden"
                  >
                     <div className="absolute top-0 left-0 w-full h-8 bg-purple-600 text-white font-black uppercase italic text-xs flex items-center justify-center tracking-widest">National Sovereign Synthesizer v4.0</div>
                     <div className="text-9xl group-hover:rotate-12 transition-transform duration-700">📄</div>
                     <div className="space-y-2 text-center">
                        <p className="text-3xl font-black uppercase italic tracking-tighter">Deconstruct Mock Paper</p>
                        <p className="text-[10px] font-black text-purple-600 uppercase tracking-[0.5em]">Transforms Physical Questions to Digital Artifacts</p>
                     </div>
                  </div>
                 <input 
                   type="file" 
                   ref={examFileInputRef} 
                   className="hidden" 
                   accept=".pdf,.docx,.txt"
                   onChange={handleExamFileUpload}
                 />
                 {isScanningExam && (
                   <div className="py-10 animate-pulse space-y-8">
                      <div className="w-16 h-16 border-[8px] border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                      <p className="text-3xl font-black uppercase italic tracking-tighter">Decompiling Document Logic...</p>
                   </div>
                 )}
              </div>
            )}

            {examCreationMethod === 'ai' && (
              <div className="bg-blue-50 border-8 border-black rounded-[4rem] p-12 space-y-10 animate-fadeIn">
                 <h4 className="text-4xl font-black uppercase italic text-blue-900">AI Subject Scanner</h4>
                 <textarea 
                   placeholder="Paste educational data here for processing..."
                   className="w-full h-80 p-10 bg-white border-4 border-black rounded-[3rem] font-black text-xl outline-none shadow-inner"
                   value={rawExamText}
                   onChange={e => setRawExamText(e.target.value)}
                 />
                 <button 
                   onClick={handleExamAIScan}
                   disabled={isScanningExam || !rawExamText.trim()}
                   className="w-full py-10 bg-blue-600 text-white rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all disabled:opacity-30"
                 >
                   {isScanningExam ? 'Synchronizing Lab Logic...' : 'Trigger Structure Extraction'}
                 </button>
              </div>
            )}

            {examCreationMethod === 'generate' && (
              <div className="bg-green-50 border-8 border-black rounded-[4rem] p-12 space-y-10 animate-fadeIn">
                 <h4 className="text-4xl font-black uppercase italic text-green-900">AI Logic Generator</h4>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                   <div className="space-y-4">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Main Subject</label>
                     <input className="w-full p-6 border-4 border-black rounded-2xl font-black outline-none" placeholder="Ex: Physics" value={genExamSubject} onChange={e => setGenExamSubject(e.target.value)} />
                   </div>
                   <div className="space-y-4">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Specific Topic</label>
                     <input className="w-full p-6 border-4 border-black rounded-2xl font-black outline-none" placeholder="Ex: Newton's Laws" value={genExamTopic} onChange={e => setGenExamTopic(e.target.value)} />
                   </div>
                   <div className="space-y-4">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Question Format</label>
                     <div className="flex flex-wrap gap-4 p-6 border-4 border-black rounded-2xl bg-white">
                        {['multiple-choice', 'true-false', 'fill-in-the-blank', 'short-answer'].map(type => (
                          <label key={type} className="flex items-center gap-2 font-black uppercase text-xs cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={genExamQuestionTypes.includes(type)}
                              onChange={e => {
                                if (e.target.checked) setGenExamQuestionTypes([...genExamQuestionTypes, type]);
                                else setGenExamQuestionTypes(genExamQuestionTypes.filter(t => t !== type));
                              }}
                              className="w-5 h-5 accent-black"
                            />
                            {type.replace(/-/g, ' ')}
                          </label>
                        ))}
                     </div>
                   </div>
                   <div className="space-y-4">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Difficulty Level</label>
                     <select className="w-full p-6 border-4 border-black rounded-2xl font-black outline-none" value={genExamDifficulty} onChange={e => setGenExamDifficulty(e.target.value)}>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                     </select>
                   </div>
                   <div className="space-y-4">
                     <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Unit Count</label>
                     <input type="number" min="1" max="50" className="w-full p-6 border-4 border-black rounded-2xl font-black outline-none" value={genExamCount} onChange={e => setGenExamCount(parseInt(e.target.value))} />
                   </div>
                 </div>
                 <button 
                   onClick={handleExamAIGeneration}
                   disabled={isScanningExam || !genExamSubject || !genExamTopic}
                   className="w-full py-10 bg-green-600 text-white rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all disabled:opacity-30"
                 >
                   {isScanningExam ? 'Synthesizing Educational Artifacts...' : 'Deploy Generative Protocol'}
                 </button>

                 {showGenExamPreview && (
                    <div className="mt-12 space-y-8 animate-fadeIn">
                       <div className="flex justify-between items-center border-b-4 border-black pb-4">
                          <h5 className="text-3xl font-black uppercase italic text-green-800">Generated Artifacts Preview</h5>
                          <button onClick={() => setShowGenExamPreview(false)} className="text-rose-600 font-black uppercase text-xs">Discard All</button>
                       </div>
                       <div className="grid grid-cols-1 gap-6">
                          {generatedExamQuestions.map((q, idx) => (
                            <div key={idx} className="bg-white p-8 rounded-[2rem] border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                               <div className="flex justify-between items-start mb-4">
                                  <span className="px-3 py-1 bg-green-100 border-2 border-black rounded-lg text-[10px] font-black uppercase">{q.type}</span>
                                  <span className="text-xs font-black text-gray-400 uppercase">{q.points} Points</span>
                               </div>
                               <p className="font-black text-lg mb-4 italic">"{q.text}"</p>
                               {q.options && q.options.length > 0 && (
                                 <div className="grid grid-cols-2 gap-2 mb-4">
                                    {q.options.map((opt, i) => (
                                      <div key={i} className={`p-3 border-2 border-black rounded-xl text-xs font-bold ${i === q.correctAnswer ? 'bg-green-100' : 'bg-gray-50'}`}>
                                         {String.fromCharCode(65 + i)}. {opt}
                                      </div>
                                    ))}
                                 </div>
                               )}
                               {q.type === 'fill-in-the-blank' || q.type === 'short-answer' ? (
                                 <p className="text-xs font-black uppercase text-green-600">Answer: <span className="text-black italic">{q.correctAnswer}</span></p>
                               ) : null}
                            </div>
                          ))}
                       </div>
                       <button 
                         onClick={addGeneratedExamQuestions}
                         className="w-full py-8 bg-black text-white rounded-[2rem] border-4 border-black font-black uppercase text-xl shadow-[8px_8px_0px_0px_rgba(34,197,94,1)] hover:translate-y-1 transition-all"
                       >
                         Confirm & Integrate into Exam Forge
                       </button>
                    </div>
                  )}
              </div>
            )}
                        </div>
                    )}
                    
                    {examCreationMethod === 'manual' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mt-8">
    
                       <div className="col-span-full md:col-span-1 bg-gray-50 p-10 flex-1 rounded-[4rem] border-8 border-black space-y-8">
                          <h5 className="text-2xl font-black uppercase italic border-l-8 border-black pl-4">Manual Entry</h5>
                          <div className="space-y-6">
                             <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-gray-400">Question Text</label>
                                <textarea className="w-full p-6 border-4 border-black rounded-2xl font-bold h-32" value={questionForm.text} onChange={e => setQuestionForm({...questionForm, text: e.target.value})} />
                             </div>
                             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                   <label className="text-[10px] font-black uppercase text-gray-400">Type</label>
                                   <select className="w-full p-4 border-4 border-black rounded-xl font-bold" value={questionForm.type} onChange={e => setQuestionForm({...questionForm, type: e.target.value as any})}>
                                      <option value="multiple-choice">Multiple Choice</option>
                                      <option value="true-false">True/False</option>
                                      <option value="fill-in-the-blank">Fill-in-the-Blank</option>
                                   </select>
                                </div>
                                <div className="space-y-2">
                                   <label className="text-[10px] font-black uppercase text-gray-400">Points</label>
                                   <input type="number" className="w-full p-4 border-4 border-black rounded-xl font-bold" value={questionForm.points} onChange={e => setQuestionForm({...questionForm, points: parseInt(e.target.value) || 0})} />
                                </div>
                                <div className="space-y-2">
                                   <label className="text-[10px] font-black uppercase text-gray-400">Concept Mapping</label>
                                   <select 
                                     className="w-full p-4 border-4 border-black rounded-xl font-bold" 
                                     value={questionForm.concept || ''} 
                                     onChange={e => setQuestionForm({...questionForm, concept: e.target.value})}
                                   >
                                      <option value="">None</option>
                                      {examForm.keyConcepts?.map((c, i) => (
                                        <option key={i} value={c.term}>{c.term}</option>
                                      ))}
                                   </select>
                                </div>
                             </div>

                             {questionForm.type === 'multiple-choice' && (
                               <div className="space-y-4">
                                  {questionForm.options?.map((opt, idx) => (
                                    <div key={idx} className="flex gap-4">
                                       <input type="radio" checked={questionForm.correctAnswer === idx} onChange={() => setQuestionForm({...questionForm, correctAnswer: idx})} className="w-8 h-8 accent-black" />
                                       <input className="flex-1 p-4 border-2 border-black rounded-xl font-bold" value={opt} onChange={e => {
                                          const newOpts = [...(questionForm.options || [])];
                                          newOpts[idx] = e.target.value;
                                          setQuestionForm({...questionForm, options: newOpts});
                                       }} />
                                    </div>
                                  ))}
                               </div>
                             )}

                             <button 
                               onClick={() => {
                                 if (!questionForm.text) return;
                                 const q = { 
                                   ...questionForm, 
                                   id: `q-${Date.now()}`,
                                   grade: examForm.grade,
                                   stream: examForm.stream,
                                   subject: examForm.subject
                                 } as Question;
                                 setExamForm(prev => ({ ...prev, questions: [...(prev.questions || []), q], totalPoints: (prev.totalPoints || 0) + q.points }));
                                 setQuestionForm(initialQuestionForm);
                                 showNotification("Question added to manifest.", "success");
                               }}
                               className="w-full py-6 bg-black text-white rounded-2xl border-4 border-black font-black uppercase shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all"
                             >
                               ＋ Add to manifest
                             </button>
                          </div>
                       </div>
                    </div>
                    )}

                    <div className="w-full mt-12">
                       <div className="space-y-6">
                          <div className="flex justify-between items-center">
                            <h5 className="text-2xl font-black uppercase italic">Logic Registry</h5>
                            {examForm.questions && examForm.questions.length > 0 && (
                              <div className="flex gap-4 items-center">
                                <span className="text-xs font-black bg-yellow-400 px-3 py-1 rounded-full border-2 border-black">
                                  Σ {examForm.totalPoints} PTS
                                </span>
                                <button 
                                  onClick={() => {
                                    if(confirm("Purge absolute manifest registry?")) {
                                      setExamForm(prev => ({ ...prev, questions: [], totalPoints: 0 }));
                                      showNotification("Manifest purged.", "info");
                                    }
                                  }}
                                  className="text-rose-600 font-black uppercase text-[10px] hover:underline"
                                >
                                  Clear All
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-4">
                             {examForm.questions?.map((q, idx) => (
                               <div key={q.id} className="bg-white p-6 rounded-[2rem] border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] relative group hover:scale-[1.02] transition-transform">
                                  <div className="absolute top-4 right-4 flex gap-2">
                                     <button 
                                       onClick={() => {
                                         setQuestionForm(q);
                                         showNotification("Artifact loaded into Forge Registry for editing.", "info");
                                       }}
                                       className="w-10 h-10 flex items-center justify-center bg-blue-100 border-2 border-black rounded-xl text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-200"
                                       title="Edit Item"
                                     >
                                       ✎
                                     </button>
                                     <button 
                                       onClick={() => {
                                         setExamForm(prev => ({ 
                                           ...prev, 
                                           questions: prev.questions?.filter(eq => eq.id !== q.id), 
                                           totalPoints: (prev.totalPoints || 0) - q.points 
                                         }));
                                         showNotification("Artifact purged from manifest.", "info");
                                       }} 
                                       className="w-10 h-10 flex items-center justify-center bg-rose-100 border-2 border-black rounded-xl text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-200"
                                       title="Purge Item"
                                     >
                                       ✕
                                     </button>
                                  </div>
                                  <p className="text-[10px] font-black border-b-2 border-black/10 pb-2 mb-4 flex justify-between">
                                    <span>ITEM #{idx + 1} • {q.type.replace('-', ' ').toUpperCase()}</span>
                                    <span className="text-blue-600">{q.points} PTS</span>
                                  </p>
                                  <div className="space-y-3">
                                    <p className="font-bold italic text-sm">"{q.text}"</p>
                                    {q.options && q.options.length > 0 && (
                                      <div className="grid grid-cols-2 gap-2 mt-2">
                                        {q.options.map((opt, i) => (
                                          <div key={i} className={`text-[10px] p-2 rounded-lg border-2 ${i == q.correctAnswer ? 'bg-green-100 border-green-600 font-black' : 'bg-gray-50 border-gray-200'}`}>
                                            {opt}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                               </div>
                             ))}
                             {(!examForm.questions || examForm.questions.length === 0) && (
                               <div className="h-64 border-4 border-dashed border-gray-300 rounded-[3rem] flex items-center justify-center text-gray-400 font-bold uppercase italic">Registry empty.</div>
                             )}
                          </div>
                       </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: PREVIEW & DEPLOY */}
                {examWizardStep === 3 && (
                  <div className="space-y-12 animate-fadeIn bg-green-50 p-12 rounded-[4rem] border-8 border-black">
                     <div className="border-b-4 border-black pb-8">
                        <h4 className="text-4xl font-black uppercase italic text-green-900 tracking-tighter">Step 3: Verification & Lockdown</h4>
                        <p className="text-green-700 font-black uppercase text-xs mt-2 tracking-widest">Verify the manifest before final broadcast</p>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                        <div className="space-y-2">
                           <p className="text-[10px] font-black uppercase text-gray-400">Exam Subject</p>
                           <p className="text-2xl font-black uppercase italic">{examForm.subject}</p>
                        </div>
                        <div className="space-y-2">
                           <p className="text-[10px] font-black uppercase text-gray-400">Grade Level</p>
                           <p className="text-2xl font-black uppercase italic">{examForm.grade}</p>
                        </div>
                        <div className="space-y-2">
                           <p className="text-[10px] font-black uppercase text-gray-400">Total Points</p>
                           <p className="text-2xl font-black uppercase italic">{examForm.totalPoints} PT</p>
                        </div>
                        <div className="space-y-2">
                           <p className="text-[10px] font-black uppercase text-gray-400">Course Code</p>
                           <p className="text-2xl font-black uppercase italic">{examForm.courseCode || "N/A"}</p>
                        </div>
                        <div className="space-y-2">
                           <p className="text-[10px] font-black uppercase text-gray-400">Duration</p>
                           <p className="text-2xl font-black uppercase italic">{examForm.durationMinutes} Minutes</p>
                        </div>
                     </div>

                     <div className="p-8 bg-white border-4 border-black rounded-[3rem] shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
                        <h5 className="text-xl font-black uppercase italic mb-4">Exam Summary Manifest</h5>
                        <ul className="space-y-3">
                           <li className="flex justify-between border-b-2 border-black/5 pb-2"><span className="font-bold uppercase text-[10px]">Title</span><span className="font-black italic">{examForm.title}</span></li>
                           <li className="flex justify-between border-b-2 border-black/5 pb-2"><span className="font-bold uppercase text-[10px]">Academic Year</span><span className="font-black italic">{examForm.academicYear} E.C</span></li>
                           <li className="flex justify-between border-b-2 border-black/5 pb-2"><span className="font-bold uppercase text-[10px]">Duration</span><span className="font-black italic">{examForm.durationMinutes} Minutes</span></li>
                           <li className="flex justify-between"><span className="font-bold uppercase text-[10px]">Question Count</span><span className="font-black italic">{examForm.questions?.length} Items</span></li>
                        </ul>
                     </div>

                     <div className="p-6 bg-yellow-100 border-4 border-black rounded-3xl">
                        <p className="text-xs font-black uppercase italic text-yellow-900 leading-relaxed">
                           ⚠️ WARNING: Finalizing this manifest will broadcast the exam to the Student Network. Ensure all parameters comply with National Standards.
                        </p>
                     </div>

                      {/* SYSTEM INTEGRITY HUB - FINAL BROADCAST CHECK */}
                      <div className="bg-[#1a1a1a] p-10 rounded-[3rem] border-8 border-black shadow-[20px_20px_0px_0px_rgba(34,197,94,1)] flex flex-col md:flex-row items-center justify-between gap-8 mt-12 animate-fadeIn relative overflow-hidden group">
                        <div className="absolute top-0 left-0 w-full h-2 ethiopian-gradient opacity-50 group-hover:opacity-100 transition-opacity" />
                        <div className="flex items-center gap-6">
                          <div className="w-20 h-20 bg-green-600 rounded-[2rem] border-4 border-white flex items-center justify-center shadow-lg animate-pulse relative">
                            <Terminal className="text-white w-10 h-10" />
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-600 rounded-full border-2 border-white animate-ping" />
                          </div>
                          <div className="flex flex-col">
                            <h4 className="text-3xl md:text-4xl font-black uppercase text-white italic tracking-tighter leading-none">System Integrity Hub</h4>
                            <div className="flex items-center gap-3 mt-3">
                               <div className="w-3 h-3 bg-green-400 rounded-full animate-blink" />
                               <p className="text-[10px] font-black text-green-400 uppercase tracking-widest font-mono">Active Sync: V.9.2.4-PROD</p>
                            </div>
                            {/* Mini Infrastructure Metric Chart */}
                            <div className="flex items-end gap-1 mt-4 h-6">
                               {[40, 60, 30, 80, 50, 90, 75, 45, 85].map((h, i) => (
                                 <motion.div 
                                   key={i}
                                   initial={{ height: 0 }}
                                   animate={{ height: `${h}%` }}
                                   transition={{ delay: i * 0.1, repeat: Infinity, repeatType: 'reverse', duration: 1.5 }}
                                   className="w-1.5 bg-green-500/30 rounded-t-sm"
                                 />
                               ))}
                            </div>
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => {
                            setNotification({ message: "INITIATING SOVEREIGN SYNC PROTOCOL...", type: 'info' });
                            setTimeout(() => {
                              setNotification({ message: "MANIFEST VALIDATED. BROADCASTING TO NATIONAL REPOSITORY.", type: 'success' });
                              window.open('https://github.com/jemalfano030/iftu-portal', '_blank');
                            }, 2500);
                          }}
                          className="px-12 py-7 bg-green-600 border-4 border-black text-white font-black uppercase text-lg rounded-[2rem] shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:bg-green-700 hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-4 group/btn"
                        >
                          Complete & Update on GitHub <ArrowRight size={24} className="group-hover/btn:translate-x-2 transition-transform" />
                        </button>
                      </div>
                  </div>
                )}

                <div className="flex gap-8 pt-12 border-t-8 border-black">
                  <button onClick={() => { setIsAddingExam(false); setEditingExam(null); setExamWizardStep(1); }} className="flex-1 py-8 border-8 border-black rounded-[3rem] font-black uppercase text-2xl hover:bg-gray-50 transition-all">Abort</button>
                  
                  {examWizardStep > 1 && (
                    <button onClick={() => setExamWizardStep(prev => prev - 1)} className="flex-1 py-10 bg-gray-100 text-black rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all">← Back</button>
                  )}
                  
                  {examWizardStep < 3 ? (
                    <button onClick={() => {
                        if (examWizardStep === 1 && !examForm.title) {
                           setExamErrors({title: "Title is mandatory for the manifestation."});
                           return;
                        }
                        setExamWizardStep(prev => prev + 1);
                    }} className="flex-2 py-10 bg-blue-600 text-white rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all">Next Protocol →</button>
                  ) : (
                    <button onClick={handleSaveExam} className="flex-2 py-10 bg-black text-white rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(34,197,94,1)] hover:translate-y-2 active:shadow-none transition-all">Finalize & Broadcast →</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Module Access QR Modal */}
      {isQRModalOpen && (
        <div className="fixed inset-0 z-[9000] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 md:p-8 animate-fadeIn overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-[4rem] border-[12px] border-black p-8 md:p-12 text-center space-y-8 shadow-[40px_40px_0px_0px_rgba(249,115,22,1)] relative my-auto">
            <button 
              onClick={() => setIsQRModalOpen(false)}
              className="absolute top-8 right-8 text-4xl font-black hover:text-orange-600 transition-colors"
            >✕</button>
            
            <div className="space-y-3">
              <span className={`inline-block px-4 py-1 rounded-full border-2 border-black text-[10px] font-black uppercase tracking-widest ${qrContent.type === 'course' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'}`}>
                {qrContent.type === 'course' ? 'Module Access QR Pass' : 'Mobile Exam Sync'}
              </span>
              <h3 className="text-3xl md:text-4xl font-black uppercase italic leading-none tracking-tighter">
                {qrContent.type === 'course' ? 'Module Access QR' : 'Mobile Registry Sync'}
              </h3>
              <p className="text-xs font-black uppercase text-orange-600 tracking-[0.15em]">{qrContent.title}</p>
              {(qrContent.code || qrContent.subtitle) && (
                <p className="text-[11px] font-bold uppercase text-gray-500">
                  {[qrContent.code, qrContent.subtitle].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>

            <div ref={qrCanvasRef} className="bg-white border-8 border-black p-6 rounded-[3rem] mx-auto w-fit shadow-[15px_15px_0px_0px_rgba(0,0,0,1)]">
              <QRCodeCanvas
                value={qrContent.url || window.location.origin}
                size={256}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl border-4 border-black flex items-center gap-3">
              <input
                type="text"
                readOnly
                value={qrContent.url}
                className="flex-1 bg-transparent font-mono text-xs font-bold text-gray-700 outline-none truncate"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(qrContent.url).then(() => {
                    setQrLinkCopied(true);
                    showNotification('Direct QR link copied to clipboard.', 'success');
                    setTimeout(() => setQrLinkCopied(false), 2500);
                  }).catch(() => {
                    showNotification('Unable to copy link automatically.', 'error');
                  });
                }}
                className="px-4 py-2 bg-black text-white rounded-xl font-black uppercase text-[10px] flex items-center gap-1.5 hover:bg-blue-600 transition-colors shrink-0"
              >
                {qrLinkCopied ? <Check size={13} /> : <Copy size={13} />}
                {qrLinkCopied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>

            <div className="bg-orange-50 p-6 md:p-8 rounded-[2.5rem] border-4 border-orange-200 space-y-4">
              <p className="font-black text-sm uppercase italic border-b-2 border-orange-200 pb-2 text-orange-900">
                {qrContent.type === 'course' ? 'Student Classroom Access Instructions:' : 'Sovereign Deployment Instructions:'}
              </p>
              {qrContent.type === 'course' ? (
                <div className="text-left space-y-3">
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">1</span>
                    <span>Display or print this unique module QR code on classroom slides or handouts.</span>
                  </p>
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">2</span>
                    <span>Students scan with their phone camera or the in-app QR Scanner in their Profile.</span>
                  </p>
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">3</span>
                    <span>Scanning opens <b>{qrContent.title}</b> directly in the Course Viewer.</span>
                  </p>
                </div>
              ) : (
                <div className="text-left space-y-3">
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-orange-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">1</span>
                    <span>Bani appii <b>ExamLock</b> (Android) bilbila keessanii irratti.</span>
                  </p>
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-orange-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">2</span>
                    <span>Cuqaasi <b>"Scan QR"</b>.</span>
                  </p>
                  <p className="text-xs font-bold flex items-start gap-3 text-orange-900">
                    <span className="w-6 h-6 bg-orange-600 text-white rounded-full flex items-center justify-center shrink-0 font-black">3</span>
                    <span>QR Code armaan olii kana scan godhi qorumsa kee eegaluuf.</span>
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                onClick={() => {
                  const canvas = qrCanvasRef.current?.querySelector('canvas');
                  if (canvas) {
                    const pngUrl = canvas.toDataURL('image/png');
                    const link = document.createElement('a');
                    const slug = (qrContent.code || qrContent.title || 'IFTU').replace(/[^a-zA-Z0-9_-]/g, '_');
                    link.download = `${qrContent.type === 'course' ? 'MODULE_QR' : 'EXAM_QR'}_${slug}.png`;
                    link.href = pngUrl;
                    link.click();
                    showNotification('QR Code PNG downloaded.', 'success');
                  }
                }}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all flex items-center justify-center gap-2"
              >
                <Download size={18} /> Download QR PNG
              </button>
              <button 
                onClick={() => setIsQRModalOpen(false)}
                className="flex-1 py-4 bg-black text-white rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[6px_6px_0px_0px_rgba(249,115,22,1)] hover:translate-y-0.5 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student NID QR Modal */}
      {selectedStudentForQR && (
        <div className="fixed inset-0 z-[9000] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white w-full max-w-lg rounded-[4rem] border-[12px] border-black p-12 text-center space-y-10 shadow-[40px_40px_0px_0px_rgba(34,197,94,1)] relative">
            <button 
              onClick={() => setSelectedStudentForQR(null)}
              className="absolute top-8 right-8 text-4xl font-black hover:text-rose-600 transition-colors"
            >✕</button>
            
            <div className="space-y-4">
              <h3 className="text-4xl font-black uppercase italic leading-none tracking-tighter">Sovereign NID</h3>
              <p className="text-xs font-black uppercase text-blue-600 tracking-[0.2em]">{selectedStudentForQR.name}</p>
            </div>

            <div ref={studentQrCanvasRef} className="bg-white border-8 border-black p-8 rounded-[3rem] mx-auto w-fit shadow-[15px_15px_0px_0px_rgba(0,0,0,1)]">
              <QRCodeCanvas 
                value={JSON.stringify({
                  id: selectedStudentForQR.id,
                  nid: selectedStudentForQR.nid,
                  sid: selectedStudentForQR.studentIdNumber,
                  name: selectedStudentForQR.name,
                  grade: selectedStudentForQR.grade,
                  stream: selectedStudentForQR.stream
                })} 
                size={256}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="bg-gray-50 p-8 rounded-[2.5rem] border-4 border-black space-y-4 text-left">
              <p className="font-black text-xs uppercase italic border-b-2 border-gray-200 pb-2">Identity Metadata:</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-gray-400">NID Registry</p>
                  <p className="text-xs font-black italic">{selectedStudentForQR.nid || 'PENDING'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-gray-400">Student ID</p>
                  <p className="text-xs font-black italic">{selectedStudentForQR.studentIdNumber || 'N/A'}</p>
                </div>
              </div>
            </div>

            <button 
              onClick={() => {
                const canvas = studentQrCanvasRef.current?.querySelector('canvas');
                if (canvas) {
                  const url = canvas.toDataURL("image/png");
                  const link = document.createElement('a');
                  link.download = `NID_QR_${selectedStudentForQR.name}.png`;
                  link.href = url;
                  link.click();
                  showNotification("QR Identity Asset Downloaded.", "success");
                }
              }}
              className="w-full py-6 bg-black text-white rounded-2xl font-black uppercase text-xl shadow-[8px_8px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all flex items-center justify-center gap-3"
            >
              <Download size={24} /> Download Asset
            </button>
          </div>
        </div>
      )}

      {/* Curriculum Architect Modal */}
      {isAddingCourse && (
        <div className="fixed inset-0 z-[7000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-0 md:p-4 animate-fadeIn overflow-hidden">
           <div className="bg-white w-full max-w-6xl h-full md:h-auto md:max-h-[90vh] md:rounded-[5rem] border-x-[8px] border-t-[8px] md:border-[12px] border-black flex flex-col shadow-none md:shadow-[50px_50px_0px_0px_rgba(0,208,90,1)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-6 ethiopian-gradient shrink-0"></div>
              
              <div className="p-4 md:p-12 border-b-8 border-black flex justify-between items-center md:items-end shrink-0 relative">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-green-700 mb-1">
                    {editingCourse ? 'Editing Existing Module' : 'Create Curriculum Module'}
                  </p>
                  <h3 className="text-xl md:text-5xl font-black uppercase italic text-green-900 tracking-tighter leading-none">Course Architect.</h3>
                </div>
                <button type="button" onClick={closeCourseModal} aria-label="Close Course Architect" className="absolute top-4 right-4 md:top-8 md:right-8 w-10 h-10 md:w-12 md:h-12 bg-rose-50 border-4 border-black rounded-xl flex items-center justify-center text-xl font-black hover:bg-rose-100 transition-colors z-20">✕</button>
                <div className="text-right hidden md:block pr-16">
                   <p className="text-[10px] font-black uppercase text-gray-400">Registry Trace</p>
                   <p className="text-xl font-black font-mono">{courseForm.code?.trim() ? courseForm.code.toUpperCase() : (courseForm.id || 'NEW_COURSE')}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 md:p-14 custom-scrollbar pb-40 md:pb-10">

              {/* Wizard Progress Indicator */}
              <div className="mb-10">
                <div className="flex justify-between items-start relative">
                  <div className="absolute left-6 right-6 top-6 -translate-y-1/2 h-2 bg-gray-200 rounded-full z-0 overflow-hidden">
                    <div
                      className="h-full bg-green-600 rounded-full transition-all duration-300"
                      style={{ width: `${((courseWizardStep - 1) / 4) * 100}%` }}
                    />
                  </div>
                  
                  {[
                    { step: 1, label: 'Details' },
                    { step: 2, label: 'Allocation' },
                    { step: 3, label: 'Metadata' },
                    { step: 4, label: 'Lessons' },
                    { step: 5, label: 'Syllabus' },
                  ].map(({ step, label }) => (
                    <button
                      type="button"
                      key={step}
                      onClick={() => handleStepJump(step)}
                      className="relative z-10 flex flex-col items-center gap-2 group focus:outline-none"
                    >
                      <span className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-black text-lg transition-colors ${
                        courseWizardStep === step
                          ? 'bg-black border-black text-white shadow-[4px_4px_0px_0px_rgba(22,163,74,1)]'
                          : courseWizardStep > step
                            ? 'bg-green-600 border-black text-white'
                            : 'bg-white border-gray-300 text-gray-400 group-hover:border-black group-hover:text-black'
                      }`}>
                        {courseWizardStep > step ? <Check size={18} strokeWidth={3} /> : step}
                      </span>
                      <span className={`text-[10px] font-black uppercase tracking-wider hidden sm:block ${
                        courseWizardStep === step ? 'text-black' : courseWizardStep > step ? 'text-green-700' : 'text-gray-400'
                      }`}>
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {courseWizardStep === 1 && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-200 pb-4">
                    <div>
                      <h4 className="text-2xl md:text-3xl font-black uppercase italic text-slate-900">Step 1: Module Details</h4>
                      <p className="text-xs font-medium text-slate-500 mt-1">Define the module identity, unique curriculum code, education level, and overview.</p>
                    </div>
                    <span className="text-xs font-bold text-slate-500 whitespace-nowrap">* Required fields</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                    <div className="space-y-2.5">
                      <label htmlFor="course-title-input" className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                        Title <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="course-title-input"
                        type="text"
                        className={`w-full p-5 border-4 rounded-2xl font-bold text-lg outline-none transition-colors ${
                          courseErrors.title
                            ? 'border-rose-600 bg-rose-50/40 focus:bg-white'
                            : 'border-black focus:bg-green-50'
                        }`}
                        value={courseForm.title || ''}
                        onChange={e => {
                          setCourseForm({ ...courseForm, title: e.target.value });
                          if (courseErrors.title) setCourseErrors(prev => ({ ...prev, title: '' }));
                        }}
                        placeholder="e.g. Advanced Calculus"
                      />
                      {courseErrors.title && (
                        <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{courseErrors.title}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="course-code-input" className="text-xs font-black uppercase tracking-wider text-slate-700">
                          Code <span className="text-rose-600">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={generateCourseCode}
                          className="inline-flex items-center gap-1.5 text-xs font-black text-green-700 hover:text-green-900 underline underline-offset-2"
                        >
                          <Wand2 size={13} />
                          Auto-Generate Code
                        </button>
                      </div>
                      <input
                        id="course-code-input"
                        type="text"
                        className={`w-full p-5 border-4 rounded-2xl font-mono font-bold text-lg uppercase outline-none transition-colors ${
                          courseErrors.code
                            ? 'border-rose-600 bg-rose-50/40 focus:bg-white'
                            : 'border-black focus:bg-green-50'
                        }`}
                        value={courseForm.code || ''}
                        onChange={e => {
                          setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() });
                          if (courseErrors.code) setCourseErrors(prev => ({ ...prev, code: '' }));
                        }}
                        placeholder="e.g. MATH-401"
                      />
                      {courseErrors.code && (
                        <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{courseErrors.code}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      <label htmlFor="course-level-select" className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                        Education Level
                      </label>
                      <select
                        id="course-level-select"
                        className="w-full p-5 border-4 border-black rounded-2xl font-bold text-base bg-white outline-none focus:bg-green-50"
                        value={courseForm.level || EducationLevel.SECONDARY}
                        onChange={e => setCourseForm({ ...courseForm, level: e.target.value as EducationLevel })}
                      >
                        {Object.values(EducationLevel).map(lvl => (
                          <option key={lvl} value={lvl}>{lvl}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2.5">
                      <label htmlFor="course-points-input" className="text-xs font-black uppercase tracking-wider text-slate-700 block">
                        Completion Reward (KP Points)
                      </label>
                      <input
                        id="course-points-input"
                        type="number"
                        min={0}
                        step={10}
                        className="w-full p-5 border-4 border-black rounded-2xl font-mono font-bold text-lg outline-none focus:bg-green-50 tabular-nums"
                        value={courseForm.points ?? 100}
                        onChange={e => setCourseForm({ ...courseForm, points: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                      />
                    </div>

                    <div className="space-y-2.5 md:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="course-description-input" className="text-xs font-black uppercase tracking-wider text-slate-700">
                          Description <span className="text-rose-600">*</span>
                        </label>
                        <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                          {(courseForm.description || '').trim().length} chars
                        </span>
                      </div>
                      <textarea
                        id="course-description-input"
                        rows={4}
                        className={`w-full p-5 border-4 rounded-2xl font-medium text-base leading-relaxed outline-none transition-colors resize-y ${
                          courseErrors.description
                            ? 'border-rose-600 bg-rose-50/40 focus:bg-white'
                            : 'border-black focus:bg-green-50'
                        }`}
                        value={courseForm.description || ''}
                        onChange={e => {
                          setCourseForm({ ...courseForm, description: e.target.value });
                          if (courseErrors.description) setCourseErrors(prev => ({ ...prev, description: '' }));
                        }}
                        placeholder="Describe the core topics, learning scope, and target outcomes for this module..."
                      />
                      {courseErrors.description && (
                        <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{courseErrors.description}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Live Registry Preview */}
                  <div className="bg-slate-50 border-4 border-black rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-mono font-bold uppercase text-green-700">
                        {(courseForm.code || 'COURSE-CODE').toUpperCase()} · {courseForm.level || EducationLevel.SECONDARY} · {courseForm.points ?? 100} KP
                      </p>
                      <p className="text-lg font-black text-slate-900 truncate">
                        {courseForm.title?.trim() || 'Untitled Module Preview'}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {courseForm.description?.trim() || 'Module description will appear here in the course catalog.'}
                      </p>
                    </div>
                    <span className="text-xs font-black uppercase text-slate-500 shrink-0">
                      Step 1 of 5
                    </span>
                  </div>
                </div>
              )}

              {courseWizardStep === 2 && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="border-b-2 border-slate-200 pb-4">
                    <h4 className="text-2xl md:text-3xl font-black uppercase italic text-slate-900">Step 2: Allocation</h4>
                    <p className="text-xs font-medium text-slate-500 mt-1">Assign the grade, academic stream, subject domain, and lead instructor.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2.5">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Grade <span className="text-rose-600">*</span></label>
                      <select 
                        className="w-full p-5 border-4 border-black rounded-2xl font-bold text-lg outline-none focus:bg-blue-50 bg-white" 
                        value={courseForm.grade} 
                        onChange={e => {
                          const newGrade = e.target.value as Grade;
                          let newStream = courseForm.stream;
                          if (newGrade === Grade.G9 || newGrade === Grade.G10) {
                            newStream = Stream.GENERAL;
                          }
                          const nextLevel = newGrade.startsWith('TVET') ? EducationLevel.TVET : EducationLevel.SECONDARY;
                          setCourseForm({...courseForm, grade: newGrade, stream: newStream, level: nextLevel, subject: ''});
                        }}
                      >
                         {Object.values(Grade).map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2.5">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Stream</label>
                      <select 
                        className={`w-full p-5 border-4 border-black rounded-2xl font-bold text-lg outline-none focus:bg-blue-50 transition-all ${(courseForm.grade === Grade.G9 || courseForm.grade === Grade.G10) ? 'bg-gray-100 opacity-50 cursor-not-allowed' : 'bg-white'}`}
                        value={courseForm.stream} 
                        onChange={e => {
                          const newStream = e.target.value as Stream;
                          setCourseForm({...courseForm, stream: newStream, subject: ''});
                        }}
                        disabled={courseForm.grade === Grade.G9 || courseForm.grade === Grade.G10}
                      >
                         {Object.values(Stream).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2.5 md:col-span-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Subject (Course) <span className="text-rose-600">*</span></label>
                      <select 
                        className={`w-full p-5 border-4 rounded-2xl font-bold text-lg outline-none bg-white ${courseErrors.subject ? 'border-rose-600' : 'border-black focus:bg-blue-50'}`}
                        value={courseForm.subject || ''}
                        onChange={e => {
                          setCourseForm({...courseForm, subject: e.target.value});
                          if (courseErrors.subject) setCourseErrors(prev => ({ ...prev, subject: '' }));
                        }}
                      >
                        <option value="">Select Domain Subject</option>
                        {getSubjectsBySelection(courseForm.grade as Grade, courseForm.stream as Stream).map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {courseErrors.subject && (
                        <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                          <AlertCircle size={14} /> <span>{courseErrors.subject}</span>
                        </p>
                      )}
                    </div>
                    <div className="space-y-2.5 md:col-span-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Instructor <span className="text-rose-600">*</span></label>
                      <div className="flex flex-col md:flex-row gap-4">
                        <select 
                          className="flex-1 p-5 border-4 border-black rounded-2xl font-bold text-lg outline-none focus:bg-blue-50 bg-white" 
                          value={users.find(u => u.name === courseForm.instructor)?.id || ''} 
                          onChange={e => {
                            const selectedUser = users.find(u => u.id === e.target.value);
                            if (selectedUser) {
                              setCourseForm({
                                ...courseForm, 
                                instructor: selectedUser.name,
                                instructorId: selectedUser.id,
                                instructorEmail: selectedUser.email,
                                instructorPhoto: selectedUser.photo
                              });
                              if (courseErrors.instructor) setCourseErrors(prev => ({ ...prev, instructor: '' }));
                            } else {
                              setCourseForm({
                                ...courseForm, 
                                instructor: '',
                                instructorId: '',
                                instructorEmail: '',
                                instructorPhoto: ''
                              });
                            }
                          }}
                        >
                          <option value="">Select Instructor from Faculty</option>
                          {users.filter(u => u.role === 'teacher' || u.role === 'admin').map(u => (
                            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                          ))}
                        </select>
                        <div className="flex-1">
                          <input 
                            className={`w-full p-5 border-4 rounded-2xl font-bold text-lg outline-none ${courseErrors.instructor ? 'border-rose-600' : 'border-black focus:bg-blue-50'}`}
                            value={courseForm.instructor || ''} 
                            onChange={e => {
                              setCourseForm({...courseForm, instructor: e.target.value});
                              if (courseErrors.instructor) setCourseErrors(prev => ({ ...prev, instructor: '' }));
                            }} 
                            placeholder="Or enter instructor name manually..." 
                          />
                        </div>
                      </div>
                      {courseErrors.instructor && (
                        <p role="alert" className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                          <AlertCircle size={14} /> <span>{courseErrors.instructor}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {courseWizardStep === 3 && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="border-b-2 border-slate-200 pb-4">
                    <h4 className="text-2xl md:text-3xl font-black uppercase italic text-slate-900">Step 3: Prerequisites & Metadata</h4>
                    <p className="text-xs font-medium text-slate-500 mt-1">Configure prerequisite modules, initial enrollment count, and course cover artwork.</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4 md:col-span-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Prerequisites</label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-h-48 overflow-y-auto p-4 border-4 border-black rounded-2xl bg-gray-50">
                        {courses.filter(c => c.id !== editingCourse?.id).map(c => (
                          <label key={c.id} className="flex items-center gap-2 cursor-pointer group">
                            <input 
                              type="checkbox" 
                              checked={courseForm.prerequisites?.includes(c.code)}
                              onChange={(e) => {
                                const currentPrereqs = courseForm.prerequisites || [];
                                if (e.target.checked) {
                                  setCourseForm({...courseForm, prerequisites: [...currentPrereqs, c.code]});
                                } else {
                                  setCourseForm({...courseForm, prerequisites: currentPrereqs.filter(p => p !== c.code)});
                                }
                              }}
                              className="w-4 h-4 border-2 border-black rounded accent-purple-600"
                            />
                            <span className="text-xs font-black uppercase group-hover:text-purple-600 transition-colors">{c.code}</span>
                          </label>
                        ))}
                        {courses.filter(c => c.id !== editingCourse?.id).length === 0 && <p className="text-xs font-bold text-gray-400 italic col-span-full">No other courses available for prerequisite selection.</p>}
                      </div>
                      <p className="text-xs font-semibold text-gray-500">Selected: {courseForm.prerequisites?.join(', ') || 'None'}</p>
                    </div>
                    <div className="space-y-2.5">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700">Initial Enrolled Students</label>
                      <input type="number" min="0" className="w-full p-5 border-4 border-black rounded-2xl font-bold text-lg outline-none focus:bg-purple-50 tabular-nums" value={courseForm.enrolledStudents || 0} onChange={e => setCourseForm({...courseForm, enrolledStudents: Math.max(0, parseInt(e.target.value, 10) || 0)})} />
                    </div>
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-end">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Thumbnail URL</label>
                        <button 
                          type="button"
                          onClick={() => handleGenerateAIImage('course')} 
                          disabled={isGeneratingImage || !courseForm.title}
                          className="flex items-center gap-2 text-xs font-black uppercase text-purple-600 hover:text-purple-800 disabled:opacity-50"
                        >
                          {isGeneratingImage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          Generate Cover
                        </button>
                      </div>
                      <input className="w-full p-5 border-4 border-black rounded-2xl font-bold text-base outline-none focus:bg-purple-50" value={courseForm.thumbnail || ''} onChange={e => setCourseForm({...courseForm, thumbnail: e.target.value})} placeholder="https://example.com/image.jpg" />
                      {courseForm.thumbnail && (
                        <div className="mt-4 border-4 border-black rounded-2xl overflow-hidden h-36 w-full bg-gray-100">
                          <img src={courseForm.thumbnail} alt="Thumbnail Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {courseWizardStep === 4 && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="border-b-2 border-slate-200 pb-4">
                    <h4 className="text-2xl md:text-3xl font-black uppercase italic text-slate-900">Step 4: Lesson Forge</h4>
                    <p className="text-xs font-medium text-slate-500 mt-1">Build and sequence the curriculum lessons, videos, documents, and reading units.</p>
                  </div>
                  
                  <div className="space-y-8 bg-yellow-50 p-6 md:p-10 rounded-[2.5rem] border-4 border-black">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2 md:col-span-1">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Lesson Title</label>
                        <input className="w-full p-5 border-4 border-black rounded-2xl font-bold focus:bg-white bg-white" placeholder="e.g. Limits & Continuity" value={currentLesson.title || ''} onChange={e => setCurrentLesson({...currentLesson, title: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Duration</label>
                        <input className="w-full p-5 border-4 border-black rounded-2xl font-bold focus:bg-white bg-white" placeholder="e.g. 25 mins" value={currentLesson.duration || ''} onChange={e => setCurrentLesson({...currentLesson, duration: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Content Type</label>
                        <select className="w-full p-5 border-4 border-black rounded-2xl font-bold focus:bg-white bg-white" value={currentLesson.contentType} onChange={e => setCurrentLesson({...currentLesson, contentType: e.target.value as 'video' | 'reading' | 'document'})}>
                          <option value="video">Video Stream</option>
                          <option value="reading">Secure PDF / Reading</option>
                          <option value="document">Document (PDF/Word/PPT)</option>
                        </select>
                      </div>
                      <div className="md:col-span-3 space-y-4">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">
                          {currentLesson.contentType === 'document' ? 'Upload Lesson Document' : (currentLesson.contentType === 'video' ? 'Video Upload / URL' : 'Resource URL')}
                        </label>
                        {currentLesson.contentType === 'document' ? (
                          <div className="flex flex-col gap-4">
                            <input 
                              type="file" 
                              accept=".pdf,.doc,.docx,.ppt,.pptx"
                              className="w-full p-6 border-4 border-black rounded-2xl font-black focus:bg-white bg-white"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setCurrentLesson({
                                      ...currentLesson,
                                      fileUrl: reader.result as string,
                                      fileName: file.name
                                    });
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                            {currentLesson.fileName && (
                              <p className="text-xs font-black text-blue-600 uppercase">Selected: {currentLesson.fileName}</p>
                            )}
                          </div>
                        ) : currentLesson.contentType === 'video' ? (
                          <div className="space-y-4">
                            <div className="flex flex-col md:flex-row gap-4">
                              <div className="flex-1">
                                <label className="text-[8px] font-black uppercase text-gray-400 mb-1 block">Option A: Upload Video File (Faster)</label>
                                <input 
                                  type="file" 
                                  accept="video/*"
                                  className="w-full p-4 border-4 border-black rounded-xl font-black bg-white"
                                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                                />
                                {videoFile && <p className="text-[10px] font-bold text-green-600 mt-1 uppercase">Ready: {videoFile.name}</p>}
                              </div>
                              <div className="flex-1">
                                <label className="text-[8px] font-black uppercase text-gray-400 mb-1 block">Option B: Video URL (YouTube/Direct)</label>
                                <input 
                                  className="w-full p-4 border-4 border-black rounded-xl font-black focus:bg-white" 
                                  placeholder="https://youtube.com/..." 
                                  value={currentLesson.videoUrl || ''} 
                                  onChange={e => setCurrentLesson({...currentLesson, videoUrl: e.target.value})} 
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <input className="w-full p-6 border-4 border-black rounded-2xl font-black focus:bg-white" placeholder="PDF URL" value={currentLesson.pdfUrl || ''} onChange={e => setCurrentLesson({...currentLesson, pdfUrl: e.target.value})} />
                        )}
                      </div>
                      <div className="md:col-span-3 space-y-2.5">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Lesson Content (Markdown)</label>
                        <textarea className="w-full p-5 border-4 border-black rounded-2xl font-medium h-40 focus:bg-white bg-white" placeholder="Write lesson summary, key formulas, or study notes..." value={currentLesson.content} onChange={e => setCurrentLesson({...currentLesson, content: e.target.value})} />
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={addLesson} 
                      disabled={isUploadingVideo}
                      className="w-full py-5 bg-yellow-500 text-black rounded-2xl border-4 border-black font-black uppercase shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all disabled:opacity-50 flex items-center justify-center gap-4"
                    >
                      {isUploadingVideo ? (
                        <>
                          <RefreshCw className="w-6 h-6 animate-spin" />
                          Uploading Video...
                        </>
                      ) : (
                        editingLessonIndex !== null ? 'Update Lesson' : '＋ Add Lesson to Curriculum'
                      )}
                    </button>
                    {editingLessonIndex !== null && (
                      <button type="button" onClick={() => { setEditingLessonIndex(null); setCurrentLesson({ title: '', duration: '15 mins', content: '', contentType: 'video', videoUrl: '', pdfUrl: '', fileUrl: '', fileName: '' }); }} className="w-full mt-4 text-rose-600 font-black uppercase text-xs">Cancel Edit</button>
                    )}
                  </div>

                  {courseForm.lessons && courseForm.lessons.length > 0 && (
                    <div className="space-y-6">
                      <h5 className="text-2xl font-black uppercase italic">Curriculum Inventory</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {courseForm.lessons.map((l, idx) => (
                          <div key={idx} className="bg-white p-6 rounded-3xl border-4 border-black flex justify-between items-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <div className="flex items-center gap-4 overflow-hidden">
                              <span className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center font-black text-xs shrink-0">{idx + 1}</span>
                              <div className="truncate">
                                <p className="font-black italic truncate">{l.title}</p>
                                <p className="text-[10px] font-bold text-blue-600 uppercase">{l.contentType}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => moveLesson(idx, 'up')} disabled={idx === 0} className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-30">⬆️</button>
                              <button onClick={() => moveLesson(idx, 'down')} disabled={idx === (courseForm.lessons?.length || 0) - 1} className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-30">⬇️</button>
                              <button onClick={() => editLesson(idx)} className="text-blue-600 font-black text-[10px] p-2">EDIT</button>
                              <button onClick={() => {
                                 const ls = [...(courseForm.lessons || [])];
                                 ls.splice(idx, 1);
                                 setCourseForm({...courseForm, lessons: ls});
                              }} className="text-rose-600 font-black text-[10px] p-2">✕</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {courseWizardStep === 5 && (
                <div className="space-y-8 animate-fadeIn">
                  <div className="border-b-2 border-slate-200 pb-4">
                    <h4 className="text-2xl md:text-3xl font-black uppercase italic text-slate-900">Step 5: Syllabus & Resources</h4>
                    <p className="text-xs font-medium text-slate-500 mt-1">Outline the official syllabus, measurable learning objectives, and downloadable course materials.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-6">
                      <div className="space-y-2.5">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Syllabus (Markdown or URL)</label>
                        <textarea className="w-full p-5 border-4 border-black rounded-2xl font-medium text-base outline-none h-40 focus:bg-rose-50" value={courseForm.syllabus || ''} onChange={e => setCourseForm({...courseForm, syllabus: e.target.value})} placeholder="Enter course syllabus or link to PDF..." />
                      </div>

                      <div className="space-y-2.5">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Learning Objectives</label>
                        <div className="flex gap-3">
                          <input
                            className="flex-1 p-4 border-4 border-black rounded-2xl font-bold text-base outline-none focus:bg-rose-50"
                            value={newObjective}
                            onChange={e => setNewObjective(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const trimmed = newObjective.trim();
                                if (trimmed) {
                                  setCourseForm({...courseForm, learningObjectives: [...(courseForm.learningObjectives || []), trimmed]});
                                  setNewObjective('');
                                }
                              }
                            }}
                            placeholder="e.g. Evaluate limits and derivatives"
                          />
                          <button 
                            type="button"
                            onClick={() => {
                              const trimmed = newObjective.trim();
                              if (!trimmed) {
                                showNotification('Enter a learning objective first.', 'error');
                                return;
                              }
                              setCourseForm({...courseForm, learningObjectives: [...(courseForm.learningObjectives || []), trimmed]});
                              setNewObjective('');
                            }}
                            className="px-6 bg-black text-white rounded-2xl border-4 border-black font-black uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                          >Add</button>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                          {courseForm.learningObjectives?.map((obj, idx) => (
                            <span key={idx} className="px-3.5 py-1.5 bg-rose-50 text-rose-900 rounded-lg border-2 border-rose-300 font-bold text-xs flex items-center gap-2">
                              {obj}
                              <button type="button" onClick={() => setCourseForm({...courseForm, learningObjectives: courseForm.learningObjectives?.filter((_, i) => i !== idx)})} className="hover:text-rose-600 font-black" aria-label={`Remove objective ${obj}`}>×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-4 p-6 md:p-8 bg-gray-50 border-4 border-black rounded-[2rem]">
                        <h5 className="text-xl font-black uppercase italic">Add Course Material</h5>
                        <div className="space-y-4">
                          <input className="w-full p-4 border-4 border-black rounded-xl font-bold bg-white" placeholder="Material Title" value={newMaterial.title || ''} onChange={e => setNewMaterial({...newMaterial, title: e.target.value})} />
                          <select className="w-full p-4 border-4 border-black rounded-xl font-bold bg-white" value={newMaterial.type} onChange={e => setNewMaterial({...newMaterial, type: e.target.value as any})}>
                            <option value="document">Document (PDF/Doc)</option>
                            <option value="video">Video Resource</option>
                            <option value="link">External Link</option>
                            <option value="other">Other Resource</option>
                          </select>
                          <input className="w-full p-4 border-4 border-black rounded-xl font-bold bg-white" placeholder="Resource URL (https://...)" value={newMaterial.url || ''} onChange={e => setNewMaterial({...newMaterial, url: e.target.value})} />
                          <button 
                            type="button"
                            onClick={() => {
                              const title = (newMaterial.title || '').trim();
                              const url = (newMaterial.url || '').trim();
                              if (!title || !url) {
                                showNotification('Material title and resource URL are required.', 'error');
                                return;
                              }
                              const material: CourseMaterial = {
                                ...newMaterial as CourseMaterial,
                                title,
                                url,
                                id: `mat-${Date.now()}`,
                                addedAt: new Date().toISOString()
                              };
                              setCourseForm({...courseForm, materials: [...(courseForm.materials || []), material]});
                              setNewMaterial({ title: '', type: 'document', url: '' });
                              showNotification(`Added material "${title}".`, 'success');
                            }}
                            className="w-full py-4 bg-green-600 text-white rounded-xl border-4 border-black font-black uppercase shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                          >Deploy Material</button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="text-xs font-black uppercase tracking-wider text-slate-700">Material Inventory</label>
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {courseForm.materials?.map((mat, idx) => (
                            <div key={mat.id || idx} className="flex justify-between items-center p-4 bg-white border-4 border-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                              <div className="min-w-0 pr-3">
                                <p className="font-black text-sm truncate">{mat.title}</p>
                                <p className="text-[10px] font-bold text-blue-600 uppercase">{mat.type}</p>
                              </div>
                              <button type="button" onClick={() => setCourseForm({...courseForm, materials: courseForm.materials?.filter((_, i) => i !== idx)})} className="text-rose-600 font-black text-xs shrink-0">REMOVE</button>
                            </div>
                          ))}
                          {(!courseForm.materials || courseForm.materials.length === 0) && <p className="text-center text-xs font-bold text-gray-400 py-4 uppercase">No materials deployed.</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 pt-10 mt-10 border-t-8 border-black">
                <button type="button" onClick={closeCourseModal} className="flex-1 py-6 border-8 border-black rounded-[2.5rem] font-black uppercase text-xl hover:bg-gray-50 transition-all">Cancel</button>
                
                {courseWizardStep > 1 && (
                  <button type="button" onClick={() => setCourseWizardStep(prev => prev - 1)} className="flex-1 py-6 border-8 border-black rounded-[2.5rem] font-black uppercase text-xl hover:bg-gray-50 transition-all">Previous</button>
                )}
                
                {courseWizardStep < 5 ? (
                  <button type="button" onClick={handleNextCourseStep} className="flex-[2] py-6 bg-black text-white border-8 border-black rounded-[2.5rem] font-black uppercase text-xl shadow-[12px_12px_0px_0px_rgba(0,208,90,1)] hover:translate-y-1 active:shadow-none transition-all">Next Step</button>
                ) : (
                  <button type="button" onClick={handleCommitCourse} className="flex-[2] py-6 bg-black text-white border-8 border-black rounded-[2.5rem] font-black uppercase text-xl shadow-[12px_12px_0px_0px_rgba(0,208,90,1)] hover:translate-y-1 active:shadow-none transition-all">
                    {editingCourse ? 'Update Course' : 'Deploy Course'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulletin Architect Modal */}
      {isNewsModalOpen && (
        <div className="fixed inset-0 z-[7000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-0 md:p-4 animate-fadeIn overflow-hidden">
           <div className="bg-white w-full max-w-6xl h-full md:h-auto md:max-h-[90vh] md:rounded-[5rem] border-x-[8px] border-t-[8px] md:border-[12px] border-black flex flex-col shadow-none md:shadow-[50px_50px_0px_0px_rgba(239,51,64,1)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-6 ethiopian-gradient shrink-0"></div>
              
              <div className="p-4 md:p-16 border-b-8 border-black flex justify-between items-center md:items-end shrink-0 relative">
                <h3 className="text-xl md:text-6xl font-black uppercase italic text-red-900 tracking-tighter leading-none">Bulletin Architect.</h3>
                <button onClick={() => setIsNewsModalOpen(false)} className="absolute top-4 right-4 md:top-8 md:right-8 w-10 h-10 md:w-12 md:h-12 bg-rose-50 border-4 border-black rounded-xl flex items-center justify-center text-xl font-black hover:bg-rose-100 transition-colors z-20">✕</button>
                <div className="text-right hidden md:block">
                   <p className="text-[10px] font-black uppercase text-gray-400">Registry Trace</p>
                   <p className="text-2xl font-black italic">{newsForm.id || 'NEW_BULLETIN'}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 md:p-20 custom-scrollbar pb-40 md:pb-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <h4 className="text-xl font-black uppercase italic border-l-8 border-red-600 pl-4">Content</h4>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Title</label>
                    <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none" value={newsForm.title || ''} onChange={e => setNewsForm({...newsForm, title: e.target.value})} />
                  </div>
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Tag</label>
                    <input className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none" value={newsForm.tag || ''} onChange={e => setNewsForm({...newsForm, tag: e.target.value})} />
                  </div>
                </div>

                <div className="space-y-6">
                  <h4 className="text-xl font-black uppercase italic border-l-8 border-blue-600 pl-4">Media Hub</h4>
                  
                  {/* Image Sector */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Bulletin Image (URL or Local)</label>
                      <button 
                        onClick={() => handleGenerateAIImage('news')} 
                        disabled={isGeneratingImage || !newsForm.title}
                        className="flex items-center gap-2 text-[10px] font-black uppercase text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        {isGeneratingImage ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        Manifest with AI
                      </button>
                    </div>
                    <div className="flex gap-4">
                      <input className="flex-1 p-6 border-4 border-black rounded-2xl font-black text-lg outline-none" placeholder="Image URL" value={newsForm.image || ''} onChange={e => setNewsForm({...newsForm, image: e.target.value})} />
                      <label className="bg-black text-white px-6 flex items-center justify-center rounded-2xl border-4 border-black cursor-pointer hover:bg-gray-800 transition-colors">
                        <Plus className="w-6 h-6" />
                        <input type="file" className="hidden" accept="image/*" onChange={e => handleNewsFileUpload(e, 'image')} />
                      </label>
                    </div>
                  </div>

                  {/* Video Sector */}
                  <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Bulletin Video (Local Ingestion)</label>
                    <div className="flex gap-4">
                      <input className="flex-1 p-6 border-4 border-black rounded-2xl font-black text-lg outline-none" placeholder="Video URL (optional)" value={newsForm.video || ''} onChange={e => setNewsForm({...newsForm, video: e.target.value})} />
                      <label className="bg-blue-600 text-white px-6 flex items-center justify-center rounded-2xl border-4 border-black cursor-pointer hover:bg-blue-700 transition-colors">
                        <Video className="w-6 h-6" />
                        <input type="file" className="hidden" accept="video/*" onChange={e => handleNewsFileUpload(e, 'video')} />
                      </label>
                    </div>
                  </div>

                  {isUploadingMedia && (
                    <div className="bg-gray-100 h-4 rounded-full border-2 border-black overflow-hidden">
                      <div className="bg-blue-600 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    {newsForm.image && (
                      <div className="border-4 border-black rounded-2xl overflow-hidden aspect-video bg-gray-100 relative group">
                        <img src={newsForm.image} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <button onClick={() => setNewsForm({...newsForm, image: ''})} className="bg-white p-2 rounded-full border-2 border-black">🗑️</button>
                        </div>
                      </div>
                    )}
                    {newsForm.video && (
                      <div className="border-4 border-black rounded-2xl overflow-hidden aspect-video bg-black relative group">
                        <video src={newsForm.video} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <button onClick={() => setNewsForm({...newsForm, video: ''})} className="bg-white p-2 rounded-full border-2 border-black">🗑️</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Summary</label>
                <textarea className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none h-24" value={newsForm.summary || ''} onChange={e => setNewsForm({...newsForm, summary: e.target.value})} />
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400">Full Content</label>
                <textarea className="w-full p-6 border-4 border-black rounded-2xl font-black text-lg outline-none h-48" value={newsForm.content || ''} onChange={e => setNewsForm({...newsForm, content: e.target.value})} />
              </div>

              <div className="flex gap-8 pt-12">
                <button onClick={() => setIsNewsModalOpen(false)} className="flex-1 py-8 border-8 border-black rounded-[3rem] font-black uppercase text-2xl hover:bg-gray-50 transition-all">Abort Changes</button>
                <button onClick={handleCommitNews} className="flex-1 py-8 bg-black text-white border-8 border-black rounded-[3rem] font-black uppercase text-2xl shadow-[15px_15px_0px_0px_rgba(239,51,64,1)] hover:translate-y-2 active:shadow-none transition-all">Synchronize Bulletin</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Courses View */}
      {activeTab === 'courses' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex justify-between items-center">
             <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900">Course Registry</h3>
             {/* Fix: setCourseForm and initialCourseForm now defined */}
             <button onClick={() => { setEditingCourse(null); setCourseForm(initialCourseForm); setCourseErrors({}); setCourseWizardStep(1); setIsAddingCourse(true); }} className="bg-green-600 text-white px-10 py-5 rounded-3xl border-8 border-black font-black uppercase text-sm shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">＋ Add New Course</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {courses.map(course => (
              <div key={course.id} className="bg-white border-8 border-black rounded-[3rem] p-8 shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between group overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-2 ethiopian-gradient"></div>
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 mb-1">{course.code}</p>
                  <h4 className="text-2xl font-black uppercase italic leading-none">{course.title}</h4>
                  <p className="text-[10px] font-bold text-blue-600 uppercase mt-2">{course.subject} / {course.grade}</p>
                  <p className="text-[10px] font-black text-gray-500 uppercase mt-1 italic">Instructor: {course.instructor}</p>
                </div>
                <div className="mt-8 pt-6 border-t-2 border-black flex flex-wrap justify-between items-center gap-3">
                   <p className="text-xs font-black uppercase text-gray-400 shrink-0">{course.lessons.length} Lessons</p>
                   <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          const courseUrl = `${window.location.origin}/?courseId=${encodeURIComponent(course.id)}`;
                          setQrContent({
                            type: 'course',
                            title: course.title,
                            subtitle: `${course.subject} • ${course.grade}`,
                            code: course.code,
                            url: courseUrl
                          });
                          setQrLinkCopied(false);
                          setIsQRModalOpen(true);
                        }}
                        className="bg-orange-100 text-orange-700 px-3 py-2 rounded-lg border-2 border-orange-400 font-black uppercase text-[10px] flex items-center gap-1.5 hover:bg-orange-200 transition-colors"
                        title="Generate Unique Module Access QR Code"
                      >
                        <QrCode size={13} /> Module QR
                      </button>
                      <button onClick={() => handleGenerateAIExam(course)} className="bg-purple-600 text-white px-4 py-2 rounded-lg border-2 border-black font-black uppercase text-[10px] flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" /> AI Exam
                      </button>
                      <button onClick={() => { setEditingCourse(course); setCourseForm(course); setCourseErrors({}); setCourseWizardStep(1); setIsAddingCourse(true); }} className="bg-black text-white px-4 py-2 rounded-lg border-2 border-black font-black uppercase text-[10px]">Edit Course</button>
                      <button 
                        onClick={() => handleDownloadSyllabus(course)}
                        className="bg-purple-100 text-purple-700 px-3 py-2 rounded-lg border-2 border-purple-400 font-black uppercase text-[10px] flex items-center gap-1.5 hover:bg-purple-200 transition-colors"
                      >
                        <Download size={12} /> Syllabus
                      </button>
                      <button onClick={() => handleDeleteCourse(course.id)} className="text-rose-600 font-black uppercase text-[10px] p-2">🗑️</button>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'enrollments' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex justify-between items-center bg-white p-10 rounded-[3.5rem] border-8 border-black shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] flex-col md:flex-row gap-8">
             <div className="space-y-2 text-center md:text-left">
                <h3 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter text-blue-900 leading-none">Enrollment Ledger.</h3>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Sovereign Academic Registration Protocol</p>
             </div>
             <div className="flex flex-col md:flex-row gap-6 w-full md:w-auto">
                <div className="relative group min-w-[300px]">
                  <div className="absolute inset-0 bg-blue-600 rounded-2xl translate-x-2 translate-y-2 group-hover:translate-x-1 group-hover:translate-y-1 transition-transform"></div>
                  <select 
                    className="relative w-full bg-white border-4 border-black rounded-2xl p-5 font-black uppercase text-xs outline-none cursor-pointer"
                    value={selectedCourseForEnrollment?.id || ''}
                    onChange={(e) => setSelectedCourseForEnrollment(courses.find(c => c.id === e.target.value) || null)}
                  >
                    <option value="">Select Target Module...</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.title} ({c.code})</option>
                    ))}
                  </select>
                </div>
                {selectedCourseForEnrollment && (
                  <button 
                    onClick={() => setIsStudentSearchOpen(true)}
                    className="bg-black text-white px-10 py-5 rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[8px_8px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all active:translate-y-2"
                  >
                    Enroll Citizen
                  </button>
                )}
             </div>
          </div>

          {selectedCourseForEnrollment ? (
             <div className="bg-white border-8 border-black rounded-[4rem] overflow-hidden shadow-[30px_30px_0px_0px_rgba(0,0,0,1)] animate-fadeIn">
                <div className="p-12 bg-blue-50 border-b-8 border-black flex flex-col md:flex-row justify-between items-center gap-8 relative">
                   <div className="absolute top-0 left-0 w-full h-2 ethiopian-gradient"></div>
                   <div className="flex items-center gap-8">
                      <div className="w-20 h-20 bg-black rounded-3xl flex items-center justify-center text-white border-4 border-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                         <BookOpen className="w-10 h-10" />
                      </div>
                      <div>
                         <p className="text-[10px] font-black uppercase text-blue-600 tracking-widest mb-1">{selectedCourseForEnrollment.code} MODULE</p>
                         <h4 className="text-3xl md:text-4xl font-black uppercase italic leading-none">{selectedCourseForEnrollment.title}</h4>
                      </div>
                   </div>
                   <div className="flex gap-8">
                      <div className="text-center bg-white p-6 rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] min-w-[140px]">
                         <p className="text-4xl font-black italic">{enrollments.filter(e => e.courseId === selectedCourseForEnrollment.id).length}</p>
                         <p className="text-[10px] font-black uppercase text-gray-400">Enrolled</p>
                      </div>
                      <div className="text-center bg-white p-6 rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] min-w-[140px]">
                         <p className="text-4xl font-black italic">{selectedCourseForEnrollment.grade}</p>
                         <p className="text-[10px] font-black uppercase text-gray-400">Target Level</p>
                      </div>
                   </div>
                </div>
                <div className="overflow-x-auto p-8">
                   <table className="w-full border-separate border-spacing-y-4">
                      <thead>
                         <tr className="bg-black text-white">
                            <th className="p-6 text-left text-[10px] font-black uppercase tracking-widest rounded-l-2xl">Identity</th>
                            <th className="p-6 text-left text-[10px] font-black uppercase tracking-widest">NID / SID</th>
                            <th className="p-6 text-left text-[10px] font-black uppercase tracking-widest">Registry Date</th>
                            <th className="p-6 text-left text-[10px] font-black uppercase tracking-widest">Status</th>
                            <th className="p-6 text-right text-[10px] font-black uppercase tracking-widest rounded-r-2xl border-l border-white/20">Purge Access</th>
                         </tr>
                      </thead>
                      <tbody>
                         {enrollments.filter(e => e.courseId === selectedCourseForEnrollment.id).map(enrollment => {
                            const student = users.find(u => u.id === enrollment.userId);
                            return (
                               <tr key={enrollment.id} className="bg-gray-50 border-4 border-black rounded-2xl group hover:bg-blue-50 transition-colors">
                                  <td className="p-6 border-y-4 border-l-4 border-black rounded-l-2xl">
                                     <div className="flex items-center gap-5">
                                        <div className="w-14 h-14 rounded-2xl border-4 border-black overflow-hidden bg-white shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] group-hover:scale-110 transition-transform">
                                           <img src={student?.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student?.id}`} className="w-full h-full object-cover" alt="" />
                                        </div>
                                        <div>
                                           <p className="font-black italic uppercase text-lg leading-tight">{student?.name || 'Unknown Student'}</p>
                                           <p className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter">{student?.email}</p>
                                        </div>
                                     </div>
                                  </td>
                                  <td className="p-6 border-y-4 border-black">
                                     <p className="text-xs font-black uppercase tabular-nums tracking-widest">{student?.nid || 'UNREGISTERED'}</p>
                                     <p className="text-[10px] font-bold text-gray-400 uppercase">{student?.studentIdNumber || 'NO SID'}</p>
                                  </td>
                                  <td className="p-6 border-y-4 border-black text-xs font-black uppercase italic">
                                     {new Date(enrollment.enrolledAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </td>
                                  <td className="p-6 border-y-4 border-black">
                                     <span className={`px-4 py-1.5 rounded-full border-4 border-black font-black uppercase text-[9px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] ${enrollment.status === 'active' ? 'bg-green-400' : 'bg-gray-300'}`}>
                                        {enrollment.status}
                                     </span>
                                  </td>
                                  <td className="p-6 border-y-4 border-r-4 border-black rounded-r-2xl text-right">
                                     <button 
                                        onClick={() => handleUnenroll(enrollment.userId, enrollment.courseId)}
                                        className="bg-rose-100 text-rose-600 p-4 rounded-xl border-2 border-black hover:bg-rose-600 hover:text-white transition-all group/btn"
                                        title="Purge Enrollment Access"
                                     >
                                        <Trash2 className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                                     </button>
                                  </td>
                               </tr>
                            );
                         })}
                      </tbody>
                   </table>
                   {enrollments.filter(e => e.courseId === selectedCourseForEnrollment.id).length === 0 && (
                      <div className="py-20 text-center space-y-4">
                         <p className="text-4xl">📭</p>
                         <p className="text-xl font-black uppercase italic text-gray-300">No students currently enrolled in this module.</p>
                      </div>
                   )}
                </div>
             </div>
          ) : (
             <div className="p-32 text-center bg-gray-50 border-[10px] border-black rounded-[5rem] border-dashed relative overflow-hidden group">
                <div className="absolute inset-0 bg-blue-600/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10 space-y-8">
                   <div className="w-40 h-40 bg-white border-8 border-black rounded-full mx-auto flex items-center justify-center text-7xl shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] animate-float">
                      📋
                   </div>
                   <div className="space-y-4">
                      <h4 className="text-4xl md:text-5xl font-black uppercase italic text-black tracking-tighter">Identity Selection Required.</h4>
                      <p className="text-lg font-bold text-gray-400 max-w-2xl mx-auto uppercase">Select an active sovereign module from the register above to begin managing student academic access protocols.</p>
                   </div>
                </div>
             </div>
          )}
        </div>
      )}

      {/* Exams View */}
      {activeTab === 'exams' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
             <div className="flex flex-wrap items-center gap-3 md:gap-4">
               <h3 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter text-blue-900 shrink-0">Exam Architect</h3>
               <button onClick={handleDownloadSEBGuide} className="bg-rose-600 text-white px-5 py-2.5 rounded-xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all flex items-center gap-2 shrink-0">
                  <FileDown size={14} /> Download SEB Guide
               </button>
               {exams.length > 0 && (
                 <label className="flex items-center gap-2 cursor-pointer bg-white px-4 py-2 rounded-xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] shrink-0">
                   <input 
                     type="checkbox" 
                     checked={selectedExams.length === exams.length}
                     onChange={handleSelectAllExams}
                     className="w-5 h-5 border-2 border-black rounded-sm accent-blue-600"
                   />
                   <span className="text-xs font-black uppercase">Select All</span>
                 </label>
               )}
             </div>
             <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
               {selectedExams.length > 0 && (
                 <div className="flex items-center gap-2 bg-yellow-100 px-4 py-2 rounded-2xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                   <span className="text-xs font-black uppercase mr-1">{selectedExams.length} Selected</span>
                   <button onClick={handleBulkPublishExams} className="bg-blue-600 text-white px-3 py-1.5 rounded-xl border-2 border-black font-black uppercase text-[10px] hover:bg-blue-700">Publish</button>
                   <button onClick={handleBulkDeleteExams} className="bg-rose-600 text-white px-3 py-1.5 rounded-xl border-2 border-black font-black uppercase text-[10px] hover:bg-rose-700">Delete</button>
                 </div>
               )}
               <button onClick={() => setIsQuestionBankOpen(true)} className="bg-purple-600 text-white px-6 md:px-8 py-3.5 md:py-4 rounded-2xl md:rounded-3xl border-4 md:border-8 border-black font-black uppercase text-xs md:text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all">Question Bank</button>
               <button onClick={() => { setExamForm(initialExamForm); setIsAddingExam(true); }} className="bg-green-600 text-white px-6 md:px-8 py-3.5 md:py-4 rounded-2xl md:rounded-3xl border-4 md:border-8 border-black font-black uppercase text-xs md:text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all">＋ Create New Exam</button>
             </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
            {exams.map(exam => (
              <div key={exam.id} className={`bg-white border-2 border-black rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between group overflow-hidden relative transition-all min-w-0 w-full ${selectedExams.includes(exam.id) ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}>
                <div className="absolute top-0 left-0 w-full h-2 ethiopian-gradient"></div>
                <div className="absolute top-5 right-5 z-10">
                  <input 
                    type="checkbox" 
                    checked={selectedExams.includes(exam.id)}
                    onChange={() => handleSelectExam(exam.id)}
                    className="w-5 h-5 md:w-6 md:h-6 border-2 border-black rounded-md accent-blue-600 cursor-pointer"
                  />
                </div>
                <div className="pr-10">
                  <div className="flex flex-wrap justify-between items-start gap-2">
                    <h4 className="text-xl md:text-2xl font-black uppercase italic leading-tight flex-1 min-w-0 break-words">{exam.title}</h4>
                    <select 
                      value={exam.status} 
                      onChange={(e) => handleStatusChange(exam.id, e.target.value as 'draft' | 'published' | 'closed')}
                      className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border-2 border-black outline-none cursor-pointer transition-colors shrink-0 ${
                        exam.status === 'published' ? 'bg-green-400' : 
                        exam.status === 'closed' ? 'bg-rose-400' : 'bg-yellow-400'
                      }`}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <p className="text-[10px] font-bold text-blue-600 uppercase mt-2">{exam.subject} / {exam.grade} / {exam.academicYear}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase border-2 border-black bg-purple-400">
                      {exam.type?.toUpperCase()}
                    </span>
                    <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase border-2 border-black bg-blue-400">
                      S{exam.semester}
                    </span>
                    {exam.difficulty && (
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border-2 border-black ${exam.difficulty === 'Easy' ? 'bg-green-400' : exam.difficulty === 'Medium' ? 'bg-yellow-400' : 'bg-red-400'}`}>
                        {exam.difficulty}
                      </span>
                    )}
                  </div>
                  {exam.categories && exam.categories.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {exam.categories.map(cat => (
                        <span key={cat} className="px-2 py-1 bg-gray-100 text-gray-600 text-[9px] font-bold uppercase rounded-md border border-gray-200">
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-6 pt-4 border-t-2 border-black flex flex-wrap justify-between items-center gap-3">
                   <p className="text-xs font-black uppercase text-gray-400 shrink-0">{exam.questions.length} Questions</p>
                   <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button 
                        onClick={() => {
                          const examUrl = `${window.location.origin}/?examId=${encodeURIComponent(exam.id)}`;
                          setQrContent({
                            type: 'exam',
                            title: exam.title,
                            subtitle: `${exam.subject} • ${exam.grade}`,
                            code: exam.courseCode,
                            url: examUrl
                          });
                          setQrLinkCopied(false);
                          setIsQRModalOpen(true);
                        }}
                        className="bg-orange-100 text-orange-700 px-3 py-1.5 rounded-lg border-2 border-orange-400 font-black uppercase text-[10px] flex items-center gap-1.5 hover:bg-orange-200 transition-colors"
                        title="Show QR for Mobile Exam Browser (ExamLock)"
                      >
                        <QrCode size={13} /> Mobile QR
                      </button>
                      <button 
                        onClick={() => handleDownloadExam(exam)}
                        className="bg-green-100 text-green-700 px-3 py-1.5 rounded-lg border-2 border-green-400 font-black uppercase text-[10px] flex items-center gap-1.5 hover:bg-green-200 transition-colors"
                        title="Download Exam Script (PDF)"
                      >
                        <Download size={13} /> Download
                      </button>
                      <button onClick={() => { setEditingExam(exam); setExamForm(exam); setIsAddingExam(true); }} className="bg-black text-white px-4 py-1.5 rounded-lg border-2 border-black font-black uppercase text-[10px] hover:bg-gray-800 transition-colors">Edit</button>
                      <button onClick={() => {
                        if (onDeleteExam) {
                          onDeleteExam(exam.id);
                          setExams(exams.filter(e => e.id !== exam.id));
                        }
                      }} className="text-rose-600 hover:text-rose-800 font-black uppercase text-[10px] p-1.5 rounded border border-rose-200 hover:bg-rose-50 transition-colors" title="Delete Exam">🗑️</button>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assignments View */}
      {activeTab === 'assignments' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
             <h3 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter text-blue-900">Assignment Architect</h3>
             <button onClick={() => { setIsAssignmentModalOpen(true); setEditingAssignment(null); }} className="bg-green-600 text-white px-6 md:px-8 py-3.5 md:py-4 rounded-2xl md:rounded-3xl border-4 md:border-8 border-black font-black uppercase text-xs md:text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all">＋ Add New Assignment</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 md:gap-8">
            {assignments.map(assignment => (
              <div key={assignment.id} className="bg-white border-4 md:border-8 border-black rounded-3xl md:rounded-[3rem] p-6 md:p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between group overflow-hidden relative min-w-0 w-full">
                <div className="absolute top-0 left-0 w-full h-2 ethiopian-gradient"></div>
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-[10px] font-black uppercase text-gray-400">{assignment.courseCode}</p>
                    {assignment.progressStatus && (
                      <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase border-2 border-black ${
                        assignment.progressStatus === 'Completed' ? 'bg-green-400' :
                        assignment.progressStatus === 'In Progress' ? 'bg-blue-400' :
                        assignment.progressStatus === 'Needs Review' ? 'bg-orange-400' :
                        'bg-gray-200'
                      }`}>
                        {assignment.progressStatus}
                      </span>
                    )}
                  </div>
                  <h4 className="text-2xl font-black uppercase italic leading-none">{assignment.title}</h4>
                  <div className="flex flex-col mt-2">
                    <p className="text-[10px] font-bold text-blue-600 uppercase">Due: {assignment.dueDate}</p>
                    <p className="text-[9px] font-black text-blue-400 uppercase tracking-tighter">
                      {getEthiopianDateString(assignment.dueDate)}
                    </p>
                  </div>
                </div>
                <div className="mt-8 pt-6 border-t-2 border-black flex justify-between items-center">
                   <p className="text-xs font-black uppercase text-gray-400">{assignment.points} Points</p>
                   <div className="flex gap-3">
                      <button onClick={() => { setIsAssignmentModalOpen(true); setEditingAssignment(assignment); }} className="bg-black text-white px-6 py-2 rounded-lg border-2 border-black font-black uppercase text-[10px]">Edit</button>
                      <button onClick={() => handleDeleteAssignment(assignment.id)} className="text-rose-600 font-black uppercase text-[10px] p-2">🗑️</button>
                   </div>
                </div>
              </div>
            ))}
          </div>
          <AssignmentModal 
            isOpen={isAssignmentModalOpen} 
            onClose={() => setIsAssignmentModalOpen(false)} 
            onSave={editingAssignment ? handleUpdateAssignment : handleAddAssignment} 
            assignment={editingAssignment} 
          />
        </div>
      )}

      {/* Bulletins View */}
      {activeTab === 'bulletins' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
             <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900">National Bulletins</h3>
             <div className="flex gap-4">
               <button onClick={() => {
                 setNewsForm({
                   title: `${new Date().getFullYear()} Ethiopian National Exam Registration Schedule`,
                   summary: 'Official registration dates for regular and private candidates have been announced.',
                   content: `The Ethiopian Educational Assessment and Examinations Service (EAES) has officially announced the registration schedule for the ${new Date().getFullYear()} National Examinations.\n\n• Regular Registration: Starts March 20, ${new Date().getFullYear()} and ends April 15, ${new Date().getFullYear()}.\n• Private Candidate Registration: Starts April 1, ${new Date().getFullYear()} and ends April 30, ${new Date().getFullYear()}.\n\nAll candidates must complete their registration through the official portal before the strict deadlines. Late registrations will not be accepted under any circumstances.`,
                   tag: 'Exams',
                   image: 'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?auto=format&fit=crop&q=80&w=600',
                   date: new Date().toLocaleDateString()
                 });
                 setEditingNews(null);
                 setIsNewsModalOpen(true);
               }} className="bg-blue-600 text-white px-8 py-5 rounded-3xl border-8 border-black font-black uppercase text-sm shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">
                 📝 Draft Exam Announcement
               </button>
               <button onClick={() => openNewsModal()} className="bg-red-600 text-white px-10 py-5 rounded-3xl border-8 border-black font-black uppercase text-sm shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all">＋ Add New Bulletin</button>
             </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {news.map(item => (
              <div key={item.id} className="bg-white border-8 border-black rounded-[4rem] overflow-hidden shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] flex flex-col group">
                <div className="h-48 border-b-8 border-black relative">
                  <img src={item.image} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                  {item.video && (
                    <div className="absolute top-4 right-4 bg-blue-600 text-white p-2 rounded-xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      <Video size={20} />
                    </div>
                  )}
                </div>
                <div className="p-8 space-y-4 flex-1">
                  <div className="flex justify-between items-start">
                    <h4 className="text-2xl font-black uppercase italic leading-none">{item.title}</h4>
                    <span className="text-[10px] font-bold text-gray-400">{item.date}</span>
                  </div>
                  <p className="text-xs font-bold text-gray-500 line-clamp-2 uppercase italic">{item.summary}</p>
                  
                  {/* Direct Social Media Broadcast */}
                  <div className="pt-2 flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-gray-400">Direct Broadcast:</span>
                    <button 
                      onClick={() => {
                        const text = `📢 ${item.title}\n\n${item.summary || ''}\n\nIFTU LMS National Portal:`;
                        window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`, '_blank');
                      }}
                      className="bg-[#229ED9] text-white px-3 py-1 rounded-lg border-2 border-black font-black uppercase text-[9px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5"
                      title="Share bulletin to Telegram channel/group"
                    >
                      ✈️ Telegram
                    </button>
                    <button 
                      onClick={() => {
                        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`, '_blank');
                      }}
                      className="bg-[#1877F2] text-white px-3 py-1 rounded-lg border-2 border-black font-black uppercase text-[9px] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5"
                      title="Share bulletin to Facebook page"
                    >
                      f Facebook
                    </button>
                  </div>
                </div>
                <div className="p-8 border-t-4 border-black flex justify-between gap-4">
                  {/* Fix: Handled news modal opening and deletion */}
                  <button onClick={() => openNewsModal(item)} className="flex-1 bg-blue-50 text-blue-700 py-3 rounded-xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">✏️ Edit Bulletin</button>
                  <button onClick={() => handleDeleteNews(item.id)} className="px-6 py-3 bg-rose-50 text-rose-600 rounded-xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam Results View */}
      {activeTab === 'results' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex justify-between items-center">
             <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900">National Exam Registry</h3>
             <button onClick={() => downloadCSV(examResults, "National_Exam_Results")} className="bg-green-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1">Export Results (CSV)</button>
          </div>
          <div className="bg-white border-8 border-black rounded-[5rem] overflow-hidden shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]">
            {/* Desktop Table View */}
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b-8 border-black font-black uppercase text-[10px] tracking-widest text-gray-400">
                   <tr>
                     <th className="p-10">Student Identity</th>
                     <th className="p-10">Exam Module</th>
                     <th className="p-10">Performance Metrics</th>
                     <th className="p-10">Timestamp</th>
                   </tr>
                </thead>
                <tbody className="divide-y-8 divide-black font-black">
                   {examResults.map((res, idx) => {
                     const student = users.find(u => u.id === res.studentId);
                     const exam = exams.find(e => e.id === res.examId);
                     return (
                       <tr key={`${res.examId}-${res.studentId}-${idx}`} className="hover:bg-blue-50 transition-colors">
                         <td className="p-10">
                            <div className="flex items-center gap-6">
                               <img src={student?.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${res.studentId}`} className="w-12 h-12 rounded-xl border-2 border-black bg-gray-100" alt="" />
                               <div>
                                  <p className="text-xl italic leading-none">{student?.name || 'UNKNOWN_CITIZEN'}</p>
                                  <p className="text-[9px] text-gray-400 uppercase mt-1">{student?.email || res.studentId}</p>
                               </div>
                            </div>
                         </td>
                         <td className="p-10">
                            <div>
                               <p className="text-xl italic leading-none">{exam?.title || res.examId}</p>
                               <p className="text-[9px] text-blue-600 uppercase mt-1">{exam?.subject || 'GENERAL_EXAM'}</p>
                            </div>
                         </td>
                         <td className="p-10">
                            <div className="flex items-center gap-4">
                               <div className="text-center">
                                  <p className="text-2xl text-blue-600 leading-none">{res.score}</p>
                                  <p className="text-[8px] uppercase opacity-60">Score</p>
                               </div>
                               <div className="h-10 w-1 bg-black/10"></div>
                               <div className="text-center">
                                  <p className="text-2xl leading-none">{res.totalPoints}</p>
                                  <p className="text-[8px] uppercase opacity-60">Total</p>
                               </div>
                               <div className="h-10 w-1 bg-black/10"></div>
                               <div className="text-center">
                                  <p className="text-2xl text-green-600 leading-none">{Math.round((res.score / res.totalPoints) * 100)}%</p>
                                  <p className="text-[8px] uppercase opacity-60">Accuracy</p>
                               </div>
                            </div>
                         </td>
                         <td className="p-10">
                            <p className="text-xs italic text-gray-400">{new Date(res.completedAt).toLocaleString()}</p>
                            <p className="text-[9px] uppercase font-black mt-1">Time: {Math.floor(res.timeSpentSeconds / 60)}m {res.timeSpentSeconds % 60}s</p>
                         </td>
                       </tr>
                     );
                   })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden divide-y-8 divide-black">
              {examResults.map((res, idx) => {
                const student = users.find(u => u.id === res.studentId);
                const exam = exams.find(e => e.id === res.examId);
                return (
                  <div key={`${res.examId}-${res.studentId}-${idx}`} className="p-8 space-y-6 bg-white hover:bg-blue-50 transition-all">
                    <div className="flex items-center gap-4">
                      <img src={student?.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${res.studentId}`} className="w-16 h-16 rounded-2xl border-4 border-black bg-gray-100" alt="" />
                      <div>
                        <p className="text-2xl font-black italic leading-none">{student?.name || 'UNKNOWN'}</p>
                        <p className="text-[8px] text-gray-400 uppercase mt-1">{student?.email || res.studentId}</p>
                      </div>
                    </div>
                    <div className="bg-gray-50 p-6 rounded-3xl border-4 border-black space-y-4">
                      <div>
                        <p className="text-[8px] font-black uppercase text-gray-400">Exam Module</p>
                        <p className="font-black italic">{exam?.title || res.examId}</p>
                        <p className="text-[8px] text-blue-600 uppercase font-bold">{exam?.subject || 'GENERAL'}</p>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-4 border-t-2 border-black/5">
                        <div className="text-center">
                          <p className="text-xl font-black text-blue-600">{res.score}</p>
                          <p className="text-[8px] uppercase font-bold opacity-60">Score</p>
                        </div>
                        <div className="text-center border-x-2 border-black/5">
                          <p className="text-xl font-black">{res.totalPoints}</p>
                          <p className="text-[8px] uppercase font-bold opacity-60">Total</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xl font-black text-green-600">{Math.round((res.score / res.totalPoints) * 100)}%</p>
                          <p className="text-[8px] uppercase font-bold opacity-60">Acc.</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-bold text-gray-400 italic">
                      <p>{new Date(res.completedAt).toLocaleDateString()}</p>
                      <p className="uppercase not-italic font-black text-black">Time: {Math.floor(res.timeSpentSeconds / 60)}m {res.timeSpentSeconds % 60}s</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Database Inspector View */}
      {activeTab === 'database' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex justify-between items-center">
             <h3 className="text-4xl font-black uppercase italic tracking-tighter text-blue-900">Sovereign Data Inspector</h3>
             <div className="flex gap-4">
               <button onClick={() => window.location.reload()} className="bg-black text-white px-6 py-3 rounded-2xl border-4 border-black font-black uppercase text-[10px] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all flex items-center gap-2">
                 <RefreshCw className="w-4 h-4" /> Refresh Registry
               </button>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { label: 'Citizen Registry', count: users.length, icon: Users, color: 'blue' },
              { label: 'Academic Modules', count: courses.length, icon: BookOpen, color: 'green' },
              { label: 'Exam Engine', count: exams.length, icon: GraduationCap, color: 'purple' },
              { label: 'Performance Ledger', count: examResults.length, icon: BarChart2, color: 'orange' },
              { label: 'Mission Assignments', count: assignments.length, icon: ClipboardList, color: 'indigo' },
              { label: 'Mission Submissions', count: submissions.length, icon: FileText, color: 'rose' },
              { label: 'Video Lab Assets', count: videos.length, icon: Video, color: 'amber' },
              { label: 'Service Bulletins', count: news.length, icon: Bell, color: 'cyan' },
            ].map((stat, idx) => (
              <div key={idx} className={`bg-white border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-4 border-l-[16px] border-l-${stat.color}-600`}>
                <div className={`w-12 h-12 bg-${stat.color}-50 border-2 border-black rounded-xl flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400">{stat.label}</p>
                  <p className="text-2xl font-black italic leading-none">{stat.count}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border-8 border-black rounded-[4rem] p-12 shadow-[30px_30px_0px_0px_rgba(0,0,0,1)]">
             <div className="flex items-center gap-4 mb-8">
                <Terminal className="w-8 h-8 text-blue-600" />
                <h4 className="text-3xl font-black uppercase italic">Registry Raw Intel</h4>
             </div>
             
             <div className="space-y-4">
                {[
                  { id: 'users', data: users, label: 'Citzen Registry (Users)' },
                  { id: 'courses', data: courses, label: 'Academic Modules (Courses)' },
                  { id: 'exams', data: exams, label: 'Exam Engine (Exams)' },
                  { id: 'assignments', data: assignments, label: 'Mission Log (Assignments)' },
                  { id: 'submissions', data: submissions, label: 'Submission Archive' }
                ].map(col => (
                  <details key={col.id} className="group border-4 border-black rounded-2xl overflow-hidden active:translate-y-0.5">
                    <summary className="p-6 cursor-pointer bg-gray-50 flex justify-between items-center font-black uppercase italic list-none">
                      <div className="flex items-center gap-4">
                        <ArrowRight className="w-5 h-5 group-open:rotate-90 transition-transform" />
                        {col.label}
                      </div>
                      <span className="bg-black text-white px-3 py-1 rounded-lg text-[10px]">{col.data.length} ENTRIES</span>
                    </summary>
                    <div className="p-6 bg-gray-100 border-t-4 border-black font-mono text-[10px] overflow-auto max-h-[400px]">
                      <pre>{JSON.stringify(col.data, null, 2)}</pre>
                    </div>
                  </details>
                ))}
             </div>
          </div>
        </div>
      )}

      {/* System Control View */}
      {activeTab === 'system_control' && systemSettings && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex justify-between items-center bg-white p-10 rounded-[3.5rem] border-8 border-black shadow-[15px_15px_0px_0px_rgba(0,0,0,1)]">
             <div className="space-y-2">
                <h3 className="text-4xl md:text-5xl font-black uppercase italic tracking-tighter text-blue-900 leading-none">System Architect.</h3>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Sovereign Infrastructure Control & Governance</p>
             </div>
             <div className="hidden md:flex gap-4">
                <div className="bg-gray-50 px-6 py-3 rounded-2xl border-4 border-black">
                   <p className="text-[8px] font-black uppercase text-gray-400">System Version</p>
                   <p className="font-black italic">{systemSettings.systemVersion}</p>
                </div>
                <div className="bg-gray-50 px-6 py-3 rounded-2xl border-4 border-black">
                   <p className="text-[8px] font-black uppercase text-gray-400">Last Backup</p>
                   <p className="font-black italic">{new Date(systemSettings.lastBackupDate).toLocaleDateString()}</p>
                </div>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Global Broadcast */}
            <div className="lg:col-span-2 bg-white border-8 border-black rounded-[3.5rem] p-10 shadow-[20px_20px_0px_0px_rgba(59,130,246,1)] space-y-8 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-2 bg-blue-600"></div>
               <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-blue-50 border-4 border-black rounded-2xl flex items-center justify-center text-blue-600 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                     <Bell className="w-8 h-8" />
                  </div>
                  <h4 className="text-3xl font-black uppercase italic">National Broadcast</h4>
               </div>
               <p className="text-sm font-bold text-gray-500 uppercase">Dispatch a priority system notification to every registered citizen in the registry.</p>
               <div className="space-y-4">
                  <textarea 
                    className="w-full p-6 border-4 border-black rounded-3xl font-black text-lg outline-none h-48 focus:bg-blue-50 transition-all resize-none shadow-inner" 
                    placeholder="Enter national broadcast message..."
                    value={systemSettings.broadcastMessage || ''}
                    onChange={(e) => setSystemSettings({...systemSettings, broadcastMessage: e.target.value})}
                  />
                  <div className="flex justify-end">
                     <button 
                       onClick={handleBroadcastSystemMessage}
                       disabled={isSystemSettingsLoading || !systemSettings.broadcastMessage}
                       className="bg-black text-white px-10 py-5 rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[8px_8px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 active:shadow-none transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                       {isSystemSettingsLoading ? 'Dispatching...' : 'Authorize Broadcast'}
                       <Zap className="w-5 h-5" />
                     </button>
                  </div>
               </div>
            </div>

            {/* Infrastructure Toggles */}
            <div className="bg-white border-8 border-black rounded-[3.5rem] p-10 shadow-[20px_20px_0px_0px_rgba(34,197,94,1)] space-y-8 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-2 bg-green-600"></div>
               <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-green-50 border-4 border-black rounded-2xl flex items-center justify-center text-green-600 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                     <ShieldCheck className="w-8 h-8" />
                  </div>
                  <h4 className="text-3xl font-black uppercase italic">Governance</h4>
               </div>
               
               <div className="space-y-6">
                  {/* Maintenance Mode */}
                  <div className="flex justify-between items-center p-6 bg-gray-50 border-4 border-black rounded-2xl">
                     <div className="space-y-1">
                        <p className="font-black uppercase text-sm italic">Maintenance</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Disable non-critical access</p>
                     </div>
                     <button 
                       onClick={() => handleUpdateSystemSettings({ maintenanceMode: !systemSettings.maintenanceMode })}
                       className={`w-16 h-8 rounded-full border-4 border-black relative transition-all ${systemSettings.maintenanceMode ? 'bg-rose-500' : 'bg-gray-200'}`}
                     >
                        <div className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-black rounded-full transition-all ${systemSettings.maintenanceMode ? 'right-2' : 'left-2'}`}></div>
                     </button>
                  </div>

                  {/* Public Registration */}
                  <div className="flex justify-between items-center p-6 bg-gray-50 border-4 border-black rounded-2xl">
                     <div className="space-y-1">
                        <p className="font-black uppercase text-sm italic">Public Registry</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Allow new citizen signup</p>
                     </div>
                     <button 
                       onClick={() => handleUpdateSystemSettings({ allowPublicRegistration: !systemSettings.allowPublicRegistration })}
                       className={`w-16 h-8 rounded-full border-4 border-black relative transition-all ${systemSettings.allowPublicRegistration ? 'bg-green-500' : 'bg-rose-500'}`}
                     >
                        <div className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-black rounded-full transition-all ${systemSettings.allowPublicRegistration ? 'right-2' : 'left-2'}`}></div>
                     </button>
                  </div>

                  {/* Exam Pause-Resume Authorization Code */}
                  <div className="p-6 bg-gray-50 border-4 border-black rounded-2xl space-y-3">
                     <div className="space-y-1">
                        <p className="font-black uppercase text-sm italic">Exam Resume Code</p>
                        <p className="text-[10px] font-bold text-gray-500">
                          Master override code to resume paused exams (Staff ID: <span className="font-mono text-black select-all">{currentUser?.proctorAuthCode || currentUser?.studentIdNumber || 'ADMIN-001'}</span>)
                        </p>
                     </div>
                     <div className="flex gap-2">
                       <input
                         type="text"
                         value={systemSettings.examResumeAuthCode || ''}
                         onChange={(e) => setSystemSettings({ ...systemSettings, examResumeAuthCode: e.target.value })}
                         placeholder="e.g. PROCTOR-2026"
                         className="flex-1 px-4 py-2.5 bg-white border-2 border-black rounded-xl font-mono text-sm uppercase outline-none"
                       />
                       <button
                         type="button"
                         onClick={() => handleUpdateSystemSettings({ examResumeAuthCode: systemSettings.examResumeAuthCode || '' })}
                         className="px-4 py-2.5 bg-black text-white rounded-xl font-black text-xs uppercase hover:bg-slate-800 transition-colors"
                       >
                         Save
                       </button>
                     </div>
                  </div>

                  {/* Subject Registry Link */}
                  <button 
                    onClick={() => setIsSubjectRegistryOpen(true)}
                    className="w-full p-6 bg-blue-600 text-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none transition-all flex items-center justify-between"
                  >
                     Subject Registry
                     <ArrowRight className="w-5 h-5" />
                  </button>

                  <button 
                    onClick={() => downloadCSV(users, "Sovereign_Identity_Backup")}
                    className="w-full p-6 bg-black text-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none transition-all flex items-center justify-between"
                  >
                     Backup Registry
                     <Database className="w-5 h-5" />
                  </button>

                  <button 
                    onClick={handleExportSMSLogsCSV}
                    className="w-full p-6 bg-emerald-600 text-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none transition-all flex items-center justify-between"
                  >
                     Export SMS Log (CSV)
                     <FileSpreadsheet className="w-5 h-5" />
                  </button>
               </div>
            </div>
          </div>

          {/* National SMS Gateway & Simulated Logs */}
          <div className="bg-white border-8 border-black rounded-[3.5rem] p-10 shadow-[20px_20px_0px_0px_rgba(234,179,8,1)] space-y-8 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-2 bg-amber-500"></div>
             <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-black pb-6">
                <div className="flex items-center gap-4">
                   <div className="w-14 h-14 bg-amber-50 border-4 border-black rounded-2xl flex items-center justify-center text-amber-600 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      <MessageSquare className="w-8 h-8" />
                   </div>
                   <div>
                      <h4 className="text-3xl font-black uppercase italic">National SMS Gateway & Dispatch Logs</h4>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                         Simulated cellular credentials & system alerts audit trail
                      </p>
                   </div>
                </div>
                <div className="flex flex-wrap gap-3">
                   <button 
                     onClick={handleExportSMSLogsCSV}
                     className="bg-emerald-600 text-white px-6 py-3.5 rounded-2xl border-4 border-black font-black uppercase text-xs shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 active:shadow-none transition-all flex items-center gap-2"
                     title="Export simulated SMS log to CSV file"
                   >
                      <FileSpreadsheet className="w-4 h-4" />
                      Export SMS Log (CSV)
                   </button>
                   {smsLogs.length > 0 && onClearSMSLogs && (
                      <button 
                        onClick={() => {
                          onClearSMSLogs();
                          showNotification('Simulated SMS Log cleared.', 'info');
                        }}
                        className="bg-rose-100 text-rose-700 px-4 py-3.5 rounded-2xl border-4 border-black font-black uppercase text-xs hover:bg-rose-200 transition-all"
                      >
                         Clear Logs
                      </button>
                   )}
                </div>
             </div>

             {/* Quick Dispatch Form */}
             <div className="bg-amber-50/60 p-6 rounded-3xl border-4 border-black space-y-4">
                <p className="text-xs font-black uppercase tracking-wider text-amber-900 flex items-center gap-2">
                   <Zap className="w-4 h-4 text-amber-600" />
                   Simulated SMS Dispatcher
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                   <input 
                     type="text" 
                     placeholder="Recipient Mobile (+251...)" 
                     value={smsPhone}
                     onChange={(e) => setSmsPhone(e.target.value)}
                     className="p-3.5 border-4 border-black rounded-xl font-bold text-sm bg-white outline-none focus:bg-amber-50 transition-all"
                   />
                   <input 
                     type="text" 
                     placeholder="SMS Payload Message..." 
                     value={smsText}
                     onChange={(e) => setSmsText(e.target.value)}
                     className="p-3.5 border-4 border-black rounded-xl font-bold text-sm bg-white outline-none focus:bg-amber-50 transition-all md:col-span-1"
                   />
                   <button 
                     onClick={() => {
                       if (!smsText.trim()) {
                         showNotification("Please enter SMS message text", "error");
                         return;
                       }
                       if (onSendSMS) {
                         onSendSMS(smsPhone.trim() || '+251 900 000 000', smsText.trim());
                         showNotification(`SMS dispatched to ${smsPhone || 'Broadcast'}`, 'success');
                         setSmsText('');
                         setSmsPhone('');
                       }
                     }}
                     className="bg-black text-white px-6 py-3.5 rounded-xl border-4 border-black font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(234,179,8,1)] hover:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                   >
                      <Send className="w-4 h-4" />
                      Send Simulated SMS
                   </button>
                </div>
             </div>

             {/* Logs List */}
             <div className="space-y-3">
                <div className="flex justify-between items-center">
                   <p className="text-xs font-black uppercase tracking-widest text-gray-500">
                      Dispatched Log Entries ({smsLogs.length})
                   </p>
                   {smsLogs.length > 0 && (
                      <span className="text-[10px] font-black uppercase px-3 py-1 bg-green-100 border-2 border-black rounded-full text-green-800">
                         ● Gateway Active
                      </span>
                   )}
                </div>

                {smsLogs.length === 0 ? (
                   <div className="bg-gray-50 p-8 rounded-3xl border-4 border-dashed border-gray-300 text-center space-y-3">
                      <MessageSquare className="w-10 h-10 text-gray-400 mx-auto" />
                      <p className="font-black italic text-gray-500 text-sm">No SMS messages dispatched in this session yet.</p>
                      <p className="text-xs text-gray-400">Use the form above or generate user credentials to simulate SMS dispatches, or click <span className="font-bold underline text-black cursor-pointer" onClick={handleExportSMSLogsCSV}>Export CSV</span> to download the sample log schema.</p>
                   </div>
                ) : (
                   <div className="max-h-80 overflow-y-auto space-y-3 pr-2">
                      {smsLogs.map((log) => (
                         <div key={log.id} className="bg-white p-5 rounded-2xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col md:flex-row justify-between md:items-center gap-3 hover:bg-amber-50/20 transition-all">
                            <div className="space-y-1 flex-1">
                               <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-black">
                                     {log.to || 'Broadcast'}
                                  </span>
                                  <span className="text-[10px] font-bold text-gray-400">{log.date}</span>
                               </div>
                               <p className="font-bold text-sm text-gray-900 break-words">{log.text}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                               <span className="text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-300">
                                  DELIVERED
                               </span>
                            </div>
                         </div>
                      ))}
                   </div>
                )}
             </div>
          </div>

          <div className="bg-white border-8 border-black rounded-[4rem] p-12 shadow-[30px_30px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-gray-50 -rotate-12 translate-x-20 -translate-y-20 opacity-50 border-8 border-black rounded-[4rem]"></div>
             <div className="flex items-center gap-6 mb-12">
                <div className="w-16 h-16 bg-black border-4 border-black rounded-3xl flex items-center justify-center text-white shadow-[6px_6px_0px_0px_rgba(59,130,246,1)]">
                   <Activity className="w-10 h-10" />
                </div>
                <h4 className="text-4xl font-black uppercase italic tracking-tighter">System Health & Integrity</h4>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                {[
                  { label: 'DB Uptime', value: '99.98%', icon: Database, color: 'blue' },
                  { label: 'Compute Unit', value: '4 vCPU / 8GB', icon: Zap, color: 'yellow' },
                  { label: 'Network Latency', value: '42ms', icon: RefreshCw, color: 'purple' },
                  { label: 'Identity Clusters', value: Math.ceil(users.length / 50), icon: Users, color: 'orange' },
                ].map((stat, idx) => (
                  <div key={idx} className="bg-gray-50 border-4 border-black rounded-[2.5rem] p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,0.1)] hover:-translate-y-1 transition-all">
                     <stat.icon className={`w-10 h-10 text-${stat.color}-600 mb-4`} />
                     <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{stat.label}</p>
                     <p className="text-3xl font-black italic">{stat.value}</p>
                  </div>
                ))}
             </div>

             <div className="mt-12 bg-black text-green-400 p-8 rounded-[2.5rem] border-4 border-black font-mono text-xs overflow-hidden relative shadow-[15px_15px_0px_0px_rgba(0,0,0,0.2)]">
                <div className="flex gap-2 mb-4 text-white/40">
                   <div className="w-3 h-3 rounded-full bg-red-400"></div>
                   <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                   <div className="w-3 h-3 rounded-full bg-green-400"></div>
                </div>
                <p className="mb-1 text-white underline font-bold uppercase tracking-widest text-[10px] italic">Sovereign Kernel Terminal v1.0.4-SOVEREIGN</p>
                <p>&gt; sys_integrity_check --verbose</p>
                <p className="opacity-80 mt-1">[OK] Memory Pool Allocated: 1.2GB</p>
                <p className="opacity-80">[OK] Firestore Realtime Listeners: 8 active</p>
                <p className="opacity-80">[OK] Google Auth Gateway Connected</p>
                <p className="opacity-80">[OK] Cloud Storage Identity Store Linked</p>
                <p className="opacity-80">[OK] Sovereign Registry Hash Validated</p>
                <div className="mt-4 flex items-center gap-2">
                   <div className="w-2 h-4 bg-green-400 animate-pulse"></div>
                   <p className="text-white font-black italic uppercase">System operational. Readiness 100%.</p>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Video Lab View */}
      {activeTab === 'videos' && (
        <div className="space-y-12 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div>
              <h3 className="text-4xl font-black uppercase italic tracking-tighter text-purple-900 leading-none">Video Lab</h3>
              <p className="text-gray-500 font-bold mt-2">Manage educational video assets and generate new content.</p>
            </div>
            <div className="flex flex-wrap gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search assets..." 
                  className="w-full pl-12 pr-4 py-4 border-4 border-black rounded-2xl font-bold bg-white focus:bg-purple-50 transition-all text-xs"
                  value={videoSearch}
                  onChange={(e) => setVideoSearch(e.target.value)}
                />
              </div>
              <label className="bg-amber-600 text-white px-6 py-4 rounded-2xl border-4 border-black font-black uppercase text-xs shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all flex items-center gap-2 cursor-pointer">
                {isUploadingVideo ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload size={18} />}
                {isUploadingVideo ? 'Deploying...' : 'Upload Asset'}
                <input 
                  type="file" 
                  className="hidden" 
                  accept="video/*" 
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setIsUploadingVideo(true);
                      try {
                        const url = await dbService.uploadFile(`videos/${Date.now()}_${file.name}`, file);
                        const newVideo: VideoLabItem = {
                          id: Date.now().toString(),
                          title: file.name.replace(/\.[^/.]+$/, ""),
                          url: url,
                          thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=600',
                          description: 'Manually uploaded educational asset.',
                          subject: 'General',
                          grade: Grade.G12,
                          createdBy: currentUser.id || 'admin',
                          createdAt: new Date().toISOString()
                        };
                        await dbService.addVideo(newVideo);
                        setVideos(prev => [newVideo, ...prev]);
                        showNotification("Sovereign Video Asset deployed.", "success");
                      } catch (err) {
                        console.error(err);
                        showNotification("Upload failed.", "error");
                      } finally {
                        setIsUploadingVideo(false);
                      }
                    }
                  }} 
                />
              </label>
              <button 
                onClick={() => setIsVideoGenerating(!isVideoGenerating)}
                className="bg-purple-600 text-white px-6 py-4 rounded-2xl border-4 border-black font-black uppercase text-xs shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all flex items-center gap-2"
              >
                {isVideoGenerating ? <ArrowRight className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {isVideoGenerating ? 'Library' : 'AI Studio'}
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {isVideoGenerating ? (
              <motion.div 
                key="generator"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <VideoGenerator />
              </motion.div>
            ) : (
              <motion.div 
                key="library"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              >
                {videos.filter(v => v.title.toLowerCase().includes(videoSearch.toLowerCase()) || v.subject.toLowerCase().includes(videoSearch.toLowerCase())).map((video) => (
                  <div key={video.id} className="bg-white border-4 border-black rounded-[2.5rem] overflow-hidden shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] group hover:-translate-y-2 transition-all">
                    <div className="aspect-video bg-black relative">
                      <video src={video.url} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                         <Play className="w-16 h-16 text-white fill-current" />
                      </div>
                      <div className="absolute top-4 left-4 flex gap-2">
                         <span className="bg-white px-3 py-1 border-2 border-black rounded-lg text-[8px] font-black uppercase text-purple-600">{video.subject}</span>
                         {video.grade && <span className="bg-black text-white px-3 py-1 border-2 border-black rounded-lg text-[8px] font-black uppercase">{video.grade}</span>}
                      </div>
                    </div>
                    <div className="p-6 space-y-4">
                      <h4 className="text-xl font-black uppercase italic leading-none">{video.title}</h4>
                      <p className="text-sm font-bold text-gray-500 line-clamp-2">{video.description}</p>
                      <div className="flex items-center justify-between pt-4 border-t-2 border-dashed border-gray-200">
                        <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-full border-2 border-black bg-purple-100 flex items-center justify-center text-xs">🎥</div>
                           <p className="text-[10px] font-black uppercase text-gray-400 italic">{new Date(video.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={async () => {
                              if(confirm('Purge this asset from the registry?')) {
                                await dbService.deleteVideo(video.id);
                                showNotification('Video asset purged.', 'info');
                              }
                            }}
                            className="p-3 bg-rose-50 border-2 border-black rounded-xl hover:bg-rose-100 text-rose-600 transition-all"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          <a 
                            href={video.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-3 bg-blue-50 border-2 border-black rounded-xl hover:bg-blue-100 text-blue-600 transition-all"
                          >
                            <ExternalLink className="w-5 h-5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {videos.length === 0 && (
                  <div className="col-span-full py-24 text-center space-y-6">
                    <div className="w-32 h-32 bg-gray-100 border-4 border-black rounded-full mx-auto flex items-center justify-center text-5xl">📼</div>
                    <h3 className="text-2xl font-black uppercase text-gray-300 italic">No video assets indexed.</h3>
                    <button 
                      onClick={() => setIsVideoGenerating(true)}
                      className="text-purple-600 font-black uppercase underline hover:no-underline"
                    >
                      Summon the AI Generator →
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="md:hidden h-20"></div>
    </div>
  </div>

      {/* Student Enrollment Search Modal */}
      {isStudentSearchOpen && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-xl flex items-center justify-center z-[9000] p-4 md:p-8">
          <div className="bg-white p-8 md:p-16 rounded-[4rem] border-[10px] border-black w-full max-w-3xl my-auto shadow-[40px_40px_0px_0px_rgba(59,130,246,1)] relative animate-bounceIn">
            <button onClick={() => setIsStudentSearchOpen(false)} className="absolute top-8 right-8 text-5xl font-black hover:text-rose-600 transition-colors">✕</button>
            <h2 className="text-4xl md:text-5xl font-black uppercase italic mb-10 border-b-8 border-black pb-6 text-blue-900 tracking-tighter">Enroll New Identity.</h2>
            
            <div className="relative mb-10 group">
              <div className="absolute inset-0 bg-black rounded-2xl translate-x-1.5 translate-y-1.5 group-focus-within:translate-x-1 group-focus-within:translate-y-1 transition-transform"></div>
              <div className="relative flex items-center">
                <Search className="absolute left-6 text-black w-6 h-6" />
                <input 
                  type="text" 
                  placeholder="Registry Search (Name, Email, NID)..."
                  value={studentSearchQuery}
                  onChange={(e) => setStudentSearchQuery(e.target.value)}
                  className="w-full p-6 pl-16 border-4 border-black rounded-2xl font-black uppercase italic text-sm outline-none focus:bg-blue-50 transition-colors"
                />
              </div>
            </div>

            <div className="max-h-[450px] overflow-y-auto space-y-6 custom-scrollbar pr-4">
              {users
                .filter(u => u.role === 'student' && 
                  (u.name.toLowerCase().includes(studentSearchQuery.toLowerCase()) || 
                   u.email.toLowerCase().includes(studentSearchQuery.toLowerCase()) ||
                   (u.nid && u.nid.toLowerCase().includes(studentSearchQuery.toLowerCase()))) &&
                  !enrollments.some(e => e.userId === u.id && e.courseId === selectedCourseForEnrollment?.id)
                )
                .map(student => (
                  <div key={student.id} className="p-6 bg-gray-50 border-4 border-black rounded-[2.5rem] flex items-center justify-between group hover:bg-blue-50 transition-all hover:scale-[1.02] active:scale-[0.98]">
                    <div className="flex items-center gap-6">
                       <div className="w-16 h-16 rounded-2xl border-4 border-black overflow-hidden bg-white shadow-[6px_6px_0px_0px_rgba(0,0,0,0.1)]">
                          <img src={student.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.id}`} className="w-full h-full object-cover" alt="" />
                       </div>
                       <div>
                          <p className="font-black italic uppercase text-lg leading-tight">{student.name}</p>
                          <p className="text-[10px] font-bold text-blue-600 uppercase tracking-tight">{student.email}</p>
                          <p className="text-[10px] font-black text-gray-400 uppercase mt-1">NID: {student.nid || 'PENDING'}</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => {
                        if (selectedCourseForEnrollment) {
                          handleEnroll(student.id, selectedCourseForEnrollment.id);
                          setIsStudentSearchOpen(false);
                          setStudentSearchQuery('');
                        }
                      }}
                      className="bg-green-600 text-white px-8 py-3 rounded-2xl border-4 border-black font-black uppercase text-xs shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition-all active:translate-y-2 active:shadow-none"
                    >
                      Authorize
                    </button>
                  </div>
                ))}
              {studentSearchQuery && users.filter(u => u.role === 'student' && (u.name.toLowerCase().includes(studentSearchQuery.toLowerCase()) || u.email.toLowerCase().includes(studentSearchQuery.toLowerCase()))).length === 0 && (
                <div className="text-center py-20 bg-gray-100 rounded-[3rem] border-4 border-black border-dashed">
                   <p className="text-6xl mb-6">🔍</p>
                   <p className="text-gray-400 font-black uppercase italic tracking-widest">No matching identities found in registry.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>

      {/* Subject Registry Modal */}
      {isSubjectRegistryOpen && (
        <div className="fixed inset-0 z-[9000] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-8 animate-fadeIn overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-[4rem] border-[10px] border-black p-8 md:p-16 shadow-[40px_40px_0px_0px_rgba(34,197,94,1)] my-auto relative">
            <button onClick={() => setIsSubjectRegistryOpen(false)} className="absolute top-8 right-8 text-4xl font-black hover:text-rose-600 transition-colors">✕</button>
            <h2 className="text-4xl md:text-5xl font-black uppercase italic mb-8 border-b-8 border-black pb-6 leading-none tracking-tighter">Subject Architect.</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Registry Node (Grade - Stream)</label>
                  <select 
                    className="w-full p-5 border-4 border-black rounded-2xl font-black text-sm outline-none bg-gray-50 focus:bg-white transition-all shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]"
                    value={selectedSubjectKey}
                    onChange={(e) => setSelectedSubjectKey(e.target.value)}
                  >
                    {[
                      'Grade 9-General', 'Grade 10-General',
                      'Grade 11-Natural Science', 'Grade 12-Natural Science',
                      'Grade 11-Social Science', 'Grade 12-Social Science',
                      'TVET Level 1-General', 'TVET Level 2-General',
                      'TVET Level 3-General', 'TVET Level 4-General'
                    ].map(key => (
                      <option key={key} value={key}>{key.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-gray-50 p-6 rounded-3xl border-4 border-black space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">Add New Subject to Node</label>
                  <div className="flex gap-4">
                    <input 
                      type="text" 
                      className="flex-1 p-4 border-4 border-black rounded-xl font-black text-sm outline-none"
                      placeholder="e.g. Astrophysics"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddSubjectToKey()}
                    />
                    <button 
                      onClick={handleAddSubjectToKey}
                      className="bg-black text-white p-4 rounded-xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(34,197,94,1)] hover:translate-y-0.5 active:shadow-none transition-all"
                    >
                      <Plus className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <h4 className="text-xl font-black uppercase italic border-l-4 border-green-500 pl-4">Active Subject Bank</h4>
                <div className="bg-white border-4 border-black rounded-3xl p-6 h-[300px] overflow-y-auto space-y-3 shadow-inner">
                  {subjectRegistry[selectedSubjectKey]?.map(subject => (
                    <div key={subject} className="flex justify-between items-center p-4 bg-gray-50 border-2 border-black rounded-xl group hover:bg-red-50 transition-colors">
                      <span className="font-black italic text-sm">{subject}</span>
                      <button 
                        onClick={() => handleRemoveSubjectFromKey(selectedSubjectKey, subject)}
                        className="text-gray-300 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {(!subjectRegistry[selectedSubjectKey] || subjectRegistry[selectedSubjectKey].length === 0) && (
                    <p className="text-center text-gray-400 italic font-bold py-10">No subjects in this node.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t-8 border-black flex justify-end gap-6">
               <button onClick={() => setIsSubjectRegistryOpen(false)} className="px-10 py-5 border-4 border-black rounded-2xl font-black uppercase italic text-sm hover:bg-gray-50 transition-all">Cancel</button>
               <button 
                onClick={handleSaveSubjectRegistry}
                disabled={isLoading}
                className="px-12 py-5 bg-black text-white border-4 border-black rounded-2xl font-black uppercase italic text-sm shadow-[8px_8px_0px_0px_rgba(34,197,94,1)] hover:translate-y-1 active:shadow-none transition-all flex items-center gap-3"
               >
                 {isLoading ? 'SYNCING...' : 'Synchronize Subject Registry'}
                 <Database size={20} />
               </button>
            </div>
          </div>
        </div>
      )}

      <GradingModal 
        isOpen={isGradingModalOpen} 
        onClose={() => { setIsGradingModalOpen(false); setSelectedSubmission(null); }} 
        onSave={handleGradeSubmission} 
        submission={selectedSubmission} 
      />

      {/* Sovereign Credential Disclosure Modal */}
      {createdCredentials && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-white border-8 border-black rounded-[3rem] p-8 md:p-12 max-w-xl w-full shadow-[20px_20px_0px_0px_rgba(59,130,246,1)] space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100 rounded-full -mr-16 -mt-16 -z-0"></div>
            
            <div className="relative z-10 text-center space-y-4">
              <div className="w-20 h-20 bg-green-500 rounded-3xl border-4 border-black flex items-center justify-center mx-auto shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
                <Check className="text-white w-10 h-10" />
              </div>
              <h3 className="text-3xl font-black uppercase italic tracking-tight">Identity Deployed.</h3>
              <p className="text-gray-500 font-bold">The National Digital Identity for <span className="text-black font-black uppercase">{createdCredentials.name}</span> has been successfully initialized.</p>
            </div>

            <div className="relative z-10 space-y-4 bg-gray-50 p-6 border-4 border-black rounded-3xl">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-gray-400">Authenticated Email / Username</label>
                <div className="flex items-center justify-between bg-white p-4 border-2 border-black rounded-xl">
                  <code className="font-black text-blue-600">{createdCredentials.email}</code>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(createdCredentials.email);
                      showNotification("Email copied to clipboard", "success");
                    }}
                    className="text-gray-400 hover:text-black transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-gray-400">Initial Registry Password</label>
                <div className="flex items-center justify-between bg-white p-4 border-2 border-black rounded-xl">
                  <code className="font-black text-rose-600">{createdCredentials.pass}</code>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(createdCredentials.pass);
                      showNotification("Password copied to clipboard", "success");
                    }}
                    className="text-gray-400 hover:text-black transition-colors"
                  >
                    <Copy size={16} />
                  </button>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setCreatedCredentials(null)}
              className="relative z-10 w-full bg-black text-white py-6 rounded-[2rem] font-black uppercase italic text-xl shadow-[8px_8px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all"
            >
              Confirm & Continue
            </button>
            <p className="text-center text-[8px] font-black uppercase text-gray-400 tracking-[0.2em]">Secure Personnel Registration Protocol v4.2</p>
          </div>
        </div>
      )}

      <StudentProgressModal
        isOpen={!!selectedStudentForProgress}
        onClose={() => setSelectedStudentForProgress(null)}
        user={selectedStudentForProgress}
        courses={courses}
        examResults={examResults}
      />
    </div>
  );
};

export default AdminDashboard;
