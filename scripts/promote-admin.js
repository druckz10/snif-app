const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const email = process.argv[2]
    if (!email) {
        console.error('Please provide an email address.')
        console.error('Usage: node scripts/promote-admin.js <email>')
        process.exit(1)
    }

    console.log(`Promoting user ${email} to SYSTEM_ADMIN...`)

    try {
        const user = await prisma.user.update({
            where: { email: email },
            data: { role: 'SYSTEM_ADMIN' }
        })
        console.log(`Success! ${user.name} (${user.email}) is now a SYSTEM_ADMIN.`)
        console.log('You may need to log out and log back in.')
    } catch (error) {
        if (error.code === 'P2025') {
            console.error('Error: User not found.')
        } else {
            console.error('Error:', error)
        }
    } finally {
        await prisma.$disconnect()
    }
}

main()
