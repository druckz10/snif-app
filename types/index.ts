export type UserRole = 'KOMONARIT' | 'MADRICH' | 'SYSTEM_ADMIN' | 'CHANICH'
export type Gender = 'MALE' | 'FEMALE'

export interface SafeUser {
    id: string
    name: string
    email: string
    role: UserRole
    gender: Gender
    maxEventsOverride?: number | null
    maxWeeklyEventsOverride?: number | null
    maxDurationOverride?: number | null
    color?: string | null
    shevet?: string | null
    canUploadPhotos: boolean
    partners?: SafeUser[]
    createdAt?: Date
    updatedAt?: Date
}

export interface ExtendedUser extends SafeUser {
    partners: SafeUser[]
}

export interface SafeEvent {
    id: string
    title: string
    description?: string | null
    type: string
    location: string
    startTime: Date | string // Date objects from Prisma, strings from JSON/API
    endTime: Date | string
    creatorId: string
    creator?: SafeUser
    collaborators: SafeUser[]
    customColor?: string | null
    deletedAt?: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface AuditLog {
    id: string
    action: string
    details?: string | null
    userId: string
    user?: SafeUser
    timestamp: Date
}

export interface SystemSettings {
    id: string
    isFrozen: boolean
    maxPeulaDurationMinutes: number
    maxEventsPerMadrichPerWeek: number
    maxConcurrentEvents: number
    snifColor: string
    staffColor: string
    updatedAt: Date
}

export interface CalendarNote {
    id: string
    date: Date
    type: string
    content?: string | null
    imageUrl?: string | null
    updatedAt: Date
}

export interface ApiResponse<T> {
    success: boolean
    data?: T
    error?: string
}
