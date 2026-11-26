import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  DisplayMode,
  Task,
  TaskStatus,
  formatShortDate,
  isTaskOverdue,
} from '../types/task';

interface TaskCardProps {
  task: Task;
  displayMode: DisplayMode;
  swipeEnabled: boolean;
  onSelect: (task: Task) => void;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDuplicate: (taskId: number) => void;
  onDelete: (taskId: number) => void;
}

const PRIORITY_META = {
  high: {
    label: 'High priority',
    textClass: 'text-rose-600 dark:text-rose-400 font-medium',
  },
  medium: {
    label: 'Medium priority',
    textClass: 'text-amber-600 dark:text-amber-400 font-medium',
  },
  low: {
    label: 'Low priority',
    textClass: 'text-emerald-600 dark:text-emerald-400 font-medium',
  },
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  displayMode,
  swipeEnabled,
  onSelect,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const overdue = isTaskOverdue(task);
  const priorityInfo = PRIORITY_META[task.priority];

  // Leak-free per-card touch swipe state
  const [offsetX, setOffsetX] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!swipeEnabled) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!swipeEnabled || touchStartX.current === null || touchStartY.current === null) return;
    const dx = touchStartX.current - e.touches[0].clientX;
    const dy = Math.abs(touchStartY.current - e.touches[0].clientY);

    if (!isHorizontalSwipe.current && Math.abs(dx) > 10 && Math.abs(dx) > dy) {
      isHorizontalSwipe.current = true;
    }

    if (isHorizontalSwipe.current) {
      if (dx > 0) {
        setOffsetX(Math.min(dx, 148));
      } else if (offsetX > 0) {
        setOffsetX(Math.max(0, 148 + dx));
      }
    }
  };

  const handleTouchEnd = () => {
    if (!swipeEnabled) return;
    if (isHorizontalSwipe.current) {
      setOffsetX((prev) => (prev > 56 ? 148 : 0));
    }
    touchStartX.current = null;
    touchStartY.current = null;
    isHorizontalSwipe.current = false;
  };

  const closeSwipe = () => setOffsetX(0);

  const isGrid = displayMode === 'grid';

  return (
    <div className="relative overflow-hidden rounded-[18px] min-w-0">
      {/* Revealed iOS Swipe Action Tray */}
      {swipeEnabled && offsetX > 0 && (
        <div
          className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-2.5 pl-4 z-0"
          aria-hidden={offsetX === 0}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeSwipe();
              onEdit(task);
            }}
            aria-label={`Edit ${task.title}`}
            className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white bg-[var(--accent)] hover:opacity-90 active:scale-95 transition-transform"
          >
            <Pencil className="w-4 h-4" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeSwipe();
              onDuplicate(task.id);
            }}
            aria-label={`Duplicate ${task.title}`}
            className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white bg-slate-700 dark:bg-slate-600 hover:opacity-90 active:scale-95 transition-transform"
          >
            <Copy className="w-4 h-4" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeSwipe();
              onDelete(task.id);
            }}
            aria-label={`Delete ${task.title}`}
            className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white bg-rose-600 hover:opacity-90 active:scale-95 transition-transform"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.85} />
          </button>
        </div>
      )}

      {/* Primary Frosted Glass Task Card */}
      <article
        onClick={() => {
          if (offsetX > 0) {
            closeSwipe();
            return;
          }
          onSelect(task);
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: offsetX > 0 ? `translateX(-${offsetX}px)` : undefined,
        }}
        className={`glass-card relative z-10 rounded-[18px] p-4 sm:p-4.5 cursor-pointer select-none flex flex-col justify-between min-w-0 ${
          isGrid ? 'h-full' : ''
        }`}
      >
        <div className="min-w-0">
          {/* Clean Title */}
          <h3
            className={`font-display font-semibold text-[15px] leading-snug text-slate-900 dark:text-slate-50 break-words ${
              task.status === 'done' ? 'line-through text-slate-500 dark:text-slate-400' : ''
            }`}
          >
            {task.title}
          </h3>

          {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-relaxed text-slate-500 dark:text-slate-400">
            <span className={priorityInfo.textClass}>{priorityInfo.label}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="truncate max-w-[160px] text-slate-600 dark:text-slate-300">
              {task.assignedBy}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span
              className={`font-mono-tabular text-[12px] ${
                overdue
                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Due {formatShortDate(task.dueDate)}
              {overdue ? ' (Overdue)' : ''}
            </span>
          </div>

          {/* Description */}
          {task.description && (
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300/90 line-clamp-2 break-words">
              {task.description}
            </p>
          )}
        </div>

        {/* Action Row — clean, single-line controls, responsive wrap on ultra-narrow devices */}
        <div
          className="mt-3.5 pt-3 border-t border-slate-900/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2 flex-wrap"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Status transition actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {task.status === 'todo' && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'inProgress')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" strokeWidth={2} />
                  Start
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'done')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  Done
                </button>
              </>
            )}

            {task.status === 'inProgress' && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'done')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  Complete
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'todo')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.05] dark:bg-white/[0.08] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.14] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.85} />
                  To Do
                </button>
              </>
            )}

            {task.status === 'done' && (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'todo')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.05] dark:bg-white/[0.08] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.14] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.85} />
                  Reopen
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, 'inProgress')}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-[10px] text-[12.5px] font-medium text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-85 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" strokeWidth={2} />
                  Resume
                </button>
              </>
            )}
          </div>

          {/* Utility icon buttons (crisp vector SVGs, generous hit area) */}
          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={() => onEdit(task)}
              title="Edit task"
              aria-label={`Edit ${task.title}`}
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.09] active:scale-95 transition-all"
            >
              <Pencil className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(task.id)}
              title="Duplicate task"
              aria-label={`Duplicate ${task.title}`}
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.09] active:scale-95 transition-all"
            >
              <Copy className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              title="Delete task"
              aria-label={`Delete ${task.title}`}
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 active:scale-95 transition-all"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};
