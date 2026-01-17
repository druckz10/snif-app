import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
    const password = await hash('123456', 10)
    const user = await prisma.user.upsert({
        where: { email: 'admin@snif.com' },
        update: {},
        create: {
            email: 'admin@snif.com',
            name: 'Komonarit Head',
            password,
            role: 'KOMONARIT',
        },
    })

    const sysAdmin = await prisma.user.upsert({
        where: { email: 'sysadmin@snif.com' },
        update: {},
        create: {
            email: 'sysadmin@snif.com',
            name: 'System Admin',
            password,
            role: 'SYSTEM_ADMIN',
        },
    })

    const madrich = await prisma.user.upsert({
        where: { email: 'madrich@snif.com' },
        update: {},
        create: {
            email: 'madrich@snif.com',
            name: 'Sample Madrich',
            password,
            role: 'MADRICH',
            gender: 'MALE',
            canUploadPhotos: true // Pre-enable for testing
        },
    })
    console.log({ user })
}
main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
