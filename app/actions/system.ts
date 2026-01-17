'use server'

import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { ApiResponse, SystemSettings, AuditLog, SafeUser, SafeEvent } from '@/types'

// Helper to enforce System Admin role
async function checkSystemAdmin() {
    const session = await getServerSession(authOptions)
    if (session?.user?.role !== 'SYSTEM_ADMIN') {
        throw new Error('אין הרשאה: מנהל מערכת בלבד')
    }
    return session.user.id
}

// Helper for Admin OR Komonarit
async function checkManagerRole() {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        throw new Error('אין הרשאה')
    }
    const role = session.user.role
    if (role !== 'SYSTEM_ADMIN' && role !== 'KOMONARIT') {
        throw new Error('אין הרשאה: מנהל או קומונרית בלבד')
    }
    return session.user.id
}

// New helper for getting just colors (Accessible to authenticated users)
export async function getSystemColors(): Promise<ApiResponse<{ snifColor: string; staffColor: string }>> {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return { success: false, error: 'אין הרשאה' }
    }
    const settings = await prisma.systemSettings.findFirst()
    if (!settings) return { success: true, data: { snifColor: '#f97316', staffColor: '#1e40af' } }
    return { success: true, data: { snifColor: settings.snifColor, staffColor: settings.staffColor } }
}

export async function getSystemSettings(): Promise<ApiResponse<SystemSettings>> {
    try {
        await checkManagerRole()

        // Singleton pattern: get the first row, or create default if none exists
        const settings = await prisma.systemSettings.findFirst()
        if (!settings) {
            const newSettings = await prisma.systemSettings.create({ data: {} })
            // Convert to strict type (Prisma types match our interface mostly)
            return { success: true, data: newSettings as unknown as SystemSettings }
        }
        return { success: true, data: settings as unknown as SystemSettings }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function updateSystemSettings(data: {
    maxPeulaDurationMinutes: number
    maxEventsPerMadrichPerWeek: number
    maxConcurrentEvents: number
    snifColor?: string
    staffColor?: string
}): Promise<ApiResponse<SystemSettings>> {
    try {
        const userId = await checkManagerRole()

        // Find first or create default
        let settings = await prisma.systemSettings.findFirst()
        if (!settings) {
            settings = await prisma.systemSettings.create({ data: {} })
        }

        const updateData: Partial<SystemSettings> = {
            maxPeulaDurationMinutes: data.maxPeulaDurationMinutes,
            maxEventsPerMadrichPerWeek: data.maxEventsPerMadrichPerWeek,
            maxConcurrentEvents: data.maxConcurrentEvents
        }

        if (data.snifColor) updateData.snifColor = data.snifColor
        if (data.staffColor) updateData.staffColor = data.staffColor

        const updated = await prisma.systemSettings.update({
            where: { id: settings.id },
            data: updateData
        })

        await prisma.auditLog.create({
            data: {
                action: 'UPDATE_SETTINGS',
                details: `Updated global settings.`,
                userId: userId
            }
        })

        revalidatePath('/sysadmin')
        revalidatePath('/admin')
        return { success: true, data: updated as unknown as SystemSettings }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function getAllUsersForAdmin(): Promise<ApiResponse<SafeUser[]>> {
    try {
        await checkSystemAdmin()
        const users = await prisma.user.findMany({
            orderBy: { role: 'asc' }
        })
        return { success: true, data: users as unknown as SafeUser[] }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function toggleSystemFreeze(currentState: boolean): Promise<ApiResponse<{ frozen: boolean }>> {
    try {
        const adminId = await checkSystemAdmin()

        let settings = await prisma.systemSettings.findFirst()
        if (!settings) {
            settings = await prisma.systemSettings.create({ data: {} })
        }

        const newState = !currentState

        await prisma.systemSettings.update({
            where: { id: settings.id },
            data: { isFrozen: newState }
        })

        await prisma.auditLog.create({
            data: {
                action: 'TOGGLE_FREEZE',
                details: `System freeze set to: ${newState}`,
                userId: adminId
            }
        })

        revalidatePath('/')
        revalidatePath('/sysadmin')
        // Return structured data that matches ApiResponse generic if possible, or custom object
        return { success: true, data: { frozen: newState } }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function getAuditLogs(): Promise<ApiResponse<AuditLog[]>> {
    try {
        await checkSystemAdmin()

        const logs = await prisma.auditLog.findMany({
            orderBy: { timestamp: 'desc' },
            include: { user: { select: { name: true, email: true } } },
            take: 100
        })

        // We need to map to our AuditLog interface, ensuring user is SafeUser-ish (Prisma partial return)
        // For simplicity, we cast to unknown then AuditLog[] because strict match of 'user' might fail on missing fields
        return { success: true, data: logs as unknown as AuditLog[] }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function getDeletedEvents(): Promise<ApiResponse<SafeEvent[]>> {
    try {
        await checkSystemAdmin()

        // Fetch events that have deletedAt set
        const events = await prisma.event.findMany({
            where: { deletedAt: { not: null } },
            orderBy: { deletedAt: 'desc' },
            include: { creator: true }
        })

        return { success: true, data: events as unknown as SafeEvent[] }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}

export async function restoreEvent(eventId: string): Promise<ApiResponse<void>> {
    try {
        const adminId = await checkSystemAdmin()

        await prisma.event.update({
            where: { id: eventId },
            data: { deletedAt: null }
        })

        await prisma.auditLog.create({
            data: {
                action: 'RESTORE_EVENT',
                details: `Restored event ID: ${eventId}`,
                userId: adminId
            }
        })

        revalidatePath('/sysadmin')
        return { success: true }
    } catch (e) {
        return { success: false, error: (e as Error).message }
    }
}
