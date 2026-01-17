import { prisma } from '../lib/prisma'
import { createEvent } from '../app/actions/events'
import { updatePartners } from '../app/actions/users'
import { updateSystemSettings } from '../app/actions/system'
import fs from 'fs'

const LOG_FILE = 'verify.log'

function log(msg: string) {
    console.log(msg)
    fs.appendFileSync(LOG_FILE, msg + '\n')
}

// Bypass checks
async function createUserDirect(name: string, email: string) {
    return await prisma.user.create({
        data: {
            name, email, role: 'MADRICH', gender: 'MALE', password: 'hash'
        }
    })
}

async function runVerification() {
    fs.writeFileSync(LOG_FILE, '') // Clear log
    log('=== STARTING VERIFICATION (DEBUG MODE) ===')

    try {
        // 1. Setup clean state
        log('1. Cleaning up test data...')
        await prisma.event.deleteMany({ where: { title: { startsWith: 'TEST_' } } })
        await prisma.user.deleteMany({ where: { email: { startsWith: 'test_madrich_' } } })

        // 2. Create Test Users
        log('2. Creating test users (Direct DB)...')
        const m1Email = `test_madrich_1_${Date.now()}@example.com`
        const m2Email = `test_madrich_2_${Date.now()}@example.com`
        const m1 = await createUserDirect('Test M1', m1Email)
        const m2 = await createUserDirect('Test M2', m2Email)

        // 3. Link Partners
        log('3. Linking partners (Direct DB)...')
        await prisma.user.update({ where: { id: m1.id }, data: { partners: { connect: { id: m2.id } } } })
        await prisma.user.update({ where: { id: m2.id }, data: { partners: { connect: { id: m1.id } } } })

        // 4. Set Limits
        log('4. Setting strict global limits (Concurrent=2, Weekly=1)...')
        const settings = await prisma.systemSettings.findFirst()
        if (settings) {
            await prisma.systemSettings.update({
                where: { id: settings.id },
                data: { maxConcurrentEvents: 2, maxEventsPerMadrichPerWeek: 1, maxPeulaDurationMinutes: 60 }
            })
        } else {
            await prisma.systemSettings.create({
                data: { maxConcurrentEvents: 2, maxEventsPerMadrichPerWeek: 1, maxPeulaDurationMinutes: 60 }
            })
        }

        // 5. Test Weekly Limit
        log('5. Testing Weekly Limit (Limit=1)...')
        const now = new Date()

        // Event 1: Today + 2 Hours
        const start1 = new Date(now.getTime() + 1000 * 60 * 60 * 2)
        const end1 = new Date(start1.getTime() + 1000 * 60 * 60 * 1)

        log(`Attempting Event 1 at ${start1.toISOString()}`)
        const result1 = await createEvent({
            title: 'TEST_Event_1', type: 'PEULA',
            startTime: start1, endTime: end1,
            location: 'OUTDOOR', creatorId: m1.id
        })

        if (!result1.success) {
            const e1 = await prisma.event.findFirst({ where: { title: 'TEST_Event_1' } })
            if (e1) log('PASSED: Event 1 created (ignoring revalidatePath error).')
            else log(`FAILED: Event 1 creation failed: ${result1.error}`)
        } else {
            log('PASSED: Event 1 created.')
        }

        // DEBUG: Check DB State before Event 2
        // Event 2: Today + 26 Hours (Tomorrow)
        const start2 = new Date(now.getTime() + 1000 * 60 * 60 * 26)
        const end2 = new Date(start2.getTime() + 1000 * 60 * 60 * 1)

        // Calculate Week Range for Event 2 Logic
        const d = start2.getDay()
        const ws = new Date(start2)
        ws.setDate(start2.getDate() - d)
        ws.setHours(0, 0, 0, 0)
        const we = new Date(ws)
        we.setDate(ws.getDate() + 6)
        we.setHours(23, 59, 59, 999)

        log(`DEBUG: Event 2 Target Start: ${start2.toISOString()} (Day ${d})`)
        log(`DEBUG: Backend should count interval: ${ws.toISOString()} - ${we.toISOString()}`)

        const count = await prisma.event.count({
            where: {
                creatorId: { in: [m1.id, m2.id] },
                startTime: { gte: ws, lte: we },
                deletedAt: null
            }
        })
        log(`DEBUG: Manual DB Count for this range: ${count}`)

        // Event 2
        log(`Attempting Event 2 at ${start2.toISOString()} (Should Block)...`)
        const result2 = await createEvent({
            title: 'TEST_Event_2', type: 'PEULA',
            startTime: start2, endTime: end2,
            location: 'OUTDOOR', creatorId: m1.id
        })

        if (result2.success) {
            log('FAILED: Event 2 succeeded (Weekly Limit Bypassed!)')
        } else {
            if (result2.error?.includes('מכסת הפעולות השבועית')) {
                log(`PASSED: Event 2 blocked correctly: ${result2.error}`)
            } else {
                // Check if it exists
                const e2 = await prisma.event.findFirst({ where: { title: 'TEST_Event_2' } })
                if (e2) log(`FAILED: Event 2 Created (Bypassed Limit). Error was generic: ${result2.error}`)
                else log(`PASSED: Event 2 Blocked (Count not increased). Error: ${result2.error}`)
            }
        }

        // 6. Partner Test
        log('6. Partner Test (Same day as Event 1 or 2?)')
        // Partner tries T+28h (Same day as Event 2?) T+26h = Event 2. T+28h = 2h later. Same day.
        // If Event 2 was blocked, Partner should pass (if count < Limit).
        // BUT wait, Event 1 exists (Count=1). Limit=1.
        // Partner event (T+28h) falls in same Week.
        // So Count=1. Limit=1.
        // Partner should be blocked by Weekly Limit too!
        // (Assuming Daily Limit doesn't block it first).

        const start3 = new Date(now.getTime() + 1000 * 60 * 60 * 28)
        const end3 = new Date(start3.getTime() + 1000 * 60 * 60 * 1)

        log(`Attempting Partner Event at ${start3.toISOString()} (Should Block)...`)
        const result3 = await createEvent({
            title: 'TEST_Event_Partner', type: 'PEULA',
            startTime: start3, endTime: end3,
            location: 'OUTDOOR', creatorId: m2.id
        })

        if (!result3.success) log(`PASSED: Partner blocked: ${result3.error}`)
        else log('FAILED: Partner succeeded')

        log('=== VERIFICATION COMPLETE ===')
    } catch (e) {
        log(`CRITICAL ERROR: ${e}`)
    }
}

runVerification()
