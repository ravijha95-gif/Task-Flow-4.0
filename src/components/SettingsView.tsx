import React from 'react';
import { Check, Download, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { AppSettings, AppearanceMode, THEMES, ThemeKey } from '../types/task';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenImport: () => void;
  onExport: () => void;
  onLoadSamples: () => void;
}

interface IOSToggleProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const IOSToggleRow: React.FC<IOSToggleProps> = ({
  id,
  label,
  description,
  checked,
  onChange,
}) => (
  <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-[14.5px] font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
      >
        {label}
      </label>
      <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
        {description}
      </p>
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[30px] w-[52px] shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
        checked ? 'bg-[var(--accent)]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`inline-block h-[26px] w-[26px] rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? 'translate-x-[22px]' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onOpenImport,
  onExport,
  onLoadSamples,
}) => {
  const themeList = Object.values(THEMES);

  const handleAppearanceChange = (mode: AppearanceMode) => {
    onUpdateSettings({ appearance: mode });
  };

  const handleThemeSelect = (themeKey: ThemeKey) => {
    onUpdateSettings({ theme: themeKey });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 max-w-5xl">
      {/* Appearance & Accent Theme Panel */}
      <div className="glass-panel rounded-[22px] p-5 sm:p-6 space-y-6">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Appearance
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Switch between macOS Light Frost and Dark Obsidian glass surfaces
          </p>
          <div className="mt-3.5 grid grid-cols-2 gap-1.5 p-1 rounded-[13px] bg-slate-900/[0.06] dark:bg-white/[0.07]">
            <button
              type="button"
              onClick={() => handleAppearanceChange('light')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-medium transition-all ${
                settings.appearance === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-4 h-4" strokeWidth={1.85} />
              Light Glass
            </button>
            <button
              type="button"
              onClick={() => handleAppearanceChange('dark')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[10px] text-sm font-medium transition-all ${
                settings.appearance === 'dark'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-4 h-4" strokeWidth={1.85} />
              Dark Glass
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-slate-900/[0.07] dark:border-white/[0.08]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Accent Color
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Personalize interactive highlights and active controls
          </p>
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2.5">
            {themeList.map((theme) => {
              const active = settings.theme === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => handleThemeSelect(theme.key)}
                  className={`flex flex-col items-center gap-2 p-2.5 rounded-[14px] border transition-all min-h-[44px] ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-transparent bg-slate-900/[0.03] dark:bg-white/[0.04] hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center shadow-sm"
                    style={{ background: theme.swatch }}
                  >
                    {active && <Check className="w-4 h-4 text-white" strokeWidth={2.5} />}
                  </span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {theme.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interaction & Data Settings Panel */}
      <div className="space-y-4 sm:space-y-5">
        <div className="glass-panel rounded-[22px] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Workspace Preferences
          </h3>
          <div className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.07]">
            <IOSToggleRow
              id="swipeToggle"
              label="Enable Swipe Actions"
              description="Swipe task cards left on touch screens to edit, duplicate, or delete"
              checked={settings.swipeEnabled}
              onChange={(val) => onUpdateSettings({ swipeEnabled: val })}
            />
            <IOSToggleRow
              id="notificationsToggle"
              label="Show Notifications"
              description="Display subtle glass toast feedback when tasks change"
              checked={settings.notificationsEnabled}
              onChange={(val) => onUpdateSettings({ notificationsEnabled: val })}
            />
            <IOSToggleRow
              id="confirmDeleteToggle"
              label="Confirm Delete"
              description="Ask for confirmation before removing a task permanently"
              checked={settings.confirmDeleteEnabled}
              onChange={(val) => onUpdateSettings({ confirmDeleteEnabled: val })}
            />
            <IOSToggleRow
              id="collapseSectionsToggle"
              label="Collapse Sections by Default"
              description="Start with status sections folded on load"
              checked={settings.collapseSectionsByDefault}
              onChange={(val) =>
                onUpdateSettings({
                  collapseSectionsByDefault: val,
                  collapsedSections: {
                    todo: val,
                    inProgress: val,
                    done: val,
                  },
                })
              }
            />
          </div>
        </div>

        {/* Data & Spreadsheet Portability */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Spreadsheet Data
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Import or export your task backlog with Excel (.xlsx) and CSV files
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-[12px] text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.11] dark:hover:bg-white/[0.14] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Upload className="w-4 h-4" strokeWidth={1.8} />
              Import Excel / CSV
            </button>
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-[12px] text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Download className="w-4 h-4" strokeWidth={1.8} />
              Export .xlsx
            </button>
            <button
              type="button"
              onClick={onLoadSamples}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-[12px] text-sm font-medium text-slate-600 dark:text-slate-300 border border-slate-900/10 dark:border-white/12 hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.06] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
              Add Sample Tasks
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
