"use client";

import { useState } from "react";
import { Cpu, Sun, Moon, Monitor, Check, Globe, KeyRound } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { TabToggle } from "@/components/ui/TabToggle";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { changePassword, MIN_PASSWORD_LENGTH } from "@/lib/api/account";

type ThemeOption = "light" | "dark" | "system";

// Hardcoded preview palette — intentionally not using CSS vars so previews
// always show the correct colour regardless of the active theme
const LIGHT  = { bg: "#F5F0EA", surface: "#FFFFFF", text: "#C8D0C0", muted: "#E5E7EB" };
const DARK   = { bg: "#191D14", surface: "#232819", text: "#4A5540", muted: "#353D2A" };
const SIDEBAR = "#6B7B5C";

function MiniPreview({ themeValue }: { themeValue: ThemeOption }) {
  const isSystem = themeValue === "system";
  const pal = themeValue === "dark" ? DARK : LIGHT;

  return (
    <div className="h-20 relative overflow-hidden">
      {isSystem ? (
        <div className="absolute inset-0 flex">
          <div className="flex-1" style={{ background: LIGHT.bg }} />
          <div className="flex-1" style={{ background: DARK.bg }} />
        </div>
      ) : (
        <div className="absolute inset-0" style={{ background: pal.bg }} />
      )}

      {/* Sidebar strip */}
      <div className="absolute inset-y-0 left-0 w-7" style={{ background: SIDEBAR }} />

      {isSystem ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Monitor size={22} className="text-white drop-shadow" />
        </div>
      ) : (
        <div
          className="absolute top-2 left-9 right-2 bottom-2 rounded-md p-2"
          style={{ background: pal.surface }}
        >
          <div className="h-1.5 w-3/4 rounded mb-1.5" style={{ background: pal.text }} />
          <div className="h-1 w-1/2 rounded mb-2" style={{ background: pal.muted }} />
          <div className="h-4 w-full rounded" style={{ background: pal.muted, opacity: 0.5 }} />
        </div>
      )}
    </div>
  );
}

const THEME_OPTIONS: { value: ThemeOption; label: string; Icon: React.ElementType }[] = [
  { value: "light",  label: "Light",  Icon: Sun },
  { value: "dark",   label: "Dark",   Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-semibold text-muted uppercase tracking-wider">{title}</h2>
      {children}
    </section>
  );
}

function SettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-surface rounded-xl border border-border p-6 flex flex-col gap-5">
      {children}
    </div>
  );
}

function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDone(false);
    if (!current) return setError("Enter your current password.");
    if (next.length < MIN_PASSWORD_LENGTH) return setError(`The new password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (next !== confirm) return setError("The two new passwords don't match.");
    if (next === current) return setError("The new password must be different from the current one.");
    setSaving(true);
    setError(null);
    try {
      await changePassword(current, next);
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold text-text mb-0.5">Change Password</p>
        <p className="text-xs text-muted">You stay signed in on this device after changing it.</p>
      </div>
      {error && <p className="text-sm text-error bg-error-bg border border-error-border rounded-lg px-3 py-2">{error}</p>}
      {done && <p className="text-sm text-success bg-success-bg border border-success/30 rounded-lg px-3 py-2">Password changed.</p>}
      <Input label="Current password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}><KeyRound size={14} />Change Password</Button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { theme, setTheme, language, setLanguage } = useTheme();

  return (
    <div className="p-6 flex flex-col gap-8 max-w-2xl">

      {/* ── Account ─────────────────────────────────────────────────────────── */}
      <SettingsSection title="Account">
        <SettingsCard>
          <ChangePasswordForm />
        </SettingsCard>
      </SettingsSection>

      {/* ── Appearance ──────────────────────────────────────────────────────── */}
      <SettingsSection title="Appearance">
        <SettingsCard>
          <div>
            <p className="text-sm font-semibold text-text mb-0.5">Theme</p>
            <p className="text-xs text-muted">Choose how the EngageBot portal looks to you.</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {THEME_OPTIONS.map(({ value, label, Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  onClick={() => setTheme(value)}
                  className={`relative rounded-xl border-2 overflow-hidden text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active ? "border-primary shadow-sm" : "border-border hover:border-muted"
                  }`}
                >
                  <MiniPreview themeValue={value} />

                  <div
                    className={`flex items-center gap-2 px-3 py-2 ${
                      active ? "bg-primary-light" : "bg-subtle"
                    }`}
                  >
                    <Icon size={13} className={active ? "text-primary" : "text-muted"} />
                    <span
                      className={`text-xs font-medium flex-1 ${
                        active ? "text-primary" : "text-muted"
                      }`}
                    >
                      {label}
                    </span>
                    {active && <Check size={12} className="text-primary shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </SettingsCard>
      </SettingsSection>

      {/* ── Language & Region ───────────────────────────────────────────────── */}
      <SettingsSection title="Language & Region">
        <SettingsCard>
          <div>
            <p className="text-sm font-semibold text-text mb-0.5">Interface Language</p>
            <p className="text-xs text-muted mb-4">Select your preferred display language.</p>
            <TabToggle
              tabs={[
                { label: "English", value: "en" },
                { label: "Bahasa Malaysia", value: "ms" },
              ]}
              active={language}
              onChange={(v) => setLanguage(v as "en" | "ms")}
            />
            <p className="text-xs text-muted mt-3 flex items-center gap-1.5">
              <Globe size={12} className="shrink-0" />
              Full Bahasa Malaysia translation is coming in a future update.
            </p>
          </div>
        </SettingsCard>
      </SettingsSection>

      {/* ── About ───────────────────────────────────────────────────────────── */}
      <SettingsSection title="About">
        <SettingsCard>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shrink-0">
              <Cpu size={24} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <h3 className="text-sm font-semibold text-text">EngageBot Admin Portal</h3>
                <Badge label="v1.0.0-beta" variant="neutral" />
              </div>
              <p className="text-xs text-muted mb-2">
                Advanced Classroom Engagement Intelligence for Malaysian Secondary Schools
              </p>
              <p className="text-xs text-muted">© 2026 EngageBot Malaysia. All Rights Reserved.</p>
            </div>
          </div>

          <div className="flex gap-4 pt-4 border-t border-border">
            <button className="text-xs text-muted hover:text-text transition-colors">
              Security Policy
            </button>
            <button className="text-xs text-muted hover:text-text transition-colors">
              Privacy Notice
            </button>
            <button className="text-xs text-muted hover:text-text transition-colors">
              Usage Guidelines
            </button>
          </div>
        </SettingsCard>
      </SettingsSection>

    </div>
  );
}
