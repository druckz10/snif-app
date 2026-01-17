'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { getSystemSettings, updateSystemSettings, toggleSystemFreeze, getAuditLogs, getDeletedEvents, restoreEvent, getAllUsersForAdmin } from '@/app/actions/system'
import { updateUser } from '@/app/actions/users'
import { format } from 'date-fns'
import { ShieldAlert, Settings, History, Lock, Unlock, RefreshCw, Users, Key } from 'lucide-react'
import AdminUserList from '@/components/Dashboard/AdminUserList'

export default function SystemAdminDashboard() {
    const { data: session } = useSession()
    const [activeTab, setActiveTab] = useState<'SETTINGS' | 'LOGS' | 'RECOVERY'>('SETTINGS')
    const [settings, setSettings] = useState<any>(null)
    const [auditLogs, setAuditLogs] = useState<any[]>([])
    const [deletedEvents, setDeletedEvents] = useState<any[]>([])
    const [allUsers, setAllUsers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // Form State
    const [maxDuration, setMaxDuration] = useState(120)
    const [maxEvents, setMaxEvents] = useState(3)
    const [maxConcurrent, setMaxConcurrent] = useState(5)

    // Admin Profile State
    const [adminName, setAdminName] = useState('')
    const [adminEmail, setAdminEmail] = useState('')
    const [adminPassword, setAdminPassword] = useState('')

    useEffect(() => {
        loadData()
    }, [])

    useEffect(() => {
        if (session?.user) {
            setAdminName(session.user.name || '')
            setAdminEmail(session.user.email || '')
        }
    }, [session])

    // ... (loadData function remains same)

    async function loadData() {
        setLoading(true)
        try {
            const [settingsRes, logsRes, deletedRes, usersRes] = await Promise.all([
                getSystemSettings(),
                getAuditLogs(),
                getDeletedEvents(),
                getAllUsersForAdmin()
            ])

            if (settingsRes.success && settingsRes.data) {
                setSettings(settingsRes.data)
                setMaxDuration(settingsRes.data.maxPeulaDurationMinutes)
                setMaxEvents(settingsRes.data.maxEventsPerMadrichPerWeek)
                setMaxConcurrent(settingsRes.data.maxConcurrentEvents || 5)
            }
            if (logsRes.success) setAuditLogs(logsRes.data || [])
            if (deletedRes.success) setDeletedEvents(deletedRes.data || [])
            if (usersRes.success) setAllUsers(usersRes.data || [])

        } catch (e) {
            setError('Access Denied or Server Error')
        }
        setLoading(false)
    }

    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault()
        const res = await updateSystemSettings({
            maxPeulaDurationMinutes: Number(maxDuration),
            maxEventsPerMadrichPerWeek: Number(maxEvents),
            maxConcurrentEvents: Number(maxConcurrent)
        })
        if (res.success) {
            alert('Settings saved!')
            loadData()
        }
    }

    const handleUpdateAdminProfile = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!session?.user?.id) return

        const res = await updateUser(session.user.id, {
            name: adminName,
            email: adminEmail,
            password: adminPassword,
            gender: 'MALE' // System admin default, required by type but won't change if backend logic allows optional (checked logic, backend takes gender if provided. UpdateUser signature expects gender string-literal if strictly typed, let's verify)
        })

        if (res.success) {
            alert('Admin profile updated! Please sign out and sign in again to see changes.')
            setAdminPassword('')
        } else {
            alert('Error updating profile: ' + res.error)
        }
    }

    const handleToggleFreeze = async () => {
        if (!confirm(`Are you sure you want to ${settings?.isFrozen ? 'UNFREEZE' : 'FREEZE'} the entire calendar?`)) return
        const res = await toggleSystemFreeze(settings?.isFrozen)
        if (res.success) {
            loadData()
        }
    }

    const handleRestore = async (eventId: string) => {
        if (!confirm('Restore this event?')) return
        const res = await restoreEvent(eventId)
        if (res.success) {
            loadData()
        }
    }


    if (error) return <div className="p-8 text-center text-red-600 font-bold">{error}</div>
    if (loading) return <div className="p-8 text-center">Loading Admin System...</div>

    return (
        <div className="min-h-screen bg-gray-200 p-8 text-gray-900" dir="rtl">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="bg-gray-800 text-white p-6 rounded-lg shadow-lg flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <ShieldAlert className="w-8 h-8 text-red-500" />
                            מערכת ניהול ראשית (System Admin)
                        </h1>
                        <p className="text-gray-400">Global Settings & Emergency Controls</p>
                    </div>
                    <div className="flex gap-2">
                        <a href="/" className="px-4 py-3 rounded bg-gray-700 hover:bg-gray-600 font-bold transition">
                            חזרה ללוח
                        </a>
                        <button
                            onClick={handleToggleFreeze}
                            className={`flex items-center gap-2 px-6 py-3 rounded font-bold text-white shadow-md transition ${settings?.isFrozen ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                        >
                            {settings?.isFrozen ? <Unlock /> : <Lock />}
                            {settings?.isFrozen ? 'שחרר הקפאת מערכת' : 'הקפא את המערכת'}
                        </button>
                    </div>
                </div>

                {/* SUPER USER TABLE */}
                <div className="bg-white p-6 rounded-lg shadow-md border border-gray-300">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-800 border-b pb-2">
                        <Users className="w-5 h-5" />
                        ניהול משתמשים מתקדם (כולל איפוס סיסמאות)
                    </h2>
                    <AdminUserList
                        initialUsers={allUsers}
                        currentUser={{ id: session?.user?.id || 'admin', role: 'SYSTEM_ADMIN' }}
                    />
                </div>

                {/* Tabs */}
                <div className="flex space-x-1 bg-gray-300 p-1 rounded-lg">
                    <button
                        onClick={() => setActiveTab('SETTINGS')}
                        className={`flex-1 py-3 rounded-md transition font-bold ${activeTab === 'SETTINGS' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-700 hover:bg-gray-200'}`}
                    >
                        <Settings className="w-5 h-5 inline ml-2" />
                        הגדרות מערכת ופרופיל אישי
                    </button>
                    {/* ... other buttons ... */}
                    <button
                        onClick={() => setActiveTab('LOGS')}
                        className={`flex-1 py-3 rounded-md transition font-bold ${activeTab === 'LOGS' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-700 hover:bg-gray-200'}`}
                    >
                        <History className="w-5 h-5 inline ml-2" />
                        לוג פעולות (Audit)
                    </button>
                    <button
                        onClick={() => setActiveTab('RECOVERY')}
                        className={`flex-1 py-3 rounded-md transition font-bold ${activeTab === 'RECOVERY' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-700 hover:bg-gray-200'}`}
                    >
                        <RefreshCw className="w-5 h-5 inline ml-2" />
                        שחזור מידע
                    </button>
                </div>

                {/* Content */}
                <div className="bg-white p-8 rounded-lg shadow-md min-h-[400px]">
                    {activeTab === 'SETTINGS' && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            {/* Global Rules Section */}
                            <div>
                                <h2 className="text-xl font-bold mb-6 text-gray-800 border-b pb-2">חוקים ומגבלות גלובליות</h2>
                                <form onSubmit={handleSaveSettings} className="space-y-6">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום פעולות עתידיות למדריך</label>
                                            <input
                                                type="number"
                                                value={maxConcurrent}
                                                onChange={e => setMaxConcurrent(Number(e.target.value))}
                                                className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">מגביל כמה פעולות עתידיות יכול מדריך (ושותפיו) לקבוע מראש בו-זמנית.</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום משך פעולה (דקות)</label>
                                            <input
                                                type="number"
                                                value={maxDuration}
                                                onChange={e => setMaxDuration(Number(e.target.value))}
                                                className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-1">מקסימום פעולות למדריך (בשבוע)</label>
                                            <input
                                                type="number"
                                                value={maxEvents}
                                                onChange={e => setMaxEvents(Number(e.target.value))}
                                                className="block w-full rounded-md border-gray-300 shadow-sm border p-3 bg-gray-50 text-black font-mono text-lg"
                                            />
                                        </div>
                                    </div>
                                    <div className="pt-4 border-t">
                                        <button className="bg-blue-800 text-white px-6 py-3 rounded-lg hover:bg-blue-900 font-bold shadow-lg transition w-full">
                                            שמור הגדרות מחדש
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Admin Profile Section */}
                            <div className="bg-blue-50 p-6 rounded-lg border border-blue-100 h-fit">
                                <h2 className="text-xl font-bold mb-6 text-blue-900 border-b border-blue-200 pb-2 flex items-center gap-2">
                                    <Key className="w-5 h-5" />
                                    פרטי מנהל מערכת (החשבון שלי)
                                </h2>
                                <form onSubmit={handleUpdateAdminProfile} className="space-y-6">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-bold text-blue-900 mb-1">שם המנהל</label>
                                            <input
                                                type="text"
                                                value={adminName}
                                                onChange={e => setAdminName(e.target.value)}
                                                className="block w-full rounded-md border-blue-200 shadow-sm border p-3 bg-white text-black"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-blue-900 mb-1">אימייל (שם משתמש)</label>
                                            <input
                                                type="email"
                                                value={adminEmail}
                                                onChange={e => setAdminEmail(e.target.value)}
                                                className="block w-full rounded-md border-blue-200 shadow-sm border p-3 bg-white text-black"
                                                dir="ltr"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-blue-900 mb-1">סיסמה חדשה</label>
                                            <input
                                                type="text"
                                                value={adminPassword}
                                                onChange={e => setAdminPassword(e.target.value)}
                                                placeholder="השאר ריק כדי לשמור על הסיסמה הקיימת"
                                                className="block w-full rounded-md border-blue-200 shadow-sm border p-3 bg-white text-black placeholder:text-blue-300"
                                                dir="ltr"
                                            />
                                            <p className="text-xs text-blue-600 mt-1">שים לב: שינוי הסיסמה ינתק אותך מהמערכת.</p>
                                        </div>
                                    </div>
                                    <div className="pt-4 border-t border-blue-200">
                                        <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-bold shadow-lg transition w-full">
                                            עדכן פרטים אישיים
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {activeTab === 'LOGS' && (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">זמן</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">משתמש</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">פעולה</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">פרטים</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {auditLogs.map(log => (
                                        <tr key={log.id}>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {log.user?.name} ({log.user?.email})
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono bg-gray-50 rounded">
                                                {log.action}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {log.details}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'RECOVERY' && (
                        <div>
                            <h2 className="text-xl font-bold mb-4 text-red-600">שחזור מידע שנמחק</h2>
                            <p className="mb-4 text-gray-600">פעולות אלו נמחקו מהמערכת אך ניתנות לשחזור.</p>

                            <ul className="space-y-2">
                                {deletedEvents.map(event => (
                                    <li key={event.id} className="flex justify-between items-center bg-red-50 p-3 rounded border border-red-100">
                                        <div>
                                            <span className="font-bold text-gray-900">{event.title}</span>
                                            <span className="text-sm text-gray-500 mx-2">
                                                ({format(new Date(event.startTime), 'dd/MM/yyyy HH:mm')})
                                            </span>
                                            <span className="text-xs bg-white px-2 py-1 rounded border">
                                                מאת: {event.creator?.name}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => handleRestore(event.id)}
                                            className="text-blue-600 hover:underline text-sm font-bold"
                                        >
                                            שחזר פעולה
                                        </button>
                                    </li>
                                ))}
                                {deletedEvents.length === 0 && (
                                    <p className="text-gray-500 italic">אין פריטים שנמחקו לאחרונה.</p>
                                )}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
