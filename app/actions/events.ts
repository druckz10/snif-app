'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ApiResponse, SafeEvent, SafeUser } from '@/types'
import { Prisma } from '@prisma/client'

export async function getUpcomingEvents(limit: number = 50): Promise<ApiResponse<SafeEvent[]>> {
    try {
        const session = await getServerSession(authOptions)
        const role = session?.user?.role || 'CHANICH'
        const isPrivileged = role === 'MADRICH' || role === 'KOMONARIT' || role === 'SYSTEM_ADMIN'

        const whereClause: Prisma.EventWhereInput = {
            startTime: {
                gte: new Date(), // Now onwards
            },
            deletedAt: null
        }

        if (!isPrivileged) {
            whereClause.type = {
                notIn: ['YESHATZ', 'CLEANING']
            }
        }

        const events = await prisma.event.findMany({
            where: whereClause,
            take: limit,
            include: {
                creator: {
                    select: {
                        name: true,
                        role: true,
                        gender: true,
                        partners: true,
                        color: true,
                        shevet: true
                    }
                },
                collaborators: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                        gender: true
                    }
                }
            },
            orderBy: {
                startTime: 'asc',
            }
        })
        return { success: true, data: events as unknown as SafeEvent[] }
    } catch (error) {
        console.error('Failed to fetch upcoming events:', error)
        return { success: false, error: 'שגיאה בטעינת אירועים' }
    }
}

export async function getEvents(start: Date, end: Date): Promise<ApiResponse<SafeEvent[]>> {
    try {
        const session = await getServerSession(authOptions)
        const role = session?.user?.role || 'CHANICH'
        const isPrivileged = role === 'MADRICH' || role === 'KOMONARIT' || role === 'SYSTEM_ADMIN'

        const whereClause: Prisma.EventWhereInput = {
            startTime: {
                gte: start,
            },
            endTime: {
                lte: end,
            },
            deletedAt: null
        }

        if (!isPrivileged) {
            whereClause.type = {
                notIn: ['YESHATZ', 'CLEANING']
            }
        }

        const events = await prisma.event.findMany({
            where: whereClause,
            include: {
                creator: {
                    select: {
                        name: true,
                        role: true,
                        partners: true,
                        color: true,
                        gender: true,
                        shevet: true
                    }
                },
                collaborators: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                        gender: true
                    }
                }
            },
            orderBy: {
                startTime: 'asc',
            }
        })
        return { success: true, data: events as unknown as SafeEvent[] }
    } catch (error) {
        console.error('Failed to fetch events:', error)
        return { success: false, error: 'שגיאה בטעינת אירועים' }
    }
}

interface CreateEventData {
    title: string
    description?: string
    type: string
    startTime: Date
    endTime: Date
    creatorId: string
    location: string
    collaboratorIds?: string[]
    customColor?: string
}

