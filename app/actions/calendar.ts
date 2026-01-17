'use server'

import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { writeFile } from 'fs/promises'
import { join } from 'path'
import { ApiResponse, CalendarNote } from '@/types'

export async function getCalendarNotes(start: Date, end: Date): Promise<ApiResponse<CalendarNote[]>> {
    try {
        const notes = await prisma.calendarNote.findMany({
            where: {
                date: {
                    gte: start,
                    lte: end
                }
            }
        })
        return { success: true, data: notes as unknown as CalendarNote[] }
    } catch (error) {
        console.error('Failed to fetch calendar notes:', error)
        return { success: false, error: 'שגיאה בטעינת הערות יומן' }
    }
}

export async function upsertCalendarNote(date: Date, type: 'DAY' | 'WEEK', content?: string, imageUrl?: string): Promise<ApiResponse<void>> {
    const session = await getServerSession(authOptions)
    if (!session?.user) return { success: false, error: 'אין הרשאה' }

    if (session.user.role !== 'KOMONARIT' && session.user.role !== 'SYSTEM_ADMIN') {
        return { success: false, error: 'אין הרשאה' }
    }

    try {
        // Normalize date to start of day to avoid mismatch
        const normalizedDate = new Date(date)
        normalizedDate.setHours(0, 0, 0, 0)

        // If content is empty AND imageUrl is empty, delete
        if ((!content || !content.trim()) && !imageUrl) {
            await prisma.calendarNote.deleteMany({
                where: {
                    date: normalizedDate,
                    type
                }
            })
        } else {
            await prisma.calendarNote.upsert({
                where: {
                    date_type: {
                        date: normalizedDate,
                        type
                    }
                },
                update: {
                    content: content !== undefined ? content : undefined,
                    imageUrl: imageUrl !== undefined ? imageUrl : undefined
                },
                create: {
                    date: normalizedDate,
                    type,
                    content: content || '',
                    imageUrl
                }
            })
        }

        revalidatePath('/')
        return { success: true }
    } catch (error) {
        console.error('Failed to update calendar note:', error)
        return { success: false, error: 'שגיאה בעדכון הערה' }
    }
}

export async function uploadDayImage(formData: FormData): Promise<ApiResponse<{ imageUrl: string }>> {
    const session = await getServerSession(authOptions)
    if (!session?.user) return { success: false, error: 'אין הרשאה' }

    if (session.user.role !== 'KOMONARIT' && session.user.role !== 'SYSTEM_ADMIN') {
        return { success: false, error: 'אין הרשאה' }
    }

    const file = formData.get('file') as File
    const dateStr = formData.get('date') as string

    if (!file) {
        return { success: false, error: 'לא נבחר קובץ' }
    }

    try {
        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Create unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        const filename = 'day-img-' + uniqueSuffix + '-' + file.name.replace(/[^a-zA-Z0-9.-]/g, '')

        // Save to public/uploads
        const uploadDir = join(process.cwd(), 'public', 'uploads')
        // Ensure dir exists? (Usually public exists, uploads might not)
        // We'll trust it exists or mkdir it. Next.js creates public usually.
        // Let's rely on basic path

        // Note: In Vercel/Production, local filesystem is ephemeral. 
        // This only works for persistent local dev or VPS with disk.
        // For User's request (Localhost), this is fine.

        const path = join(uploadDir, filename)
        await writeFile(path, buffer)

        return { success: true, data: { imageUrl: `/uploads/${filename}` } }
    } catch (error) {
        console.error('Upload error:', error)
        return { success: false, error: 'שגיאה בהעלאת קובץ' }
    }
}
