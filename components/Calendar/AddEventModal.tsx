'use client'

import { Fragment, useState, useEffect } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { X } from 'lucide-react'
import { createEvent, updateEvent } from '@/app/actions/events'
import { getMadrichimForSelect } from '@/app/actions/users'
import { getSystemColors } from '@/app/actions/system'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'

interface AddEventModalProps {
    isOpen: boolean
    onClose: () => void
    userId: string
    userRole: string
    initialDate?: Date | null
    initialEvent?: any // For editing
    onSuccess?: () => void
}

export default function AddEventModal({ isOpen, onClose, userId, userRole, initialDate, initialEvent, onSuccess }: AddEventModalProps) {
    const isEditing = !!initialEvent

    const [title, setTitle] = useState(initialEvent?.title || '')
    const [description, setDescription] = useState(initialEvent?.description || '')
    const [type, setType] = useState(initialEvent?.type || 'PEULA')
    const [location, setLocation] = useState(initialEvent?.location || 'SNIF')

    // Advanced Features State
    const [collaborators, setCollaborators] = useState<string[]>(initialEvent?.collaborators?.map((c: any) => c.id) || [])
    const [availableMadrichim, setAvailableMadrichim] = useState<{ id: string, name: string }[]>([])
    // New: storage for dynamic system colors
    const [systemColors, setSystemColors] = useState({ snifColor: '#f97316', staffColor: '#1e40af' })

    const [eventStyle, setEventStyle] = useState<'NORMAL' | 'SNIF' | 'STAFF' | 'CUSTOM'>(() => {
        // Komonarit defaults to SNIF for new events
        if ((userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') && !initialEvent) return 'SNIF'
        return 'NORMAL'
    })

    const [customColor, setCustomColor] = useState(() => {
        if (initialEvent?.customColor) return initialEvent.customColor
        // Update default color if Komonarit new event
        if ((userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') && !initialEvent) return '#f97316'
        return ''
    })

    useEffect(() => {
        async function loadData() {
            // Load Madrichim for everyone except Chanichim
            if (userRole !== 'CHANICH') {
                const res = await getMadrichimForSelect()
                if (res.success && res.data) {
                    const safeMadrichim = res.data
                        .filter(u => u.id && u.name && u.id !== userId)
                        .map(u => ({ id: u.id!, name: u.name! }))
                    setAvailableMadrichim(safeMadrichim)
                }
            }
            // Load System Colors only for Komonarit (who sees the options)
            if (userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') {
                const res = await getSystemColors()
                if (res.success && res.data) {
                    setSystemColors(res.data)
                    // If creating new event and default is used, update it with real system color
                    if (!initialEvent) {
                        setCustomColor(res.data.snifColor)
                    }
                }
            }
        }
        loadData()
    }, [userRole, userId])

    // Fix Date Parsing: Use local string YYYY-MM-DD
    const formatDate = (d: Date) => {
        return format(d, 'yyyy-MM-dd')
    }

    const [date, setDate] = useState(() => {
        if (initialEvent?.startTime) return formatDate(new Date(initialEvent.startTime))
        if (initialDate) return formatDate(initialDate)
        return ''
    })

    const [startTime, setStartTime] = useState(() => {
        if (initialEvent?.startTime) return format(new Date(initialEvent.startTime), 'HH:mm')
        return ''
    })

    const [endTime, setEndTime] = useState(() => {
        if (initialEvent?.endTime) return format(new Date(initialEvent.endTime), 'HH:mm')
        return ''
    })
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const useRouter_ = useRouter()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        const startDateTime = new Date(`${date}T${startTime}`)
        const endDateTime = new Date(`${date}T${endTime}`)

        if (endDateTime <= startDateTime) {
            setError('שעת סיום חייבת להיות אחרי שעת התחלה')
            setLoading(false)
            return
        }

        if (startDateTime < new Date()) {
            setError('לא ניתן לקבוע פעולה בעבר')
            setLoading(false)
            return
        }

        if (isEditing) {
            const res = await updateEvent({
                id: initialEvent.id,
                title,
                description,
                type,
                location,
                startTime: startDateTime,
                endTime: endDateTime,
                userId,
                collaboratorIds: collaborators,
                customColor: customColor || undefined
            })
            if (res.success) {
                onClose()
                useRouter_.refresh()
                if (onSuccess) onSuccess()
            } else {
                setError(res.error || 'אירעה שגיאה בעדכון הפעולה')
            }
        } else {
            const res = await createEvent({
                title,
                description,
                type,
                location,
                startTime: startDateTime,
                endTime: endDateTime,
                creatorId: userId,
                collaboratorIds: collaborators,
                customColor: customColor || undefined
            })
            if (res.success) {
                onClose()
                setTitle('')
                setDescription('')
                setStartTime('')
                setEndTime('')
                useRouter_.refresh()
                if (onSuccess) onSuccess()
            } else {
                setError(res.error || 'אירעה שגיאה ביצירת הפעולה')
            }
        }

        setLoading(false)
    }

    return (
        <Transition.Root show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-10" onClose={onClose} dir="rtl">
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
                </Transition.Child>

                <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
                    <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                            enterTo="opacity-100 translate-y-0 sm:scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 translate-y-0 sm:scale-100"
                            leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
                        >
                            <Dialog.Panel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-right shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6">
                                <div className="absolute left-0 top-0 hidden ml-4 mt-4 sm:block">
                                    <button
                                        type="button"
                                        className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none"
                                        onClick={onClose}
                                    >
                                        <span className="sr-only">Close</span>
                                        <X className="h-6 w-6" aria-hidden="true" />
                                    </button>
                                </div>

                                <div className="mt-3 text-center sm:mt-0 sm:text-right">
                                    <Dialog.Title as="h3" className="text-lg font-semibold leading-6 text-gray-900">
                                        {isEditing ? 'עריכת פעולה' : 'הוספת פעולה חדשה'}
                                    </Dialog.Title>
                                    <div className="mt-4">
                                        <form onSubmit={handleSubmit} className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">כותרת</label>
                                                <input
                                                    type="text"
                                                    required
                                                    value={title}
                                                    onChange={e => setTitle(e.target.value)}
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 text-black"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">תיאור</label>
                                                <textarea
                                                    value={description}
                                                    onChange={e => setDescription(e.target.value)}
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 text-black"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">מיקום הפעילות</label>
                                                <select
                                                    value={location}
                                                    onChange={e => setLocation(e.target.value)}
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 bg-white text-black"
                                                >
                                                    <option value="SNIF">בסניף</option>
                                                    <option value="OTHER">מחוץ לסניף</option>
                                                </select>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    * ניתן לקיים רק פעילות אחת בסניף בו-זמנית.
                                                </p>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">סוג פעילות</label>
                                                <select
                                                    value={type}
                                                    onChange={e => setType(e.target.value)}
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 bg-white text-black"
                                                >
                                                    <option value="PEULA">פעולה</option>
                                                    {(userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') && <option value="CHAVAB">חב&quot;ב</option>}
                                                    {(userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') && <option value="YESHATZ">ישב&quot;צ</option>}
                                                    <option value="CLEANING">ניקיון</option>
                                                    <option value="OTHER">אחר</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">תאריך</label>
                                                <input
                                                    type="date"
                                                    required
                                                    value={date}
                                                    onChange={e => setDate(e.target.value)}
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 text-black"
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">שעת התחלה</label>
                                                    <input
                                                        type="time"
                                                        required
                                                        value={startTime}
                                                        onChange={e => setStartTime(e.target.value)}
                                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 text-black"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">שעת סיום</label>
                                                    <input
                                                        type="time"
                                                        required
                                                        value={endTime}
                                                        onChange={e => setEndTime(e.target.value)}
                                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2 text-black"
                                                    />
                                                </div>
                                            </div>

                                            {/* Collaboration Section (For Madrichim & Komonarit) */}
                                            {userRole !== 'CHANICH' && (
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">שיתוף פעולה (עם צוותים אחרים)</label>
                                                    <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-1 bg-gray-50">
                                                        {availableMadrichim.length === 0 && <p className="text-xs text-gray-400">אין מדריכים נוספים לבחירה</p>}
                                                        {availableMadrichim.map(m => (
                                                            <label key={m.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 p-1 rounded">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={collaborators.includes(m.id)}
                                                                    onChange={(e) => {
                                                                        if (e.target.checked) setCollaborators([...collaborators, m.id])
                                                                        else setCollaborators(collaborators.filter(id => id !== m.id))
                                                                    }}
                                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                                />
                                                                <span className="text-sm text-gray-800">{m.name}</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Komonarit Special Options */}
                                            {(userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN') && (
                                                <div className="bg-purple-50 p-3 rounded-lg border border-purple-100 space-y-3">
                                                    <h4 className="text-sm font-bold text-purple-900">אפשרויות ניהול (קומונרית/מנהל)</h4>

                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700">סגנון פעילות</label>
                                                        <select
                                                            value={eventStyle}
                                                            onChange={(e) => {
                                                                const val = e.target.value as any
                                                                setEventStyle(val)
                                                                if (val === 'SNIF') setCustomColor(systemColors.snifColor)
                                                                else if (val === 'STAFF') setCustomColor(systemColors.staffColor)
                                                                else if (val === 'NORMAL') setCustomColor('')
                                                                // Custom leaves color as is (user picks)
                                                            }}
                                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 bg-white text-black"
                                                        >
                                                            <option value="SNIF">כלל סניפי</option>
                                                            <option value="STAFF">צוות הדרכה/ניקיון</option>
                                                            <option value="CUSTOM">צבע מותאם אישית</option>
                                                        </select>
                                                    </div>

                                                    {(eventStyle === 'CUSTOM' || eventStyle === 'SNIF' || eventStyle === 'STAFF') && (
                                                        <div>
                                                            <label className="block text-sm font-medium text-gray-700">צבע מוצג</label>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <input
                                                                    type="color"
                                                                    value={customColor}
                                                                    onChange={e => {
                                                                        setCustomColor(e.target.value)
                                                                        setEventStyle('CUSTOM')
                                                                    }}
                                                                    className="w-full h-8 rounded cursor-pointer"
                                                                    disabled={eventStyle !== 'CUSTOM'}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {error && (
                                                <p className="text-red-600 text-sm">{error}</p>
                                            )}

                                            <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                                                <button
                                                    type="submit"
                                                    disabled={loading}
                                                    className="inline-flex w-full justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 sm:ml-3 sm:w-auto disabled:opacity-50"
                                                >
                                                    {loading ? 'שומר...' : (isEditing ? 'עדכן פעולה' : 'שמור פעולה')}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto"
                                                    onClick={onClose}
                                                >
                                                    ביטול
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div >
            </Dialog >
        </Transition.Root >
    )
}