export async function createEvent(data: CreateEventData): Promise<ApiResponse<SafeEvent>> {
    try {
        const start = data.startTime
        const end = data.endTime
        const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60)

        const creator = await prisma.user.findUnique({
            where: { id: data.creatorId },
            include: { partners: true }
        })

        if (!creator) {
            return { success: false, error: 'משתמש לא נמצא' }
        }

        const isExempt = creator.role === 'KOMONARIT' || creator.role === 'SYSTEM_ADMIN'


        // 0. Restricted Event Types Check
        const restrictedTypes = ['YESHATZ', 'CHAVAB'] // Add other restricted types here if needed
        if (restrictedTypes.includes(data.type) && creator.role !== 'KOMONARIT' && creator.role !== 'SYSTEM_ADMIN') {
            return { success: false, error: 'אין הרשאה ליצור פעולה מסוג זה' }
        }


        // 2. Past Date Check (Enforced for everyone)
        if (start < new Date()) {
            return { success: false, error: 'לא ניתן לקבוע פעולה בעבר' }
        }

        if (end <= start) {
            return { success: false, error: 'שעת סיום חייבת להיות אחרי שעת התחלה' }
        }

        // 2. Partner Daily Limit Check
        // (User already fetched above)

        if (creator && creator.role === 'MADRICH') {
            // Get all Madshim IDs (including self)
            const teamIds = [data.creatorId, ...creator.partners.map(p => p.id)]

            const dayStart = new Date(start)
            dayStart.setHours(0, 0, 0, 0)
            const dayEnd = new Date(start)
            dayEnd.setHours(23, 59, 59, 999)

            const dailyEvents = await prisma.event.count({
                where: {
                    creatorId: { in: teamIds },
                    startTime: { gte: dayStart, lte: dayEnd },
                    deletedAt: null // Only active events count
                }
            })

            if (dailyEvents >= 1) {
                return { success: false, error: 'לצוות המדריכים מותרת רק פעולה אחת ביום' }
            }
        }

        // 3. Max Active Future Events Check (Madrich/Team Limit)
        // Check "maxConcurrentEvents" from SystemSettings OR User/Partner Override

        if (creator && creator.role === 'MADRICH') {
            const teamIds = [data.creatorId, ...creator.partners.map(p => p.id)]

            // Check for overrides in the team
            // We'll take the MAXIMUM override value found in the team as the limit.

            // Fetch partners with their override field
            const teamWithOverrides = await prisma.user.findMany({
                where: { id: { in: teamIds } },
                select: { maxEventsOverride: true, maxDurationOverride: true }
            })

            const overrides = teamWithOverrides.map(u => u.maxEventsOverride).filter(o => o !== null) as number[]

            let maxActiveLimit = 0

            if (overrides.length > 0) {
                maxActiveLimit = Math.max(...overrides)
            } else {
                // Fallback to global settings
                const settings = await prisma.systemSettings.findFirst()
                maxActiveLimit = settings?.maxConcurrentEvents || 5
            }

            // --- Max Duration Check (Moved here to use Settings/Overrides) ---
            if (!isExempt) {
                // 1. Get Duration Overrides
                const durationOverrides = teamWithOverrides.map(u => u.maxDurationOverride).filter(o => o !== null) as number[]
                let maxDurationLimit = 0

                if (durationOverrides.length > 0) {
                    maxDurationLimit = Math.max(...durationOverrides)
                } else {
                    const settings = await prisma.systemSettings.findFirst()
                    maxDurationLimit = settings?.maxPeulaDurationMinutes || 120
                }

                // convert durationHours to minutes
                const durationMinutes = durationHours * 60

                if (durationMinutes > maxDurationLimit) {
                    return { success: false, error: `פעולה לא יכולה להימשך יותר מ-${maxDurationLimit} דקות (לפי הגדרות המערכת)` }
                }
            }

            // Count future events for this team (starting from NOW)
            const activeFutureEvents = await prisma.event.count({
                where: {
                    creatorId: { in: teamIds },
                    startTime: { gte: new Date() }, // Future events
                    deletedAt: null // Only active ones
                }
            })

            if (activeFutureEvents >= maxActiveLimit) {
                return { success: false, error: `חרגתם ממכסת הפעולות העתידיות המותרת (${maxActiveLimit} פעולות בו-זמנית)` }
            }
        }

        // 3.5 Weekly Limit Check
        // Count events in the current week (Sunday to Saturday or Rolling 7 days? Usually Hebrew week: Sun-Sat)
        if (creator && creator.role === 'MADRICH') {
            const teamIds = [data.creatorId, ...creator.partners.map(p => p.id)]

            const now = new Date(start)
            const dayOfWeek = now.getDay() // 0 = Sunday
            const weekStart = new Date(now)
            weekStart.setDate(now.getDate() - dayOfWeek)
            weekStart.setHours(0, 0, 0, 0)

            const weekEnd = new Date(weekStart)
            weekEnd.setDate(weekStart.getDate() + 6)
            weekEnd.setHours(23, 59, 59, 999)

            const eventsThisWeek = await prisma.event.count({
                where: {
                    creatorId: { in: teamIds },
                    startTime: { gte: weekStart, lte: weekEnd },
                    deletedAt: null
                }
            })

            // Get Weekly Limit
            const settings = await prisma.systemSettings.findFirst()
            let weeklyLimit = settings?.maxEventsPerMadrichPerWeek || 3

            // Check for overrides
            const teamWithOverrides = await prisma.user.findMany({
                where: { id: { in: teamIds } },
                select: { maxWeeklyEventsOverride: true }
            })
            const overrides = teamWithOverrides.map(u => u.maxWeeklyEventsOverride).filter(o => o !== null) as number[]

            if (overrides.length > 0) {
                weeklyLimit = Math.max(...overrides)
            }

            // If we are creating a new one, and we already have limit or more
            if (eventsThisWeek >= weeklyLimit) {
                return { success: false, error: `הגעתם למכסת הפעולות השבועית (${weeklyLimit} בשבוע)` }
            }
        }

        // 4. Snif Overlap Check (Specific Location Concurrency)
        const conflictingEvents = await prisma.event.findMany({
            where: {
                AND: [
                    { startTime: { lt: end } },
                    { endTime: { gt: start } },
                    { location: 'SNIF' }, // Optimization: Only fetch SNIF conflicts
                    { deletedAt: null }
                ]
            }
        })

        if (data.location === 'SNIF' && conflictingEvents.length > 0) {
            return { success: false, error: 'הסניף תפוס בשעות אלו. נסו מיקום אחר.' }
        }

        const event = await prisma.event.create({
            data: {
                title: data.title,
                description: data.description,
                type: data.type,
                location: data.location,
                startTime: data.startTime,
                endTime: data.endTime,
                creatorId: data.creatorId,
                customColor: data.customColor,
                collaborators: data.collaboratorIds && data.collaboratorIds.length > 0 ? {
                    connect: data.collaboratorIds.map(id => ({ id }))
                } : undefined
            },
            include: {
                creator: true,
                collaborators: true
            }
        })

        revalidatePath('/')
        return { success: true, data: event as unknown as SafeEvent }
    } catch (error) {
        console.error('Failed to create event:', error)
        return { success: false, error: 'שגיאה ביצירת אירוע' }
    }
}

