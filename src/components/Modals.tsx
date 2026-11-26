import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileSpreadsheet,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  Task,
  TaskStatus,
  ToastNotification,
  formatDateTime,
  formatShortDate,
  isTaskOverdue,
} from '../types/task';
import { parseTasksFromFile } from '../utils/excel';

/* ---------------- Task Detail Inspector (iOS Bottom Sheet / macOS Modal) ---------------- */

interface TaskDetailSheetProps {
  task: Task | null;
  onClose: () => void;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDuplicate: (taskId: number) => void;
  onDelete: (taskId: number) => void;
}

export const TaskDetailSheet: React.FC<TaskDetailSheetProps> = ({
  task,
  onClose,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  if (!task) return null;

  const overdue = isTaskOverdue(task);
  const statusLabel =
    task.status === 'todo'
      ? 'To Do'
      : task.status === 'inProgress'
        ? 'In Progress'
        : 'Done';

  const priorityColor =
    task.priority === 'high'
      ? 'text-rose-600 dark:text-rose-400'
      : task.priority === 'medium'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-sheet-title"
    >
      <div
        className="glass-sheet w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[24px] p-5 sm:p-6 max-h-[85dvh] overflow-y-auto pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile iOS Drag Handle */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-4" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-900/[0.08] dark:border-white/[0.08]">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Task Inspector
            </p>
            <h3
              id="detail-sheet-title"
              className="mt-1 font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white break-words"
            >
              {task.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task details"
            className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.1] transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
          </button>
        </div>

        <div className="py-4 space-y-4">
          {task.description ? (
            <p className="text-[14.5px] leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {task.description}
            </p>
          ) : (
            <p className="text-sm italic text-slate-400 dark:text-slate-500">
              No description added.
            </p>
          )}

          {/* Clean key-value detail rows */}
          <dl className="rounded-[16px] bg-slate-900/[0.04] dark:bg-white/[0.05] p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Status</dt>
              <dd className="font-medium text-slate-900 dark:text-white">{statusLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Priority</dt>
              <dd className={`font-medium capitalize ${priorityColor}`}>{task.priority}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Assigned By</dt>
              <dd className="font-medium text-slate-900 dark:text-white truncate">
                {task.assignedBy}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Due Date</dt>
              <dd
                className={`font-mono-tabular font-medium ${
                  overdue
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatShortDate(task.dueDate)} {overdue ? '(Overdue)' : ''}
              </dd>
            </div>
          </dl>

          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 font-mono-tabular">
            <div>Created: {formatDateTime(task.createdAt)}</div>
            <div>Last Modified: {formatDateTime(task.lastModified)}</div>
          </div>
        </div>

        {/* Footer quick actions */}
        <div className="pt-4 border-t border-slate-900/[0.08] dark:border-white/[0.08] flex flex-wrap gap-2">
          {task.status !== 'inProgress' && (
            <button
              type="button"
              onClick={() => {
                onStatusChange(task.id, 'inProgress');
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-all whitespace-nowrap"
            >
              <Play className="w-4 h-4" strokeWidth={2} />
              In Progress
            </button>
          )}
          {task.status !== 'done' ? (
            <button
              type="button"
              onClick={() => {
                onStatusChange(task.id, 'done');
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 transition-all whitespace-nowrap"
            >
              <Check className="w-4 h-4" strokeWidth={2.2} />
              Mark Done
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onStatusChange(task.id, 'todo');
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-900/[0.06] dark:bg-white/[0.09] hover:bg-slate-900/[0.11] transition-all whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
              Reopen
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.11] transition-all whitespace-nowrap"
          >
            <Pencil className="w-4 h-4" strokeWidth={1.8} />
            Edit
          </button>

          <button
            type="button"
            onClick={() => {
              onDuplicate(task.id);
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.11] transition-all whitespace-nowrap"
          >
            <Copy className="w-4 h-4" strokeWidth={1.8} />
            Duplicate
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(task.id);
            }}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all whitespace-nowrap ml-auto"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.8} />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Import Excel/CSV Modal ---------------- */

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (tasks: Task[]) => void;
  onError: (msg: string) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  open,
  onClose,
  onImport,
  onError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedTasks, setParsedTasks] = useState<Task[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  if (!open) return null;

  const resetAndClose = () => {
    setFileName('');
    setParsedTasks([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  };

  const processFile = async (file: File) => {
    try {
      const tasks = await parseTasksFromFile(file);
      if (tasks.length === 0) {
        onError('No rows found in the selected spreadsheet.');
        return;
      }
      setFileName(file.name);
      setParsedTasks(tasks);
    } catch {
      onError('Could not read file. Please choose a valid .xlsx, .xls, or .csv file.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={resetAndClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div
        className="glass-sheet w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] p-5 sm:p-6 max-h-[88dvh] overflow-y-auto pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-4" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h3
              id="import-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-white"
            >
              Import Tasks
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Upload an Excel (.xlsx, .xls) or CSV file
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close import dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.1]"
          >
            <X className="w-5 h-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* Drop Zone */}
        <label
          htmlFor="excelFileInput"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void processFile(dropped);
          }}
          className={`mt-5 flex flex-col items-center justify-center text-center p-6 rounded-[18px] border-2 border-dashed cursor-pointer transition-all ${
            isDragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
              : 'border-slate-300 dark:border-slate-700 hover:border-[var(--accent)] hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.03]'
          }`}
        >
          <FileSpreadsheet
            className="w-9 h-9 text-[var(--accent)] mb-2.5"
            strokeWidth={1.6}
          />
          <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
            Choose Excel or CSV file
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {fileName
              ? `${fileName} · ${parsedTasks.length} tasks ready`
              : 'Tap to browse or drag & drop here'}
          </span>
          <input
            ref={fileInputRef}
            id="excelFileInput"
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen) void processFile(chosen);
            }}
          />
        </label>

        {/* Preview list */}
        {parsedTasks.length > 0 && (
          <div className="mt-4 rounded-[14px] bg-slate-900/[0.04] dark:bg-white/[0.05] p-3.5 max-h-48 overflow-y-auto">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Preview (first {Math.min(5, parsedTasks.length)} of {parsedTasks.length})
            </p>
            <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
              {parsedTasks.slice(0, 5).map((task) => (
                <div key={task.id} className="py-2 first:pt-0 last:pb-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {task.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                    {task.assignedBy} · {task.priority} · Due {task.dueDate}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[42px] px-4 rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.11] transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedTasks.length === 0}
            onClick={() => {
              onImport(parsedTasks);
              resetAndClose();
            }}
            className="min-h-[42px] px-5 rounded-[12px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            Import {parsedTasks.length > 0 ? `(${parsedTasks.length})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Confirmation Modal ---------------- */

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm p-4"
      onClick={onCancel}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className="glass-sheet w-full max-w-sm rounded-[24px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          id="confirm-modal-title"
          className="font-display text-lg font-semibold text-slate-900 dark:text-white"
        >
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {message}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.09] hover:bg-slate-900/[0.11] transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-[12px] text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-all"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Frosted Glass Toast Notification ---------------- */

interface ToastBannerProps {
  toast: ToastNotification | null;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast }) => {
  if (!toast) return null;

  const accentBorder =
    toast.type === 'error'
      ? 'border-rose-500/30 text-rose-700 dark:text-rose-300'
      : toast.type === 'warning'
        ? 'border-amber-500/30 text-amber-700 dark:text-amber-300'
        : 'border-emerald-500/30 text-slate-900 dark:text-white';

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4 w-full max-w-sm">
      <div
        role="status"
        className={`glass-sheet rounded-[16px] px-4 py-3 text-center text-sm font-medium border ${accentBorder}`}
      >
        {toast.message}
      </div>
    </div>
  );
};
