import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { MapaPage } from "@/components/sections/MapaPage"

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "mapa" })
  return { title: t("title"), description: t("description") }
}

export default function Mapa() {
  return <MapaPage />
}
