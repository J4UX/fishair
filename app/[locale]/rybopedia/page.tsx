import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { RybopediaPage } from "@/components/sections/RybopediaPage"

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "rybopedia" })
  return { title: t("title"), description: t("description") }
}

export default function Rybopedia() {
  return <RybopediaPage />
}
