'use client'

import React, { useState, useEffect } from 'react'
import { getSystemSettings, updateSystemSettings } from '@/app/actions/system'

export default function SystemSettingsForm() {
    const [loading, setLoading] = useState(true)
    const [maxDuration, setMaxDuration] = useState(120)
    const [maxEvents, setMaxEvents] = useState(3)
    const [maxConcurrent, setMaxConcurrent] = useState(5)

    const [snifColor, setSnifColor] = useState('#f97316')
    const [staffColor, setStaffColor] = useState('#1e40af')

    useEffect(() => {
        async function load() {
            setLoading(true)
            const res = await getSystemSettings()
            if (res.success && res.data) {
                setMaxDuration(res.data.maxPeulaDurationMinutes)
                setMaxEvents(res.data.maxEventsPerMadrichPerWeek)
                setMaxConcurrent(res.data.maxConcurrentEvents)
                if (res.data.snifColor) setSnifColor(res.data.snifColor)
                if (res.data.staffColor) setStaffColor(res.data.staffColor)
            }
            setLoading(false)
        }
        load()
    }, [])

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        const res = await updateSystemSettings({
            maxPeulaDurationMinutes: Number(maxDuration),
            maxEventsPerMadrichPerWeek: Number(maxEvents),
            maxConcurrentEvents: Number(maxConcurrent),
            snifColor,
            staffColor
        })
        if (res.success) {
            alert('הגדרות נשמרו בהצלחה!')
        } else {
            alert('שגיאה בשמירת הגדרות')
        }
    }

    const handleConcurrentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newVal = Number(e.target.value)
        setMaxConcurrent(newVal)
        if (newVal > 1) {
            setMaxEvents(newVal - 1)
        }
    }

    return (
        <div className="bg-white shadow rounded-lg p-6 mb-8">
            <h2 className="text-xl font-bold mb-6 text-gray-800 border-b pb-2">חוקים וצבעי סניף</h2>
            <form onSubmit={handleSave} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום פעולות עתידיות (בו-זמנית)</label>
                        <input
                            type="number"
                            value={maxConcurrent}
                            onChange={handleConcurrentChange}
                            className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            שינוי ערך זה יעדכן אוטומטית את מכסת הפעולות השבועית ל- (ערך זה פחות 1).
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום משך פעולה (דקות)</label>
                        <input
                            type="number"
                            value={maxDuration}
                            onChange={e => setMaxDuration(Number(e.target.value))}
                            className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום פעולות למדריך (בשבוע)</label>
                        <input
                            type="number"
                            value={maxEvents}
                            onChange={e => setMaxEvents(Number(e.target.value))}
                            className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">צבע כלל סניפי (Snif)</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={snifColor}
                                onChange={e => setSnifColor(e.target.value)}
                                className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                            />
                            <span className="text-gray-600 font-mono">{snifColor}</span>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">צבע צוות הדרכה/ניקיון (Staff)</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={staffColor}
                                onChange={e => setStaffColor(e.target.value)}
                                className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                            />
                            <span className="text-gray-600 font-mono">{staffColor}</span>
                        </div>
                    </div>
                </div>
                <div className="pt-4 border-t">
                    <button className="bg-blue-800 text-white px-6 py-3 rounded-lg hover:bg-blue-900 font-bold shadow-lg transition w-full md:w-auto">
                        שמור הגדרות מחדש
                    </button>
                </div>
            </form>
        </div>
    )
}
