import "@/app/globals.css";
import Link from "next/link";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-neutral-50">
        <nav className="sticky top-0 z-10 border-b bg-white">
          <div className="mx-auto max-w-5xl flex gap-4 p-3 text-sm">
            <Link href="/recipes">Recettes</Link>
            <Link href="/planner">Planning</Link>
            <Link href="/basket">Panier</Link>
            <Link href="/inventory">Stock</Link>
            <Link href="/settings">Préférences</Link>
          </div>
        </nav>
        <main className="mx-auto max-w-5xl p-4">{children}</main>
      </body>
    </html>
  );
}
