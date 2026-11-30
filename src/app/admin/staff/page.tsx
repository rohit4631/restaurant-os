"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    phone: "",
    role: "CASHIER",
    password: "Password@123",
  });

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/staff");
      if (res.ok) {
        const json = await res.json();
        setStaff(json.staff || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/admin/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: !currentStatus }),
      });
      if (res.ok) fetchStaff();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStaff),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to provision employee.");
        return;
      }

      setIsModalOpen(false);
      setSuccessMsg(`Employee "${newStaff.name}" provisioned successfully.`);
      setNewStaff({
        name: "",
        email: "",
        phone: "",
        role: "CASHIER",
        password: "Password@123",
      });
      fetchStaff();
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || "Network error while provisioning employee.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Staff & Employee RBAC Management
          </h1>
          <p className="text-xs text-muted">
            Configure restaurant staff roles: Managers, Cashiers, Kitchen Chefs, and Waiters with strict permission boundaries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchStaff}
            className="p-2 rounded-xl bg-white border border-borderline hover:bg-surface text-charcoal"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setFormError("");
              setIsModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-white rounded-2xl border border-borderline shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase font-bold text-[10px] tracking-wider border-b border-borderline">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Role & Portal Access</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-surface/50 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-sm text-charcoal">{member.user?.name}</div>
                    <div className="text-[11px] text-muted">{member.user?.email}</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-charcoal border border-borderline uppercase">
                      {member.role?.replace("_", " ")}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-muted">
                    {member.user?.phone || "No phone registered"}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        member.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          member.isActive ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      ></span>
                      {member.isActive ? "Active" : "Suspended"}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleToggleStatus(member.id, member.isActive)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        member.isActive
                          ? "bg-red-50 hover:bg-red-100 text-red-700"
                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {member.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add Employee */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <h3 className="font-bold text-charcoal text-base mb-3">Add Restaurant Staff Member</h3>
            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="rahul@restaurant.com"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Role</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white"
                  >
                    <option value="MANAGER">Restaurant Manager</option>
                    <option value="CASHIER">POS Cashier</option>
                    <option value="KITCHEN_STAFF">Kitchen Chef</option>
                    <option value="WAITER">Floor Waiter</option>
                    <option value="DELIVERY_STAFF">Delivery Rider</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Temporary Password</label>
                <input
                  type="text"
                  required
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submitting ? "Provisioning..." : "Provision Employee"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