export async function deleteEvent(eventId: string): Promise<ApiResponse<void>> {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
        return { success: false, error: 'אין הרשאה' }
    }

    try {
        const existingEvent = await prisma.event.findUnique({
            where: { id: eventId },
            include: {
                creator: {
                    include: { partners: true }
                }
            }
        })

        if (!existingEvent) {
            return { success: false, error: 'אירוע לא נמצא' }
        }

        // Permission Check:
        // Check if user is the creator OR a partner of the creator OR Komonarit OR System Admin
        const isCreator = existingEvent.creatorId === session.user.id
        const isPartner = existingEvent.creator.partners.some(p => p.id === session.user.id)
        const isKomonarit = session.user.role === 'KOMONARIT'
        const isSystemAdmin = session.user.role === 'SYSTEM_ADMIN'

        if (!isCreator && !isPartner && !isKomonarit && !isSystemAdmin) {
            return { success: false, error: 'אין הרשאה למחוק פעולה זו' }
        }

        // Soft Delete
        await prisma.event.update({
            where: { id: eventId },
            data: { deletedAt: new Date() }
        })

        if (isSystemAdmin) {
            await prisma.auditLog.create({
                data: {
                    action: 'DELETE_EVENT',
                    details: `Event ${existingEvent.title} deleted by Admin`,
                    userId: session.user.id
                }
            })
        }

        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Failed to delete event:', error)
        return { success: false, error: 'שגיאה במחיקת אירוע' }
    }
}

