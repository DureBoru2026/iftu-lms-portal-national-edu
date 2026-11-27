
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, Sparkles, CheckCircle, Circle, PlayCircle, FileText, HelpCircle, Send, Trophy, Brain, Download, Check } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Course, Lesson, Question, Language, User, AssignmentSubmission } from '../types';
import { getLessonDeepDive, generateLessonCheckpoints } from '../services/geminiService';
import Markdown from 'react-markdown';
import { dbService } from '../services/dbService';
import LiveInterviewer from './LiveInterviewer';
import CertificatePortal from './CertificatePortal';
import VideoPlayer from './VideoPlayer';
import LessonCheckpoint from './LessonCheckpoint';
import { jsPDF } from 'jspdf';

const SovereignSkeleton: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`animate-pulse bg-gray-200 border-4 border-black/5 rounded-2xl ${className}`}>
    <div className="w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 translate-x-[-100%] animate-[shimmer_2s_infinite]"></div>
  </div>
);

interface SecurePDFViewerProps {
  url: string;
  title: string;
}

const SecurePDFViewer: React.FC<SecurePDFViewerProps> = ({ url, title }) => {
  const [loadError, setLoadError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    setIsLoaded(false);
    setLoadError(false);
  }, [url]);
  const secureUrl = url ? `${url}#toolbar=0&navpanes=0&scrollbar=0` : '';
  if (loadError || !url) {
    return (
      <div className="w-full h-[800px] bg-rose-50 border-8 border-black rounded-[3.5rem] flex flex-col items-center justify-center p-12 text-center space-y-8">
        <div className="text-9xl">📖</div>
        <h3 className="text-5xl font-black uppercase italic tracking-tighter text-rose-600">Secure Stream Failure</h3>
      </div>
    );
  }
  return (
    <div className="w-full h-[850px] bg-gray-200 border-8 border-black rounded-[3.5rem] shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] overflow-hidden relative group">
      {!isLoaded && (
        <div className="absolute inset-0 bg-white p-20 z-10 space-y-12 flex flex-col items-center justify-center">
           <div className="w-24 h-24 border-[10px] border-black border-t-blue-600 rounded-full animate-spin"></div>
           <p className="text-2xl font-black uppercase italic tracking-tighter animate-pulse">Establishing Sovereign Stream...</p>
        </div>
      )}
      <iframe src={secureUrl} className="w-full h-full border-none" title={title} onLoad={() => setIsLoaded(true)}></iframe>
    </div>
  );
};

interface LessonQuizProps {
  questions: Question[];
  onComplete: (score: number) => void;
  onCancel: () => void;
}

const LessonQuiz: React.FC<LessonQuizProps> = ({ questions, onComplete, onCancel }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [showResults, setShowResults] = useState(false);

  const currentQuestion = questions[currentIdx];

  const handleAnswer = (answer: number | string) => {
    setAnswers({ ...answers, [currentQuestion.id]: answer });
  };

  const nextQuestion = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      setShowResults(true);
    }
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.correctAnswer) correct++;
    });
    return Math.round((correct / questions.length) * 100);
  };

  if (showResults) {
    const score = calculateScore();
    return (
      <div className="bg-white p-12 rounded-[3rem] border-8 border-black shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] text-center space-y-8 animate-scaleIn">
        <div className="text-8xl">🎯</div>
        <h3 className="text-4xl font-black uppercase italic tracking-tighter">Quiz Complete!</h3>
        <div className="text-6xl font-black text-blue-600">{score}%</div>
        <p className="text-xl font-bold text-gray-500 uppercase tracking-widest">
          {score >= 70 ? 'Excellent Work! You have mastered this lesson.' : 'Good effort, but you might want to review the material again.'}
        </p>
        <div className="flex gap-4 justify-center">
          <button onClick={onCancel} className="px-8 py-4 bg-gray-100 border-4 border-black rounded-2xl font-black uppercase text-sm">Review Lesson</button>
          <button onClick={() => onComplete(score)} className="px-12 py-4 bg-black text-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(34,197,94,1)]">Continue →</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-12 rounded-[3rem] border-8 border-black shadow-[20px_20px_0px_0px_rgba(0,0,0,1)] space-y-8 animate-fadeIn">
      <div className="flex justify-between items-center border-b-4 border-black pb-4">
        <span className="text-xs font-black uppercase tracking-widest text-gray-400">Question {currentIdx + 1} of {questions.length}</span>
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <div key={i} className={`w-8 h-2 rounded-full border-2 border-black ${i <= currentIdx ? 'bg-blue-600' : 'bg-gray-100'}`}></div>
          ))}
        </div>
      </div>

      <h4 className="text-2xl md:text-3xl font-black leading-tight">{currentQuestion.text}</h4>

      <div className="grid gap-4">
        {currentQuestion.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            className={`w-full text-left p-6 rounded-2xl border-4 border-black font-black transition-all flex items-center gap-4 ${answers[currentQuestion.id] === i ? 'bg-blue-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' : 'bg-white hover:bg-gray-50'}`}
          >
            <span className="w-8 h-8 rounded-lg border-2 border-black flex items-center justify-center bg-black/10 text-xs">{String.fromCharCode(65 + i)}</span>
            {opt}
          </button>
        ))}
      </div>

      <div className="flex justify-between items-center pt-4">
        <button onClick={onCancel} className="text-xs font-black uppercase tracking-widest text-gray-400 hover:text-black transition-colors">Exit Quiz</button>
        <button 
          onClick={nextQuestion}
          disabled={answers[currentQuestion.id] === undefined}
          className={`px-10 py-4 rounded-2xl border-4 border-black font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all ${answers[currentQuestion.id] === undefined ? 'bg-gray-100 text-gray-400 shadow-none' : 'bg-yellow-400 hover:translate-y-1'}`}
        >
          {currentIdx === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
        </button>
      </div>
    </div>
  );
};

