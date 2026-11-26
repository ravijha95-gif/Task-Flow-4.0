import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock,
  Download,
  LayoutGrid,
  List,
  Moon,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AppView,
  DisplayMode,
  THEMES,
  Task,
  TaskPriority,
  TaskStatus,
  ToastNotification,
  createSampleTasks,
  isTaskOverdue,
} from './types/task';
import { exportTasksToExcel } from './utils/excel';
import { TaskCard } from './components/TaskCard';
import { TaskForm, TaskFormPayload } from './components/TaskForm';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import {
  ConfirmModal,
  ImportModal,
  TaskDetailSheet,
  ToastBanner,
} from './components/Modals';

const DEFAULT_SETTINGS: AppSettings = {
  swipeEnabled: true,
  notificationsEnabled: true,
  confirmDeleteEnabled: true,
  displayMode: 'grid',
  collapseSectionsByDefault: false,
  collapsedSections: {
    todo: false,
    inProgress: false,
    done: false,
  },
  visibleTasks: {
    todo: 6,
    inProgress: 6,
    done: 6,
  },
  theme: 'default',
  appearance: 'light',
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem('mobileSettings');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      collapsedSections: {
        ...DEFAULT_SETTINGS.collapsedSections,
        ...(parsed.collapsedSections ?? {}),
      },
      visibleTasks: {
        ...DEFAULT_SETTINGS.visibleTasks,
        ...(parsed.visibleTasks ?? {}),
      },
      theme: parsed.theme && parsed.theme in THEMES ? parsed.theme : 'default',
      appearance: parsed.appearance === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialTasks(): Task[] {
  try {
    const saved = localStorage.getItem('mobileTasks');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as Task[];
    }
    const initialized = localStorage.getItem('taskflow_initialized');
    if (!initialized) {
      const samples = createSampleTasks();
      localStorage.setItem('mobileTasks', JSON.stringify(samples));
      localStorage.setItem('taskflow_initialized', 'true');
      return samples;
    }
    return [];
  } catch {
    return createSampleTasks();
  }
}

