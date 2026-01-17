import { getEvents } from '@/app/actions/events'
import { startOfWeek, endOfWeek, addDays, format } from 'date-fns'
import { he } from 'date-fns/locale'

export default async function PublicEvents() {
    // Fetch events for the next 2 weeks? Or current week.
    const today = new Date()
    const start = startOfWeek(today, { locale: he }) // Sunday
    const end = addDays(start, 14) // 2 weeks

    const res = await getEvents(start, end)
    const events = res.success && res.data ? res.data : []

    // Filter? getEvents already filters for 'CHANICH' (public) automatically if no session.

    return (
        <div className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
                    אירועים קרובים
                </h2>

                {events.length === 0 ? (
                    <p className="text-center text-gray-500 text-lg">אין אירועים קרובים להצגה כרגע.</p>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {events.map((event: any) => (
                            <div key={event.id} className="bg-white border rounded-lg shadow-sm hover:shadow-md transition p-6 flex flex-col h-full ring-1 ring-gray-100">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                        {format(new Date(event.startTime), 'EEEE, d בMMMM', { locale: he })}
                                    </span>
                                    <span className="text-gray-500 text-sm">
                                        {format(new Date(event.startTime), 'HH:mm')} - {format(new Date(event.endTime), 'HH:mm')}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>
                                {event.description && (
                                    <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">
                                        {event.description}
                                    </p>
                                )}
                                <div className="mt-auto pt-4 border-t flex items-center justify-between text-sm text-gray-500">
                                    <span className="flex items-center gap-1">
                                        📍 {event.location === 'SNIF' ? 'סניף' : 'חוץ'}
                                    </span>
                                    {event.type === 'PEULA' && (
                                        <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-xs">
                                            פעולה
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
