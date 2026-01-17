'use client'


import { useState, Fragment } from 'react'
import { createUser, deleteUser, updateUser, updatePartners } from '@/app/actions/users'
import { SafeUser } from '@/types'
import { Trash2, Edit2, X, Check } from 'lucide-react'
import { Dialog, Transition } from '@headlessui/react'
import { useSession } from 'next-auth/react'

type CurrentUser = {
    id: string
    name?: string | null
    email?: string | null
    role?: string
}

export default function AdminUserList({ initialUsers, currentUser }: { initialUsers: SafeUser[], currentUser: CurrentUser }) {
    const isKomonarit = currentUser.role === 'KOMONARIT'
    const isAdmin = currentUser.role === 'SYSTEM_ADMIN'
    const canManageUsers = isKomonarit || isAdmin

    const [users, setUsers] = useState<SafeUser[]>(initialUsers)
    const [newName, setNewName] = useState('')
    const [newEmail, setNewEmail] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [newGender, setNewGender] = useState<'MALE' | 'FEMALE'>('MALE')
    const [loading, setLoading] = useState(false)

    // Edit State
    const [editingUser, setEditingUser] = useState<SafeUser | null>(null)
    const [editName, setEditName] = useState('')
    const [editEmail, setEditEmail] = useState('')
    const [editPassword, setEditPassword] = useState('')
    const [editGender, setEditGender] = useState<'MALE' | 'FEMALE'>('MALE')
    const [editMaxOverride, setEditMaxOverride] = useState<number | null>(null)
    const [editWeeklyOverride, setEditWeeklyOverride] = useState<number | null>(null)
    const [editDurationOverride, setEditDurationOverride] = useState<number | null>(null)
    const [editColor, setEditColor] = useState<string>('#3b82f6') // Default Blue
    const [editShevet, setEditShevet] = useState<string>('')
    const [editCanUploadPhotos, setEditCanUploadPhotos] = useState(false)
    const [editPartnerIds, setEditPartnerIds] = useState<string[]>([]) // Array of IDs

    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        const res = await createUser({
            name: newName,
            email: newEmail,
            role: 'MADRICH',
            gender: newGender,
            password: newPassword || '123456'
        })

        if (res.success) {
            window.location.reload()
        }
        setLoading(false)
    }

    const handleDeleteUser = async (userId: string) => {
        if (confirm('האם את בטוחה שברצונך למחוק משתמש זה?')) {
            const res = await deleteUser(userId)
            if (res.success) {
                window.location.reload()
            }
        }
    }

    const startEdit = (user: SafeUser) => {
        setEditingUser(user)
        setEditName(user.name || '')
        setEditEmail(user.email || '')
        setEditPassword('') // Blank by default
        setEditGender((user.gender as 'MALE' | 'FEMALE') || 'MALE')
        setEditMaxOverride(user.maxEventsOverride ?? null)
        setEditWeeklyOverride(user.maxWeeklyEventsOverride ?? null)
        setEditDurationOverride(user.maxDurationOverride ?? null)
        setEditColor(user.color || '#3b82f6')
        setEditShevet(user.shevet || '')
        setEditCanUploadPhotos(user.canUploadPhotos || false)
        setEditPartnerIds(user.partners ? user.partners.map((p) => p.id) : [])
    }

    const { data: session, update: updateSession } = useSession()

    const handleUpdateUser = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editingUser) return

        if (canManageUsers) {
            const partnersRes = await updatePartners(editingUser.id, editPartnerIds)
            if (!partnersRes.success) {
                console.error("Partners update failed:", partnersRes.error)
                alert(`שגיאה בעדכון שותפים: ${partnersRes.error}`)
            }
        }

        const res = await updateUser(editingUser.id, {
            name: editName,
            email: editEmail,
            password: editPassword,
            gender: editGender,
            maxEventsOverride: editMaxOverride,
            maxWeeklyEventsOverride: editWeeklyOverride,
            maxDurationOverride: editDurationOverride,
            color: editColor,
            shevet: editShevet,
            canUploadPhotos: editCanUploadPhotos
        })

        if (res.success) {
            // Update session if editing self
            if (currentUser.id === editingUser.id) {
                await updateSession()
            }
            window.location.reload()
        } else {
            console.error("User update failed:", res.error)
            alert(`שגיאה בעדכון משתמש: ${res.error}`)
        }
    }


    const togglePartner = (partnerId: string) => {
        setEditPartnerIds(prev =>
            prev.includes(partnerId)
                ? prev.filter(id => id !== partnerId)
                : [...prev, partnerId]
        )
    }

    return (
        <div>
            {/* ... (Add User Form - unchanged) ... */}
            {canManageUsers && (
                <div className="mb-8 space-y-4">
                    <form onSubmit={handleAddUser} className="flex flex-col md:flex-row gap-4 bg-gray-50 p-4 rounded-lg border items-end">
                        {/* ... existing inputs ... */}
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="שם המדריך/ה"
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                className="w-full rounded-md border-gray-300 shadow-sm border p-2 text-black placeholder:text-gray-400"
                                required
                                suppressHydrationWarning
                            />
                        </div>
                        <div className="flex-1">
                            <input
                                type="email"
                                placeholder="אימייל"
                                value={newEmail}
                                onChange={e => setNewEmail(e.target.value)}
                                className="w-full rounded-md border-gray-300 shadow-sm border p-2 text-black placeholder:text-gray-400"
                                required
                                suppressHydrationWarning
                            />
                        </div>
                        <div className="flex-1">
                            <select
                                value={newGender}
                                onChange={(e) => setNewGender(e.target.value as 'MALE' | 'FEMALE')}
                                className="w-full rounded-md border-gray-300 shadow-sm border p-2 text-black bg-white"
                                suppressHydrationWarning
                            >
                                <option value="MALE">מדריך (בן)</option>
                                <option value="FEMALE">מדריכה (בת)</option>
                            </select>
                        </div>
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="סיסמה (חובה)"
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                className="w-full rounded-md border-gray-300 shadow-sm border p-2 text-black placeholder:text-gray-400"
                                required
                                suppressHydrationWarning
                            />
                        </div>
                        <button
                            disabled={loading}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 whitespace-nowrap font-medium h-[42px]"
                            suppressHydrationWarning
                        >
                            {loading ? 'מוסיף...' : 'הוסף מדריך/ה'}
                        </button>
                    </form>
                </div>
            )}


            <div className="space-y-4">
                <h3 className="font-semibold text-gray-700">רשימת משתמשים:</h3>
                <ul className="divide-y divide-gray-200 bg-white rounded-lg shadow ring-1 ring-gray-200">
                    {users.map(user => (
                        <li key={user.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <p className="font-medium text-gray-900">{user.name}</p>
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${user.role === 'KOMONARIT'
                                        ? 'bg-purple-100 text-purple-800'
                                        : (user.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800')
                                        }`}>
                                        {user.role === 'KOMONARIT'
                                            ? 'קומונרית'
                                            : (user.gender === 'FEMALE' ? 'מדריכה' : 'מדריך')}
                                    </span>
                                    {user.color && (
                                        <div className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: user.color }} title="צבע צוות" />
                                    )}
                                    <span className="block text-xs text-gray-500 font-normal">
                                        {user.role !== 'KOMONARIT' && (
                                            user.partners && user.partners.length > 0 ? (
                                                `מדש"ים עם: ${user.partners.map((p) => p.name).join(', ')}`
                                            ) : (
                                                'ללא מדש"ים'
                                            )
                                        )}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-500">{user.email}</p>
                            </div>

                            <div className="flex items-center gap-2">
                                {(canManageUsers || currentUser.id === user.id) && (
                                    <button
                                        onClick={() => startEdit(user)}
                                        className="text-gray-400 hover:text-blue-600 p-1"
                                        title="ערוך"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                )}
                                {canManageUsers && user.id !== currentUser.id && (
                                    <button
                                        onClick={() => handleDeleteUser(user.id)}
                                        className="text-gray-400 hover:text-red-600 p-1"
                                        title="מחק"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Edit Modal */}
            <Transition.Root show={!!editingUser} as={Fragment}>
                <Dialog as="div" className="relative z-10" onClose={() => setEditingUser(null)} dir="rtl">
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
                    </Transition.Child>

                    <div className="fixed inset-0 z-10 w-screen overflow-y-auto">
                        <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                            <Dialog.Panel className="relative transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-right shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-md sm:p-6">
                                <div className="absolute left-0 top-0 hidden ml-4 mt-4 sm:block">
                                    <button
                                        type="button"
                                        className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none"
                                        onClick={() => setEditingUser(null)}
                                    >
                                        <span className="sr-only">Close</span>
                                        <X className="h-6 w-6" aria-hidden="true" />
                                    </button>
                                </div>
                                <Dialog.Title as="h3" className="text-lg font-semibold leading-6 text-gray-900 mb-4">
                                    עריכת פרטי {editingUser?.role === 'KOMONARIT' ? 'קומונרית' : 'מדריך/ה'}
                                </Dialog.Title>
                                <form onSubmit={handleUpdateUser} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">שם</label>
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={e => setEditName(e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">אימייל</label>
                                        <input
                                            type="email"
                                            value={editEmail}
                                            onChange={e => setEditEmail(e.target.value)}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                            required
                                        />
                                    </div>

                                    {editingUser?.role !== 'KOMONARIT' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">מין</label>
                                            <select
                                                value={editGender}
                                                onChange={(e) => setEditGender(e.target.value as 'MALE' | 'FEMALE')}
                                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black bg-white"
                                            >
                                                <option value="MALE">מדריך (בן)</option>
                                                <option value="FEMALE">מדריכה (בת)</option>
                                            </select>
                                        </div>
                                    )}

                                    {editingUser?.role === 'MADRICH' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">צבע צוות</label>
                                            <div className="flex items-center gap-2 mt-1">
                                                <input
                                                    type="color"
                                                    value={editColor}
                                                    onChange={e => setEditColor(e.target.value)}
                                                    className="w-12 h-8 rounded cursor-pointer"
                                                />

                                                <span className="text-xs text-gray-500">בחר צבע שיוצג בלוח השנה עבור פעולות של צוות זה.</span>
                                            </div>
                                        </div>
                                    )}



                                    {editingUser?.role === 'MADRICH' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">שבט</label>
                                            <select
                                                value={editShevet}
                                                onChange={(e) => setEditShevet(e.target.value)}
                                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black bg-white"
                                            >
                                                <option value="">-- בחר שבט --</option>
                                                {['זרעים', 'נבטים', 'ניצנים', 'מעלות', 'מעפילים', 'הרא"ה', 'יובל', 'עמיקם', 'עולים'].map(s => (
                                                    <option key={s} value={s}>{s}</option>
                                                ))}
                                            </select>
                                            <p className="text-xs text-gray-500">שינוי זה יחול אוטומטית גם על שאר חברי הצוות (מדש&quot;ים).</p>
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">סיסמה חדשה (השאר ריק אם לא משנה)</label>
                                        <input
                                            type="text"
                                            value={editPassword}
                                            onChange={e => setEditPassword(e.target.value)}
                                            placeholder="הזן סיסמה חדשה..."
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                        />
                                    </div>

                                    {canManageUsers && editingUser?.role === 'MADRICH' && (
                                        <div className="space-y-4 border-2 border-dashed border-blue-200 p-2 rounded">
                                            <div className="text-xs text-blue-500 font-bold mb-2">
                                                הגדרות מתקדמות (נראה רק לקומונרית/אדמין בעריכת מדריך)
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">חריגת מכסת פעולות עתידיות (Override)</label>
                                                <input
                                                    type="number"
                                                    value={editMaxOverride ?? ''}
                                                    onChange={e => setEditMaxOverride(e.target.value ? Number(e.target.value) : null)}
                                                    placeholder="ברירת מחדל (ללא חריגה)"
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                                />
                                                <p className="text-xs text-gray-500">
                                                    הגדרת מספר שונה מהברירת מחדל הגלובלית עבור מכסת אירועים בו-זמנית.
                                                </p>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">חריגת מכסת פעולות שבועית (Override)</label>
                                                <input
                                                    type="number"
                                                    value={editWeeklyOverride ?? ''}
                                                    onChange={e => setEditWeeklyOverride(e.target.value ? Number(e.target.value) : null)}
                                                    placeholder="ברירת מחדל (3 בשבוע)"
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                                />
                                                <p className="text-xs text-gray-500">
                                                    הגדרת מספר שונה עבור כמות פעולות שבועית למדריך זה ושותפיו.
                                                </p>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">חריגת זמן פעולה מקסימלי (Override)</label>
                                                <input
                                                    type="number"
                                                    value={editDurationOverride ?? ''}
                                                    onChange={e => setEditDurationOverride(e.target.value ? Number(e.target.value) : null)}
                                                    placeholder="ברירת מחדל (דקות)"
                                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 text-black"
                                                />
                                                <p className="text-xs text-gray-500">
                                                    הגדרת זמן פעולה מקסימלי (בדקות) עבור מדריך זה ושותפיו. השאר ריק לשימוש בברירת המחדל הגלובלית.
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-2 pt-2 border-t mt-4">
                                                <input
                                                    type="checkbox"
                                                    id="canUploadPhotos"
                                                    checked={editCanUploadPhotos}
                                                    onChange={(e) => setEditCanUploadPhotos(e.target.checked)}
                                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                                />
                                                <label htmlFor="canUploadPhotos" className="text-sm font-medium text-gray-700 cursor-pointer">
                                                    רשאי להעלות תמונות ללוח השנה
                                                </label>
                                            </div>
                                            <p className="text-xs text-gray-500 mr-6">
                                                אפשר למדריך זה להעלות תמונות (כמו קומונרית) בימים בלוח השנה.
                                            </p>
                                        </div>
                                    )}

                                    {canManageUsers && editingUser?.role !== 'KOMONARIT' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">מדש&quot;ים (שותף/ה)</label>
                                            <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-2">
                                                {users
                                                    .filter(u => u.role === 'MADRICH' && u.id !== editingUser?.id)
                                                    .map(u => (
                                                        <label key={u.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                                                            <input
                                                                type="checkbox"
                                                                checked={editPartnerIds.includes(u.id)}
                                                                onChange={() => togglePartner(u.id)}
                                                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                            />
                                                            <span className="text-sm text-gray-900">{u.name}</span>
                                                        </label>
                                                    ))}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">ניתן לבחור מספר שותפים לצוות.</p>
                                        </div>
                                    )}

                                    <div className="mt-5 sm:mt-6 sm:flex sm:flex-row-reverse gap-2">
                                        <button
                                            type="submit"
                                            className="inline-flex w-full justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 sm:ml-3 sm:w-auto"
                                        >
                                            שמור שינויים
                                        </button>
                                        <button
                                            type="button"
                                            className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto"
                                            onClick={() => setEditingUser(null)}
                                        >
                                            ביטול
                                        </button>
                                    </div>
                                </form>
                            </Dialog.Panel>
                        </div>
                    </div>
                </Dialog>
            </Transition.Root>
        </div >
    )
}

