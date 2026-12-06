"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EXPENSE_TYPES } from "@/lib/constants";
import {
  ensureDefaultSettings,
  getAppSettings,
  updateExpenseTypes,
} from "@/lib/firebase/firestore";
import type { AppSettings } from "@/types";

export default function GeneralSettingsPage() {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        await ensureDefaultSettings();
        setSettings(await getAppSettings());
      } catch {
        toast.error("Failed to load settings");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <Skeleton className="h-40 w-full" />;
  }

  const expenseTypes = settings?.expenseTypes?.length
    ? settings.expenseTypes
    : [...EXPENSE_TYPES];

  async function persist(next: string[]) {
    setSaving(true);
    try {
      const saved = await updateExpenseTypes(next);
      setSettings((prev) =>
        prev
          ? { ...prev, expenseTypes: saved }
          : {
              currency: "INR",
              activityTypes: [],
              expenseTypes: saved,
            }
      );
      toast.success("Expense types updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update expense types"
      );
    } finally {
      setSaving(false);
    }
  }

  function openAdd() {
    setEditingIndex(null);
    setDraft("");
    setDialogOpen(true);
  }

  function openEdit(index: number) {
    setEditingIndex(index);
    setDraft(expenseTypes[index] || "");
    setDialogOpen(true);
  }

  async function saveType() {
    const value = draft.trim();
    if (!value) {
      toast.error("Enter an expense type name");
      return;
    }
    const next = [...expenseTypes];
    const duplicate = next.some(
      (t, i) =>
        t.toLowerCase() === value.toLowerCase() && i !== editingIndex
    );
    if (duplicate) {
      toast.error("That expense type already exists");
      return;
    }
    if (editingIndex === null) {
      next.push(value);
    } else {
      next[editingIndex] = value;
    }
    setDialogOpen(false);
    await persist(next);
  }

  async function confirmDelete() {
    if (deletingIndex === null) return;
    if (expenseTypes.length <= 1) {
      toast.error("Keep at least one expense type");
      setDeleteOpen(false);
      return;
    }
    const next = expenseTypes.filter((_, i) => i !== deletingIndex);
    setDeleteOpen(false);
    setDeletingIndex(null);
    await persist(next);
  }

  return (
    <div className="space-y-4 pb-4">
      <h1
        className="text-2xl font-semibold tracking-tight"
        style={{ fontFamily: "var(--font-display), serif" }}
      >
        General
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Currency</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold">{settings?.currency || "INR"}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            All amounts are displayed in Indian Rupees.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Expense types</CardTitle>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Used in activity expense dropdowns.
              {isAdmin ? " Admin can add, edit, or delete." : " View only."}
            </p>
          </div>
          {isAdmin && (
            <Button type="button" size="sm" onClick={openAdd} disabled={saving}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {expenseTypes.map((type, index) => (
            <div
              key={`${type}-${index}`}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-white/70 px-3 py-2.5"
            >
              <span className="text-sm font-medium">{type}</span>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${type}`}
                    disabled={saving}
                    onClick={() => openEdit(index)}
                  >
                    <Pencil className="h-4 w-4 text-[var(--accent)]" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${type}`}
                    disabled={saving}
                    onClick={() => {
                      setDeletingIndex(index);
                      setDeleteOpen(true);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {isAdmin && (
        <>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingIndex === null
                    ? "Add expense type"
                    : "Edit expense type"}
                </DialogTitle>
                <DialogDescription>
                  This label appears in the Add Activity expense dropdown.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="expenseTypeName">Name</Label>
                  <Input
                    id="expenseTypeName"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="e.g. Guide fee"
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={() => void saveType()}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete expense type?</DialogTitle>
                <DialogDescription>
                  {deletingIndex !== null
                    ? `Remove “${expenseTypes[deletingIndex]}” from the list. Existing activities keep their saved type text.`
                    : "Remove this expense type."}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDeleteOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => void confirmDelete()}
                  disabled={saving}
                >
                  Delete
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
