"use client"

import { usePathname } from "next/navigation"
import { AppHeader } from "@/components/app-header"
import { Footer } from "@/components/footer"

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  
  const noHeaderFooterRoutes = ["/", "/login", "/onboard", "/forgot-password"]
  const showHeaderFooter = !noHeaderFooterRoutes.includes(pathname)

  return (
    <>
      {showHeaderFooter && <AppHeader />}
      {children}
      {showHeaderFooter && <Footer />}
    </>
  )
}