import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/layout/Logo";
import { isAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Вход" };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="flex flex-1 items-center justify-center bg-plum-900 px-5 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Logo className="w-48" />
        </div>
        <div className="mt-10 bg-white p-8">
          <h1 className="font-serif text-h3 text-plum-800">Вход в админа</h1>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
