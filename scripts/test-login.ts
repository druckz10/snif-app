
import { PrismaClient } from '@prisma/client'
import { compare } from 'bcryptjs'

const prisma = new PrismaClient()

async function testLogin(email: string, password: string) {
    console.log(`Testing login for: ${email}`)
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user) {
        console.log('FAIL: User not found in DB')
        return
    }

    const isValid = await compare(password, user.password)
    console.log(`Password Valid? ${isValid ? 'YES' : 'NO'}`)
    console.log(`Stored Hash: ${user.password.substring(0, 10)}...`)
}

async function main() {
    await testLogin('admin@snif.com', '123456')
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
