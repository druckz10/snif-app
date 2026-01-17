
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('--- DB DIAGNOSTIC START ---')
    try {
        const users = await prisma.user.findMany({
            include: { partners: true, partnerOf: true }
        })
        console.log(`Total Users Found: ${users.length}`)
        users.forEach(u => {
            console.log(`- [${u.role}] ${u.email} (ID: ${u.id}) | Partners: ${u.partners.length}`)
        })

        if (users.length === 0) {
            console.log('WARNING: Database is empty! You need to run seeds.')
        }
    } catch (e) {
        console.error('DB ERROR:', e)
    }
    console.log('--- DB DIAGNOSTIC END ---')
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
