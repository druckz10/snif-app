import { loadEnvConfig } from '@next/env'
import { PrismaClient } from '@prisma/client'

// Load env vars using Next.js official loader
loadEnvConfig(process.cwd())

const prisma = new PrismaClient()

async function checkUser(email: string) {
    console.log(`\nChecking user: ${email}`)
    try {
        const user = await prisma.user.findFirst({
            where: {
                OR: [
                    { email: email },
                    { email: { equals: email, mode: 'insensitive' } }
                ]
            }
        })

        if (!user) {
            console.log(`❌ User not found`)
            return null
        }

        console.log(`✅ FOUND:`)
        console.log(`   ID: ${user.id}`)
        console.log(`   Email: ${user.email}`)
        console.log(`   Role: ${user.role}`)
        console.log(`   Password Hash: ${user.password.substring(0, 10)}...`)
        return user
    } catch (error) {
        console.error(`Error checking user:`, error)
        return null
    }
}

async function main() {
    const emailsToCheck = [
        'systemAdmin@snif',
        'sysadmin@snif.com',
        'admin@snif.com',
        'admin@snif'
    ]

    console.log('--- STARTING ADMIN USER CHECK ---')

    for (const email of emailsToCheck) {
        await checkUser(email)
    }

    console.log('\n--- LISTING ALL USERS WITH ADMIN ROLES ---')
    const admins = await prisma.user.findMany({
        where: {
            role: { in: ['SYSTEM_ADMIN', 'ADMIN', 'KOMONARIT'] }
        }
    })

    if (admins.length === 0) {
        console.log('No users with admin roles found.')
    } else {
        admins.forEach(admin => {
            console.log(`- ${admin.email} (${admin.role})`)
        })
    }
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
