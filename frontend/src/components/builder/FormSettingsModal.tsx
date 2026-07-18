"use client";

import { GitBranch, Palette, Plug, Users, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import type { Form } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";

/**
 * Form-level settings. The thank-you screen is a real, persisted setting;
 * theme and the advanced sections are intentional "Coming soon" placeholders
 * per the assignment's mocked-sections list.
 */
export function FormSettingsModal({
  open,
  form,
  onClose,
  onSaved,
}: {
  open: boolean;
  form: Form;
  onClose: () => void;
  onSaved: (settings: Form["settings"]) => void;
}) {
  const ty = form.settings?.thank_you ?? {};
  const [title, setTitle] = useState(ty.title ?? "");
  const [message, setMessage] = useState(ty.message ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const settings = {
        ...form.settings,
        thank_you: { title, message },
      };
      await api.updateForm(form.id, { settings });
      onSaved(settings);
      toast.success("Settings saved");
      onClose();
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Form settings"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Real: thank-you screen */}
        <section>
          <h3 className="mb-2 text-sm font-semibold">Thank-you screen</h3>
          <label className="mb-1 block text-xs text-neutral-500">Headline</label>
          <input
            className="input mb-2"
            value={title}
            placeholder="Thank you!"
            onChange={(e) => setTitle(e.target.value)}
          />
          <label className="mb-1 block text-xs text-neutral-500">Message</label>
          <input
            className="input"
            value={message}
            placeholder="Your response has been recorded."
            onChange={(e) => setMessage(e.target.value)}
          />
        </section>

        {/* Placeholders */}
        <section className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <h3 className="mb-3 text-sm font-semibold">More (coming soon)</h3>
          <div className="grid grid-cols-2 gap-2">
            <ComingSoon icon={Palette} label="Custom theme" />
            <ComingSoon icon={GitBranch} label="Logic jumps" />
            <ComingSoon icon={Plug} label="Integrations" />
            <ComingSoon icon={Users} label="Team sharing" />
          </div>
        </section>
      </div>
    </Modal>
  );
}

function ComingSoon({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-dashed border-neutral-200 px-3 py-2 text-sm text-neutral-400 dark:border-neutral-700">
      <Icon size={15} />
      <span className="flex-1">{label}</span>
      <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] uppercase dark:bg-neutral-800">
        Soon
      </span>
    </div>
  );
}
