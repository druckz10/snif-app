import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getUsers, createUser } from "@/app/actions/users"
import AdminUserList from "@/components/Dashboard/AdminUserList"
import SystemSettingsForm from "@/components/Dashboard/SystemSettingsForm"
import Header from "@/components/Header"

export default async function AdminPage() {
    const session = await getServerSession(authOptions)


    if (!session?.user?.role || (session.user.role !== 'KOMONARIT' && session.user.role !== 'MADRICH' && session.user.role !== 'SYSTEM_ADMIN')) {
        redirect('/')
    }

    const response = await getUsers()
    const users = response.success ? response.data : []

    return (
        <div className="min-h-screen bg-gray-50 p-8" dir="rtl">
            <div className="max-w-4xl mx-auto">
                <Header />
                <h2 className="text-3xl font-bold text-gray-900 mb-8">ניהול צוות סניף (קומונרית)</h2>

                {/* Global Rules Section */}
                {session.user.role === 'KOMONARIT' && (
                    <SystemSettingsForm />
                )}

                <div className="bg-white shadow rounded-lg p-6 mb-8">

                    <AdminUserList initialUsers={users || []} currentUser={session.user} />
                </div>
            </div>
        </div>
    )
}
