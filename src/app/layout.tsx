import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Floussly - Expense Tracker",
  description: "Track your expenses and manage your finances",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
