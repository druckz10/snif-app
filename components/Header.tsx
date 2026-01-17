'use client'

import { useSession, signOut } from "next-auth/react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { LogOut, User } from "lucide-react"

export default function Header() {
    const { data: session } = useSession()
    // console.log removed
    const pathname = usePathname()

    return (
        <header className="mb-6 flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-200 gap-4 sm:gap-0">
            <div className="flex flex-col sm:flex-row items-center gap-4">
                <Link href="/" className="text-2xl sm:text-3xl font-bold text-blue-900 text-center sm:text-right hover:text-blue-700 transition">
                    סניף בני עקיבא כרמי גת
                </Link>
                {pathname !== '/' && (
                    <Link
                        href="/"
                        className="text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full hover:bg-blue-100 transition border border-blue-200"
                    >
                        ← חזרה ללוח
                    </Link>
                )}
            </div>

            <div className="flex items-center gap-4 w-full sm:w-auto justify-center sm:justify-end">
                {session ? (
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <div className="text-sm font-bold text-gray-900">
                                {session.user.name}
                            </div>
                            <div className="text-xs text-blue-600 font-semibold">
                                {session.user.role === 'KOMONARIT' ? 'קומונרית' :
                                    session.user.role === 'SYSTEM_ADMIN' ? 'מנהל מערכת' :
                                        session.user.role === 'MADRICH' ? 'מדריך' : 'חניך'}
                            </div>
                        </div>
                        {session.user.role === 'KOMONARIT' && (
                            <Link href="/admin" className="text-sm font-medium text-gray-600 hover:text-blue-600">
                                ניהול
                            </Link>
                        )}
                        {session.user.role === 'SYSTEM_ADMIN' && (
                            <Link href="/sysadmin" className="text-sm font-medium text-red-600 hover:text-red-800">
                                ניהול מערכת
                            </Link>
                        )}
                        <button
                            onClick={() => signOut()}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition"
                            title="התנתק"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                ) : (
                    <div className="text-sm">
                        <span className="text-gray-500 ml-2">שלום, חניך</span>
                        <Link
                            href="/login"
                            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-medium inline-flex items-center gap-2"
                        >
                            <User className="w-4 h-4" />
                            התחבר
                        </Link>
                    </div>
                )}
            </div>
        </header>
    )
}
