import Link from "next/link";
import { card, primaryButtonClass } from "@/components/fleet/primitives";

export default function NotFound() {
  return (
    <div className={`${card} px-6 py-14 text-center`}>
      <p className="text-sm font-semibold text-danger">Błąd 404</p>
      <h1 className="mt-2 text-2xl font-bold">Nie znaleziono strony ani rekordu.</h1>
      <Link href="/" className={`${primaryButtonClass} mt-6`}>Wróć na pulpit</Link>
    </div>
  );
}
