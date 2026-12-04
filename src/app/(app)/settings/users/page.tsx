"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { USER_ROLES } from "@/lib/constants";
import { createAuthUser } from "@/lib/firebase/auth";
import {
  listUsers,
  updateUserProfile,
  upsertUserProfile,
} from "@/lib/firebase/firestore";
import { userFormSchema, type UserFormValues } from "@/schemas";
import type { AppUser } from "@/types";

export default function UsersSettingsPage() {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "staff",
      active: true,
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await listUsers());
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      router.replace("/settings");
      return;
    }
    void load();
  }, [isAdmin, router, load]);

  async function onSubmit(values: UserFormValues) {
    if (!values.password) {
      toast.error("Password is required for new users");
      return;
    }
    setSubmitting(true);
    try {
      const existing = users.find(
        (u) => u.email.toLowerCase() === values.email.toLowerCase()
      );
      if (existing) {
        toast.error("That email is already in the users list");
        return;
      }
      const uid = await createAuthUser(values.email, values.password);
      await upsertUserProfile(uid, {
        name: values.name,
        email: values.email,
        role: values.role,
        active: values.active,
      });
      toast.success("User created");
      setOpen(false);
      form.reset({
        name: "",
        email: "",
        password: "",
        role: "staff",
        active: true,
      });
      await load();
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        toast.error(
          "Email exists in Firebase Auth but the password does not match. Use the same password, or delete that user under Authentication → Users."
        );
      } else if (code === "auth/weak-password") {
        toast.error("Password is too weak (min 6 characters)");
      } else if (code === "permission-denied") {
        toast.error(
          "Permission denied writing user profile — publish updated firestore.rules"
        );
      } else {
        toast.error(
          err instanceof Error ? err.message : "Failed to create user"
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleActive(user: AppUser) {
    try {
      await updateUserProfile(user.id, { active: !user.active });
      toast.success(user.active ? "User deactivated" : "User activated");
      await load();
    } catch {
      toast.error("Update failed");
    }
  }

  async function changeRole(user: AppUser, role: AppUser["role"]) {
    try {
      await updateUserProfile(user.id, { role });
      toast.success("Role updated");
      await load();
    } catch {
      toast.error("Update failed");
    }
  }

  if (!isAdmin) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Users</h1>
        <Button onClick={() => setOpen(true)}>Add user</Button>
      </div>

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <Card key={user.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div>
                  <p className="font-semibold">{user.name}</p>
                  <p className="text-sm text-slate-500">{user.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    value={user.role}
                    onValueChange={(v) =>
                      void changeRole(user, v as AppUser["role"])
                    }
                  >
                    <SelectTrigger className="w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {USER_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void toggleActive(user)}
                  >
                    {user.active ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add user</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input {...form.register("name")} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" {...form.register("email")} />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <Input type="password" {...form.register("password")} />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={form.watch("role")}
                onValueChange={(v) =>
                  form.setValue("role", v as UserFormValues["role"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {USER_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating…" : "Create user"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
