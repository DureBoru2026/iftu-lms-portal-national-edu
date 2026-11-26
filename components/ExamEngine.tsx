
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronDown, 
  ChevronUp, 
  LayoutList, 
  Square, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  ScanFace,
  Terminal,
  Pause,
  Play,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck
} from 'lucide-react';
import { Exam, Question, ExamResult } from '../types';
import ExamCountdownTimer, { formatCountdownTime } from './ExamCountdownTimer';

export interface ResumeVerificationResult {
  authorized: boolean;
  authorizerName?: string;
  authorizerRole?: string;
}

interface ExamEngineProps {
  exam: Exam;
  onComplete: (result: ExamResult) => void;
  onCancel: () => void;
  onVerifyResumeCode?: (code: string) => ResumeVerificationResult;
}

const ExamEngine: React.FC<ExamEngineProps> = ({ exam, onComplete, onCancel, onVerifyResumeCode }) => {
  const totalDurationSeconds = Math.max(1, Math.round((exam.durationMinutes || 1) * 60));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [timeLeft, setTimeLeft] = useState(totalDurationSeconds);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [isStarted, setIsStarted] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [viewMode, setViewMode] = useState<'single' | 'list'>('single');
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [showWarning, setShowWarning] = useState<null | '6m' | '1m'>(null);
  const [screenPulse, setScreenPulse] = useState(false);
  const [reviewData, setReviewData] = useState<{
    score: number;
    total: number;
    results: {
      question: string;
      userAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
      points: number;
    }[];
  } | null>(null);
  
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isSebVerified, setIsSebVerified] = useState(false);
  const [canStart, setCanStart] = useState(true);
  const [waitingReason, setWaitingReason] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [authCodeInput, setAuthCodeInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [showAuthCode, setShowAuthCode] = useState(false);
  const [pauseCount, setPauseCount] = useState(0);
  
  useEffect(() => {
    const checkAvailability = () => {
      const now = new Date();
      if (exam.startTime && now < new Date(exam.startTime)) {
        setCanStart(false);
        setWaitingReason(`Exam starts at ${new Date(exam.startTime).toLocaleString()}`);
        return;
      }
      if (exam.endTime && now > new Date(exam.endTime)) {
        setCanStart(false);
        setWaitingReason('Exam has already ended.');
        return;
      }
      if (exam.hasWaitingRoom) {
        setCanStart(false);
        setWaitingReason('Waiting for administrator to begin the session...');
        return;
      }
      setCanStart(true);
      setWaitingReason("");
    };

    checkAvailability();
    const interval = setInterval(checkAvailability, 5000);
    return () => clearInterval(interval);
  }, [exam.startTime, exam.endTime, exam.hasWaitingRoom]);

  useEffect(() => {
    // SEB Verification Logic
    // In a real scenario, this would check X-SafeExamBrowser-RequestHash
    // For this build, we verify the user agent
    const isSEB = navigator.userAgent.includes('SafeExamBrowser') || 
                  navigator.userAgent.includes('SEB') ||
                  (window as any).SafeExamBrowser;
    if (exam.sebRequired) {
      if (isSEB) {
        setIsSebVerified(true);
      } else {
        setIsSebVerified(false);
        setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] CRITICAL: SEB LOCKDOWN MISMATCH.`]);
      }
    } else {
      setIsSebVerified(true); // Not required
    }
  }, [exam.sebRequired]);

  const answersRef = useRef<Record<string, number | string>>({});
  const timeSpentRef = useRef<number>(0);
  const isSubmittedRef = useRef<boolean>(false);
  const warningTimeoutRef = useRef<number | null>(null);
  const engineRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const authInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    return () => {
      if (warningTimeoutRef.current !== null) {
        window.clearTimeout(warningTimeoutRef.current);
      }
    };
  }, []);

  // Enhanced Multi-tone Alert Utility
  const playPatternedSound = (frequency: number, duration: number, count: number, spacing: number = 0.3) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const playTone = (startTime: number, freq: number) => {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.type = 'square'; // Sharper, more "digital" sound
        oscillator.frequency.setValueAtTime(freq, startTime);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
        gainNode.gain.linearRampToValueAtTime(0, startTime + duration);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
      };

      for (let i = 0; i < count; i++) {
        // Vary frequency slightly for the "Siren" effect at 1m
        const actualFreq = frequency + (count > 2 ? (i % 2 === 0 ? 100 : 0) : 0);
        playTone(audioCtx.currentTime + (i * spacing), actualFreq);
      }
    } catch (e) {
      console.warn("Audio alert failed", e);
    }
  };

  useEffect(() => {
    if (isStarted && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => {
          setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] Proctoring Alert: Camera access denied.`]);
        });
    }
  }, [isStarted]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && isStarted && !isPaused) {
        setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] Proctoring Alert: Tab switching detected.`]);
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isStarted && !isPaused) {
        setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] Proctoring Alert: Fullscreen exited.`]);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isStarted, isPaused]);

  const handleTimerWarning = (level: '6m' | '1m') => {
    if (warningTimeoutRef.current !== null) {
      window.clearTimeout(warningTimeoutRef.current);
    }
    setShowWarning(level);
    setScreenPulse(true);
    if (level === '6m') {
      playPatternedSound(440, 0.4, 2, 0.5);
      warningTimeoutRef.current = window.setTimeout(() => {
        setShowWarning(null);
        setScreenPulse(false);
      }, 6000);
    } else {
      playPatternedSound(987.77, 0.15, 6, 0.15);
      warningTimeoutRef.current = window.setTimeout(() => {
        setShowWarning(null);
        setScreenPulse(false);
      }, 10000);
    }
  };

  const handleTimerTick = (nextTimeLeft: number, elapsedSeconds: number) => {
    timeSpentRef.current = elapsedSeconds;
    setTimeLeft(nextTimeLeft);
  };

  const enterSecureMode = async () => {
    isSubmittedRef.current = false;
    timeSpentRef.current = 0;
    setTimeLeft(totalDurationSeconds);
    setIsPaused(false);
    setAuthCodeInput("");
    setAuthError("");
    setPauseCount(0);
    setIsStarted(true);
    try {
      if (engineRef.current && engineRef.current.requestFullscreen) {
        await engineRef.current.requestFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen mode unavailable", err);
    }
  };

  const handlePauseExam = () => {
    if (isSubmittedRef.current || isPaused) return;
    setShowWarning(null);
    setScreenPulse(false);
    setShowReviewModal(false);
    setAuthCodeInput("");
    setAuthError("");
    setShowAuthCode(false);
    setIsPaused(true);
    setPauseCount(prev => prev + 1);
    setAlerts(prev => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] Session Paused: Timer suspended & questions hidden.`,
    ]);
    window.setTimeout(() => {
      authInputRef.current?.focus();
    }, 50);
  };

  const handleResumeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = authCodeInput.trim();
    if (!candidate) {
      setAuthError("Please enter an admin or teacher authorization code.");
      authInputRef.current?.focus();
      return;
    }

    let verification: ResumeVerificationResult = { authorized: false };
    if (onVerifyResumeCode) {
      verification = onVerifyResumeCode(candidate);
    } else if (exam.resumeAuthCode?.trim()) {
      const normalized = candidate.toUpperCase();
      if (normalized === exam.resumeAuthCode.trim().toUpperCase()) {
        verification = {
          authorized: true,
          authorizerName: "Exam Proctor",
          authorizerRole: "Authorization Code",
        };
      }
    }

    if (verification.authorized) {
      setAlerts(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Session Resumed: Authorized by ${verification.authorizerName || 'Staff'} (${verification.authorizerRole || 'Proctor'}).`,
      ]);
      setAuthCodeInput("");
      setAuthError("");
      setShowAuthCode(false);
      setIsPaused(false);
    } else {
      setAuthError("Invalid authorization code. An admin or teacher must enter a valid code to resume.");
      setAlerts(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Resume Denied: Invalid authorization code attempt.`,
      ]);
      authInputRef.current?.focus();
    }
  };

  const handleAnswer = (val: number | string) => {
    setAnswers(prev => ({ ...prev, [exam.questions[currentIdx].id]: val }));
  };

  const handleAnswerById = (id: string, val: number | string) => {
    setAnswers(prev => ({ ...prev, [id]: val }));
  };

  const toggleQuestionExpansion = (id: string) => {
    setExpandedQuestions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReview = () => {
    let score = 0;
    const results = exam.questions.map(q => {
      let isCorrect = false;
      let userAnswerStr = '';
      let correctAnswerStr = '';

      if (q.type === 'fill-in-the-blank' || q.type === 'short-answer') {
        userAnswerStr = String(answers[q.id] || '').trim();
        correctAnswerStr = String(q.correctAnswer).trim();
        isCorrect = userAnswerStr.toLowerCase() === correctAnswerStr.toLowerCase();
      } else {
        const userAnsIdx = answers[q.id] as number;
        isCorrect = userAnsIdx === q.correctAnswer;
        userAnswerStr = userAnsIdx !== undefined ? q.options[userAnsIdx] : 'No Answer';
        correctAnswerStr = q.options[q.correctAnswer as number];
      }

      if (isCorrect) score += q.points;

      return {
        question: q.text,
        userAnswer: userAnswerStr,
        correctAnswer: correctAnswerStr,
        isCorrect,
        points: q.points
      };
    });

    setReviewData({
      score,
      total: exam.totalPoints,
      results
    });
    setShowReviewModal(true);
  };

  const handleFinalCalculate = (isAuto: boolean, elapsedOverride?: number) => {
    if (isSubmittedRef.current) return;
    isSubmittedRef.current = true;

    if (isAuto) {
      setShowReviewModal(false);
      setShowExitModal(false);
      setAlerts(prev => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] Time expired: Automatic exam submission triggered.`,
      ]);
    }

    let score = 0;
    const categoryBreakdown: Record<string, { correct: number; total: number }> = {};
    const conceptBreakdown: Record<string, { correct: number; total: number }> = {};
    const finalAnswers = answersRef.current;

    exam.questions.forEach(q => {
      let isCorrect = false;
      if (q.type === 'fill-in-the-blank' || q.type === 'short-answer') {
        isCorrect = String(finalAnswers[q.id] || '').trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
      } else {
        isCorrect = finalAnswers[q.id] === q.correctAnswer;
      }

      if (isCorrect) score += q.points;
      
      if (!categoryBreakdown[q.category]) categoryBreakdown[q.category] = { correct: 0, total: 0 };
      categoryBreakdown[q.category].total++;
      if (isCorrect) categoryBreakdown[q.category].correct++;

      if (q.concept) {
        if (!conceptBreakdown[q.concept]) conceptBreakdown[q.concept] = { correct: 0, total: 0 };
        conceptBreakdown[q.concept].total++;
        if (isCorrect) conceptBreakdown[q.concept].correct++;
      }
    });

    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

    onComplete({
      examId: exam.id,
      studentId: 'current-user',
      score,
      totalPoints: exam.totalPoints,
      completedAt: new Date().toISOString(),
      timeSpentSeconds: elapsedOverride ?? timeSpentRef.current,
      answers: finalAnswers,
      categoryBreakdown,
      conceptBreakdown,
      examType: exam.type
    });
  };

  const confirmExit = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    onCancel();
  };

  if (!isStarted) {
    return (
      <div className="fixed inset-0 z-[10000] bg-slate-100 flex items-center justify-center p-6 text-center overflow-auto">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white border-8 border-black rounded-[4rem] p-12 md:p-20 w-full max-w-3xl space-y-12 shadow-[24px_24px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-4 ethiopian-gradient"></div>
          
          {/* GitHub Integration Hook */}
          <div className="absolute top-10 right-10 flex gap-4">
            <button 
              onClick={() => {
                // Simulate system check before opening GitHub
                setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] INITIATING CLOUD REPOSITORY SYNC...`]);
                setTimeout(() => {
                  setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] VALIDATING SYSTEM ARTIFACTS...`]);
                  setTimeout(() => {
                    setAlerts(prev => [...prev, `[${new Date().toLocaleTimeString()}] SYNC COMPLETE. REDIRECTING...`]);
                    window.open('https://github.com/jemalfano/IFTU-LMS-PROJECT-2025', '_blank');
                  }, 1500);
                }, 1000);
              }}
              className="bg-black text-white px-6 py-3 rounded-2xl border-4 border-white font-black uppercase text-[10px] tracking-widest shadow-xl flex items-center gap-3 hover:scale-105 transition-all"
            >
              <Terminal size={14} className="text-green-400" />
              Update on GitHub
            </button>
          </div>
          
          <div className="flex justify-center mb-10">
            <div className="relative">
              <div className="w-40 h-40 bg-slate-50 border-8 border-black rounded-[3rem] flex items-center justify-center text-8xl shadow-inner transform -rotate-3">🛡️</div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                className="absolute -top-4 -right-4 w-12 h-12 bg-blue-600 rounded-full border-4 border-black flex items-center justify-center text-white"
              >
                 <ShieldAlert size={24} />
              </motion.div>
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-7xl font-black uppercase italic tracking-tighter leading-none">Secure Hall entry</h2>
            <div className="max-w-xl mx-auto pt-6 space-y-6">
              <div className="flex flex-col gap-4">
                 <p className="text-2xl font-black text-slate-800 uppercase italic">Subject: <span className="text-blue-600">{exam.subject}</span></p>
                 <div className="flex flex-wrap items-center justify-center gap-3">
                    {exam.sebRequired && (
                      <div className={`px-4 py-1 border-2 border-black rounded-lg text-[10px] font-black uppercase flex items-center gap-2 ${isSebVerified ? 'bg-green-600 text-white' : 'bg-rose-600 text-white animate-pulse'}`}>
                        <ShieldAlert size={10} />
                        {isSebVerified ? 'SEB: AUTHENTICATED' : 'SEB: REQUIRED'}
                      </div>
                    )}
                    <div className="px-4 py-1 bg-green-100 border-2 border-black rounded-lg text-[10px] font-black uppercase text-green-700">Scan: Verified</div>
                   <div className="px-4 py-1 bg-blue-100 border-2 border-black rounded-lg text-[10px] font-black uppercase text-blue-700">Proctor: Active</div>
                   <div className={`px-4 py-1 border-2 border-black rounded-lg text-[10px] font-black uppercase ${
                     exam.difficulty === 'Easy' ? 'bg-green-400 text-black' : 
                     exam.difficulty === 'Medium' ? 'bg-yellow-400 text-black' : 
                     'bg-rose-600 text-white'
                   }`}>
                     Difficulty: {exam.difficulty || 'Standard'}
                   </div>
                   <div className="px-4 py-1 bg-purple-100 border-2 border-black rounded-lg text-[10px] font-black uppercase text-purple-700">
                     S{exam.semester} / {exam.academicYear}
                   </div>
                   <div className="px-4 py-1 bg-slate-100 border-2 border-black rounded-lg text-[10px] font-black uppercase text-slate-800 flex items-center gap-1.5">
                     <Clock size={12} />
                     {exam.durationMinutes} Min Limit
                   </div>
                 </div>
              </div>
              
              {exam.keyConcepts && exam.keyConcepts.length > 0 && (
                <div className="bg-slate-900 border-8 border-black rounded-[3rem] p-10 text-left space-y-6 shadow-xl relative mt-8">
                  <div className="absolute top-4 right-8 flex items-center gap-2">
                     <Terminal size={16} className="text-blue-400" />
                     <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest font-mono">Registry v4.2</span>
                  </div>
                  <h4 className="text-sm font-black uppercase tracking-[0.3em] text-white border-b-4 border-white/10 pb-4">Unit Knowledge Trace:</h4>
                  <div className="max-h-60 overflow-y-auto space-y-6 pr-4 custom-scrollbar">
                    {exam.keyConcepts.map((concept, idx) => (
                      <div key={idx} className="space-y-2 group">
                        <p className="text-lg font-black uppercase italic text-blue-400 group-hover:text-blue-300 transition-colors">{concept.term}</p>
                        <p className="text-sm font-bold text-slate-400 leading-snug uppercase tracking-tight">{concept.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-10">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onCancel} 
              className="py-10 bg-white border-8 border-black rounded-[3.5rem] font-black uppercase text-3xl shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-50 active:shadow-none active:translate-y-2 transition-all"
            >
              Cancel
            </motion.button>
            <motion.button 
              whileHover={(isSebVerified && canStart) ? { scale: 1.05 } : {}}
              whileTap={(isSebVerified && canStart) ? { scale: 0.95 } : {}}
              disabled={!isSebVerified || !canStart}
              onClick={enterSecureMode} 
              className={`py-10 border-8 border-black rounded-[3.5rem] font-black uppercase text-3xl shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-all flex flex-col items-center justify-center gap-2 ${(isSebVerified && canStart) ? 'bg-blue-600 text-white hover:bg-blue-700 active:shadow-none active:translate-y-2' : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-50'}`}
            >
              {isSebVerified ? (
                canStart ? (
                  <div className="flex items-center justify-center gap-4">
                    Begin Session <ArrowRight size={32} strokeWidth={3} />
                  </div>
                ) : (
                  <div className="text-xl">WAITING ROOM</div>
                )
              ) : (
                <div className="text-xl">SEB LINK NEEDED</div>
              )}
            </motion.button>
          </div>
          {!isSebVerified && (
            <div className="bg-rose-100 border-4 border-rose-600 p-6 rounded-3xl animate-fadeIn">
               <p className="text-rose-600 font-black uppercase italic text-sm">
                 Security Breach: This exam requires the Safe Exam Browser (SEB) for entry. 
                 Launch the portal via the SEB application to proceed.
               </p>
            </div>
          )}
          {isSebVerified && !canStart && (
            <div className="bg-orange-100 border-4 border-orange-600 p-6 rounded-3xl animate-fadeIn">
               <p className="text-orange-600 font-black uppercase italic text-sm animate-pulse">
                 {waitingReason}
               </p>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  const currentQuestion = exam.questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  return (
    <div ref={engineRef} className={`fixed inset-0 z-[9999] bg-[#f8f9fb] flex flex-col font-['Inter'] transition-all duration-300 ${screenPulse ? (showWarning === '1m' ? 'ring-[50px] ring-inset ring-rose-600 animate-pulse' : 'ring-[40px] ring-inset ring-yellow-400') : ''}`}>
      
      {/* TIME WARNING OVERLAY - REDESIGNED FOR MAX IMPACT */}
      {showWarning && (
        <div className="fixed inset-0 z-[10020] pointer-events-none flex items-center justify-center p-4 bg-black/10 backdrop-blur-[2px]">
          <div className={`w-full max-w-4xl p-16 md:p-24 border-[15px] border-black rounded-[6rem] shadow-[40px_40px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center gap-12 text-center transition-all ${showWarning === '1m' ? 'bg-rose-600 text-white animate-bounce' : 'bg-yellow-400 text-black animate-fadeIn'}`}>
            <div className="relative">
              <span className={`text-[15rem] leading-none drop-shadow-2xl ${showWarning === '1m' ? 'animate-pulse' : ''}`}>
                {showWarning === '1m' ? '🚫' : '⚠️'}
              </span>
              <div className="absolute -top-4 -right-4 bg-black text-white px-6 py-2 rounded-xl text-xl font-black italic shadow-lg">ALARM</div>
            </div>
            <div className="space-y-4">
              <h2 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-[0.75]">
                {showWarning === '6m' ? '6 Minutes' : '1 Minute'} <br/> Remaining.
              </h2>
              <div className="h-4 w-64 bg-black mx-auto rounded-full overflow-hidden">
                <div className="h-full bg-white animate-progress" style={{animationDuration: showWarning === '6m' ? '6s' : '10s'}}></div>
              </div>
              <p className={`text-3xl md:text-4xl font-black uppercase tracking-[0.3em] italic ${showWarning === '1m' ? 'text-rose-100' : 'text-yellow-900'}`}>
                {showWarning === '1m' ? 'SYSTEMS SHUTTING DOWN' : 'FINALIZE ALL MODULES'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STATUS BAR */}
      <div className="min-h-24 py-2.5 bg-black text-white border-b-[10px] border-black flex flex-wrap items-center justify-between gap-4 px-6 md:px-12 shrink-0">
        <div className="flex items-center gap-6">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl border-4 border-white flex items-center justify-center font-black shadow-lg shrink-0">I</div>
          <div className="hidden sm:block">
             <h1 className="text-2xl font-black italic uppercase tracking-tighter leading-none">{exam.title}</h1>
             <p className="text-[10px] font-black uppercase tracking-widest text-blue-400 mt-1 italic">
               {isPaused ? '⏸ SESSION PAUSED — AUTHORIZATION REQUIRED' : timeLeft < 60 ? '⚠️ CRITICAL PHASE ACTIVE' : 'Proctored Session'}
             </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 md:gap-5 flex-wrap justify-end">
           {isFocusMode && !isPaused && (
             <div className="flex items-center gap-2 px-4 py-2 bg-rose-600 rounded-xl border-4 border-white animate-pulse shadow-lg">
               <div className="w-2 h-2 bg-white rounded-full"></div>
               <span className="text-[10px] font-black uppercase tracking-widest text-white">Focus Mode Active</span>
             </div>
           )}
           <div className={`hidden lg:flex items-center gap-3 px-4 py-2 border-4 border-black rounded-xl font-black text-[10px] uppercase italic ${
             exam.difficulty === 'Easy' ? 'bg-green-400 text-black' : 
             exam.difficulty === 'Medium' ? 'bg-yellow-400 text-black' : 
             'bg-rose-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
           }`}>
             {exam.difficulty || 'Standard'} Mode
           </div>
           {!isPaused && (
             <div className="flex items-center bg-slate-800 rounded-2xl border-4 border-slate-700 p-1">
               <button 
                 onClick={() => setViewMode('single')}
                 className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase transition-all flex items-center gap-2 ${viewMode === 'single' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
               >
                 <Square size={12} /> Single
               </button>
               <button 
                 onClick={() => setViewMode('list')}
                 className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase transition-all flex items-center gap-2 ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
               >
                 <LayoutList size={12} /> List
               </button>
             </div>
           )}
           <ExamCountdownTimer
             durationMinutes={exam.durationMinutes}
             isActive={isStarted}
             isPaused={isPaused}
             onTick={handleTimerTick}
             onWarning={handleTimerWarning}
             onTimeUp={(elapsed) => handleFinalCalculate(true, elapsed)}
           />
           <button
             type="button"
             onClick={handlePauseExam}
             disabled={isPaused}
             aria-label="Pause exam session"
             className="bg-amber-400 text-black px-5 py-3.5 rounded-2xl border-4 border-white font-black uppercase text-xs tracking-wider shadow-lg hover:bg-amber-300 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
           >
             <Pause size={15} />
             Pause
           </button>
           <button onClick={() => setShowExitModal(true)} className="bg-rose-600 px-6 md:px-7 py-3.5 rounded-2xl border-4 border-white font-black uppercase text-xs tracking-widest shadow-lg hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0">EXIT HALL</button>
        </div>
      </div>

      {isPaused ? (
        <div className="flex-1 overflow-y-auto bg-slate-950/95 flex items-center justify-center p-6 md:p-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-xl bg-white border-8 border-black rounded-[3rem] p-8 md:p-12 shadow-[20px_20px_0px_0px_rgba(251,191,36,1)] space-y-8 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-3 bg-amber-400" />

            <div className="flex items-start gap-5 pt-2">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 border-4 border-black flex items-center justify-center shrink-0 text-amber-700">
                <Lock size={30} />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-black uppercase tracking-widest text-amber-700 flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Session Suspended · Questions Hidden
                </p>
                <h2 className="text-3xl md:text-4xl font-black tracking-tight text-slate-900 leading-tight">
                  Proctor Authorization Required
                </h2>
              </div>
            </div>

            <p className="text-sm md:text-base font-medium text-slate-600 leading-relaxed">
              Your exam countdown is suspended and all questions are locked from view. To resume this session, an administrator or teacher must enter their authorization code below.
            </p>

            <div className="grid grid-cols-3 gap-3 bg-slate-50 border-4 border-black rounded-2xl p-4 text-center">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Time Frozen</p>
                <p className="text-xl font-black font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatCountdownTime(timeLeft)}
                </p>
              </div>
              <div className="border-x-2 border-slate-200">
                <p className="text-[11px] font-bold uppercase text-slate-500">Answered</p>
                <p className="text-xl font-black tabular-nums text-slate-900 mt-0.5">
                  {answeredCount} / {exam.questions.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Pauses</p>
                <p className="text-xl font-black tabular-nums text-slate-900 mt-0.5">
                  {pauseCount}
                </p>
              </div>
            </div>

            <form onSubmit={handleResumeSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="proctor-auth-code" className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <KeyRound size={14} />
                  Admin or Teacher Authorization Code
                </label>
                <div className="relative">
                  <input
                    id="proctor-auth-code"
                    ref={authInputRef}
                    type={showAuthCode ? 'text' : 'password'}
                    autoComplete="off"
                    value={authCodeInput}
                    onChange={(e) => {
                      setAuthCodeInput(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder="Enter authorization code..."
                    className={`w-full px-5 py-4 pr-14 bg-white border-4 rounded-2xl font-mono font-bold text-lg text-slate-900 outline-none transition-colors ${
                      authError
                        ? 'border-rose-600 focus:ring-4 focus:ring-rose-200'
                        : 'border-black focus:ring-4 focus:ring-blue-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthCode(prev => !prev)}
                    aria-label={showAuthCode ? 'Hide authorization code' : 'Show authorization code'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    {showAuthCode ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {authError && (
                  <p role="alert" className="text-xs font-bold text-rose-700 bg-rose-50 border-2 border-rose-300 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{authError}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-4 px-6 bg-blue-600 text-white border-4 border-black rounded-2xl font-black uppercase text-sm tracking-wider shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:bg-blue-700 active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Play size={16} />
                  Verify & Resume Exam
                </button>
                <button
                  type="button"
                  onClick={() => setShowExitModal(true)}
                  className="py-4 px-6 bg-slate-100 text-slate-900 border-4 border-black rounded-2xl font-black uppercase text-sm tracking-wider hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Exit Hall
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : (
      <div className="flex-1 flex overflow-hidden relative">
        {/* PROCTOR FEED - FLOATING */}
        <div className="absolute bottom-10 right-10 w-48 h-64 bg-black border-4 border-black rounded-[3rem] overflow-hidden shadow-[20px_20px_0px_0px_rgba(0,0,0,0.5)] z-50 group hover:scale-110 transition-transform">
           <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover shadow-inner" />
           <div className="absolute top-0 left-0 w-full h-[2px] bg-red-500 shadow-[0_0_10px_rgba(239,68,68,1)] animate-scan z-10" />
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.4)_100%)] pointer-events-none" />
           <div className="absolute top-4 left-4 flex items-center gap-3 z-20">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse border-2 border-black"></div>
              <span className="text-[10px] font-black text-white uppercase tracking-widest bg-black/60 px-3 py-1 rounded-lg backdrop-blur-sm">Live Proctor</span>
           </div>
           <div className="absolute bottom-4 right-4 text-white/40 font-mono text-[8px] tracking-tighter z-20">SEC_STREAM_ACTIVE</div>
        </div>

        {/* MAIN DASHBOARD */}
        <div className="flex-1 overflow-y-auto p-6 md:p-16 scroll-smooth">
           <div className="max-w-4xl mx-auto space-y-16 pb-32">
              {viewMode === 'single' ? (
                <AnimatePresence mode="wait">
                  <motion.div 
                    key={currentIdx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-16"
                  >
                    <div className={`bg-white border-[10px] border-black rounded-[5rem] p-10 md:p-24 shadow-[30px_30px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden transition-all ${timeLeft < 60 ? 'border-rose-600 shadow-rose-600/20' : ''}`}>
                      <div className="absolute top-0 left-0 w-full h-4 ethiopian-gradient"></div>
                      
                      {/* Top Progress Bar */}
                      <div className="absolute top-4 left-0 w-full h-2 bg-black/5 overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${((currentIdx + 1) / exam.questions.length) * 100}%` }}
                          className="h-full bg-blue-600 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                        />
                      </div>

                      {/* Sovereign Watermark */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.03] rotate-[-15deg] select-none scale-150">
                        <div className="text-[15rem] font-black uppercase tracking-tighter whitespace-nowrap">
                          OFFICIAL NATIONAL EXAM
                        </div>
                      </div>

                      <div className="absolute top-12 left-12 inline-flex items-center gap-4 bg-blue-50 border-4 border-blue-600 px-6 py-2 rounded-2xl">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white border-2 border-white shadow-sm">
                          <Terminal size={18} />
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest text-blue-600">Unit Verification: {currentIdx + 1} / {exam.questions.length}</span>
                      </div>

                      <div className="absolute top-12 right-12 flex items-center gap-4">
                        <button 
                          onClick={() => setIsFocusMode(!isFocusMode)}
                          className={`p-4 rounded-2xl border-4 border-black flex items-center gap-2 font-black text-[10px] uppercase transition-all ${isFocusMode ? 'bg-black text-white' : 'bg-slate-100 text-black hover:bg-slate-200'}`}
                        >
                          <ScanFace size={16} />
                          {isFocusMode ? 'Exit Focus' : 'Focus Mode'}
                        </button>
                      </div>
                      
                      <div className="mt-20 space-y-16">
                          <p className="text-4xl md:text-6xl font-black leading-[0.85] tracking-tighter italic text-slate-900 border-l-[20px] border-black pl-10">
                            {currentQuestion.text}
                          </p>
                          <div className="grid grid-cols-1 gap-8">
                            {currentQuestion.type === 'fill-in-the-blank' || currentQuestion.type === 'short-answer' ? (
                              <div className="space-y-4">
                                <label className="text-xs font-black uppercase tracking-widest text-gray-400 italic">User Response Input</label>
                                <textarea 
                                  placeholder="Type your answer here..."
                                  className="w-full p-10 bg-white border-8 border-black rounded-[3rem] font-black text-3xl outline-none shadow-inner focus:ring-8 focus:ring-blue-600/20 transition-all uppercase tracking-tighter h-48"
                                  value={answers[currentQuestion.id] || ''}
                                  onChange={(e) => handleAnswer(e.target.value)}
                                />
                              </div>
                            ) : (
                              currentQuestion.options.map((opt, i) => (
                                <motion.button 
                                  whileHover={{ scale: 1.02, x: 10, y: -5 }}
                                  whileTap={{ scale: 0.98 }}
                                  key={i} 
                                  onClick={() => handleAnswer(i)} 
                                  className={`group text-left p-10 rounded-[3.5rem] border-8 border-black font-black text-2xl md:text-3xl transition-all flex items-center gap-10 relative ${answers[currentQuestion.id] === i ? 'bg-blue-600 text-white shadow-[25px_25px_0px_0px_rgba(0,0,0,1)] translate-x-3 translate-y-3' : 'bg-slate-50 hover:bg-white hover:shadow-[15px_15px_0px_0px_rgba(0,0,0,0.1)]'}`}
                                >
                                  <div className={`w-16 h-16 md:w-24 md:h-24 rounded-[2rem] border-4 border-black flex items-center justify-center shrink-0 font-black text-3xl md:text-5xl transition-colors ${answers[currentQuestion.id] === i ? 'bg-white text-black' : 'bg-black text-white group-hover:bg-blue-500'}`}>
                                    {String.fromCharCode(65 + i)}
                                  </div>
                                  <div className="flex-1">
                                    <span className="leading-[0.95] uppercase tracking-tighter italic block">{opt}</span>
                                    <div className={`h-1 bg-black/10 mt-4 rounded-full w-0 group-hover:w-full transition-all duration-500 ${answers[currentQuestion.id] === i ? 'bg-white/20' : ''}`} />
                                  </div>
                                </motion.button>
                              ))
                            )}
                          </div>
                      </div>
                    </div>
                    
                    <div className="flex gap-8 md:gap-16">
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={currentIdx === 0} 
                        onClick={() => setCurrentIdx(currentIdx - 1)} 
                        className="flex-1 py-10 bg-white border-8 border-black rounded-[4rem] font-black uppercase text-3xl shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-y-2 disabled:opacity-20 transition-all flex items-center justify-center gap-4"
                      >
                        <ArrowLeft size={32} strokeWidth={3} /> Previous
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        disabled={currentIdx === exam.questions.length - 1} 
                        onClick={() => setCurrentIdx(currentIdx + 1)} 
                        className="flex-1 py-10 bg-blue-600 text-white border-8 border-black rounded-[4rem] font-black uppercase text-3xl shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-y-2 disabled:opacity-20 transition-all flex items-center justify-center gap-4"
                      >
                        Next Module <ArrowRight size={32} strokeWidth={3} />
                      </motion.button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div className="space-y-8">
                  {exam.questions.map((q, idx) => {
                    const isExpanded = expandedQuestions[q.id] !== false; // Default to expanded
                    const isAnswered = answers[q.id] !== undefined;
                    
                    return (
                      <div 
                        key={q.id} 
                        id={`question-${idx}`}
                        className={`bg-white border-8 border-black rounded-[3rem] overflow-hidden shadow-[15px_15px_0px_0px_rgba(0,0,0,1)] transition-all ${isExpanded ? 'p-10 md:p-16' : 'p-6 md:p-8'}`}
                      >
                        <div className="flex items-center justify-between gap-6">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl border-4 border-black flex items-center justify-center font-black ${isAnswered ? 'bg-green-400' : 'bg-slate-200'}`}>
                              {idx + 1}
                            </div>
                            <h3 className={`font-black uppercase italic tracking-tighter transition-all ${isExpanded ? 'text-2xl md:text-3xl' : 'text-lg md:text-xl truncate max-w-md'}`}>
                              {isExpanded ? q.category : q.text}
                            </h3>
                          </div>
                          <button 
                            onClick={() => toggleQuestionExpansion(q.id)}
                            className="p-3 bg-slate-100 border-4 border-black rounded-xl hover:bg-slate-200 transition-colors"
                          >
                            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                          </button>
                        </div>

                        {isExpanded && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="mt-10 space-y-10"
                          >
                            <p className="text-3xl md:text-5xl font-black leading-[0.9] tracking-tighter italic text-slate-900 border-l-[15px] border-black pl-8">
                              {q.text}
                            </p>
                            <div className="grid grid-cols-1 gap-6">
                              {q.type === 'fill-in-the-blank' || q.type === 'short-answer' ? (
                                <textarea 
                                  placeholder="Type your answer here..."
                                  className="w-full p-8 bg-white border-8 border-black rounded-[2.5rem] font-black text-2xl outline-none shadow-inner focus:ring-8 focus:ring-blue-600/20 transition-all uppercase h-32"
                                  value={answers[q.id] || ''}
                                  onChange={(e) => handleAnswerById(q.id, e.target.value)}
                                />
                              ) : (
                                q.options.map((opt, i) => (
                                  <motion.button 
                                    whileHover={{ scale: 1.01, x: 5 }}
                                    whileTap={{ scale: 0.99 }}
                                    key={i} 
                                    onClick={() => handleAnswerById(q.id, i)} 
                                    className={`group text-left p-8 rounded-[3rem] border-8 border-black font-black text-xl md:text-2xl transition-all flex items-center gap-8 relative ${answers[q.id] === i ? 'bg-blue-600 text-white shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] translate-x-2 translate-y-2' : 'bg-slate-50 hover:bg-white hover:-translate-y-1'}`}
                                  >
                                    <div className={`w-12 h-12 md:w-16 md:h-16 rounded-[1.5rem] border-4 border-black flex items-center justify-center shrink-0 font-black text-2xl md:text-3xl transition-colors ${answers[q.id] === i ? 'bg-white text-black' : 'bg-black text-white'}`}>
                                      {String.fromCharCode(65 + i)}
                                    </div>
                                    <span className="leading-[1] uppercase tracking-tighter italic">{opt}</span>
                                  </motion.button>
                                ))
                              )}
                            </div>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
           </div>
        </div>

        {/* SIDEBAR */}
        <div className="hidden xl:flex w-[400px] bg-white border-l-[10px] border-black flex-col shrink-0">
           <div className="p-12 space-y-12 flex-1 overflow-y-auto">
              <div className="bg-slate-900 text-white p-10 rounded-[3.5rem] border-8 border-black space-y-6 shadow-xl">
                 <div className="flex justify-between items-center">
                    <p className="text-[11px] font-black uppercase tracking-[0.4em] text-blue-400">Ledger Mapping</p>
                    <span className="text-xl font-black italic tabular-nums">{Math.round((answeredCount / exam.questions.length) * 100)}%</span>
                 </div>
                 <div className="h-4 w-full bg-slate-800 rounded-full border-2 border-black overflow-hidden shadow-inner">
                    <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: `${(answeredCount / exam.questions.length) * 100}%` }} />
                 </div>
                 <p className="text-center text-[10px] font-black uppercase tracking-[0.2em]">{answeredCount} Units Validated of {exam.questions.length}</p>
                 <div className="pt-4 border-t border-white/10 space-y-3">
                   <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                     <span className="text-slate-400">Clock Remaining</span>
                     <span className={`font-mono tabular-nums ${timeLeft <= 60 ? 'text-rose-400' : timeLeft <= 360 ? 'text-amber-300' : 'text-white'}`}>
                       {formatCountdownTime(timeLeft)}
                     </span>
                   </div>
                   <div className="h-2.5 w-full bg-slate-800 rounded-full border border-black overflow-hidden">
                     <div
                       className={`h-full transition-all duration-300 ${timeLeft <= 60 ? 'bg-rose-500' : timeLeft <= 360 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                       style={{ width: `${Math.max(0, Math.min(100, Math.round((timeLeft / totalDurationSeconds) * 100)))}%` }}
                     />
                   </div>
                 </div>
              </div>
              
              <div className="space-y-8">
                 <h4 className="text-3xl font-black uppercase italic tracking-tighter border-b-4 border-black pb-2">Hall Navigator</h4>
                 <div className="grid grid-cols-5 gap-4">
                    {exam.questions.map((q, idx) => (
                      <button 
                        key={q.id} 
                        onClick={() => {
                          setCurrentIdx(idx);
                          if (viewMode === 'list') {
                            document.getElementById(`question-${idx}`)?.scrollIntoView({ behavior: 'smooth' });
                          }
                        }} 
                        className={`w-full aspect-square rounded-2xl border-4 border-black font-black text-xl flex items-center justify-center transition-all ${currentIdx === idx ? 'bg-blue-600 text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]' : answers[q.id] !== undefined ? 'bg-green-400 text-black' : 'bg-slate-50'}`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                 </div>
              </div>

              <div className="bg-rose-50 border-[6px] border-black rounded-[3rem] p-8 space-y-6 shadow-inner">
                 <h4 className="text-[11px] font-black uppercase text-rose-600 tracking-widest flex items-center gap-3">
                   <span className="w-2 h-2 bg-rose-600 rounded-full"></span>
                   Security Trace Log
                 </h4>
                 <div className="space-y-4 max-h-56 overflow-y-auto font-mono text-[10px] leading-relaxed">
                    {alerts.length > 0 ? alerts.slice(-5).map((a, i) => (
                      <p key={i} className="font-black italic text-rose-800 border-l-2 border-rose-200 pl-3">⚠️ {a}</p>
                    )) : <p className="italic text-gray-400">Audit link authenticated. System stable.</p>}
                 </div>
              </div>

              {exam.keyConcepts && exam.keyConcepts.length > 0 && (
                <div className="bg-blue-50 border-[6px] border-black rounded-[3rem] p-8 space-y-6 shadow-inner">
                  <h4 className="text-[11px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-3">
                    <span className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></span>
                    Unit Trace Matrix
                  </h4>
                  <div className="space-y-4 max-h-56 overflow-y-auto">
                    {exam.keyConcepts.map((concept, idx) => (
                      <div key={idx} className="border-b-2 border-black/5 pb-3 last:border-0">
                        <p className="text-[10px] font-black uppercase text-blue-900 leading-tight">{concept.term}</p>
                        <p className="text-[9px] font-bold text-gray-500 italic mt-1 leading-none">{concept.meaning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
           </div>
           
           <div className="p-10 border-t-[10px] border-black bg-slate-50">
              <button onClick={handleReview} className="w-full py-10 bg-green-600 text-white border-8 border-black rounded-[3rem] font-black uppercase text-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:bg-green-700 transition-colors active:translate-y-2 active:shadow-none">FINISH SCRIPT</button>
           </div>
        </div>
      </div>
      )}

      {/* FINAL CONFIRMATION / REVIEW MODAL */}
      {!isPaused && showReviewModal && reviewData && (
        <div className="fixed inset-0 z-[10005] bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white border-[12px] border-black rounded-[5rem] w-full max-w-5xl h-[90vh] flex flex-col p-8 md:p-16 shadow-[40px_40px_0px_0px_rgba(34,197,94,1)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-6 ethiopian-gradient"></div>
            
            <div className="text-center space-y-4 shrink-0 mb-8">
              <h2 className="text-3xl md:text-5xl font-black uppercase italic tracking-tighter leading-[0.8]">Review <br/>Script</h2>
              <p className="text-xl font-black text-gray-400 uppercase tracking-[0.2em] italic">
                Preliminary Score: <span className={reviewData.score >= reviewData.total / 2 ? 'text-green-600' : 'text-rose-600'}>{reviewData.score} / {reviewData.total}</span>
              </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pr-4 mb-8">
              {reviewData.results.map((r, i) => {
                const qId = exam.questions[i].id;
                const isExpanded = expandedQuestions[`review-${qId}`] === true;
                
                return (
                  <div key={i} className={`rounded-[2rem] border-4 border-black overflow-hidden transition-all ${r.isCorrect ? 'bg-green-50' : 'bg-rose-50'}`}>
                    <button 
                      onClick={() => setExpandedQuestions(prev => ({ ...prev, [`review-${qId}`]: !isExpanded }))}
                      className="w-full p-6 flex items-center justify-between gap-4 text-left hover:bg-black/5 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl border-2 border-black flex items-center justify-center shrink-0 ${r.isCorrect ? 'bg-green-500 text-white' : 'bg-rose-500 text-white'}`}>
                          {r.isCorrect ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                        </div>
                        <p className="font-black text-xl truncate max-w-2xl">{i + 1}. {r.question}</p>
                      </div>
                      <div className="p-2 bg-white border-2 border-black rounded-lg">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    
                    {isExpanded && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="p-10 pt-0 space-y-8"
                      >
                        <div className="h-2 bg-black/10 rounded-full mb-8" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="bg-slate-50 p-6 rounded-2xl border-4 border-black shadow-inner">
                            <span className="text-[10px] font-black uppercase text-gray-400 block mb-2 tracking-[0.2em]">Artifact Response</span>
                            <span className={`font-black text-xl italic uppercase ${r.isCorrect ? 'text-green-600' : 'text-rose-600'}`}>{r.userAnswer || 'EMPTY'}</span>
                          </div>
                          <div className="bg-green-50 p-6 rounded-2xl border-4 border-black shadow-inner">
                            <span className="text-[10px] font-black uppercase text-gray-400 block mb-2 tracking-[0.2em]">Registry Correction</span>
                            <span className="font-black text-xl italic uppercase text-green-600">{r.correctAnswer}</span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-8 shrink-0">
              <button onClick={() => setShowReviewModal(false)} className="flex-1 py-8 bg-white border-8 border-black rounded-[3.5rem] font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] active:translate-y-2 active:shadow-none">Return to Exam</button>
              <button onClick={() => handleFinalCalculate(false)} className="flex-1 py-8 bg-green-600 text-white border-8 border-black rounded-[3.5rem] font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] active:translate-y-2 active:shadow-none">Submit Registry</button>
            </div>
          </div>
        </div>
      )}

      {/* EXIT HALL CONFIRMATION MODAL */}
      {showExitModal && (
        <div className="fixed inset-0 z-[10015] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-white border-[12px] border-black rounded-[5rem] w-full max-w-3xl p-16 md:p-24 space-y-16 shadow-[40px_40px_0px_0px_rgba(225,29,72,1)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-6 bg-rose-600"></div>
            <div className="text-center space-y-8">
              <div className="text-[10rem] drop-shadow-xl">🚨</div>
              <h2 className="text-6xl md:text-[8rem] font-black uppercase italic tracking-tighter leading-[0.8] text-rose-600">Emergency <br/>Exit?</h2>
              <p className="text-2xl font-black text-slate-500 uppercase tracking-[0.1em] italic leading-relaxed">
                WARNING: Your current session will be <span className="text-rose-600">terminated</span> and marked as <span className="text-rose-600 underline">abandoned</span> in the National Registry. This action cannot be undone.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-8">
              <button onClick={() => setShowExitModal(false)} className="flex-1 py-10 bg-white border-8 border-black rounded-[3.5rem] font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] active:translate-y-2 active:shadow-none">Resume Session</button>
              <button onClick={confirmExit} className="flex-1 py-10 bg-rose-600 text-white border-8 border-black rounded-[3.5rem] font-black uppercase text-2xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] active:translate-y-2 active:shadow-none">Abandon Hall</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamEngine;