interface CourseViewerProps {
  course: Course;
  initialLessonId?: string;
  onClose: () => void;
  currentUser: User | null;
  onUserUpdate: (user: User) => void;
  language?: Language;
  onOpenTutor?: (content: string, title: string, prompt?: string) => void;
}

const CourseViewer: React.FC<CourseViewerProps> = ({ 
  course, 
  initialLessonId, 
  onClose, 
  currentUser,
  onUserUpdate,
  language = 'en',
  onOpenTutor
}) => {
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(
    course.lessons.find(l => l.id === initialLessonId) || course.lessons[0] || null
  );
  const [deepDive, setDeepDive] = useState<{ content: string; type: 'simpler' | 'advanced' | null }>({ content: '', type: null });
  const [isDeepDiving, setIsDeepDiving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showCertificate, setShowCertificate] = useState(false);
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);
  const [submission, setSubmission] = useState<AssignmentSubmission | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [showCompletionScreen, setShowCompletionScreen] = useState(false);
  const [showPrerequisiteLocked, setShowPrerequisiteLocked] = useState(false);
  const [lessonCheckpoints, setLessonCheckpoints] = useState<{ question: Partial<Question>, context: string }[]>([]);
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  const handleSynthesizeCheckpoints = async () => {
    if (!activeLesson || isSynthesizing) return;
    setIsSynthesizing(true);
    const checkpoints = await generateLessonCheckpoints(activeLesson.content, language as Language);
    setLessonCheckpoints(checkpoints);
    setIsSynthesizing(false);
  };

  const missingPrerequisites = useMemo(() => {
    if (!course.prerequisites || course.prerequisites.length === 0) return [];
    return course.prerequisites.filter(code => !currentUser?.completedCourses?.includes(code));
  }, [course.prerequisites, currentUser?.completedCourses]);

  useEffect(() => {
    if (missingPrerequisites.length > 0) {
      setShowPrerequisiteLocked(true);
    }
  }, [missingPrerequisites]);

  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'info' | 'error'; message: string } | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = (type: 'success' | 'info' | 'error', message: string) => {
    setStatusNotice({ type, message });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setStatusNotice(null), 3500);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const completedLessonIds = currentUser?.completedLessons || [];
  const rewardedLessonsRef = useRef<Set<string>>(new Set(completedLessonIds));

  useEffect(() => {
    (currentUser?.completedLessons || []).forEach(id => rewardedLessonsRef.current.add(id));
  }, [currentUser?.id, currentUser?.completedLessons]);

  const completedCourseLessonsCount = useMemo(
    () => course.lessons.filter(l => completedLessonIds.includes(l.id)).length,
    [course.lessons, completedLessonIds]
  );

  const isCourseComplete = course.lessons.length > 0 && completedCourseLessonsCount === course.lessons.length;

  const progressPercentage = useMemo(() => {
    if (course.lessons.length === 0) return 0;
    return Math.round((completedCourseLessonsCount / course.lessons.length) * 100);
  }, [course.lessons.length, completedCourseLessonsCount]);

  const getLessonIcon = (lesson: Lesson) => {
    switch (lesson.contentType) {
      case 'video': return <PlayCircle className="w-5 h-5" />;
      case 'assignment': return <Send className="w-5 h-5" />;
      case 'quiz': return <HelpCircle className="w-5 h-5" />;
      case 'tutor': return <Brain className="w-5 h-5" />;
      case 'document': return <FileText className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  useEffect(() => {
    const fetchSubmission = async () => {
      if (activeLesson?.contentType === 'assignment' && currentUser) {
        const sub = await dbService.fetchUserSubmission(activeLesson.id, currentUser.id);
        setSubmission(sub);
      } else {
        setSubmission(null);
      }
    };
    fetchSubmission();
  }, [activeLesson, currentUser]);

  const handleAssignmentSubmit = async () => {
    if (!activeLesson || !currentUser || !uploadFile) return;

    setIsSubmitting(true);
    try {
      // Simulate file upload - in a real app, this would be Firebase Storage
      const reader = new FileReader();
      reader.onloadend = async () => {
        const fileUrl = reader.result as string; // Data URL for simulation
        
        const newSubmission: AssignmentSubmission = {
          id: `sub-${Date.now()}`,
          assignmentId: activeLesson.id,
          studentId: currentUser.id,
          studentName: currentUser.name,
          submittedAt: new Date().toISOString(),
          fileUrl: fileUrl,
          status: 'submitted',
        };

        await dbService.syncSubmission(newSubmission);
        setSubmission(newSubmission);
        setUploadFile(null);
        showNotice('success', 'Assignment submitted successfully.');
        
        // Mark lesson as complete after submission
        handleFinish(100);
      };
      reader.readAsDataURL(uploadFile);
    } catch (error) {
      console.error("Submission failed:", error);
      showNotice('error', 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleLessonCompletion = async (lesson: Lesson) => {
    if (isSyncing) return;

    if (!currentUser) {
      showNotice('info', 'Please sign in to save your module completion progress.');
      return;
    }

    const wasCompleted = completedLessonIds.includes(lesson.id);
    const shouldAwardPoints = !wasCompleted && !rewardedLessonsRef.current.has(lesson.id);

    setIsSyncing(true);
    try {
      const updatedCompletedLessons = wasCompleted
        ? completedLessonIds.filter(id => id !== lesson.id)
        : Array.from(new Set([...completedLessonIds, lesson.id]));

      const allCompleted =
        course.lessons.length > 0 &&
        course.lessons.every(l => updatedCompletedLessons.includes(l.id));

      const existingCompletedCourses = currentUser.completedCourses || [];
      const updatedCompletedCourses = allCompleted
        ? Array.from(new Set([...existingCompletedCourses, course.code]))
        : existingCompletedCourses.filter(code => code !== course.code && code !== course.id);

      if (shouldAwardPoints) {
        rewardedLessonsRef.current.add(lesson.id);
      }

      const updatedUser: User = {
        ...currentUser,
        points: shouldAwardPoints ? currentUser.points + 50 : currentUser.points,
        completedLessons: updatedCompletedLessons,
        completedCourses: updatedCompletedCourses
      };

      onUserUpdate(updatedUser);
      await dbService.syncUser(updatedUser);

      if (!wasCompleted) {
        setJustCompletedId(lesson.id);
        setTimeout(() => setJustCompletedId(null), 2000);
        if (allCompleted) {
          confetti({
            particleCount: 120,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#009b44', '#ffcd00', '#ef3340', '#3b82f6']
          });
        }
      }
    } catch (error) {
      console.error('Failed to update completion status:', error);
      showNotice('error', 'Sync interrupted. Please check your connection and try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFinish = async (score?: number) => {
    if (!activeLesson || isSyncing) return;

    if (!currentUser) {
      showNotice('info', 'Please sign in to track your progress and earn points.');
      return;
    }

    // If lesson has a quiz and we haven't shown it yet, show it
    if (activeLesson.questions && activeLesson.questions.length > 0 && !showQuiz && !completedLessonIds.includes(activeLesson.id)) {
      setShowQuiz(true);
      return;
    }

    const points = score !== undefined ? Math.round(score / 2) : 50;
    const isAlreadyCompleted = completedLessonIds.includes(activeLesson.id);
    const shouldAwardPoints = !isAlreadyCompleted && !rewardedLessonsRef.current.has(activeLesson.id);

    setIsSyncing(true);
    try {
      const updatedCompletedLessons = Array.from(new Set([...completedLessonIds, activeLesson.id]));
      const courseDone =
        course.lessons.length > 0 &&
        course.lessons.every(l => updatedCompletedLessons.includes(l.id));
      const updatedCompletedCourses = courseDone
        ? Array.from(new Set([...(currentUser.completedCourses || []), course.code]))
        : (currentUser.completedCourses || []);

      if (shouldAwardPoints) {
        rewardedLessonsRef.current.add(activeLesson.id);
      }

      const updatedUser: User = { 
        ...currentUser, 
        points: shouldAwardPoints ? currentUser.points + points : currentUser.points, 
        completedLessons: updatedCompletedLessons, 
        completedCourses: updatedCompletedCourses 
      };

      onUserUpdate(updatedUser);
      await dbService.syncUser(updatedUser);

      setJustCompletedId(activeLesson.id);
      setShowQuiz(false);
      setTimeout(() => setJustCompletedId(null), 2000);

      const currentIdx = course.lessons.findIndex(l => l.id === activeLesson.id);
      if (currentIdx < course.lessons.length - 1) {
        setTimeout(() => {
          setActiveLesson(course.lessons[currentIdx + 1]);
          setDeepDive({ content: '', type: null });
          setLessonCheckpoints([]);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 1500);
      } else if (courseDone) {
        setTimeout(() => {
          setShowCompletionScreen(true);
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#009b44', '#ffcd00', '#ef3340', '#3b82f6']
          });
        }, 1500);
      } else {
        showNotice('success', 'Lesson completed!');
      }
    } catch (error) {
      console.error("Failed to sync completion:", error);
      showNotice('error', 'Sync interrupted. Please check your connection.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadSyllabus = () => {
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
  };

  const handleDeepDive = async (type: 'simpler' | 'advanced') => {
    if (!activeLesson || isDeepDiving) return;
    setIsDeepDiving(true);
    setDeepDive({ content: '', type });
    const response = await getLessonDeepDive(activeLesson.content, type, language as Language);
    setDeepDive({ content: response, type });
    setIsDeepDiving(false);
  };

  if (!activeLesson) {
    return (
      <div className="fixed inset-0 z-[200] bg-white flex flex-col items-center justify-center p-8 animate-fadeIn">
        <div className="max-w-xl w-full bg-white border-8 border-black rounded-[3rem] p-10 text-center space-y-6 shadow-[20px_20px_0px_0px_rgba(0,0,0,1)]">
          <div className="text-6xl">📚</div>
          <p className="text-xs font-black uppercase tracking-widest text-blue-600">{course.code} • {course.subject}</p>
          <h2 className="text-3xl font-black uppercase italic leading-tight">{course.title}</h2>
          <p className="text-sm font-bold text-gray-600">{course.description || 'Lessons are being prepared for this module.'}</p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <button
              onClick={handleDownloadSyllabus}
              className="px-6 py-3 bg-purple-600 text-white border-4 border-black rounded-2xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Syllabus
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-black text-white border-4 border-black rounded-2xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(59,130,246,1)]"
            >
              ← Return to Catalogue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] bg-white flex flex-col overflow-hidden animate-fadeIn no-select">
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[350] max-w-sm px-6 py-4 rounded-2xl border-4 border-black font-bold text-sm shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between gap-4 ${
            statusNotice.type === 'error'
              ? 'bg-rose-600 text-white'
              : statusNotice.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-300 text-black'
          }`}
        >
          <span>{statusNotice.message}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-xs font-black uppercase px-2 py-1 rounded-lg bg-black/15 hover:bg-black/25"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}
      {justCompletedId === activeLesson.id && (
        <div className="absolute top-32 md:top-36 left-1/2 -translate-x-1/2 z-[300] bg-emerald-600 text-white px-8 py-4 rounded-2xl border-4 border-black font-black uppercase text-lg shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-3">
          <span className="text-2xl bg-white text-emerald-600 rounded-full w-8 h-8 flex items-center justify-center">✓</span>
          Lesson Completed!
        </div>
      )}
      <div className="h-24 md:h-28 border-b-8 border-black flex items-center justify-between px-4 sm:px-8 md:px-12 bg-white z-20 relative gap-4">
        {/* Top Progress Strip */}
        <div
          role="progressbar"
          aria-valuenow={progressPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Course progress"
          className="absolute -bottom-2 left-0 w-full h-2 bg-gray-100 overflow-hidden z-30"
        >
          <div
            className={`h-full transition-all duration-500 ease-out ${isCourseComplete ? 'bg-emerald-500' : 'bg-blue-600'}`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Return to courses"
            className="w-12 h-12 md:w-14 md:h-14 flex-shrink-0 bg-gray-50 hover:bg-gray-100 border-4 border-black rounded-2xl flex items-center justify-center text-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
          >
            ←
          </button>
          <div className="flex flex-col min-w-0">
            <h2 className="text-lg sm:text-2xl md:text-3xl font-black uppercase tracking-tighter italic leading-none truncate">
              {course.title}
            </h2>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-[11px] font-bold text-gray-600 tracking-wide tabular-nums">
                {completedCourseLessonsCount} / {course.lessons.length} Lessons Completed
              </span>
              <span aria-hidden="true" className="text-gray-300">·</span>
              <span className={`text-[11px] font-black tabular-nums ${isCourseComplete ? 'text-emerald-700' : 'text-blue-700'}`}>
                {progressPercentage}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
          {/* Header Inline Progress Bar */}
          <div className="hidden xl:flex flex-col gap-1.5 w-52 px-4 py-2 bg-gray-50 border-4 border-black rounded-2xl">
            <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wide text-gray-700">
              <span>Journey</span>
              <span className={`tabular-nums ${isCourseComplete ? 'text-emerald-700' : 'text-blue-700'}`}>
                {completedCourseLessonsCount}/{course.lessons.length} ({progressPercentage}%)
              </span>
            </div>
            <div className="w-full h-3 bg-white border-2 border-black rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ease-out ${isCourseComplete ? 'bg-emerald-500' : 'bg-blue-600'}`}
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSyllabus}
            className="hidden md:flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white border-4 border-black px-5 py-3 rounded-2xl font-black uppercase text-xs shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5 transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
            title="Download Course Syllabus"
          >
            <Download className="w-4 h-4" />
            <span>Syllabus</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMobileSidebar(true)}
            aria-label="Open course modules and progress"
            className="lg:hidden min-w-[48px] h-12 px-3 bg-blue-600 text-white border-4 border-black rounded-2xl flex items-center justify-center gap-2 font-black text-xs tabular-nums shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            <Trophy className="w-5 h-5" />
            <span>{progressPercentage}%</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Mobile Sidebar Overlay */}
        {showMobileSidebar && (
          <div className="fixed inset-0 z-[400] lg:hidden">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowMobileSidebar(false)}></div>
            <div className="absolute left-0 top-0 bottom-0 w-[88%] max-w-sm bg-white border-r-8 border-black flex flex-col animate-slideInLeft">
               <div className="p-6 border-b-8 border-black bg-gray-50 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-black uppercase italic text-2xl">Modules</h3>
                    <button
                      type="button"
                      onClick={() => setShowMobileSidebar(false)}
                      aria-label="Close modules drawer"
                      className="w-11 h-11 flex items-center justify-center rounded-xl border-2 border-black bg-white text-xl font-black"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-black text-gray-700 tabular-nums">
                      <span>{completedCourseLessonsCount} of {course.lessons.length} Lessons</span>
                      <span className={isCourseComplete ? 'text-emerald-700' : 'text-blue-700'}>{progressPercentage}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={progressPercentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="w-full h-4 bg-white border-2 border-black rounded-full overflow-hidden"
                    >
                      <div
                        className={`h-full transition-all duration-500 ${isCourseComplete ? 'bg-emerald-500' : 'bg-blue-600'}`}
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                  </div>
               </div>
               <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {course.lessons.map((lesson, idx) => {
                    const isCompleted = completedLessonIds.includes(lesson.id);
                    const isActive = activeLesson.id === lesson.id;
                    return (
                      <div
                        key={lesson.id}
                        className={`w-full flex items-center gap-3 p-3 rounded-2xl border-4 font-black transition-all ${
                          isActive
                            ? 'bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(37,99,235,1)]'
                            : isCompleted
                              ? 'bg-emerald-50 border-emerald-500/40 text-gray-900'
                              : 'bg-white border-black/15 text-gray-900'
                        }`}
                      >
                        <label
                          className="relative flex-shrink-0 w-11 h-11 flex items-center justify-center cursor-pointer rounded-xl"
                          title={isCompleted ? 'Mark lesson incomplete' : 'Mark lesson complete'}
                        >
                          <input
                            type="checkbox"
                            checked={isCompleted}
                            disabled={isSyncing}
                            onChange={() => toggleLessonCompletion(lesson)}
                            aria-label={`Mark ${lesson.title} as ${isCompleted ? 'incomplete' : 'complete'}`}
                            className="sr-only peer"
                          />
                          <span
                            className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-blue-400 ${
                              isCompleted
                                ? 'bg-emerald-500 border-black text-white'
                                : isActive
                                  ? 'bg-gray-800 border-white/70 text-transparent hover:border-white'
                                  : 'bg-white border-black text-transparent hover:bg-gray-100'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveLesson(lesson);
                            setShowMobileSidebar(false);
                            setDeepDive({ content: '', type: null });
                            setShowQuiz(false);
                            setShowCompletionScreen(false);
                            setLessonCheckpoints([]);
                          }}
                          className="flex-1 min-w-0 text-left py-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                        >
                          <div className={`text-[10px] font-black uppercase tracking-wider ${isActive ? 'text-blue-300' : 'text-gray-500'}`}>
                            Lesson {String(idx + 1).padStart(2, '0')} · {isCompleted ? 'Completed' : 'Pending'}
                          </div>
                          <div className="font-black text-sm truncate uppercase tracking-tight">{lesson.title}</div>
                          <div className={`text-[10px] font-bold uppercase tracking-widest tabular-nums ${isActive ? 'text-gray-300' : 'text-gray-500'}`}>
                            {lesson.duration || '5m'}
                          </div>
                        </button>
                      </div>
                    );
                  })}
               </div>
            </div>
          </div>
        )}

        {/* Sticky Sidebar Navigation (Desktop) */}
        <div className="hidden lg:flex w-96 border-r-8 border-black flex-col bg-white overflow-hidden">
          <div className="p-7 border-b-8 border-black space-y-5 bg-gray-50/70">
            <div className="flex items-center justify-between">
              <h3 className="font-black uppercase italic text-xl tracking-tighter">Course Progress</h3>
              <span className={`text-xl font-black tabular-nums ${isCourseComplete ? 'text-emerald-700' : 'text-blue-700'}`}>
                {progressPercentage}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progressPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course completion progress"
              className="w-full h-6 bg-white border-4 border-black rounded-full overflow-hidden p-0.5"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${isCourseComplete ? 'bg-emerald-500' : 'bg-blue-600'}`}
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            {course.lessons.length > 0 && course.lessons.length <= 12 && (
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {course.lessons.map(lesson => {
                  const done = completedLessonIds.includes(lesson.id);
                  return (
                    <div
                      key={lesson.id}
                      className={`h-2 flex-1 rounded-full border border-black/30 transition-colors ${
                        done ? 'bg-emerald-500' : 'bg-gray-200'
                      }`}
                    />
                  );
                })}
              </div>
            )}
            <div className="flex items-center justify-between text-xs font-bold text-gray-600 uppercase tracking-wider tabular-nums">
              <span className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                {completedCourseLessonsCount} of {course.lessons.length} Lessons
              </span>
              <span>{isCourseComplete ? 'Complete' : `${course.lessons.length - completedCourseLessonsCount} Remaining`}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-3 custom-scrollbar">
            {course.lessons.map((lesson, idx) => {
              const isCompleted = completedLessonIds.includes(lesson.id);
              const isActive = activeLesson.id === lesson.id && !showCompletionScreen;

              return (
                <div
                  key={lesson.id}
                  className={`
                    w-full group relative flex items-center gap-2.5 p-3.5 rounded-2xl border-4 transition-all
                    ${isActive
                      ? 'bg-black text-white border-black shadow-[6px_6px_0px_0px_rgba(37,99,235,1)] translate-x-1'
                      : isCompleted
                        ? 'bg-emerald-50 border-emerald-500/40 hover:border-black'
                        : 'bg-white border-black/10 hover:border-black hover:bg-gray-50'
                    }
                  `}
                >
                  {/* Completion Status Checkbox */}
                  <label
                    className="relative flex-shrink-0 w-10 h-10 flex items-center justify-center cursor-pointer rounded-xl"
                    title={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                  >
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      disabled={isSyncing}
                      onChange={() => toggleLessonCompletion(lesson)}
                      aria-label={`Mark ${lesson.title} as ${isCompleted ? 'incomplete' : 'complete'}`}
                      className="sr-only peer"
                    />
                    <span
                      className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all peer-focus-visible:ring-4 peer-focus-visible:ring-blue-400 ${
                        isCompleted
                          ? 'bg-emerald-500 border-black text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                          : isActive
                            ? 'bg-gray-800 border-white/70 text-transparent hover:border-white'
                            : 'bg-white border-black text-transparent hover:bg-gray-100'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  </label>

                  {/* Lesson Selection Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLesson(lesson);
                      setDeepDive({ content: '', type: null });
                      setShowQuiz(false);
                      setShowCompletionScreen(false);
                      setLessonCheckpoints([]);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left py-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <div
                      className={`
                        flex-shrink-0 w-9 h-9 rounded-xl border-2 flex items-center justify-center transition-colors
                        ${isActive
                          ? 'bg-blue-600 border-white text-white'
                          : isCompleted
                            ? 'bg-emerald-100 border-emerald-600/30 text-emerald-700'
                            : 'bg-gray-100 border-gray-200 text-gray-500'
                        }
                      `}
                    >
                      {getLessonIcon(lesson)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className={`text-[10px] uppercase tracking-[0.15em] font-black pb-0.5 flex items-center gap-1.5 ${isActive ? 'text-blue-300' : 'text-gray-500'}`}>
                        <span>Module {String(idx + 1).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isCompleted ? (isActive ? 'text-emerald-300' : 'text-emerald-700') : ''}>
                          {isCompleted ? 'Completed' : 'Incomplete'}
                        </span>
                      </div>
                      <div className="flex justify-between items-end gap-2">
                        <div className="font-black text-sm truncate uppercase tracking-tight">
                          {lesson.title}
                        </div>
                        <div className={`text-[10px] font-black tabular-nums flex-shrink-0 ${isActive ? 'text-blue-200' : 'text-gray-500'}`}>
                          {lesson.duration || '5m'}
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="p-8 border-t-8 border-black bg-gray-50">
            {isCourseComplete ? (
              <button 
                onClick={() => setShowCompletionScreen(true)}
                className="w-full p-6 bg-yellow-400 border-4 border-black rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-none transition-all flex items-center justify-center gap-3"
              >
                <span>🎓</span> Claim Achievement
              </button>
            ) : (
              <div className="p-5 bg-white border-4 border-black rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center border-2 border-black">
                  <PlayCircle className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase text-gray-400">Up Next</div>
                  <div className="text-xs font-black uppercase truncate max-w-[150px]">
                    {course.lessons.find(l => !completedLessonIds.includes(l.id))?.title || 'Finish Up!'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#f0f2f5] p-6 md:p-12 custom-scrollbar">
          <div className="max-w-5xl mx-auto space-y-12 pb-24">
              {showPrerequisiteLocked ? (
                <div className="bg-white p-12 md:p-24 rounded-[5rem] border-8 border-black shadow-[30px_30px_0px_0px_rgba(239,51,64,1)] text-center space-y-12 animate-scaleIn">
                  <div className="text-9xl">🔒</div>
                  <div className="space-y-4">
                    <h2 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter text-rose-900 leading-none">Access <br/>Denied.</h2>
                    <p className="text-2xl font-bold text-gray-500 uppercase tracking-widest">Sovereign clearance level insufficient for this module.</p>
                  </div>
                  <div className="bg-rose-50 border-4 border-black p-8 rounded-3xl space-y-6">
                    <h4 className="text-xl font-black uppercase italic text-rose-600">Missing Prerequisites:</h4>
                    <div className="flex flex-wrap gap-4 justify-center">
                      {missingPrerequisites.map(code => (
                        <div key={code} className="px-6 py-3 bg-black text-white border-2 border-black rounded-xl font-black uppercase text-sm">
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>
                  <button 
                    onClick={onClose}
                    className="px-12 py-8 bg-black text-white rounded-[2.5rem] border-8 border-black font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all"
                  >
                    Return to Catalog
                  </button>
                </div>
              ) : showCompletionScreen ? (
              <div className="bg-white p-12 md:p-24 rounded-[5rem] border-8 border-black shadow-[30px_30px_0px_0px_rgba(34,197,94,1)] text-center space-y-12 animate-scaleIn">
                <div className="text-9xl">🏆</div>
                <div className="space-y-4">
                  <h2 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter text-blue-900 leading-none">Course <br/>Mastered!</h2>
                  <p className="text-2xl font-bold text-gray-500 uppercase tracking-widest">You have successfully cataloged all knowledge modules.</p>
                </div>
                <div className="flex flex-col md:flex-row gap-6 justify-center">
                  <button 
                    onClick={() => setShowCertificate(true)}
                    className="px-12 py-8 bg-[#00D05A] text-white rounded-[2.5rem] border-8 border-black font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all"
                  >
                    Claim Official Certificate →
                  </button>
                  <button 
                    onClick={() => setShowCompletionScreen(false)}
                    className="px-12 py-8 bg-white text-black rounded-[2.5rem] border-8 border-black font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-y-2 transition-all"
                  >
                    Review Lessons
                  </button>
                </div>
              </div>
            ) : showQuiz && activeLesson.questions ? (
              <LessonQuiz 
                questions={activeLesson.questions} 
                onComplete={handleFinish} 
                onCancel={() => setShowQuiz(false)} 
              />
            ) : (
              <>
                {/* Conditional Rendering for TVET Oral Assessment or Standard Content */}
            {activeLesson.id.includes('oral') ? (
              <LiveInterviewer topic={activeLesson.title} onComplete={handleFinish} onCancel={onClose} />
            ) : (
              <>
                {activeLesson.contentType === 'video' ? (
                  <VideoPlayer 
                    src={activeLesson.videoUrl || ''} 
                    title={activeLesson.title} 
                    onEnded={() => handleFinish()}
                  />
                ) : activeLesson.contentType === 'assignment' ? (
                  <div className="w-full bg-white border-8 border-black rounded-[3.5rem] p-12 md:p-20 shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] space-y-10">
                    <div className="flex items-center gap-8 border-b-8 border-black pb-8">
                       <div className="w-24 h-24 bg-purple-600 text-white rounded-3xl border-4 border-black flex items-center justify-center text-5xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">📝</div>
                       <div>
                         <h3 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter">Assignment Portal</h3>
                         <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">Submit your work for evaluation</p>
                       </div>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-2xl font-black uppercase italic">Task Description</h4>
                      <div className="prose prose-xl max-w-none text-gray-700 bg-gray-50 p-8 rounded-3xl border-4 border-black">
                        <Markdown>{activeLesson.content}</Markdown>
                      </div>
                    </div>

                    {submission ? (
                      <div className="bg-green-50 border-4 border-green-600 p-8 rounded-3xl space-y-4">
                        <div className="flex items-center gap-4 text-green-700">
                          <span className="text-3xl">✓</span>
                          <h5 className="text-xl font-black uppercase italic">Work Submitted</h5>
                        </div>
                        <div className="flex justify-between items-center bg-white p-4 rounded-xl border-2 border-green-200">
                          <p className="font-bold text-sm">Submitted on: {new Date(submission.submittedAt).toLocaleDateString()} | Duration: {activeLesson.duration}</p>
                          <a href={submission.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-black uppercase text-xs hover:underline">View Submission</a>
                        </div>
                        {submission.grade !== undefined && (
                          <div className="mt-6 p-6 bg-white border-4 border-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                            <h6 className="text-lg font-black uppercase italic mb-2">Evaluation Result</h6>
                            <div className="flex items-center gap-4">
                              <span className="text-4xl font-black text-purple-600">{submission.grade}%</span>
                              <p className="text-sm font-bold text-gray-500 italic">"{submission.feedback || 'No feedback provided.'}"</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-8">
                        <div className="p-12 border-4 border-dashed border-black rounded-[3rem] bg-gray-50 flex flex-col items-center justify-center space-y-6 text-center">
                          <div className="text-6xl">📤</div>
                          <div>
                            <p className="text-xl font-black uppercase italic">Upload your work</p>
                            <p className="text-xs font-bold text-gray-400 uppercase">PDF, DOCX, or ZIP (Max 10MB)</p>
                          </div>
                          <input 
                            type="file" 
                            id="assignment-upload" 
                            className="hidden" 
                            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                          />
                          <label 
                            htmlFor="assignment-upload" 
                            className="px-10 py-4 bg-white border-4 border-black rounded-2xl font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-pointer hover:translate-y-1 transition-all"
                          >
                            {uploadFile ? uploadFile.name : 'Select File'}
                          </label>
                        </div>

                        <button 
                          onClick={handleAssignmentSubmit}
                          disabled={!uploadFile || isSubmitting}
                          className={`w-full py-8 rounded-[2.5rem] border-8 border-black font-black uppercase text-2xl shadow-[12px_12px_0px_0px_rgba(147,51,234,1)] transition-all ${!uploadFile || isSubmitting ? 'bg-gray-200 text-gray-400 shadow-none' : 'bg-purple-600 text-white hover:translate-y-2'}`}
                        >
                          {isSubmitting ? 'Transmitting...' : 'Deploy Submission →'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : activeLesson.contentType === 'tutor' ? (
                  <div className="w-full bg-indigo-50 border-8 border-black rounded-[3.5rem] p-12 md:p-20 shadow-[25px_25px_0px_0px_rgba(79,70,229,1)] space-y-12 animate-fadeIn">
                    <div className="text-center space-y-6">
                       <div className="w-32 h-32 bg-indigo-600 text-white rounded-[2.5rem] border-4 border-black flex items-center justify-center text-6xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] mx-auto animate-pulse">🤖</div>
                       <h3 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter">AI Tutor Interactive Module</h3>
                       <p className="text-xl font-bold text-gray-500 uppercase tracking-widest max-w-2xl mx-auto">
                         This specialized module is supervised by IFTU's National AI. You will engage in a deep-dive dialogue about the topic below.
                       </p>
                    </div>
                    <div className="bg-white border-4 border-black p-8 rounded-3xl space-y-6">
                       <h4 className="text-2xl font-black uppercase italic text-indigo-600">Module Context: {activeLesson.title}</h4>
                       <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed font-medium line-clamp-4">
                         <Markdown>{activeLesson.content}</Markdown>
                       </div>
                    </div>
                    <button 
                      onClick={() => onOpenTutor?.(activeLesson.content, activeLesson.title, `You are acting as a specialized tutor for the lesson: ${activeLesson.title}. The student is currently studying: ${activeLesson.content}. Please help them understand these concepts deeply, provide examples, and walk them through any kinematic calculations they might find difficult. Stay focused on Linear Motion unless they ask for broader applications.`)}
                      className="w-full py-10 bg-indigo-600 text-white rounded-[3rem] border-8 border-black font-black uppercase text-3xl shadow-[15px_15px_0px_0px_rgba(34,197,94,1)] hover:translate-y-2 transition-all flex items-center justify-center gap-6"
                    >
                      <Brain size={48} />
                      Initiate AI Session →
                    </button>
                    <p className="text-center text-[10px] font-black uppercase text-gray-400 tracking-[0.3em]">Authorized by IFTU National AI Lab</p>
                  </div>
                ) : activeLesson.contentType === 'document' ? (
                  <div className="w-full bg-white border-8 border-black rounded-[3.5rem] p-12 md:p-20 shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] space-y-10">
                    <div className="flex items-center gap-8 border-b-8 border-black pb-8">
                       <div className="w-24 h-24 bg-blue-600 text-white rounded-3xl border-4 border-black flex items-center justify-center text-5xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">📚</div>
                       <div>
                         <h3 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter">Lesson Resource</h3>
                         <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">Download or view lesson materials</p>
                       </div>
                    </div>

                    <div className="space-y-8">
                      <div className="p-12 border-4 border-black rounded-[3rem] bg-gray-50 flex flex-col items-center justify-center space-y-6 text-center">
                        <div className="text-8xl">📄</div>
                        <h4 className="text-3xl font-black uppercase italic">{activeLesson.fileName || 'Lesson Document'}</h4>
                        <a 
                          href={activeLesson.fileUrl} 
                          download={activeLesson.fileName || 'lesson-document'}
                          className="px-12 py-6 bg-black text-white border-4 border-black rounded-2xl font-black uppercase text-lg shadow-[8px_8px_0px_0px_rgba(59,130,246,1)] hover:translate-y-1 transition-all"
                        >
                          📥 Download Document
                        </a>
                      </div>
                      
                      {activeLesson.fileName?.toLowerCase().endsWith('.pdf') && (
                        <SecurePDFViewer url={activeLesson.fileUrl || ''} title={activeLesson.title} />
                      )}
                    </div>
                  </div>
                ) : (
                  <SecurePDFViewer url={activeLesson.pdfUrl || ''} title={activeLesson.title} />
                )}
                
                <div className="bg-white p-10 md:p-20 rounded-[4rem] border-8 border-black shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] space-y-12">
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                      <div className="space-y-4">
                        <h1 className="text-4xl sm:text-5xl md:text-7xl font-black uppercase tracking-tighter italic leading-none">
                          {activeLesson.title}
                        </h1>
                        <label
                          className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border-4 border-black font-black uppercase text-xs cursor-pointer transition-all select-none ${
                            completedLessonIds.includes(activeLesson.id)
                              ? 'bg-emerald-500 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
                              : 'bg-gray-50 text-gray-900 hover:bg-gray-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={completedLessonIds.includes(activeLesson.id)}
                            disabled={isSyncing}
                            onChange={() => toggleLessonCompletion(activeLesson)}
                            className="sr-only peer"
                          />
                          <span
                            className={`w-6 h-6 rounded-md border-2 border-black flex items-center justify-center peer-focus-visible:ring-4 peer-focus-visible:ring-blue-400 ${
                              completedLessonIds.includes(activeLesson.id)
                                ? 'bg-white text-emerald-600'
                                : 'bg-white text-transparent'
                            }`}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </span>
                          <span>
                            {completedLessonIds.includes(activeLesson.id)
                              ? 'Completion Status: Completed'
                              : 'Mark Module Complete'}
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center gap-4 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenTutor && activeLesson) {
                              onOpenTutor(activeLesson.content, activeLesson.title);
                            }
                          }}
                          className="flex flex-col items-center gap-2 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem] border-4 border-black bg-blue-600 text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-none transition-all"
                        >
                          <Brain size={24} />
                          <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-center">Ask AI <br className="hidden md:block"/>Tutor</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSynthesizeCheckpoints}
                          disabled={isSynthesizing || lessonCheckpoints.length > 0}
                          className={`flex flex-col items-center gap-2 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem] border-4 border-black transition-all ${isSynthesizing ? 'bg-gray-100' : lessonCheckpoints.length > 0 ? 'bg-green-500 text-white' : 'bg-indigo-600 text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-none'}`}
                        >
                          {isSynthesizing ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-4 border-black border-t-transparent rounded-full animate-spin"></div>
                              <span className="text-[10px] font-black uppercase tracking-widest hidden md:inline">Synthesizing...</span>
                            </div>
                          ) : lessonCheckpoints.length > 0 ? (
                            <>
                              <CheckCircle className="w-5 h-5 md:w-6 md:h-6" />
                              <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">Active</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-5 h-5 md:w-6 md:h-6" />
                              <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-center">Interactive <br className="hidden md:block"/>Mode</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      <button
                        type="button"
                        onClick={() => handleDeepDive('simpler')}
                        className="flex items-center gap-2 bg-yellow-400 border-4 border-black px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all hover:bg-yellow-300"
                      >
                        <Sparkles className="w-4 h-4" />
                        Explain This Simply
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeepDive('advanced')}
                        className="bg-blue-600 text-white border-4 border-black px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 transition-all hover:bg-blue-500"
                      >
                        Advanced Context
                      </button>
                    </div>
                  </div>
                  <div className="prose prose-2xl max-w-none text-gray-700 leading-relaxed">
                    {lessonCheckpoints.length > 0 ? (
                      activeLesson.content.split('\n\n').map((para, pIdx) => (
                        <React.Fragment key={pIdx}>
                          <div className="mb-8">
                            <Markdown>{para}</Markdown>
                          </div>
                          {/* Inject checkpoint after roughly 1/3rd intervals of content */}
                          {pIdx === Math.floor(activeLesson.content.split('\n\n').length / 3) && lessonCheckpoints[0] && (
                            <LessonCheckpoint 
                              checkpoint={lessonCheckpoints[0]} 
                              onCorrect={(pts) => { if (currentUser) onUserUpdate({ ...currentUser, points: currentUser.points + pts }); }} 
                            />
                          )}
                          {pIdx === Math.floor(2 * activeLesson.content.split('\n\n').length / 3) && lessonCheckpoints[1] && (
                            <LessonCheckpoint 
                              checkpoint={lessonCheckpoints[1]} 
                              onCorrect={(pts) => { if (currentUser) onUserUpdate({ ...currentUser, points: currentUser.points + pts }); }} 
                            />
                          )}
                        </React.Fragment>
                      ))
                    ) : (
                      <Markdown>{activeLesson.content}</Markdown>
                    )}
                  </div>
                  <div className="pt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleFinish()}
                      disabled={isSyncing}
                      className={`px-12 sm:px-20 py-7 rounded-[2.5rem] border-8 border-black font-black uppercase text-xl sm:text-2xl transition-all duration-300 ${
                        !currentUser
                          ? 'bg-gray-200 text-gray-600 shadow-none'
                          : completedLessonIds.includes(activeLesson.id)
                            ? `bg-emerald-600 text-white shadow-none cursor-default ${justCompletedId === activeLesson.id ? 'scale-105' : ''}`
                            : 'bg-black text-white shadow-[12px_12px_0px_0px_rgba(34,197,94,1)] hover:translate-y-1'
                      }`}
                    >
                      {isSyncing ? 'Syncing...' : !currentUser ? 'Sign In to Track Progress' : completedLessonIds.includes(activeLesson.id) ? (
                        <span className="flex items-center gap-4">
                          Lesson Completed
                          <span className="inline-block">✓</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-4">
                          Mark as Complete & Claim 50 Points →
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {(deepDive.type || isDeepDiving) && (
                  <div className="bg-blue-50 border-8 border-black rounded-[4rem] p-12 md:p-20 shadow-[25px_25px_0px_0px_rgba(59,130,246,1)] relative">
                    <button 
                      onClick={() => setDeepDive({ content: '', type: null })}
                      className="absolute top-8 right-8 w-12 h-12 bg-white border-4 border-black rounded-xl flex items-center justify-center text-xl hover:bg-gray-100 transition-colors"
                    >
                      ✕
                    </button>
                    <h4 className="text-4xl font-black uppercase italic mb-8">{deepDive.type === 'simpler' ? 'Simpler logic' : 'Advanced context'}</h4>
                    {isDeepDiving ? <p className="animate-pulse">Synthesizing...</p> : <p className="text-2xl leading-relaxed italic">{deepDive.content}</p>}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  </div>
      {showCertificate && currentUser && (
        <CertificatePortal 
          user={currentUser} 
          course={course} 
          onClose={() => { setShowCertificate(false); onClose(); }} 
        />
      )}
    </div>
  );
};

export default CourseViewer;
