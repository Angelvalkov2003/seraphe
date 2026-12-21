import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-[2.25rem] text-plum-800">Не е намерено</h1>
      <p className="mt-3 text-ink-soft">Записът не съществува или е изтрит.</p>
      <Link href="/admin" className="mt-6 inline-block text-plum-800 underline underline-offset-4">
        Към началото на админа
      </Link>
    </div>
  );
}