interface UpdateEventData {
    id: string
    title: string
    description?: string
    type: string
    startTime: Date
    endTime: Date
    location: string
    userId: string
    collaboratorIds?: string[]
    customColor?: string
}

export async function updateEvent(data: UpdateEventData): Promise<ApiResponse<void>> {
    try {
        const start = data.startTime
        const end = data.endTime
        // const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60)

        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return { success: false, error: 'אין הרשאה' }
        }

        // const isExempt = session.user.role === 'KOMONARIT' || session.user.role === 'SYSTEM_ADMIN'

        if (end <= start) {
            return { success: false, error: 'שעת סיום חייבת להיות אחרי שעת התחלה' }
        }

        // 0. Restricted Event Types Check
        const restrictedTypes = ['YESHATZ', 'CHAVAB']
        if (restrictedTypes.includes(data.type) && session.user.role !== 'KOMONARIT' && session.user.role !== 'SYSTEM_ADMIN') {
            return { success: false, error: 'אין הרשאה ליצור/לערוך פעולה מסוג זה' }
        }


        // 2. Permission Check
        const existingEvent = await prisma.event.findUnique({
            where: { id: data.id },
            include: { creator: true }
        })

        if (!existingEvent) {
            return { success: false, error: 'אירוע לא נמצא' }
        }

        if (session.user.role !== 'KOMONARIT' && session.user.role !== 'SYSTEM_ADMIN') {
            // Check if creator is user OR user's partner
            const user = await prisma.user.findUnique({
                where: { id: session.user.id },
                include: { partners: true }
            })

            const isCreator = existingEvent.creatorId === session.user.id
            const isPartner = user?.partners.some(p => p.id === existingEvent.creatorId)

            if (!isCreator && !isPartner) {
                return { success: false, error: 'אין הרשאה' }
            }
        }

        // 3. Concurrency Checks
        const conflictingEvents = await prisma.event.findMany({
            where: {
                AND: [
                    { id: { not: data.id } }, // Exclude self
                    { startTime: { lt: end } },
                    { endTime: { gt: start } },
                    { deletedAt: null }
                ]
            }
        })

        if (data.location === 'SNIF') {
            const snifConflict = conflictingEvents.some(e => e.location === 'SNIF')
            if (snifConflict) {
                return { success: false, error: 'הסניף תפוס בשעות אלו. נסו מיקום אחר.' }
            }
        }

        // Note: We skip Partner Daily Limit check on EDIT for now to keep things simple, 
        // OR we can implement it. If we change date, it matters. 
        const creator = await prisma.user.findUnique({
            where: { id: existingEvent.creatorId },
            include: { partners: true }
        })

        if (creator && creator.role === 'MADRICH') {
            const dayStart = new Date(start)
            dayStart.setHours(0, 0, 0, 0)
            const dayEnd = new Date(start)
            dayEnd.setHours(23, 59, 59, 999)

            const teamIds = [existingEvent.creatorId, ...creator.partners.map(p => p.id)]

            const dailyEvents = await prisma.event.count({
                where: {
                    id: { not: data.id }, // Exclude self
                    creatorId: { in: teamIds },
                    startTime: { gte: dayStart, lte: dayEnd },
                    deletedAt: null
                }
            })

            if (dailyEvents >= 1) {
                return { success: false, error: 'לצוות המדריכים מותרת רק פעולה אחת ביום' }
            }
        }

        await prisma.event.update({
            where: { id: data.id },
            data: {
                title: data.title,
                description: data.description,
                type: data.type,
                location: data.location,
                startTime: data.startTime,
                endTime: data.endTime,
                customColor: data.customColor,
                collaborators: data.collaboratorIds ? {
                    set: data.collaboratorIds.map(id => ({ id }))
                } : undefined
            }
        })

        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Failed to update event:', error)
        return { success: false, error: 'שגיאה בעדכון אירוע' }
    }
}
