'use client'

import { useState, useEffect } from 'react'
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    addMonths,
    subMonths
} from 'date-fns'
import { he } from 'date-fns/locale'
import { ChevronRight, ChevronLeft, Plus } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { getEvents } from '@/app/actions/events'
import { getCalendarNotes, upsertCalendarNote, uploadDayImage } from '@/app/actions/calendar'
import DayDetailModal from './DayDetailModal'
import { useSession } from 'next-auth/react'
import { Loader2 } from 'lucide-react'

// Helper for Tailwind classes
function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs))
}

// Redefining export to accept props
interface MonthViewProps {
    onAddEvent?: (date: Date) => void
    lastUpdate?: number
    onEventsChange?: () => void
}

export default function MonthView({ onAddEvent, lastUpdate, onEventsChange }: MonthViewProps) {
    const { data: session } = useSession()
    const [currentDate, setCurrentDate] = useState(new Date())
    const [notes, setNotes] = useState<any[]>([])
    const [events, setEvents] = useState<any[]>([])
    const [selectedDate, setSelectedDate] = useState<Date | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    const monthStart = startOfMonth(currentDate)
    const monthEnd = endOfMonth(currentDate)
    const startDate = startOfWeek(monthStart, { locale: he })
    const endDate = endOfWeek(monthEnd, { locale: he })

    const days = eachDayOfInterval({
        start: startDate,
        end: endDate
    })

    // Fetch events and notes when month changes
    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true)
            const [eventsRes, notesRes] = await Promise.all([
                getEvents(startDate, endDate),
                getCalendarNotes(startDate, endDate)
            ])

            if (eventsRes.success && eventsRes.data) {
                setEvents(eventsRes.data)
            }
            if (notesRes.success && notesRes.data) {
                setNotes(notesRes.data)
            }
            setIsLoading(false)
        }
        fetchData()
    }, [currentDate, lastUpdate]) // removed implicit dependency on startDate/endDate as they depend on currentDate

    const nextMonth = () => setCurrentDate(addMonths(currentDate, 1))
    const prevMonth = () => setCurrentDate(subMonths(currentDate, 1))
    const today = new Date()

    // Format header: חודש שנה (e.g., ינואר 2024)
    const headerText = format(currentDate, 'MMMM yyyy', { locale: he })

    // Days of week headers (starts Sunday in IL)
    const weekDays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

    return (
        <div className="flex flex-col h-full bg-white rounded-lg shadow ring-1 ring-gray-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b px-6 py-4">
                <h2 className="text-xl font-semibold text-gray-900 flex-auto">
                    {headerText}
                </h2>
                <div className="flex items-center gap-2">
                    <button
                        onClick={prevMonth}
                        className="p-1.5 hover:bg-gray-100 rounded-full text-gray-600"
                    >
                        <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                        onClick={nextMonth}
                        className="p-1.5 hover:bg-gray-100 rounded-full text-gray-600"
                    >
                        <ChevronLeft className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Calendar Grid Container - Scrollable on mobile */}
            <div className="flex-auto overflow-x-auto relative">
                {isLoading && (
                    <div className="absolute inset-0 z-50 bg-white/50 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                    </div>
                )}
                <div className="grid grid-cols-7 grid-rows-[auto_1fr] h-full min-h-[500px] min-w-[700px] sm:min-w-0">
                    {/* Week Day Headers */}
                    {weekDays.map((day) => (
                        <div key={day} className="py-2 text-center text-sm font-semibold text-gray-700 border-b bg-gray-50">
                            {day}
                        </div>
                    ))}

                    {/* Days */}
                    {days.map((day, dayIdx) => {
                        const isSelectedMonth = isSameMonth(day, monthStart)
                        const isToday = isSameDay(day, today)

                        // Filter events for this day
                        const dayEvents = events.filter(event => isSameDay(new Date(event.startTime), day))

                        // Find notes
                        const dayNote = notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), day))
                        const weekNote = notes.find(n => n.type === 'WEEK' && isSameDay(new Date(n.date), startOfWeek(day, { locale: he })))
                        const dayImage = notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), day))?.imageUrl
                        const isStartOfWeek = isSameDay(day, startOfWeek(day, { locale: he }))

                        return (
                            <div
                                key={day.toString()}
                                onClick={() => setSelectedDate(day)}
                                style={dayImage ? {
                                    backgroundImage: `url(${dayImage})`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center'
                                } : undefined}
                                className={cn(
                                    "relative border-b border-l min-h-[100px] p-2 transition hover:bg-gray-50 cursor-pointer flex flex-col gap-1 group",
                                    // Only apply background color if NO image
                                    !isSelectedMonth && !dayImage && "bg-gray-50/50",
                                    !dayImage && isSelectedMonth && "bg-white",
                                    dayIdx % 7 === 6 && "border-l-0"
                                )}
                            >
                                {/* Overlay for better readability if image exists */}
                                {dayImage && (
                                    <div className="absolute inset-0 bg-white/60 pointer-events-none group-hover:bg-white/40 transition" />
                                )}

                                {/* Content Wrapper (relative z-10) */}
                                <div className="relative z-10 flex flex-col h-full">
                                    {/* Week Header (Only on Sunday) */}
                                    {isStartOfWeek && weekNote && (
                                        <div className="bg-purple-100 text-purple-800 text-xs font-bold px-1 rounded -mx-1 mb-1 truncate">
                                            שבוע: {weekNote.content}
                                        </div>
                                    )}

                                    <div className="flex justify-between items-start">
                                        <span
                                            className={cn(
                                                "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full",
                                                isSelectedMonth ? "text-gray-900" : "text-gray-400",
                                                isToday && "bg-blue-600 text-white"
                                            )}
                                        >
                                            {format(day, 'd')}
                                        </span>
                                        {dayNote && (
                                            <span className="text-xs font-bold text-gray-600 bg-yellow-100 px-1 rounded max-w-[80px] truncate">
                                                {dayNote.content}
                                            </span>
                                        )}
                                    </div>

                                    <div className="mt-1 space-y-1 flex-1">
                                        {dayEvents.map(event => {
                                            // Determine styling
                                            let style: any = {}
                                            let hasCustomStyle = false

                                            if (event.customColor) {
                                                style = { backgroundColor: event.customColor, color: 'white' }
                                                hasCustomStyle = true
                                            } else if (event.collaborators && event.collaborators.length > 0) {
                                                const colors = [
                                                    event.creator?.color || '#3b82f6',
                                                    ...event.collaborators.map((c: any) => c.color || '#3b82f6')
                                                ]
                                                // Create hard-stop gradient
                                                const step = 100 / colors.length
                                                const stops = colors.map((c: string, i: number) => {
                                                    return `${c} ${i * step}%, ${c} ${(i + 1) * step}%`
                                                }).join(', ')
                                                style = { background: `linear-gradient(135deg, ${stops})`, color: 'white' }
                                                hasCustomStyle = true
                                            } else if (event.creator?.color) {
                                                style = { backgroundColor: event.creator.color, color: 'white' }
                                                hasCustomStyle = true
                                            }

                                            return (
                                                <div
                                                    key={event.id}
                                                    className={cn(
                                                        "text-xs px-1 py-0.5 rounded truncate cursor-context-menu font-medium shadow-sm",
                                                        !hasCustomStyle && (event.type === 'CLEANING' ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700")
                                                    )}
                                                    style={style}
                                                    title={`${event.title}${event.collaborators?.length ? ` (+${event.collaborators.length})` : ''}`}
                                                >
                                                    {event.title}
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
            {
                selectedDate && (
                    <DayDetailModal
                        isOpen={!!selectedDate}
                        onClose={() => setSelectedDate(null)}
                        date={selectedDate}
                        events={events.filter(e => isSameDay(new Date(e.startTime), selectedDate))}
                        userRole={session?.user?.role}
                        userId={session?.user?.id}
                        onAddEvent={() => {
                            if (onAddEvent) onAddEvent(selectedDate)
                        }}
                        onUpdate={() => {
                            if (onEventsChange) onEventsChange()
                        }}
                        // Note Props
                        dayNote={notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), selectedDate))?.content}
                        weekNote={notes.find(n => n.type === 'WEEK' && isSameDay(new Date(n.date), startOfWeek(selectedDate, { locale: he })))?.content}
                        onSaveNote={async (type, content) => {
                            // Date logic moved to top or inside
                            let targetDate = selectedDate
                            if (type === 'WEEK') {
                                targetDate = startOfWeek(selectedDate, { locale: he })
                            }

                            await upsertCalendarNote(targetDate, type, content)
                            // Trigger refresh
                            if (onEventsChange) onEventsChange()
                        }}
                        dayImage={notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), selectedDate))?.imageUrl}
                        onUploadImage={async (file) => {

                            // If file is null, we are deleting the image
                            if (!file) {
                                const currentNote = notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), selectedDate))
                                if (currentNote) {
                                    // Update with null imageUrl (pass undefined)
                                    await upsertCalendarNote(selectedDate, 'DAY', currentNote.content, undefined)
                                }
                            } else {
                                // Upload new image
                                const formData = new FormData()
                                formData.append('file', file)
                                formData.append('date', selectedDate.toISOString())

                                const uploadRes = await uploadDayImage(formData)
                                if (uploadRes.success && uploadRes.data) {
                                    // Update note with new imageUrl
                                    const currentNote = notes.find(n => n.type === 'DAY' && isSameDay(new Date(n.date), selectedDate))
                                    await upsertCalendarNote(
                                        selectedDate,
                                        'DAY',
                                        currentNote?.content || '',
                                        uploadRes.data.imageUrl
                                    )
                                }
                            }

                            if (onEventsChange) onEventsChange()
                        }}
                    />
                )
            }
        </div>
    )
}
