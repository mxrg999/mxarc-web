import React from 'react'

export const metadata = { title: 'mxarc.com CMS' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
