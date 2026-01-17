'use client'

import { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { X, Trash2, Plus, Clock, User, Edit2 } from 'lucide-react'
import { format } from 'date-fns'
import { he } from 'date-fns/locale'
import { deleteEvent } from '@/app/actions/events'
import AddEventModal from './AddEventModal'
import { useState } from 'react'

import { SafeEvent } from '@/types'

interface DayDetailModalProps {
    isOpen: boolean
    onClose: () => void
    date: Date
    events: SafeEvent[]
    userRole: string | undefined
    userId?: string
    onAddEvent: () => void
    onUpdate?: () => void
    dayNote?: string
    weekNote?: string
    dayImage?: string
    onSaveNote?: (type: 'DAY' | 'WEEK', content: string) => Promise<void>
    onUploadImage?: (file: File | null) => Promise<void>
    canUploadPhotos?: boolean
}

export default function DayDetailModal({
    isOpen,
    onClose,
    date,
    events,
    userRole,
    userId,
    onAddEvent,
    onUpdate,
    dayNote,
    weekNote,
    dayImage,
    onSaveNote,
    onUploadImage,
    canUploadPhotos = false
}: DayDetailModalProps) {

    const handleDelete = async (eventId: string) => {
        if (confirm('האם את בטוחה שברצונך למחוק פעולה זו?')) {
            const res = await deleteEvent(eventId)
            if (res.success && onUpdate) {
                onUpdate()
            }
        }
    }

    const sortedEvents = [...events].sort((a, b) =>
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    )

    const [editingEvent, setEditingEvent] = useState<any>(null)
    const [isEditModalOpen, setIsEditModalOpen] = useState(false)

    const handleEditClick = (event: any) => {
        setEditingEvent(event)
        setIsEditModalOpen(true)
    }

    const canEdit = userRole === 'KOMONARIT' || userRole === 'MADRICH' || userRole === 'SYSTEM_ADMIN'

    const isKomonarit = userRole === 'KOMONARIT' || userRole === 'SYSTEM_ADMIN'
    const shouldShowUpload = isKomonarit || (userRole === 'MADRICH' && canUploadPhotos)

    const [isImageZoomed, setIsImageZoomed] = useState(false)

    return (
        <>
            {/* Main Modal */}
            <Transition.Root show={isOpen} as={Fragment}>
                <Dialog as="div" className="relative z-10" onClose={onClose} dir="rtl">
                    {/* ... (existing modal content) ... */}
                    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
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
                                    {/* Link to existing code... just ensure this structure matches */}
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

                                    <div>
                                        <Dialog.Title as="h3" className="text-xl font-bold leading-6 text-gray-900 border-b pb-4 mb-4">
                                            {format(date, 'EEEE, d בMMMM', { locale: he })}
                                        </Dialog.Title>

                                        {/* KOMONARIT: Day/Week Naming & Image Upload */}
                                        {(shouldShowUpload || dayImage) && (
                                            <div className="mb-6 space-y-4">
                                                {/* Image Display */}
                                                {dayImage && (
                                                    <div className="relative rounded-lg overflow-hidden border border-gray-200 aspect-video bg-gray-50 flex items-center justify-center group">
                                                        <img
                                                            src={dayImage}
                                                            alt="Day Image"
                                                            className="w-full h-full object-cover cursor-pointer transition transform hover:scale-105"
                                                            onClick={() => setIsImageZoomed(true)}
                                                        />
                                                        {isKomonarit && onUploadImage && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation() // Prevent zoom click
                                                                    if (confirm('למחוק את התמונה?')) {
                                                                        onUploadImage(null)
                                                                    }
                                                                }}
                                                                className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full shadow hover:bg-red-600 transition z-10"
                                                                title="מחק תמונה"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                        {/* Zoom hint overlay */}
                                                        <div
                                                            className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition pointer-events-none flex items-center justify-center"
                                                        >
                                                            <span className="bg-black/50 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition">
                                                                לחץ להגדלה
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Controls for Komonarit/Allowed Madrich */}
                                                {shouldShowUpload && (
                                                    <div className="bg-purple-50 p-3 rounded-lg border border-purple-100 space-y-3">
                                                        {/* Image Upload Input */}
                                                        {onUploadImage && !dayImage && (
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-sm font-bold text-gray-700 w-20">תמונה:</span>
                                                                <label className="flex-1 cursor-pointer bg-white border border-gray-300 rounded px-3 py-1.5 text-sm text-center hover:bg-gray-50 text-gray-700 flex items-center justify-center gap-2 transition">
                                                                    <Plus className="w-4 h-4" />
                                                                    <span>העלה תמונה ליום זה</span>
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        className="hidden"
                                                                        onChange={(e) => {
                                                                            if (e.target.files?.[0]) {
                                                                                onUploadImage(e.target.files[0])
                                                                            }
                                                                        }}
                                                                    />
                                                                </label>
                                                            </div>
                                                        )}

                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold text-gray-700 w-20">שם ליום:</span>
                                                            <div className="flex-1 relative">
                                                                <input
                                                                    key={`day-${dayNote}`}
                                                                    type="text"
                                                                    defaultValue={dayNote || ''}
                                                                    placeholder=""
                                                                    className="w-full text-sm border-gray-300 rounded px-2 py-1 text-gray-900"
                                                                    onBlur={(e) => onSaveNote?.('DAY', e.target.value)}
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold text-gray-700 w-20">שם לשבוע:</span>
                                                            <div className="flex-1 relative">
                                                                <input
                                                                    key={`week-${weekNote}`}
                                                                    type="text"
                                                                    defaultValue={weekNote || ''}
                                                                    placeholder=""
                                                                    className="w-full text-sm border-gray-300 rounded px-2 py-1 text-gray-900"
                                                                    onBlur={(e) => onSaveNote?.('WEEK', e.target.value)}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        {/* ... Rest of existing code ... */}

                                        <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                            {sortedEvents.length === 0 ? (
                                                <p className="text-gray-500 text-center py-8">אין פעילויות ביום זה</p>
                                            ) : (
                                                sortedEvents.map(event => {
                                                    const isPartner = userId && event.creator?.partners?.some((p) => p.id === userId)
                                                    const canDelete = isKomonarit || (userId && (event.creatorId === userId || isPartner))
                                                    return (
                                                        <div key={event.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200 relative group">
                                                            <div className="flex justify-between items-start">
                                                                <h4 className="font-bold text-gray-900">{event.title}</h4>
                                                                {canDelete && (
                                                                    <button
                                                                        onClick={() => handleDelete(event.id)}
                                                                        className="text-gray-400 hover:text-red-600 transition p-1"
                                                                        title="מחק פעולה"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                                {canDelete && ( // Edit permission is same as Delete permission (Owner/Partner/Komonarit)
                                                                    <button
                                                                        onClick={() => handleEditClick(event)}
                                                                        className="text-gray-400 hover:text-blue-600 transition p-1"
                                                                        title="ערוך פעולה"
                                                                    >
                                                                        <Edit2 className="w-4 h-4" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                            <div className="mt-2 space-y-1 text-sm text-gray-600">
                                                                <div className="flex items-center gap-2">
                                                                    <Clock className="w-4 h-4" />
                                                                    <span>
                                                                        {format(new Date(event.startTime), 'HH:mm')} - {format(new Date(event.endTime), 'HH:mm')}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <User className="w-4 h-4" />
                                                                    <span>{event.creator?.name || 'ללא שם'}</span>
                                                                </div>
                                                                <div className="text-xs inline-block px-2 py-0.5 rounded bg-blue-100 text-blue-800 mt-1">
                                                                    {(() => {
                                                                        const types: Record<string, string> = {
                                                                            'PEULA': 'פעולה',
                                                                            'YESHATZ': 'ישב"צ',
                                                                            'CHAVAB': 'חב"ב',
                                                                            'CLEANING': 'ניקיון',
                                                                            'OTHER': 'אחר'
                                                                        }
                                                                        return types[event.type] || event.type
                                                                    })()}
                                                                </div>
                                                                {event.description && (
                                                                    <p className="mt-2 text-gray-500 italic">{event.description}</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })
                                            )}
                                        </div>

                                        {canEdit && (
                                            <div className="mt-6 pt-4 border-t">
                                                <button
                                                    onClick={() => {
                                                        onClose()
                                                        onAddEvent()
                                                    }}
                                                    className="w-full flex justify-center items-center gap-2 bg-blue-600/10 text-blue-700 px-4 py-3 rounded-lg hover:bg-blue-600/20 font-semibold transition border border-blue-200"
                                                >
                                                    <Plus className="w-5 h-5" />
                                                    הוסף פעולה ביום זה
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </Dialog.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </Dialog>
            </Transition.Root>

            {isEditModalOpen && (
                <AddEventModal
                    isOpen={isEditModalOpen}
                    onClose={() => {
                        setIsEditModalOpen(false)
                        setEditingEvent(null)
                    }}
                    userId={userId || ''}
                    userRole={userRole || ''}
                    initialEvent={editingEvent}
                    onSuccess={() => {
                        if (onUpdate) onUpdate()
                        setIsEditModalOpen(false)
                        setEditingEvent(null)
                    }}
                />
            )
            }
            {/* Zoom Modal */}
            <Transition.Root show={isImageZoomed} as={Fragment}>
                <Dialog as="div" className="relative z-50" onClose={setIsImageZoomed}>
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-black/90 transition-opacity" />
                    </Transition.Child>

                    <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
                        <div className="flex min-h-full items-center justify-center p-4 text-center">
                            <Transition.Child
                                as={Fragment}
                                enter="ease-out duration-300"
                                enterFrom="opacity-0 scale-95"
                                enterTo="opacity-100 scale-100"
                                leave="ease-in duration-200"
                                leaveFrom="opacity-100 scale-100"
                                leaveTo="opacity-0 scale-95"
                            >
                                <Dialog.Panel className="relative transform overflow-hidden rounded-lg  text-left shadow-xl transition-all max-w-[90vw] max-h-[90vh]">
                                    <button
                                        type="button"
                                        className="absolute top-2 right-2 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition"
                                        onClick={() => setIsImageZoomed(false)}
                                    >
                                        <X className="w-6 h-6" />
                                    </button>
                                    <img
                                        src={dayImage}
                                        alt="Zoomed Day Image"
                                        className="max-h-[85vh] max-w-full object-contain"
                                    />
                                </Dialog.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </Dialog>
            </Transition.Root>
        </>
    )
}
