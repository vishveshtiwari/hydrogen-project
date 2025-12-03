import { useEffect, useState } from "react";
import type { FC } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";

// Modernized Profile component
// - Tailwind-first styling (glassmorphism + subtle shadows)
// - Framer Motion for entrance/hover animations
// - Better layout, responsive grid, avatar upload placeholder
// - Keeps the same API logic as the original file

interface UserData {
  id?: number;
  first_name: string;
  last_name: string;
  email: string;
  organization: string;
  role: string;
  scope_of_project: string;
  location?: string;
}

const apiBaseUrl = import.meta.env.VITE_APP_API_BASE_URL;

const AvatarPlaceholder: FC<{ name: string; size?: number }> = ({ name, size = 80 }) => {
  const initials = (name || "?").split(" ").map(n => n.charAt(0)).slice(0,2).join("");
  return (
    <div
      className="flex items-center justify-center rounded-full shadow-md"
      style={{ width: size, height: size, background: 'linear-gradient(135deg,#10b981,#06b6d4)' }}
    >
      <div className="text-white font-extrabold text-xl select-none">{initials}</div>
    </div>
  );
};

const Profile: FC = () => {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [editData, setEditData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);
    axios
      .get(`${apiBaseUrl}/users/me/`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        setUserData(res.data);
        setEditData(res.data);
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to fetch profile — please login again.");
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        navigate("/login");
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const validate = (d: UserData | null) => {
    if (!d) return "No data";
    if (!d.first_name || d.first_name.trim() === "") return "First name required";
    if (!d.last_name || d.last_name.trim() === "") return "Last name required";
    return null;
  };

  const handleSave = async () => {
    if (!editData) return;
    const v = validate(editData);
    if (v) { setError(v); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem("access_token");
      const { email, id, ...payload } = editData as any;
      const response = await axios.put(`${apiBaseUrl}/profile/`, payload, { headers: { Authorization: `Bearer ${token}` } });
      setUserData(response.data);
      setIsEditing(false);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.detail || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const resetEdit = () => {
    setEditData(userData);
    setIsEditing(false);
    setError(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-green-50 dark:from-gray-950 dark:to-gray-900 py-12">
        <div className="w-full max-w-3xl p-6 rounded-2xl bg-white/60 dark:bg-gray-900/60 backdrop-blur-md shadow-lg border border-gray-100 dark:border-gray-800 text-center">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto mb-6"></div>
            <div className="h-48 bg-gray-200/70 dark:bg-gray-800/70 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-green-50 dark:from-gray-950 dark:to-gray-900 py-12">
        <div className="p-8 rounded-2xl bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border border-gray-100 dark:border-gray-800 shadow">No profile found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-10 px-6 bg-gradient-to-br from-gray-50 to-green-50 dark:from-gray-950 dark:to-gray-900">
      <div className="max-w-5xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <header className="text-center mb-8">
            <h1 className="text-4xl font-extrabold text-gray-900 dark:text-gray-100">Profile Settings</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Manage your account information and preferences</p>
          </header>

          <motion.div whileHover={{ y: -4 }} className="bg-white/70 dark:bg-gray-800/60 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
            {/* Top banner */}
            <div className="px-8 py-8 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white">
              <div className="flex flex-col md:flex-row items-center gap-6 justify-between">
                <div className="flex items-center gap-5">
                  <AvatarPlaceholder name={`${userData.first_name} ${userData.last_name}`} size={96} />
                  <div>
                    <div className="text-2xl md:text-3xl font-semibold">{userData.first_name} {userData.last_name}</div>
                    <div className="text-sm text-white/85 mt-1">{userData.email}</div>
                    <div className="text-sm text-white/70 mt-1">{userData.organization || 'Organization not specified'}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button onClick={() => setIsEditing(prev => !prev)}
                    className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition">
                    {isEditing ? 'Cancel' : 'Edit'}
                  </button>
                  <button onClick={() => navigate('/dashboard')} className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition">Back</button>
                  <button onClick={() => { localStorage.removeItem('access_token'); localStorage.removeItem('refresh_token'); navigate('/login'); }}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white transition">Sign out</button>
                </div>
              </div>
            </div>

            {/* Content area */}
            <div className="p-8">
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 border border-red-100">{error}</div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left column - summary card */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-1 bg-white dark:bg-gray-900 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
                  <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200 mb-4">About</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">A short summary area — you can place role, tags or status chips here.</p>

                  <div className="mt-6 space-y-3">
                    <div>
                      <div className="text-xs uppercase text-gray-400 dark:text-gray-500">Role</div>
                      <div className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-100">{userData.role || 'Not specified'}</div>
                    </div>
                    <div>
                      <div className="text-xs uppercase text-gray-400 dark:text-gray-500">Location</div>
                      <div className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-100">{userData.location || 'Not specified'}</div>
                    </div>
                    <div>
                      <div className="text-xs uppercase text-gray-400 dark:text-gray-500">Project Scope</div>
                      <div className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-100 break-words">{userData.scope_of_project || 'Not specified'}</div>
                    </div>
                  </div>
                </motion.div>

                {/* Right column - forms */}
                <div className="lg:col-span-2 space-y-6">
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="bg-white dark:bg-gray-900 rounded-xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Personal information</h3>
                      <div className="text-sm text-gray-400 dark:text-gray-500">Last updated {/* you can add a timestamp here */}</div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="first_name" className="text-xs font-medium text-gray-500 dark:text-gray-400">First name</label>
                            <input id="first_name" value={editData?.first_name || ''} onChange={e => setEditData(prev => prev ? { ...prev, first_name: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                          </div>
                          <div>
                            <label htmlFor="last_name" className="text-xs font-medium text-gray-500 dark:text-gray-400">Last name</label>
                            <input id="last_name" value={editData?.last_name || ''} onChange={e => setEditData(prev => prev ? { ...prev, last_name: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="organization" className="text-xs font-medium text-gray-500 dark:text-gray-400">Organization</label>
                          <input id="organization" value={editData?.organization || ''} onChange={e => setEditData(prev => prev ? { ...prev, organization: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="role" className="text-xs font-medium text-gray-500 dark:text-gray-400">Role</label>
                            <input id="role" value={editData?.role || ''} onChange={e => setEditData(prev => prev ? { ...prev, role: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                          </div>
                          <div>
                            <label htmlFor="location" className="text-xs font-medium text-gray-500 dark:text-gray-400">Location</label>
                            <input id="location" value={editData?.location || ''} onChange={e => setEditData(prev => prev ? { ...prev, location: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="scope_of_project" className="text-xs font-medium text-gray-500 dark:text-gray-400">Project scope</label>
                          <textarea id="scope_of_project" value={editData?.scope_of_project || ''} onChange={e => setEditData(prev => prev ? { ...prev, scope_of_project: e.target.value } : prev)} className="mt-2 block w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" rows={4} />
                        </div>

                        <div className="flex justify-end gap-3 mt-4">
                          <button onClick={resetEdit} className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition">Cancel</button>
                          <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-400 transition">{saving ? 'Saving...' : 'Save changes'}</button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs text-gray-400 dark:text-gray-500">Full name</div>
                            <div className="text-sm font-medium text-gray-800 dark:text-gray-100">{userData.first_name} {userData.last_name}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-400 dark:text-gray-500">Email</div>
                            <div className="text-sm font-medium text-gray-800 dark:text-gray-100 break-words">{userData.email}</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs text-gray-400 dark:text-gray-500">Organization</div>
                            <div className="text-sm font-medium text-gray-800 dark:text-gray-100">{userData.organization || 'Not specified'}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-400 dark:text-gray-500">Role</div>
                            <div className="text-sm font-medium text-gray-800 dark:text-gray-100">{userData.role || 'Not specified'}</div>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs text-gray-400 dark:text-gray-500">Project scope</div>
                          <div className="text-sm font-medium text-gray-800 dark:text-gray-100">{userData.scope_of_project || 'Not specified'}</div>
                        </div>

                      </div>
                    )}
                  </motion.div>

                </div>
              </div>
            </div>

          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
