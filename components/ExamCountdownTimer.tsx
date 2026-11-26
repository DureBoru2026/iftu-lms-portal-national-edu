import React, { useEffect, useRef, useState } from 'react';
import { Clock, AlertTriangle, ShieldAlert, Pause } from 'lucide-react';

export interface ExamCountdownTimerProps {
  /** Total exam duration in minutes */
  durationMinutes: number;
  /** Whether the countdown is actively running */
  isActive: boolean;
  /** Whether the exam session is currently paused */
  isPaused?: boolean;
  /** Called once automatically when remaining time reaches 0 */
  onTimeUp: (elapsedSeconds: number) => void;
  /** Optional tick callback providing remaining and elapsed seconds */
  onTick?: (timeLeftSeconds: number, elapsedSeconds: number) => void;
  /** Optional threshold warning callback ('6m' or '1m') */
  onWarning?: (level: '6m' | '1m') => void;
}

export const formatCountdownTime = (totalSeconds: number): string => {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const ExamCountdownTimer: React.FC<ExamCountdownTimerProps> = ({
  durationMinutes,
  isActive,
  isPaused = false,
  onTimeUp,
  onTick,
  onWarning,
}) => {
  const totalSeconds = Math.max(1, Math.round((durationMinutes || 1) * 60));
  const [timeLeft, setTimeLeft] = useState<number>(totalSeconds);

  const remainingMsRef = useRef<number>(totalSeconds * 1000);
  const deadlineRef = useRef<number | null>(null);
  const lastReportedSecondRef = useRef<number>(totalSeconds);
  const hasTriggeredTimeUpRef = useRef<boolean>(false);
  const triggered6mRef = useRef<boolean>(false);
  const triggered1mRef = useRef<boolean>(false);

  const onTimeUpRef = useRef(onTimeUp);
  const onTickRef = useRef(onTick);
  const onWarningRef = useRef(onWarning);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
    onTickRef.current = onTick;
    onWarningRef.current = onWarning;
  }, [onTimeUp, onTick, onWarning]);

  // Reset when exam duration changes or session restarts
  useEffect(() => {
    const initial = Math.max(1, Math.round((durationMinutes || 1) * 60));
    setTimeLeft(initial);
    remainingMsRef.current = initial * 1000;
    lastReportedSecondRef.current = initial;
    deadlineRef.current = null;
    hasTriggeredTimeUpRef.current = false;
    triggered6mRef.current = false;
    triggered1mRef.current = false;
  }, [durationMinutes]);

  const shouldRun = isActive && !isPaused;

  useEffect(() => {
    if (!shouldRun) {
      if (deadlineRef.current !== null) {
        remainingMsRef.current = Math.max(0, deadlineRef.current - Date.now());
        deadlineRef.current = null;
      }
      return;
    }

    deadlineRef.current = Date.now() + remainingMsRef.current;

    const evaluateTick = () => {
      if (deadlineRef.current === null) return;
      const msRemaining = Math.max(0, deadlineRef.current - Date.now());
      remainingMsRef.current = msRemaining;
      const nextSeconds = Math.ceil(msRemaining / 1000);
      const prevSeconds = lastReportedSecondRef.current;

      if (nextSeconds !== prevSeconds) {
        lastReportedSecondRef.current = nextSeconds;
        const elapsed = Math.max(0, totalSeconds - nextSeconds);

        setTimeLeft(nextSeconds);
        onTickRef.current?.(nextSeconds, elapsed);

        // Trigger threshold warnings once when crossing downward
        if (prevSeconds > 360 && nextSeconds <= 360 && !triggered6mRef.current) {
          triggered6mRef.current = true;
          onWarningRef.current?.('6m');
        }
        if (prevSeconds > 60 && nextSeconds <= 60 && !triggered1mRef.current) {
          triggered1mRef.current = true;
          onWarningRef.current?.('1m');
        }
      }

      if (msRemaining <= 0 && !hasTriggeredTimeUpRef.current) {
        hasTriggeredTimeUpRef.current = true;
        setTimeLeft(0);
        onTickRef.current?.(0, totalSeconds);
        onTimeUpRef.current(totalSeconds);
      }
    };

    const intervalId = window.setInterval(evaluateTick, 250);
    return () => {
      window.clearInterval(intervalId);
      if (deadlineRef.current !== null) {
        remainingMsRef.current = Math.max(0, deadlineRef.current - Date.now());
        deadlineRef.current = null;
      }
    };
  }, [shouldRun, totalSeconds]);

  const progressRatio = Math.max(0, Math.min(1, timeLeft / totalSeconds));
  const progressPercent = Math.round(progressRatio * 100);

  const isExpired = timeLeft <= 0;
  const isCritical = timeLeft > 0 && timeLeft <= 60;
  const isWarning = !isCritical && !isExpired && (timeLeft <= 360 || (totalSeconds > 120 && progressRatio <= 0.2));

  // SVG Ring geometry
  const size = 44;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const statusLabel = isPaused
    ? 'Paused'
    : isExpired
      ? 'Time Expired'
      : isCritical
        ? 'Final Minute'
        : isWarning
          ? 'Low Time'
          : 'Time Left';

  const containerStyles = isPaused
    ? 'border-amber-400 bg-slate-900 text-white'
    : isExpired || isCritical
      ? 'border-rose-500 bg-rose-950/95 text-white motion-reduce:animate-none'
      : isWarning
        ? 'border-amber-400 bg-amber-950/90 text-white'
        : 'border-slate-700 bg-slate-900 text-white';

  const ringStrokeClass = isPaused
    ? 'stroke-amber-400'
    : isExpired || isCritical
      ? 'stroke-rose-500'
      : isWarning
        ? 'stroke-amber-400'
        : 'stroke-blue-500';

  const barFillClass = isPaused
    ? 'bg-amber-400'
    : isExpired || isCritical
      ? 'bg-rose-500'
      : isWarning
        ? 'bg-amber-400'
        : 'bg-blue-500';

  const labelColorClass = isPaused
    ? 'text-amber-300'
    : isExpired || isCritical
      ? 'text-rose-300'
      : isWarning
        ? 'text-amber-300'
        : 'text-slate-400';

  const StatusIcon = isPaused ? Pause : isExpired || isCritical ? ShieldAlert : isWarning ? AlertTriangle : Clock;

  return (
    <div
      role="timer"
      aria-label={`Exam countdown timer: ${formatCountdownTime(timeLeft)} remaining${isPaused ? ', paused' : ''}`}
      className={`flex flex-col gap-2 px-4 py-2.5 rounded-2xl border-4 shadow-inner transition-colors min-w-[190px] sm:min-w-[220px] ${containerStyles}`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Radial Progress Gauge */}
        <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              className="stroke-white/15"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`${ringStrokeClass} transition-all duration-300 ease-linear motion-reduce:transition-none`}
            />
          </svg>
          <StatusIcon
            size={16}
            className={`absolute ${isExpired || isCritical ? 'text-rose-400 animate-pulse motion-reduce:animate-none' : isWarning ? 'text-amber-300' : 'text-blue-400'}`}
            aria-hidden="true"
          />
        </div>

        {/* Numeric Readout & Status */}
        <div className="flex flex-col items-end leading-none min-w-0">
          <span className={`text-[10px] font-black uppercase tracking-wider mb-1 whitespace-nowrap ${labelColorClass}`}>
            {statusLabel}
          </span>
          <span
            className={`text-2xl sm:text-3xl font-black font-mono tracking-tight tabular-nums leading-none ${
              isCritical ? 'text-rose-200' : isWarning ? 'text-amber-300' : 'text-white'
            }`}
          >
            {formatCountdownTime(timeLeft)}
          </span>
        </div>
      </div>

      {/* Linear Progress Strip */}
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 bg-white/10 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ease-linear motion-reduce:transition-none ${barFillClass}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="text-[10px] font-mono font-bold tabular-nums text-white/70 shrink-0">
          {progressPercent}%
        </span>
      </div>

      {/* Screen-reader milestone announcements */}
      <span className="sr-only" aria-live="polite">
        {isExpired
          ? 'Time has expired. Submitting your exam automatically.'
          : timeLeft === 60
            ? 'One minute remaining in exam.'
            : timeLeft === 360
              ? 'Six minutes remaining in exam.'
              : ''}
      </span>
    </div>
  );
};

export default ExamCountdownTimer;
