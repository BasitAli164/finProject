import type React from "react"
import type { Metadata } from "next"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { UserProvider } from "@/contexts/user-context"
import { SocketProvider } from "@/contexts/socket-context"
import { Toaster } from "@/components/ui/toaster"
import { LayoutWrapper } from "@/components/layout-wrapper"

const inter = { className: 'font-sans' }

export const metadata: Metadata = {
  title: "Finance Software",
  description: "A comprehensive hotel management system for managing reservations, guests, rooms, and more.",

}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>

          <SocketProvider>
            <UserProvider>
              <LayoutWrapper>{children}</LayoutWrapper>
            </UserProvider>
          </SocketProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  )
}
