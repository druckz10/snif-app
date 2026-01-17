import { loadEnvConfig } from '@next/env'
import net from 'net'
import dns from 'dns'
import { promisify } from 'util'

// Load env vars
loadEnvConfig(process.cwd())

const lookup = promisify(dns.lookup)

async function checkConnection(connectionString: string | undefined, name: string) {
    console.log(`\n--- Checking ${name} ---`)

    if (!connectionString) {
        console.log(`❌ ${name} is NOT defined in environment.`)
        return
    }

    // Mask the password for display
    const masked = connectionString.replace(/:([^:@]+)@/, ':****@')
    console.log(`URL: ${masked}`)

    // Parse Host and Port using URL object for robustness
    try {
        // Add protocol if missing for URL parsing logic (though it should be there)
        const urlObj = new URL(connectionString)
        const host = urlObj.hostname
        const port = parseInt(urlObj.port || '5432', 10)

        console.log(`Host: ${host}`)
        console.log(`Port: ${port}`)

        // 1. DNS Lookup
        console.log(`Step 1: DNS Lookup for ${host}...`)
        try {
            const { address } = await lookup(host)
            console.log(`✅ DNS Resolved: ${address}`)
        } catch (e: any) {
            console.log(`❌ DNS Lookup Failed: ${e.message}`)
            return
        }

        // 2. TCP Connection
        console.log(`Step 2: Testing TCP Connection to ${host}:${port}...`)
        await new Promise<void>((resolve, reject) => {
            const socket = new net.Socket()
            const timeout = 5000 // 5 seconds

            socket.setTimeout(timeout)

            socket.on('connect', () => {
                console.log('✅ TCP Connection Successful!')
                socket.destroy()
                resolve()
            })

            socket.on('timeout', () => {
                console.log('❌ TCP Connection Timed Out')
                socket.destroy()
                reject(new Error('Timeout'))
            })

            socket.on('error', (err) => {
                console.log(`❌ TCP Connection Error: ${err.message}`)
                socket.destroy()
                reject(err)
            })

            socket.connect(port, host)
        })

    } catch (e: any) {
        console.error(`Diagnosis failed: ${e.message}`)
    }
}

async function main() {
    console.log("Starting Connectivity Diagnosis...")
    console.log(`Current Working Directory: ${process.cwd()}`)

    await checkConnection(process.env.POSTGRES_URL, 'POSTGRES_URL')
    await checkConnection(process.env.POSTGRES_URL_NON_POOLING, 'POSTGRES_URL_NON_POOLING')
}

main().catch(console.error)
