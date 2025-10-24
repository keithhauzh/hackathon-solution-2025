export const metadata = {
  title: 'Fleet Idle Dashboard - SaveTrucks',
  description: 'Monitor vehicle idle time and fuel waste'
}

import './globals.css'
import React from 'react'
import { ThemeProvider } from './ThemeContext'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          <main className="container py-6 space-y-6">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  )
}
