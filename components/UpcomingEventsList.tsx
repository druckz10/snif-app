'use client'

import { useState, useMemo } from 'react'
import { format, isSameDay } from 'date-fns'
import { he } from 'date-fns/locale'
import { Filter, User, ChevronDown, ChevronUp, MapPin, Clock, Calendar as CalendarIcon, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { SafeEvent } from '@/types'

const SHEVET_ORDER = ['זרעים', 'נבטים', 'ניצנים', 'מעלות', 'מעפילים', 'הרא"ה', 'יובל', 'עמיקם', 'עולים']

export default function UpcomingEventsList({ initialEvents }: { initialEvents: SafeEvent[] }) {
    const router = useRouter()

    // Filters
    const [filterGender, setFilterGender] = useState<'ALL' | 'BOYS' | 'GIRLS'>('ALL')
    const [showWholeSnif, setShowWholeSnif] = useState(true) // Default show global events
    const [selectedShevatim, setSelectedShevatim] = useState<string[]>([]) // By Shevet Name
    const [isFilterOpen, setIsFilterOpen] = useState(false)

    // Expanded Cards
    const [expandedEventId, setExpandedEventId] = useState<string | null>(null)

    // Derived Data for Filter Options
    const availableShevatim = useMemo(() => {
        const unique = new Set<string>()
        initialEvents.forEach(e => {
            if (e.creator?.role === 'MADRICH' && e.creator?.shevet) {
                unique.add(e.creator.shevet)
            }
        })
        // Sort according to predefined order
        return Array.from(unique).sort((a, b) => {
            return SHEVET_ORDER.indexOf(a) - SHEVET_ORDER.indexOf(b)
        })
    }, [initialEvents])

    // Filtering Logic
    const filteredEvents = useMemo(() => {
        return initialEvents.filter(event => {
            if (!event.creator) return false

            const isKomonarit = event.creator.role === 'KOMONARIT'

            // 1. Whole Snif Filter
            if (!showWholeSnif && isKomonarit) return false

            // 2. Shevet Filter
            if (selectedShevatim.length > 0 && !isKomonarit) {
                // If the event creator has a Shevet field, check if it's selected.
                // If they don't have a Shevet set, they are "Other"? Or hide them?
                // For now, if filtered by Shevet, we expect a match.
                if (!event.creator.shevet || !selectedShevatim.includes(event.creator.shevet)) return false
            }

            // 3. Gender Filter
            if (filterGender !== 'ALL' && !isKomonarit) {
                if (filterGender === 'BOYS' && event.creator.gender !== 'MALE') return false
                if (filterGender === 'GIRLS' && event.creator.gender !== 'FEMALE') return false
            }

            return true
        })
    }, [initialEvents, filterGender, showWholeSnif, selectedShevatim])

    const toggleShevet = (name: string) => {
        setSelectedShevatim(prev =>
            prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]
        )
    }

    return (
        <div className="space-y-4">
            {/* Filters Header - Sticky */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 sticky top-0 z-10 transition-all">
                <div className="flex justify-between items-center mb-2">
                    <h2 className="text-lg font-bold text-blue-900">פעולות קרובות</h2>
                    <button
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        className={`flex items-center gap-1 text-sm font-medium px-3 py-1.5 rounded-full transition ${isFilterOpen ? 'bg-blue-100 text-blue-800 ring-2 ring-blue-500' : 'bg-gray-100 text-gray-700'}`}
                    >
                        <Filter className="w-4 h-4" />
                        סינון
                        {selectedShevatim.length > 0 && <span className="bg-blue-600 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full ml-1">{selectedShevatim.length}</span>}
                    </button>
                    <button onClick={() => router.push('/')} className="text-sm text-gray-500 hover:underline">
                        חזרה ללוח
                    </button>
                </div>

                {/* Collapsible Filter Area */}
                {isFilterOpen && (
                    <div className="space-y-4 pt-2 border-t mt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                        {/* Gender */}
                        <div className="flex p-1 bg-gray-100 rounded-lg">
                            <button onClick={() => setFilterGender('ALL')} className={`flex-1 py-1 text-sm font-medium rounded-md transition ${filterGender === 'ALL' ? 'bg-white shadow text-blue-800' : 'text-gray-500 hover:text-gray-900'}`}>הכל</button>
                            <button onClick={() => setFilterGender('BOYS')} className={`flex-1 py-1 text-sm font-medium rounded-md transition ${filterGender === 'BOYS' ? 'bg-white shadow text-blue-800' : 'text-gray-500 hover:text-gray-900'}`}>בנים</button>
                            <button onClick={() => setFilterGender('GIRLS')} className={`flex-1 py-1 text-sm font-medium rounded-md transition ${filterGender === 'GIRLS' ? 'bg-white shadow text-blue-800' : 'text-gray-500 hover:text-gray-900'}`}>בנות</button>
                        </div>

                        {/* Whole Snif Toggle */}
                        <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">כלל סניפי (קומונרית)</span>
                            <button
                                onClick={() => setShowWholeSnif(!showWholeSnif)}
                                className={`w-11 h-6 flex items-center rounded-full transition-colors duration-200 focus:outline-none ${showWholeSnif ? 'bg-purple-600' : 'bg-gray-200'}`}
                            >
                                <span className={`w-4 h-4 transform bg-white rounded-full transition-transform duration-200 ${showWholeSnif ? '-translate-x-6' : '-translate-x-1'}`} />
                            </button>
                        </div>

                        {/* Shevet List */}
                        <div>
                            <span className="text-xs font-semibold text-gray-500 block mb-2">סינון לפי שבט:</span>
                            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                                <button
                                    onClick={() => setSelectedShevatim([])}
                                    className={`px-3 py-1 rounded-full text-xs font-medium border transition ${selectedShevatim.length === 0 ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                                >
                                    כל השבטים
                                </button>
                                {availableShevatim.map(name => (
                                    <button
                                        key={name}
                                        onClick={() => toggleShevet(name)}
                                        className={`px-3 py-1 rounded-full text-xs font-medium border transition ${selectedShevatim.includes(name) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                                    >
                                        {name}
                                    </button>
                                ))}
                            </div>
                            {availableShevatim.length === 0 && (
                                <p className="text-xs text-gray-400 mt-1">לא נמצאו שבטים בפעילויות הקרובות. (יש לעדכן פרטי מדריכים בממשק הניהול)</p>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Event List */}
            <div className="space-y-3">
                {filteredEvents.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-lg border border-dashed border-gray-300">
                        <CalendarIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-gray-900">אין פעילויות מוצגות</h3>
                        <p className="text-gray-500 mt-1">נסה לשנות את הסינון כדי לראות תוצאות</p>
                    </div>
                ) : (
                    filteredEvents.map(event => {
                        if (!event.creator) return null

                        const isExpanded = expandedEventId === event.id

                        // Color styling
                        let badgeColor = event.customColor || event.creator.color || '#3b82f6'
                        let borderColor = badgeColor

                        const dateStr = format(new Date(event.startTime), 'EEEE, d בMMMM', { locale: he })
                        const timeStr = `${format(new Date(event.startTime), 'HH:mm')} - ${format(new Date(event.endTime), 'HH:mm')}`

                        return (
                            <div
                                key={event.id}
                                className={`bg-white rounded-lg border shadow-sm transition-all duration-200 overflow-hidden ${isExpanded ? 'ring-1 ring-blue-500' : 'hover:shadow-md'}`}
                                style={{ borderRightWidth: '4px', borderRightColor: borderColor }}
                            >
                                <div
                                    className="p-4 cursor-pointer"
                                    onClick={() => setExpandedEventId(isExpanded ? null : event.id)}
                                >
                                    <div className="flex justify-between items-start gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                                                <span className="font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-full">
                                                    {dateStr}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {timeStr}
                                                </span>
                                            </div>
                                            <h3 className="text-base font-bold text-gray-900 truncate pr-1">
                                                {event.title}
                                            </h3>
                                            <div className="flex items-center gap-2 mt-1">
                                                {/* Show SHEVET NAME if available, otherwise Madrich Name */}
                                                {event.creator.shevet ? (
                                                    <span className="text-xs font-bold text-white bg-blue-600 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                        <Users className="w-3 h-3" />
                                                        שבט {event.creator.shevet}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs font-medium text-gray-700 flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded">
                                                        <User className="w-3 h-3" />
                                                        {event.creator.name}
                                                    </span>
                                                )}

                                                {event.location === 'SNIF' && (
                                                    <span className="text-xs font-medium text-orange-700 bg-orange-50 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                        <MapPin className="w-3 h-3" />
                                                        בסניף
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                                        </div>
                                    </div>
                                </div>

                                {isExpanded && (
                                    <div className="bg-gray-50 px-4 py-3 border-t text-sm text-gray-700 animate-in slide-in-from-top-1 duration-200">
                                        {event.description && (
                                            <p className="mb-3 whitespace-pre-wrap">{event.description}</p>
                                        )}
                                        <div className="flex flex-wrap gap-2 text-xs text-gray-600 mt-2">
                                            <div className="bg-white px-2 py-1 rounded border">
                                                סוג: {event.type}
                                            </div>
                                            <div className="bg-white px-2 py-1 rounded border">
                                                מארגן: {event.creator.name}
                                            </div>
                                            {event.collaborators.length > 0 && (
                                                <div className="bg-white px-2 py-1 rounded border">
                                                    שותפים: {event.collaborators.map((c: any) => c.name).join(', ')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
            </div>

            {initialEvents.length >= 50 && (
                <p className="text-center text-xs text-gray-400 pt-4">מציג את 50 הפעילויות הקרובות ביותר</p>
            )}
        </div>
    )
}
