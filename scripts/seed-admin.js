const { PrismaClient } = require('@prisma/client')
const { hash } = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding System Admin...')

    // Default system admin credentials
    const email = 'systemAdmin@snif'
    const password = 'admin123'

    try {
        const hashedPassword = await hash(password, 10)

        const user = await prisma.user.upsert({
            where: { email: email },
            update: {
                role: 'SYSTEM_ADMIN',
                password: hashedPassword // Reset password if exists
            },
            create: {
                email: email,
                name: 'System Admin',
                password: hashedPassword,
                role: 'SYSTEM_ADMIN',
                gender: 'MALE'
            }
        })

        console.log(`\nSuccess! System Admin user created/updated:`)
        console.log(`Email:    ${email}`)
        console.log(`Password: ${password}`)
        console.log(`Role:     ${user.role}`)
        console.log(`\nLog in at http://localhost:3000/api/auth/signin`)

    } catch (e) {
        console.error('Error seeding admin:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
