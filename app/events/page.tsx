import { getUpcomingEvents } from '@/app/actions/events'
import UpcomingEventsList from '@/components/UpcomingEventsList'
import Header from '@/components/Header'

export const dynamic = 'force-dynamic'

export default async function EventsPage() {
    const { data: events } = await getUpcomingEvents(100) // Fetch next 100 events

    return (
        <main className="min-h-screen bg-gray-50 pb-20" dir="rtl">
            <div className="max-w-md mx-auto sm:max-w-xl">
                <div className="p-4">
                    <Header />
                </div>
                <UpcomingEventsList initialEvents={events || []} />
            </div>
        </main>
    )
}
