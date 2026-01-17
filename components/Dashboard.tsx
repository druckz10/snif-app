'use client'

import React, { useState } from 'react'
import MonthView from '@/components/Calendar/MonthView'
import Header from '@/components/Header'
import AddEventModal from '@/components/Calendar/AddEventModal'
import { useSession } from 'next-auth/react'
import { Plus } from 'lucide-react'

export default function Dashboard() {
    const { data: session } = useSession()
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [initialDate, setInitialDate] = useState<Date | null>(null)
    const [lastUpdate, setLastUpdate] = useState(Date.now())

    const canAddEvent = session?.user?.role === 'KOMONARIT' || session?.user?.role === 'MADRICH' || session?.user?.role === 'SYSTEM_ADMIN'

    const handleUpdate = () => {
        setLastUpdate(Date.now())
    }

    const handleOpenAddEvent = (date?: Date) => {
        setInitialDate(date || null)
        setIsModalOpen(true)
    }

    return (
        <main className="min-h-screen p-4 sm:p-8">
            <div className="max-w-7xl mx-auto h-[calc(100vh-4rem)]">
                <Header />

                {/* Actions Bar for Authenticated Users */}
                {/* Actions Bar */}
                <div className="mb-4 flex flex-wrap gap-3 justify-end">
                    <a
                        href="/events"
                        className="bg-white text-blue-600 border border-blue-600 px-4 py-2 rounded-md hover:bg-blue-50 flex items-center gap-2 text-sm font-medium shadow-sm transition"
                    >
                        <span>רשימת פעולות</span>
                    </a>
                    {canAddEvent && (
                        <button
                            onClick={() => handleOpenAddEvent()}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2 text-sm font-medium shadow-sm transition"
                        >
                            <Plus className="w-4 h-4" />
                            <span>פעולה חדשה</span>
                        </button>
                    )}
                </div>

                <MonthView
                    onAddEvent={handleOpenAddEvent}
                    lastUpdate={lastUpdate}
                    onEventsChange={handleUpdate}
                />

                {isModalOpen && session?.user && (
                    <AddEventModal
                        isOpen={isModalOpen}
                        onClose={() => setIsModalOpen(false)}
                        userId={session.user.id}
                        userRole={session.user.role}
                        initialDate={initialDate}
                        onSuccess={handleUpdate}
                    />
                )}
            </div>
        </main>
    )
}
