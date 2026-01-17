import Link from 'next/link'

export default function Hero() {
    return (
        <div className="relative bg-blue-900 text-white overflow-hidden">
            {/* Background Pattern/Image Placeholder */}
            <div className="absolute inset-0 opacity-20 bg-[url('https://upload.wikimedia.org/wikipedia/commons/2/23/Bnei_Akiva_Symbol.svg')] bg-center bg-no-repeat bg-contain" />

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 flex flex-col items-center text-center">
                <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
                    סניף בני עקיבא [שם הסניף]
                </h1>
                <p className="text-xl md:text-2xl text-blue-100 max-w-2xl mb-10">
                    ברוכים הבאים לאתר הסניף! כאן תוכלו להתעדכן בפעולות, אירועים וחדשות.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                    <Link
                        href="/login"
                        className="bg-white text-blue-900 px-8 py-3 rounded-full font-bold text-lg hover:bg-blue-50 transition shadow-lg text-center"
                    >
                        כניסה למערכת
                    </Link>
                    {/* Optional: Sign Up or Schedule */}
                    {/* <Link 
                        href="/schedule" 
                        className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-full font-bold text-lg hover:bg-white/10 transition text-center"
                    >
                        לוח זמנים
                    </Link> */}
                </div>
            </div>
        </div>
    )
}
