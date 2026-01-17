import { NextResponse } from 'next/server'
import { hash } from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    // Simple security check
    if (key !== 'secret123') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        console.log('Starting Admin Reset via API...')

        const email = 'sysadmin@snif.com'
        const password = 'admin123'

        // 1. Delete existing
        await prisma.user.deleteMany({
            where: {
                email: {
                    in: ['sysadmin@snif.com', 'admin@snif.com', 'systemAdmin@snif']
                }
            }
        })

        // 2. Create new
        const hashedPassword = await hash(password, 10)

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name: 'System Admin',
                role: 'SYSTEM_ADMIN',
                gender: 'MALE',
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Admin user recreated',
            credentials: {
                email,
                password
            }
        })

    } catch (error: any) {
        console.error('Reset failed:', error)
        return NextResponse.json({
            success: false,
            error: error.message
        }, { status: 500 })
    }
}
