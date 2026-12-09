import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { ProfilPage } from "@/components/sections/ProfilPage"

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "profile" })
  return { title: t("title"), description: t("description") }
}

export default function Profil() {
  return <ProfilPage />
}
