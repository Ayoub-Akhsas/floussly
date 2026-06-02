import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  const t = await getTranslations("Auth");

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold">{t("registerTitle")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("registerSubtitle")}
          </p>
        </div>
        <RegisterForm />
        <p className="text-center text-sm text-muted-foreground">
          {t("hasAccount")}{" "}
          <a href="/login" className="font-medium text-primary hover:underline">
            {t("signInLink")}
          </a>
        </p>
      </div>
    </div>
  );
}
