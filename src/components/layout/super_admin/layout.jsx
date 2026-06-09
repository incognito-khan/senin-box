import React from 'react'
import SuperAdminHeader from './header'

export default function SuperAdminLayout({ children }) {
    return (
        <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 font-poppins relative overflow-x-hidden transition-colors duration-500">
            {/* Abstract Background Accents */}
            <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10 animate-pulse" />
            <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-button/5 rounded-full blur-[120px] pointer-events-none -z-10" />
            <SuperAdminHeader />
            {children}
        </div>
    )
}
