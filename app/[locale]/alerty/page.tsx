import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { AlertyPage } from "@/components/sections/AlertyPage"

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "alerts" })
  return { title: t("title"), description: t("description") }
}

export default function Alerty() {
  return <AlertyPage />
}
