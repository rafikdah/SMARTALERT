"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import { fetchDepartements, fetchShifts } from "@/lib/api";
import { Loader2, LogOut } from "lucide-react";

interface User {
  id: number;
  nom: string;
  prenom: string;
  role: string;
  departement?: { id: number; nom: string };
  shift?: { id: number; nom: string };
  email?: string;
  matricule?: string;
}

interface Departement { id: number; nom: string; }
interface Shift { id: number; nom: string; }

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [departments, setDepartments] = useState<Departement[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [department, setDepartment] = useState("All");
  const [shift, setShift] = useState("All");
  const [role, setRole] = useState("All");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserMatricule, setNewUserMatricule] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserDepartmentId, setNewUserDepartmentId] = useState<number | null>(null);
  const [newUserShiftId, setNewUserShiftId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [myRole, setMyRole] = useState<string | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editDepartmentId, setEditDepartmentId] = useState<number | null>(null);
  const [editShiftId, setEditShiftId] = useState<number | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const roleFilter = myRole === "PLANT_MANAGER"
    ? ["PRODUCTION_MANAGER", "MAINTENANCE_MANAGER", "QUALITY_MANAGER"]
    : myRole === "MAINTENANCE_MANAGER"
    ? ["MAINTENANCE_TECH"]
    : myRole === "QUALITY_MANAGER"
    ? ["QUALITY_TECH"]
    : myRole === "PRODUCTION_MANAGER"
    ? ["TEAM_LEADER"]
    : myRole === "TEAM_LEADER"
    ? ["OPERATOR"]
    : [];
  const [selectedCreateRole, setSelectedCreateRole] = useState("");

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d: { role?: string | null }) => {
        const role = d.role ?? null;
        setMyRole(role);
        const filter = role === "PLANT_MANAGER"
          ? ["PRODUCTION_MANAGER", "MAINTENANCE_MANAGER", "QUALITY_MANAGER"]
          : role === "MAINTENANCE_MANAGER" ? ["MAINTENANCE_TECH"]
          : role === "QUALITY_MANAGER" ? ["QUALITY_TECH"]
          : role === "PRODUCTION_MANAGER" ? ["TEAM_LEADER"]
          : role === "TEAM_LEADER" ? ["OPERATOR"]
          : [];
        setSelectedCreateRole(filter[0] ?? "");
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    Promise.all([
      fetchDepartements(),
      fetchShifts(),
    ]).then(([depts, shfts]) => {
      setDepartments(depts.slice(1).map((nom, i) => ({ id: i + 1, nom })));
      setShifts(shfts.slice(1).map((nom, i) => ({ id: i + 1, nom })));
    });
  }, []);

  // Load users once the role is resolved (myRole starts null, is set once)
  useEffect(() => {
    if (myRole === null) return;
    loadUsers(myRole);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myRole]);

  async function loadUsers(currentRole: string | null = myRole) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch('/api/proxy/users');
      if (!res.ok) throw new Error("Failed to load users");
      let data: User[] = await res.json();
      // Filter by manager logic
      if (currentRole === "PLANT_MANAGER") {
        data = data.filter((u) => ["PRODUCTION_MANAGER", "MAINTENANCE_MANAGER", "QUALITY_MANAGER"].includes(u.role));
      } else if (currentRole === "MAINTENANCE_MANAGER") {
        data = data.filter((u) => u.role === "MAINTENANCE_TECH");
      } else if (currentRole === "QUALITY_MANAGER") {
        data = data.filter((u) => u.role === "QUALITY_TECH");
      } else if (currentRole === "PRODUCTION_MANAGER") {
        data = data.filter((u) => u.role === "TEAM_LEADER");
      } else if (currentRole === "TEAM_LEADER") {
        data = data.filter((u) => u.role === "OPERATOR");
      } else {
        data = [];
      }
      setUsers(data);
    } catch (err: any) {
      setError(err.message ?? "Error");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserMatricule || !newUserPassword || newUserDepartmentId == null || newUserShiftId == null) return;
    setSubmitting(true);
    const nameParts = newUserName.trim().split(" ");
    const prenom = nameParts.length > 1 ? nameParts.shift() || newUserName : newUserName;
    const nom = nameParts.length ? nameParts.join(" ") : newUserName;
    try {
      const res = await fetch('/api/proxy/users', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom,
          prenom,
          email: newUserEmail,
          matricule: newUserMatricule,
          password: newUserPassword,
          role: selectedCreateRole,
          departementId: newUserDepartmentId,
          shiftId: newUserShiftId,
        }),
      });
      if (!res.ok) throw new Error("Failed to create user");
      setShowCreateModal(false);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserMatricule("");
      setNewUserPassword("");
      setNewUserDepartmentId(null);
      setNewUserShiftId(null);
      loadUsers(myRole);
    } catch (err) {
      alert("Error creating user");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditUser(u: User) {
    setEditUser(u);
    setEditDepartmentId(u.departement?.id ?? null);
    setEditShiftId(u.shift?.id ?? null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editUser || editDepartmentId == null || editShiftId == null) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/proxy/users/${editUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departementId: editDepartmentId,
          shiftId: editShiftId,
        }),
      });
      if (!res.ok) throw new Error("Failed to update user");
      setEditUser(null);
      setEditDepartmentId(null);
      setEditShiftId(null);
      loadUsers(myRole);
    } catch (err) {
      alert("Error updating user");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar activePage="Users" />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Manage Users</h1>
            <p className="text-xs text-gray-500">Manage users under your command</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
            >
              Add User
            </button>
            <button
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                router.replace("/login");
              }}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
          ) : error ? (
            <div className="text-red-500 text-sm">{error}</div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Users List</h2>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700"
                  >Add User</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-left">Role</th>
                        <th className="px-4 py-3 text-left">Department</th>
                        <th className="px-4 py-3 text-left">Shift</th>
                        <th className="px-4 py-3 text-left">Email</th>
                        <th className="px-4 py-3 text-left">Matricule</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3 font-medium text-gray-900">{u.prenom} {u.nom}</td>
                          <td className="px-4 py-3 text-gray-500">{u.role}</td>
                          <td className="px-4 py-3 text-gray-500">{u.departement?.nom ?? "-"}</td>
                          <td className="px-4 py-3 text-gray-500">{u.shift?.nom ?? "-"}</td>
                          <td className="px-4 py-3 text-gray-500">{u.email ?? "-"}</td>
                          <td className="px-4 py-3 text-gray-500">{u.matricule ?? "-"}</td>
                          <td className="px-4 py-3">
                            <button
                              className="text-xs text-blue-600 hover:underline"
                              onClick={() => handleEditUser(u)}
                            >Edit</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {/* Edit User Modal */}
          {editUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
                <h3 className="text-lg font-semibold mb-4">Edit User</h3>
                <form onSubmit={handleSaveEdit} className="space-y-4">
                  <div>
                    <label className="block text-xs mb-1">Department</label>
                    <select
                      className="w-full border px-3 py-2 rounded"
                      value={editDepartmentId ?? ""}
                      onChange={e => setEditDepartmentId(Number(e.target.value))}
                      required
                    >
                      <option value="" disabled>Select department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.nom}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Shift</label>
                    <select
                      className="w-full border px-3 py-2 rounded"
                      value={editShiftId ?? ""}
                      onChange={e => setEditShiftId(Number(e.target.value))}
                      required
                    >
                      <option value="" disabled>Select shift</option>
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>{s.nom}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                      disabled={savingEdit}
                    >
                      {savingEdit ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded border"
                      onClick={() => setEditUser(null)}
                      disabled={savingEdit}
                    >Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Create User Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-md">
                <h3 className="text-lg font-semibold mb-4">Add User</h3>
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <label className="block text-xs mb-1">Full Name</label>
                    <input
                      type="text"
                      className="w-full border px-3 py-2 rounded"
                      value={newUserName}
                      onChange={e => setNewUserName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Email</label>
                    <input
                      type="email"
                      className="w-full border px-3 py-2 rounded"
                      value={newUserEmail}
                      onChange={e => setNewUserEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Matricule</label>
                    <input
                      type="text"
                      className="w-full border px-3 py-2 rounded"
                      value={newUserMatricule}
                      onChange={e => setNewUserMatricule(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Password</label>
                    <input
                      type="password"
                      className="w-full border px-3 py-2 rounded"
                      value={newUserPassword}
                      onChange={e => setNewUserPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Role</label>
                    <select
                      className="w-full border px-3 py-2 rounded"
                      value={selectedCreateRole}
                      onChange={e => setSelectedCreateRole(e.target.value)}
                    >
                      {roleFilter.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Department</label>
                    <select
                      className="w-full border px-3 py-2 rounded"
                      value={newUserDepartmentId ?? ""}
                      onChange={e => setNewUserDepartmentId(Number(e.target.value))}
                      required
                    >
                      <option value="" disabled>Select department</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.nom}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs mb-1">Shift</label>
                    <select
                      className="w-full border px-3 py-2 rounded"
                      value={newUserShiftId ?? ""}
                      onChange={e => setNewUserShiftId(Number(e.target.value))}
                      required
                    >
                      <option value="" disabled>Select shift</option>
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>{s.nom}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                      disabled={submitting}
                    >
                      {submitting ? "Adding..." : "Add User"}
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 rounded border"
                      onClick={() => setShowCreateModal(false)}
                      disabled={submitting}
                    >Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