const SECTION_META: {
  status: TaskStatus;
  title: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  iconColor: string;
}[] = [
  {
    status: 'todo',
    title: 'To Do',
    Icon: Circle,
    iconColor: 'text-[var(--accent)]',
  },
  {
    status: 'inProgress',
    title: 'In Progress',
    Icon: Clock,
    iconColor: 'text-amber-500 dark:text-amber-400',
  },
  {
    status: 'done',
    title: 'Done',
    Icon: CheckCircle2,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(loadInitialTasks);
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [activeView, setActiveView] = useState<AppView>('tasks');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist tasks
  useEffect(() => {
    try {
      localStorage.setItem('mobileTasks', JSON.stringify(tasks));
      localStorage.setItem('taskflow_initialized', 'true');
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks]);

  // Persist settings & apply accent CSS variables + dark mode class
  useEffect(() => {
    try {
      localStorage.setItem('mobileSettings', JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }

    const themeDef = THEMES[settings.theme] ?? THEMES.default;
    const root = document.documentElement;
    root.style.setProperty('--accent', themeDef.accent);
    root.style.setProperty('--accent-hover', themeDef.accentHover);
    root.style.setProperty('--accent-soft', themeDef.accentSoft);
    root.style.setProperty('--accent-ring', themeDef.accentRing);
    root.style.setProperty('--accent-secondary', themeDef.secondary);

    if (settings.appearance === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  const showToast = useCallback(
    (message: string, type: ToastNotification['type'] = 'success') => {
      if (!settings.notificationsEnabled) return;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    [settings.notificationsEnabled]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSetDisplayMode = (mode: DisplayMode) => {
    updateSettings({ displayMode: mode });
  };

  const handleToggleCollapse = (status: TaskStatus) => {
    setSettings((prev) => ({
      ...prev,
      collapsedSections: {
        ...prev.collapsedSections,
        [status]: !prev.collapsedSections[status],
      },
    }));
  };

  const handleToggleSeeMore = (status: TaskStatus, totalInSection: number) => {
    setSettings((prev) => {
      const currentVisible = prev.visibleTasks[status] ?? 6;
      const nextVisible = currentVisible < totalInSection ? totalInSection : 6;
      return {
        ...prev,
        visibleTasks: {
          ...prev.visibleTasks,
          [status]: nextVisible,
        },
      };
    });
  };

  /* ---------------- CRUD Handlers ---------------- */

  const handleCreateOrUpdateTask = (payload: TaskFormPayload) => {
    const now = new Date().toISOString();

    if (editingTask) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                title: payload.title,
                description: payload.description,
                assignedBy: payload.assignedBy,
                priority: payload.priority,
                dueDate: payload.dueDate,
                status: payload.status,
                lastModified: now,
              }
            : t
        )
      );
      setEditingTask(null);
      setActiveView('tasks');
      showToast('Task updated successfully.');
    } else {
      const newTask: Task = {
        id: Date.now(),
        title: payload.title,
        description: payload.description,
        assignedBy: payload.assignedBy,
        priority: payload.priority,
        dueDate: payload.dueDate,
        status: 'todo',
        createdAt: now,
        lastModified: now,
      };
      setTasks((prev) => [newTask, ...prev]);
      setActiveView('tasks');
      showToast('Task added to your workspace.');
    }
  };

  const handleStatusChange = (taskId: number, newStatus: TaskStatus) => {
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, status: newStatus, lastModified: now } : t
      )
    );
    const label =
      newStatus === 'todo'
        ? 'To Do'
        : newStatus === 'inProgress'
          ? 'In Progress'
          : 'Done';
    showToast(`Moved to ${label}.`);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setActiveView('form');
  };

  const handleDuplicateTask = (taskId: number) => {
    const original = tasks.find((t) => t.id === taskId);
    if (!original) return;
    const now = new Date().toISOString();
    const copy: Task = {
      ...original,
      id: Date.now(),
      title: `Copy of ${original.title}`,
      status: 'todo',
      createdAt: now,
      lastModified: now,
    };
    setTasks((prev) => [copy, ...prev]);
    showToast('Task duplicated.');
  };

  const performDelete = (taskId: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTask?.id === taskId) setSelectedTask(null);
    showToast('Task deleted.');
  };

  const handleRequestDelete = (taskId: number) => {
    if (settings.confirmDeleteEnabled) {
      setPendingDeleteId(taskId);
    } else {
      performDelete(taskId);
    }
  };

  const handleExport = () => {
    if (tasks.length === 0) {
      showToast('No tasks available to export.', 'warning');
      return;
    }
    try {
      exportTasksToExcel(tasks);
      showToast('Exported tasks to Excel (.xlsx).');
    } catch {
      showToast('Failed to export Excel spreadsheet.', 'error');
    }
  };

  const handleImportTasks = (imported: Task[]) => {
    const uniqueImported = imported.map((t, idx) => ({
      ...t,
      id: Date.now() + idx + Math.floor(Math.random() * 1000),
    }));
    setTasks((prev) => [...uniqueImported, ...prev]);
    setActiveView('tasks');
    showToast(`Imported ${uniqueImported.length} tasks.`);
  };

  const handleLoadSamples = () => {
    const fresh = createSampleTasks().map((t, i) => ({
      ...t,
      id: Date.now() + i,
    }));
    setTasks((prev) => [...fresh, ...prev]);
    setActiveView('tasks');
    showToast('Added sample tasks.');
  };

  /* ---------------- Filtering & Grouping ---------------- */

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.assignedBy.toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, priorityFilter]);

  const groupedTasks = useMemo(() => {
    const todo = filteredTasks.filter((t) => t.status === 'todo');
    const inProgress = filteredTasks.filter((t) => t.status === 'inProgress');
    const done = filteredTasks
      .filter((t) => t.status === 'done')
      .sort(
        (a, b) =>
          new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
      );
    return { todo, inProgress, done };
  }, [filteredTasks]);

  const overdueCount = useMemo(
    () => tasks.filter((t) => isTaskOverdue(t)).length,
    [tasks]
  );

  const viewHeaderTitle =
    activeView === 'tasks'
      ? 'Tasks'
      : activeView === 'form'
        ? editingTask
          ? 'Edit Task'
          : 'New Task'
        : activeView === 'stats'
          ? 'Analytics'
          : 'Settings';

  const navItems: {
    view: AppView;
    label: string;
    mobileLabel: string;
    Icon: React.FC<{ className?: string; strokeWidth?: number }>;
    count?: number;
  }[] = [
    {
      view: 'tasks',
      label: 'Tasks',
      mobileLabel: 'Tasks',
      Icon: LayoutGrid,
      count: tasks.length,
    },
    {
      view: 'form',
      label: 'Add Task',
      mobileLabel: 'Add',
      Icon: Plus,
    },
    {
      view: 'stats',
      label: 'Analytics',
      mobileLabel: 'Stats',
      Icon: BarChart3,
    },
    {
      view: 'settings',
      label: 'Settings',
      mobileLabel: 'Settings',
      Icon: Settings,
    },
  ];

  const handleOpenNewTask = () => {
    setEditingTask(null);
    setActiveView('form');
  };

  return (
    <div className="ios-wallpaper min-h-[100dvh] h-[100dvh] w-full flex flex-col md:flex-row overflow-hidden text-slate-900 dark:text-slate-100">
      {/* ==================== Desktop / Tablet macOS Sidebar ==================== */}
      <aside className="hidden md:flex md:flex-col w-[248px] lg:w-[264px] shrink-0 glass-sidebar p-4 justify-between">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              TaskFlow
            </span>
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  appearance: settings.appearance === 'dark' ? 'light' : 'dark',
                })
              }
              title={
                settings.appearance === 'dark'
                  ? 'Switch to Light Glass'
                  : 'Switch to Dark Glass'
              }
              aria-label="Toggle light and dark appearance"
              className="w-9 h-9 rounded-[10px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] transition-colors"
            >
              {settings.appearance === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.8} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.8} />
              )}
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Workspace navigation" className="space-y-1">
            {navItems.map(({ view, label, Icon, count }) => {
              const active = activeView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => {
                    if (view === 'form') setEditingTask(null);
                    setActiveView(view);
                  }}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-[12px] flex items-center justify-between text-sm font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.07] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.85} />
                    {label}
                  </span>
                  {typeof count === 'number' && (
                    <span
                      className={`font-mono-tabular text-xs ${
                        active ? 'text-white/85' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quiet Status Overview */}
          <div className="pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08] px-2 space-y-2.5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Overview
            </div>
            <div className="space-y-1.5 text-[13px]">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>To Do</span>
                <span className="font-mono-tabular font-medium">
                  {tasks.filter((t) => t.status === 'todo').length}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>In Progress</span>
                <span className="font-mono-tabular font-medium">
                  {tasks.filter((t) => t.status === 'inProgress').length}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Done</span>
                <span className="font-mono-tabular font-medium">
                  {tasks.filter((t) => t.status === 'done').length}
                </span>
              </div>
              {overdueCount > 0 && (
                <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 pt-1">
                  <span>Overdue</span>
                  <span className="font-mono-tabular font-semibold">{overdueCount}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Footer: Spreadsheet Actions */}
        <div className="pt-4 border-t border-slate-900/[0.07] dark:border-white/[0.08] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="min-h-[40px] px-2.5 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.05] dark:bg-white/[0.07] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.85} />
            Import
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="min-h-[40px] px-2.5 rounded-[11px] inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.05] dark:bg-white/[0.07] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.85} />
            Export
          </button>
        </div>
      </aside>

      {/* ==================== Main Content Column ==================== */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Compact Sticky Top Bar (Mobile: 52px iOS bar, Desktop: 58px macOS toolbar) */}
        <header className="glass-bar border-b shrink-0 z-30 pt-safe">
          <div className="h-[52px] md:h-[58px] px-4 sm:px-6 flex items-center justify-between gap-4 max-w-7xl mx-auto w-full">
            {/* Left: Mobile brand / Desktop view title */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="md:hidden font-display text-[17px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                TaskFlow
              </span>
              <h1 className="hidden md:block font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                {viewHeaderTitle}
              </h1>
            </div>

            {/* Right: Mobile quick actions / Desktop single primary CTA */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    appearance: settings.appearance === 'dark' ? 'light' : 'dark',
                  })
                }
                aria-label="Toggle appearance"
                className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.09] transition-colors"
              >
                {settings.appearance === 'dark' ? (
                  <Sun className="w-[18px] h-[18px]" strokeWidth={1.85} />
                ) : (
                  <Moon className="w-[18px] h-[18px]" strokeWidth={1.85} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                aria-label="Import tasks from Excel or CSV"
                className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.09] transition-colors"
              >
                <Upload className="w-[18px] h-[18px]" strokeWidth={1.85} />
              </button>
              <button
                type="button"
                onClick={handleExport}
                aria-label="Export tasks to Excel"
                className="md:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.09] transition-colors"
              >
                <Download className="w-[18px] h-[18px]" strokeWidth={1.85} />
              </button>

              {/* Desktop primary CTA */}
              {activeView !== 'form' && (
                <button
                  type="button"
                  onClick={handleOpenNewTask}
                  className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-[11px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.2} />
                  New Task
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
          <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8">
            {/* ==================== TASKS VIEW ==================== */}
            {activeView === 'tasks' && (
              <div className="space-y-4 sm:space-y-5">
                {/* Workspace Controls Toolbar: Responsive stack on mobile, 1 row on desktop */}
                <div className="glass-panel rounded-[20px] p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center gap-3">
                  <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2.5">
                    {/* List / Grid Segmented Control */}
                    <div
                      role="group"
                      aria-label="Display layout"
                      className="inline-flex items-center p-1 rounded-[12px] bg-slate-900/[0.06] dark:bg-white/[0.07] shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleSetDisplayMode('list')}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[9px] text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap ${
                          settings.displayMode === 'list'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" strokeWidth={2} />
                        List
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetDisplayMode('grid')}
                        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[9px] text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap ${
                          settings.displayMode === 'grid'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" strokeWidth={2} />
                        Grid
                      </button>
                    </div>

                    {/* Priority Filter Segmented Control */}
                    <div
                      role="group"
                      aria-label="Filter by priority"
                      className="inline-flex items-center p-1 rounded-[12px] bg-slate-900/[0.06] dark:bg-white/[0.07] overflow-x-auto max-w-full"
                    >
                      {(
                        [
                          { key: 'all', label: 'All' },
                          { key: 'high', label: 'High' },
                          { key: 'medium', label: 'Medium' },
                          { key: 'low', label: 'Low' },
                        ] as const
                      ).map((opt) => {
                        const active = priorityFilter === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setPriorityFilter(opt.key)}
                            className={`min-h-[36px] px-2.5 sm:px-3 rounded-[9px] text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Search Input */}
                  <div className="relative flex-1 min-w-0 lg:max-w-xs lg:ml-auto">
                    <Search
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.85}
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search tasks, people, notes..."
                      aria-label="Search tasks"
                      className="w-full min-h-[42px] pl-10 pr-9 rounded-[12px] text-sm bg-white/80 dark:bg-slate-900/65 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-900/[0.08] dark:border-white/[0.1] focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-ring)] transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Empty Workspace State */}
                {tasks.length === 0 ? (
                  <div className="glass-panel rounded-[24px] p-10 sm:p-14 text-center">
                    <SlidersHorizontal
                      className="w-10 h-10 text-slate-400 mx-auto mb-3.5"
                      strokeWidth={1.5}
                    />
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                      Your workspace is clear
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Add your first task, import an Excel or CSV sheet, or load sample tasks to explore the responsive grid.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenNewTask}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[12px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-all"
                      >
                        <Plus className="w-4 h-4" strokeWidth={2.2} />
                        Add Your First Task
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadSamples}
                        className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.11] transition-all"
                      >
                        Load Sample Tasks
                      </button>
                    </div>
                  </div>
                ) : filteredTasks.length === 0 ? (
                  <div className="glass-panel rounded-[22px] p-10 text-center">
                    <Search
                      className="w-9 h-9 text-slate-400 mx-auto mb-3"
                      strokeWidth={1.6}
                    />
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      No matching tasks
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Try adjusting your search query or priority filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setPriorityFilter('all');
                      }}
                      className="mt-4 min-h-[40px] px-4 rounded-[11px] text-sm font-medium text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-85 transition-opacity"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  /* ==================== Responsive Status Sections ==================== */
                  <div className="space-y-4 sm:space-y-5">
                    {SECTION_META.map(({ status, title, Icon, iconColor }) => {
                      const sectionTasks = groupedTasks[status];
                      const isCollapsed = settings.collapsedSections[status];
                      const visibleLimit = settings.visibleTasks[status] ?? 6;
                      const visibleSlice = sectionTasks.slice(0, visibleLimit);
                      const hasMore = sectionTasks.length > visibleLimit;
                      const isExpandedBeyondDefault =
                        sectionTasks.length > 6 && visibleLimit >= sectionTasks.length;

                      return (
                        <section
                          key={status}
                          className="glass-panel rounded-[22px] overflow-hidden"
                        >
                          {/* Collapsible Section Header */}
                          <button
                            type="button"
                            onClick={() => handleToggleCollapse(status)}
                            aria-expanded={!isCollapsed}
                            className="w-full min-h-[54px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-[18px] h-[18px] shrink-0 ${iconColor}`}
                                strokeWidth={2}
                              />
                              <h2 className="font-display text-[15.5px] sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                                {title}
                              </h2>
                              <span className="font-mono-tabular text-xs font-medium text-slate-500 dark:text-slate-400">
                                {sectionTasks.length}
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-[18px] h-[18px] text-slate-400 shrink-0 transition-transform duration-200 ${
                                isCollapsed ? '-rotate-90' : 'rotate-0'
                              }`}
                              strokeWidth={2}
                            />
                          </button>

                          {/* Section Body (Adaptive Responsive CSS Grid or List) */}
                          {!isCollapsed && (
                            <div className="px-3.5 sm:px-5 pb-4 sm:pb-5 pt-1 border-t border-slate-900/[0.05] dark:border-white/[0.06]">
                              {sectionTasks.length === 0 ? (
                                <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500">
                                  No {title.toLowerCase()} tasks right now.
                                </p>
                              ) : (
                                <>
                                  <div
                                    className={
                                      settings.displayMode === 'grid'
                                        ? 'mt-3 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 items-stretch'
                                        : 'mt-3 flex flex-col gap-2.5'
                                    }
                                  >
                                    {visibleSlice.map((task) => (
                                      <TaskCard
                                        key={task.id}
                                        task={task}
                                        displayMode={settings.displayMode}
                                        swipeEnabled={settings.swipeEnabled}
                                        onSelect={setSelectedTask}
                                        onStatusChange={handleStatusChange}
                                        onEdit={handleEditTask}
                                        onDuplicate={handleDuplicateTask}
                                        onDelete={handleRequestDelete}
                                      />
                                    ))}
                                  </div>

                                  {/* Section Footer cleanly OUTSIDE CSS Grid so columns stay balanced */}
                                  <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="font-mono-tabular">
                                      Showing {visibleSlice.length} of {sectionTasks.length}{' '}
                                      {sectionTasks.length === 1 ? 'task' : 'tasks'}
                                    </span>

                                    {(hasMore || isExpandedBeyondDefault) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleSeeMore(status, sectionTasks.length)
                                        }
                                        className="min-h-[36px] px-3.5 rounded-[10px] font-medium text-[var(--accent)] bg-[var(--accent-soft)] hover:opacity-85 transition-opacity whitespace-nowrap"
                                      >
                                        {hasMore
                                          ? `Show ${sectionTasks.length - visibleSlice.length} More`
                                          : 'Show Less'}
                                      </button>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== FORM VIEW ==================== */}
            {activeView === 'form' && (
              <TaskForm
                editingTask={editingTask}
                onSubmit={handleCreateOrUpdateTask}
                onCancel={() => {
                  setEditingTask(null);
                  setActiveView('tasks');
                }}
              />
            )}

            {/* ==================== ANALYTICS VIEW ==================== */}
            {activeView === 'stats' && <StatsView tasks={tasks} />}

            {/* ==================== SETTINGS VIEW ==================== */}
            {activeView === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={(patch) => {
                  updateSettings(patch);
                  if (patch.theme) showToast('Accent theme updated.');
                  if (patch.appearance)
                    showToast(
                      patch.appearance === 'dark'
                        ? 'Dark glass enabled.'
                        : 'Light glass enabled.'
                    );
                }}
                onOpenImport={() => setImportOpen(true)}
                onExport={handleExport}
                onLoadSamples={handleLoadSamples}
              />
            )}
          </div>
        </main>

        {/* ==================== Mobile iOS Bottom Tab Bar (Thumb Zone) ==================== */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 glass-bar border-t pb-safe"
        >
          <div className="grid grid-cols-4 h-[56px] items-center px-1">
            {navItems.map(({ view, mobileLabel, Icon }) => {
              const active = activeView === view;
              return (
                <button
                  key={view}
                  type="button"
                  onClick={() => {
                    if (view === 'form') setEditingTask(null);
                    setActiveView(view);
                  }}
                  className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? 'text-[var(--accent)]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon
                    className="w-[21px] h-[21px]"
                    strokeWidth={active ? 2.2 : 1.75}
                  />
                  <span className="text-[10.5px] font-medium tracking-tight leading-none">
                    {mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* ==================== Overlays & Glass Sheets ==================== */}
      <TaskDetailSheet
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onStatusChange={handleStatusChange}
        onEdit={handleEditTask}
        onDuplicate={handleDuplicateTask}
        onDelete={handleRequestDelete}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportTasks}
        onError={(msg) => showToast(msg, 'error')}
      />

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Delete Task"
        message="Are you sure you want to permanently remove this task? This action cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) {
            performDelete(pendingDeleteId);
            setPendingDeleteId(null);
          }
        }}
      />

      <ToastBanner toast={toast} />
    </div>
  );
}
