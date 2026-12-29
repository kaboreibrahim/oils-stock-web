"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { apiErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

/** Page demandée par l'ERP : seulement un chemin de cette application. */
function cheminInterne(suite: string | null) {
  return suite && /^\/(?![/\\])/.test(suite) ? suite : "/";
}

/** Arrivée depuis l'ERP : /erp?billet=…&suite=/sorties/… */
export default function EntreeErpPage() {
  const router = useRouter();
  const { status, loginErp } = useAuth();
  const [erreur, setErreur] = useState("");
  const parti = useRef(false);
  const entree = useRef(false);

  useEffect(() => {
    // Le billet ne sert qu'une fois : ne pas l'envoyer deux fois (React rejoue les effets en développement).
    if (parti.current) return;
    parti.current = true;
    const criteres = new URLSearchParams(window.location.search);
    const suite = cheminInterne(criteres.get("suite"));
    const billet = criteres.get("billet");
    // Le billet ne reste pas dans l'historique, la page demandée si (rechargement).
    window.history.replaceState(null, "", `/erp?suite=${encodeURIComponent(suite)}`);
    if (!billet) return;
    entree.current = true;
    loginErp(billet).then(
      () => router.replace(suite),
      (e) => setErreur(apiErrorMessage(e, "L'entrée depuis l'ERP n'a pas abouti. Retournez dans l'ERP et réessayez.")),
    );
  }, [loginErp, router]);

  // Page rechargée ou rouverte sans billet : la session est peut-être déjà ouverte.
  useEffect(() => {
    if (entree.current || status === "loading") return;
    const suite = cheminInterne(new URLSearchParams(window.location.search).get("suite"));
    router.replace(status === "authenticated" ? suite : "/login");
  }, [status, router]);

  return (
    <main className="flex min-h-[100dvh] flex-1 items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-8 text-center shadow-sm">
        <Image src="/oils-of-africa-logo.png" alt="Oils of Africa" width={200} height={200} priority className="mx-auto mb-4 h-24 w-24 object-contain" />
        {erreur ? (
          <>
            <p role="alert" className="text-sm text-foreground">{erreur}</p>
            <Link href="/login" className="mt-5 inline-block text-sm font-medium text-accent-strong hover:underline">
              Se connecter ici
            </Link>
          </>
        ) : (
          <p role="status" className="text-sm text-muted">Ouverture du stock…</p>
        )}
      </div>
    </main>
  );
}
