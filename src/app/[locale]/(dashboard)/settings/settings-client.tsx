"use client";

import { useState } from "react";
import { useTranslations } from "use-intl";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Loader2, Plus, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import type { Currency } from "@/types";

type SalaryData = {
  amount: number;
  currency: string;
  currentSavings: number;
};

type ProfileData = {
  name: string;
  email: string;
};

type PasswordData = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type SetPasswordData = {
  newPassword: string;
  confirmPassword: string;
};

interface SettingsClientProps {
  user: { name: string; email: string };
  categories: { id: string; name: string; color: string }[];
  salary: { amount: number; currency: string; currentSavings: number } | null;
  hasPassword: boolean;
  hasGoogleLinked: boolean;
}

export function SettingsClient({ user, categories, salary, hasPassword, hasGoogleLinked }: SettingsClientProps) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const [isSavingsVisible, setIsSavingsVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [savingSalary, setSavingSalary] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingSetPassword, setSavingSetPassword] = useState(false);
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [unlinkingGoogle, setUnlinkingGoogle] = useState(false);

  const salarySchema = z.object({
    amount: z.number().positive(t("validation.salaryPositive")),
    currency: z.string().min(1, t("validation.currencyRequired")),
    currentSavings: z.number().min(0, t("validation.savingsNonNegative")),
  });

  const profileSchema = z.object({
    name: z.string().min(1, t("validation.nameRequired")),
    email: z.string().email(t("validation.invalidEmail")),
  });

  const passwordSchema = z
    .object({
      currentPassword: z.string().min(6, t("validation.currentPasswordMin")),
      newPassword: z.string().min(6, t("validation.newPasswordMin")),
      confirmPassword: z.string().min(6, t("validation.confirmPasswordMin")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("validation.passwordsNotMatch"),
      path: ["confirmPassword"],
    });

  const setPasswordSchema = z
    .object({
      newPassword: z.string().min(6, t("validation.newPasswordMin")),
      confirmPassword: z.string().min(6, t("validation.confirmPasswordMin")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("validation.passwordsNotMatch"),
      path: ["confirmPassword"],
    });

  const {
    register: registerSalary,
    handleSubmit: handleSalarySubmit,
    setValue: setSalaryValue,
    watch: watchSalary,
    formState: { errors: salaryErrors },
  } = useForm<SalaryData>({
    resolver: zodResolver(salarySchema),
    defaultValues: {
      amount: salary?.amount ?? 0,
      currency: salary?.currency ?? "MAD",
      currentSavings: salary?.currentSavings ?? 0,
    },
  });

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<ProfileData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<PasswordData>({
    resolver: zodResolver(passwordSchema),
  });

  const {
    register: registerSetPassword,
    handleSubmit: handleSetPasswordSubmit,
    reset: resetSetPassword,
    formState: { errors: setPasswordErrors },
  } = useForm<SetPasswordData>({
    resolver: zodResolver(setPasswordSchema),
  });

  const currency = watchSalary("currency");

  const onSalarySubmit = async (data: SalaryData) => {
    setSavingSalary(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, type: "salary", currentSavings: data.currentSavings }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("salaryUpdated"));
      router.refresh();
    } catch {
      toast.error(t("salaryUpdateFailed"));
    } finally {
      setSavingSalary(false);
    }
  };

  const onProfileSubmit = async (data: ProfileData) => {
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? t("profileUpdateFailed"));
      }
      toast.success(t("profileUpdated"));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("profileUpdateFailed"));
    } finally {
      setSavingProfile(false);
    }
  };

  const onPasswordSubmit = async (data: PasswordData) => {
    setSavingPassword(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "password",
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? t("passwordChangeFailed"));
      }
      toast.success(t("passwordChanged"));
      resetPassword();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("passwordChangeFailed"));
    } finally {
      setSavingPassword(false);
    }
  };

  const onSetPasswordSubmit = async (data: SetPasswordData) => {
    setSavingSetPassword(true);
    try {
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "password",
          newPassword: data.newPassword,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? t("passwordSetFailed"));
      }
      toast.success(t("passwordSet"));
      resetSetPassword();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("passwordSetFailed"));
    } finally {
      setSavingSetPassword(false);
    }
  };

  const handleLinkGoogle = async () => {
    setLinkingGoogle(true);
    try {
      await signIn("google", { callbackUrl: "/settings" });
    } catch {
      toast.error(t("googleLinked"));
    } finally {
      setLinkingGoogle(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setUnlinkingGoogle(true);
    try {
      const res = await fetch("/api/user/unlink-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "google" }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? t("googleUnlinkFailed"));
      }
      toast.success(t("googleUnlinked"));
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("googleUnlinkFailed"));
    } finally {
      setUnlinkingGoogle(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "category",
          name: newCategoryName.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("categoryAdded"));
      setNewCategoryName("");
      router.refresh();
    } catch {
      toast.error(t("categoryAddFailed"));
    } finally {
      setAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setDeletingCategory(id);
    try {
      const res = await fetch(`/api/categories`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error();
      toast.success(t("categoryDeleted"));
      router.refresh();
    } catch {
      toast.error(t("categoryDeleteFailed"));
    } finally {
      setDeletingCategory(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("subtitle")}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {t("profile")}
          </CardTitle>
          <CardDescription>
            {t("profileDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleProfileSubmit(onProfileSubmit)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="name">{t("name")}</Label>
              <Input
                id="name"
                placeholder={t("namePlaceholder")}
                {...registerProfile("name")}
              />
              {profileErrors.name && (
                <p className="text-sm text-destructive">
                  {profileErrors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t("emailPlaceholder")}
                {...registerProfile("email")}
              />
              {profileErrors.email && (
                <p className="text-sm text-destructive">
                  {profileErrors.email.message}
                </p>
              )}
            </div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {hasPassword ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {t("changePassword")}
            </CardTitle>
            <CardDescription>
              {t("changePasswordDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handlePasswordSubmit(onPasswordSubmit)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="currentPassword">{t("currentPassword")}</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  placeholder={t("currentPasswordPlaceholder")}
                  {...registerPassword("currentPassword")}
                />
                {passwordErrors.currentPassword && (
                  <p className="text-sm text-destructive">
                    {passwordErrors.currentPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">{t("newPassword")}</Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder={t("newPasswordPlaceholder")}
                  {...registerPassword("newPassword")}
                />
                {passwordErrors.newPassword && (
                  <p className="text-sm text-destructive">
                    {passwordErrors.newPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">{t("confirmNewPassword")}</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder={t("confirmNewPasswordPlaceholder")}
                  {...registerPassword("confirmPassword")}
                />
                {passwordErrors.confirmPassword && (
                  <p className="text-sm text-destructive">
                    {passwordErrors.confirmPassword.message}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={savingPassword}>
                {savingPassword && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("changePasswordBtn")}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {t("setPassword")}
            </CardTitle>
            <CardDescription>
              {t("setPasswordDesc")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSetPasswordSubmit(onSetPasswordSubmit)}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label htmlFor="set-newPassword">{t("newPassword")}</Label>
                <Input
                  id="set-newPassword"
                  type="password"
                  placeholder={t("newPasswordPlaceholder")}
                  {...registerSetPassword("newPassword")}
                />
                {setPasswordErrors.newPassword && (
                  <p className="text-sm text-destructive">
                    {setPasswordErrors.newPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-confirmPassword">{t("confirmNewPassword")}</Label>
                <Input
                  id="set-confirmPassword"
                  type="password"
                  placeholder={t("confirmNewPasswordPlaceholder")}
                  {...registerSetPassword("confirmPassword")}
                />
                {setPasswordErrors.confirmPassword && (
                  <p className="text-sm text-destructive">
                    {setPasswordErrors.confirmPassword.message}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={savingSetPassword}>
                {savingSetPassword && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {t("setPasswordBtn")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {t("connectedAccounts")}
          </CardTitle>
          <CardDescription>
            {t("connectedAccountsDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg border px-4 py-3">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span className="text-sm font-medium">{t("google")}</span>
            </div>
            {hasGoogleLinked ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs text-green-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t("connected")}
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={handleUnlinkGoogle}
                  disabled={unlinkingGoogle}
                >
                  {unlinkingGoogle ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    t("disconnect")
                  )}
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleLinkGoogle}
                disabled={linkingGoogle}
              >
                {linkingGoogle ? (
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                ) : null}
                {t("connect")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {t("monthlySalary")}
          </CardTitle>
          <CardDescription>
            {t("monthlySalaryDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSalarySubmit(onSalarySubmit)}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-2">
              <Label htmlFor="amount">{t("salaryAmount")}</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                placeholder={t("salaryPlaceholder")}
                {...registerSalary("amount", { valueAsNumber: true })}
              />
              {salaryErrors.amount && (
                <p className="text-sm text-destructive">
                  {salaryErrors.amount.message}
                </p>
              )}
            </div>
            <div className="w-full space-y-2 sm:w-32">
              <Label>{t("currency")}</Label>
              <Select
                value={currency}
                onValueChange={(v) => v && setSalaryValue("currency", v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MAD">MAD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="currentSavings">{t("totalSavings")}</Label>
              <div className="relative">
                <Input
                  id="currentSavings"
                  type={isSavingsVisible ? "number" : "password"}
                  step="0.01"
                  placeholder={t("savingsPlaceholder")}
                  className="pr-9"
                  {...registerSalary("currentSavings", { valueAsNumber: true })}
                />
                <button
                  type="button"
                  onClick={() => setIsSavingsVisible((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {isSavingsVisible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={savingSalary}>
              {savingSalary && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {t("categories")}
          </CardTitle>
          <CardDescription>
            {t("categoriesDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder={t("newCategoryPlaceholder")}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <Button
              onClick={handleAddCategory}
              disabled={addingCategory || !newCategoryName.trim()}
            >
              {addingCategory ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {t("addCategory")}
            </Button>
          </div>
          <div className="space-y-2">
            {categories.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {t("noCategories")}
              </p>
            )}
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-sm">{cat.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDeleteCategory(cat.id)}
                  disabled={deletingCategory === cat.id}
                >
                  {deletingCategory === cat.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
