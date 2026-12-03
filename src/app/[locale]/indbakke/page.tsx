import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SectionHeading from "@/components/ui/SectionHeading";
import IndbakkeListe from "@/components/profile/IndbakkeListe";
import { createClient } from "@/lib/supabase/server";
import { getSeerNyt } from "@/lib/data/indbakke";

export const metadata: Metadata = { title: "Indbakke" };

interface IndbakkePageProps {
  params: Promise<{ locale: string }>;
}

/**
 * Seer-indbakken — "Nyt fra dem du følger" (brugerens beslutninger
 * 3/12): de beskeder skaberen selv deler via "Del til følgere"-knappen
 * i studiet (del_til_foelgere-RPC'en). Gæster sendes til login
 * (profil-mønsteret); tom/pæn ved pre-migration og en helt ny konto.
 */
export default async function IndbakkePage({ params }: IndbakkePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("indbakke");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const beskeder = user ? await getSeerNyt(user.id) : [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <SectionHeading
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
      />
      <IndbakkeListe beskeder={beskeder} indlogget={Boolean(user)} />
    </div>
  );
}
