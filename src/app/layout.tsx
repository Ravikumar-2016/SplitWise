import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ 
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: "SplitEase - Split Expenses Easily",
  description: "The easiest way to split expenses with friends. Track payments, settle debts, and stay fair.",
  keywords: ["expense splitter", "bill splitting", "expense tracker", "split bills", "group expenses"],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} min-h-screen`}>{children}</body>
    </html>
  )
}
