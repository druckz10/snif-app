import { loadEnvConfig } from '@next/env'
import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

// Load env vars
loadEnvConfig(process.cwd())

// Try to use the non-pooling URL if available, as scripts often need direct connection
const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL

console.log('Using DB URL starting with:', url?.substring(0, 15) + '...')

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: url,
        },
    },
})

async function main() {
    const email = 'sysadmin@snif.com'
    const password = 'admin123'

    console.log(`Resetting password for ${email}...`)

    const hashedPassword = await hash(password, 10)

    // Delete any existing potential admin users to ensure a clean slate
    console.log('Deleting existing admin users...')
    await prisma.user.deleteMany({
        where: {
            email: {
                in: [
                    'sysadmin@snif.com',
                    'systemAdmin@snif',
                    'admin@snif.com',
                    'admin@snif'
                ]
            }
        }
    })

    console.log(`Creating fresh admin user: ${email}...`)

    // hashedPassword already computed above

    try {
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name: 'System Admin',
                role: 'SYSTEM_ADMIN',
                gender: 'MALE',
                // Set default values for other fields if necessary
            }
        })
        console.log(`✅ Success! Created fresh System Admin:`)
        console.log(`   Email: ${email}`)
        console.log(`   Password: ${password}`)
    } catch (error) {
        console.error('❌ Error creating admin:', error)
        process.exit(1)
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
