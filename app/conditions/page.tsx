import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { getUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Conditions d'utilisation" };

/** Date de la dernière modification de cette page, à changer avec son contenu. */
const UPDATED = "29 décembre 2026";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      <div className="grid gap-3 text-[15px] leading-relaxed text-muted [&_strong]:font-semibold [&_strong]:text-text">{children}</div>
    </section>
  );
}

const inline = "font-medium text-accent-text underline underline-offset-4";

/** Conditions d'utilisation, courtes. Publique : on la lit avant de s'inscrire. */
export default async function TermsPage() {
  const signedIn = (await getUserId()) !== null;

  return (
    <main className="pt-safe mx-auto w-full max-w-2xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] md:px-8">
      <PageHeader title="Conditions d'utilisation" back={signedIn ? "/reglages" : "/connexion"} />
      <div className="grid gap-8">
        <Section id="quoi" title="Ce qu'est Fonte">
          <p>
            Fonte est une application privée et gratuite, ouverte sur invitation à un cercle d&apos;amis. Elle sert à noter ses entraînements, ses repas, ses courses et son
            budget. Elle n&apos;a rien de commercial : pas d&apos;abonnement, pas de publicité.
          </p>
        </Section>

        <Section id="sante" title="Pas un avis médical">
          <p>
            Les cibles, charges suggérées, zones cardiaques et prédictions de Fonte sont des repères généraux, calculés à partir de ce que tu notes. Ils ne remplacent
            pas l&apos;avis d&apos;un médecin, d&apos;un diététicien ou d&apos;un entraîneur. <strong>En cas de douleur, de symptôme ou de doute, arrête et consulte un professionnel de santé.</strong>
          </p>
        </Section>

        <Section id="compte" title="Ton compte">
          <p>
            Une invitation sert à une seule personne. Tu es responsable de ce que tu notes et de l&apos;accès à ta boîte e-mail, qui te permet de te connecter. Tu peux
            tout exporter ou supprimer ton compte à tout moment, depuis Réglages.
          </p>
          <p>
            Ce que tu montres à tes amis, tu le choisis catégorie par catégorie, et tu peux le retirer quand tu veux. Respecte ce qu&apos;ils te montrent : ne le diffuse
            pas hors de Fonte sans leur accord.
          </p>
        </Section>

        <Section id="service" title="Le service">
          <p>
            Fonte est fourni tel quel, par une personne et sur son temps libre. Il peut être interrompu, changer ou s&apos;arrêter ; dans ce dernier cas, tu seras
            prévenu à temps pour exporter tes données. Un compte qui détourne l&apos;application (accès aux données d&apos;un autre, envoi massif, contournement des
            protections) peut être supprimé.
          </p>
        </Section>

        <Section id="donnees" title="Tes données">
          <p>
            Ce que Fonte garde, où et qui peut le lire est décrit dans la page{" "}
            <Link href="/confidentialite" className={inline}>
              Confidentialité
            </Link>
            .
          </p>
        </Section>

        <p className="text-[13px] text-muted">Dernière mise à jour : {UPDATED}.</p>
      </div>
    </main>
  );
}
