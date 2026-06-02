"use client"

import { useLocale, useTranslations } from "use-intl"
import { usePathname, useRouter } from "@/lib/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Globe } from "lucide-react"

const locales = ["en", "fr", "ar"] as const

export function LanguageSwitcher() {
  const locale = useLocale()
  const t = useTranslations("LanguageSwitcher")
  const pathname = usePathname()
  const router = useRouter()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer">
        <Globe className="h-5 w-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {locales.map((l) => (
          <DropdownMenuItem
            key={l}
            disabled={l === locale}
            onClick={() => {
              router.push(pathname, { locale: l })
            }}
          >
            <span className={l === locale ? "font-medium" : ""}>{t(l)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
