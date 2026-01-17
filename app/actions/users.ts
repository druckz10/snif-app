'use server'

import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ApiResponse, SafeUser, UserRole, Gender } from '@/types'
import { Prisma } from '@prisma/client'

export async function createUser(data: {
    name: string
    email: string
    password?: string
    role: UserRole
    gender: Gender
    canUploadPhotos?: boolean
}): Promise<ApiResponse<void>> {
    const session = await getServerSession(authOptions)
    if (session?.user?.role !== 'KOMONARIT' && session?.user?.role !== 'SYSTEM_ADMIN') {
        return { success: false, error: 'אין הרשאה' }
    }

    try {
        const hashedPassword = await hash(data.password || '123456', 10)

        await prisma.user.create({
            data: {
                name: data.name,
                email: data.email,
                password: hashedPassword,
                role: data.role,
                gender: data.gender,
            }
        })

        revalidatePath('/admin')
        return { success: true }
    } catch (error) {
        console.error('Failed to create user:', error)
        return { success: false, error: 'שגיאה ביצירת משתמש' }
    }
}

export async function getUsers(): Promise<ApiResponse<SafeUser[]>> {
    try {
        const users = await prisma.user.findMany({
            orderBy: { role: 'desc' },
            include: { partners: true }
        })
        return { success: true, data: users as unknown as SafeUser[] }
    } catch (error) {
        return { success: false, error: 'שגיאה כללית' }
    }
}

export async function getMadrichimForSelect(): Promise<ApiResponse<Partial<SafeUser>[]>> {
    try {
        const users = await prisma.user.findMany({
            where: { role: 'MADRICH' },
            select: { id: true, name: true, color: true },
            orderBy: { name: 'asc' }
        })
        return { success: true, data: users as Partial<SafeUser>[] }
    } catch (error) {
        return { success: false, error: 'שגיאה בטעינת מדריכים' }
    }
}

export async function deleteUser(userId: string): Promise<ApiResponse<void>> {
    const session = await getServerSession(authOptions)
    if (session?.user?.role !== 'KOMONARIT' && session?.user?.role !== 'SYSTEM_ADMIN') {
        return { success: false, error: 'אין הרשאה' }
    }

    try {
        // Manually cascade delete related records to avoid FK constraints
        // 1. Delete events created by the user
        await prisma.event.deleteMany({
            where: { creatorId: userId }
        })

        // 2. Delete audit logs by the user
        await prisma.auditLog.deleteMany({
            where: { userId: userId }
        })

        // 3. Delete the user (Prisma handles implicit M-N partner cleanup)
        await prisma.user.delete({
            where: { id: userId }
        })

        revalidatePath('/admin')
        return { success: true }
    } catch (error) {
        console.error('Failed to delete user:', error)
        return { success: false, error: 'שגיאה במחיקת משתמש (ודא שאין תלויות זרות)' }
    }
}

interface UpdateUserData {
    name: string
    email: string
    password?: string
    gender?: Gender
    maxEventsOverride?: number | null
    maxWeeklyEventsOverride?: number | null
    maxDurationOverride?: number | null
    color?: string | null
    shevet?: string | null
    canUploadPhotos?: boolean
}

export async function updateUser(userId: string, data: UpdateUserData): Promise<ApiResponse<void>> {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) return { success: false, error: 'אין הרשאה' }

        const isAdmin = session.user.role === 'SYSTEM_ADMIN'
        const isKomonarit = session.user.role === 'KOMONARIT'

        if (!isAdmin && !isKomonarit) {
            return { success: false, error: 'אין הרשאה' }
        }



        const coreData: Prisma.UserUpdateInput = {
            name: data.name,
            email: data.email
        }

        if (data.gender) {
            coreData.gender = data.gender
        }

        if (data.password && data.password.trim() !== '') {
            coreData.password = await hash(data.password, 10)
        }

        // 1. Core Update (Always safe)
        await prisma.user.update({
            where: { id: userId },
            data: coreData
        })

        // 2. Extended Update
        try {
            const extendedData: Prisma.UserUpdateInput = {}
            if (data.maxEventsOverride !== undefined) extendedData.maxEventsOverride = data.maxEventsOverride
            if (data.maxWeeklyEventsOverride !== undefined) extendedData.maxWeeklyEventsOverride = data.maxWeeklyEventsOverride
            if (data.maxDurationOverride !== undefined) extendedData.maxDurationOverride = data.maxDurationOverride
            if (data.color !== undefined) extendedData.color = data.color
            if (data.shevet !== undefined) extendedData.shevet = data.shevet
            if (data.canUploadPhotos !== undefined) extendedData.canUploadPhotos = data.canUploadPhotos

            if (Object.keys(extendedData).length > 0) {
                await prisma.user.update({
                    where: { id: userId },
                    data: extendedData
                })

                // Propagate overrides, color, and shevet to partners
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    include: {
                        partners: true,
                        partnerOf: true
                    }
                })

                const allPartners = [...(user?.partners || []), ...(user?.partnerOf || [])]
                // Deduplicate by ID
                const uniquePartnerIds = Array.from(new Set(allPartners.map(p => p.id)))

                if (uniquePartnerIds.length > 0) {
                    const partnerUpdateData: Prisma.UserUpdateInput = {}
                    if (data.maxEventsOverride !== undefined) partnerUpdateData.maxEventsOverride = data.maxEventsOverride
                    if (data.maxWeeklyEventsOverride !== undefined) partnerUpdateData.maxWeeklyEventsOverride = data.maxWeeklyEventsOverride
                    if (data.maxDurationOverride !== undefined) partnerUpdateData.maxDurationOverride = data.maxDurationOverride
                    if (data.color !== undefined) partnerUpdateData.color = data.color
                    if (data.shevet !== undefined) partnerUpdateData.shevet = data.shevet

                    await prisma.user.updateMany({
                        where: { id: { in: uniquePartnerIds } },
                        data: partnerUpdateData
                    })
                }
            }
        } catch (error) {
            console.warn('Advanced fields update failed:', error)
            console.error('Full error details:', error)
        }

        revalidatePath('/admin')
        revalidatePath('/sysadmin')
        revalidatePath('/') // Refresh dashboard for color changes
        return { success: true }
    } catch (error) {
        console.error('Failed to update user:', error)
        return { success: false, error: String(error) }
    }
}

export async function updatePartners(userId: string, targetPartnerIds: string[]): Promise<ApiResponse<void>> {
    try {
        const session = await getServerSession(authOptions)
        if (session?.user?.role !== 'KOMONARIT' && session?.user?.role !== 'SYSTEM_ADMIN') {
            return { success: false, error: 'אין הרשאה' }
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { partners: true }
        })

        if (!user) return { success: false, error: 'משתמש לא נמצא' }

        // Current partners
        const currentPartnerIds = user.partners.map(p => p.id)

        // Determine who to connect and disconnect
        const toConnect = targetPartnerIds.filter(id => !currentPartnerIds.includes(id))
        const toDisconnect = currentPartnerIds.filter(id => !targetPartnerIds.includes(id))

        await prisma.$transaction(async (tx) => {
            const groupParams = [userId, ...targetPartnerIds]
            const groupIds = Array.from(new Set(groupParams)) // Unique IDs

            // 1. Handle Disconnects for the MAIN user (A)
            await Promise.all(toDisconnect.map(async (partnerId) => {
                await tx.user.update({
                    where: { id: userId },
                    data: { partners: { disconnect: { id: partnerId } } }
                })
                await tx.user.update({
                    where: { id: partnerId },
                    data: { partners: { disconnect: { id: userId } } }
                })
            }))

            // 2. Handle Connections (Clique Interconnectivity)
            for (let i = 0; i < groupIds.length; i++) {
                for (let j = i + 1; j < groupIds.length; j++) {
                    const u1 = groupIds[i]
                    const u2 = groupIds[j]

                    await tx.user.update({
                        where: { id: u1 },
                        data: { partners: { connect: { id: u2 } } }
                    })
                    await tx.user.update({
                        where: { id: u2 },
                        data: { partners: { connect: { id: u1 } } }
                    })
                }
            }
        })

        revalidatePath('/admin')
        return { success: true }

    } catch (error) {
        console.error('Failed to set partners:', error)
        return { success: false, error: 'שגיאה כללית' }
    }
}
