"use client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { plansApi } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { AppShell } from "@/components/layout/app-shell"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils"
import { useState } from "react"
import { Plus, Edit, Check, X } from "lucide-react"
import type { Plan } from "@/lib/types"

const PLAN_MODULES: [string, string][] = [
  ["clients", "Client Management"],
  ["orders", "Sales and Orders"],
  ["accounting", "Accounting"],
  ["staff", "Staff Management"],
  ["reports", "Reports & Analytics"],
  ["expenses", "Expenses"],
  ["inventory", "Inventory Management"],
  ["production", "Production Management"],
  ["ecommerce", "Ecommerce Storefront"],
  ["subscriptions", "Subscription & Billing"],
  ["settings", "Settings"],
]

const emptyForm = {
  name: "",
  description: "",
  price: "",
  interval: "monthly",
  currency: "NGN",
  max_clients: "",
  max_orders: "",
  max_staff: "",
  max_inventory_items: "",
  has_reports: false,
  has_analytics: false,
  has_payroll: false,
  has_vendor_management: false,
  has_api_access: false,
  has_priority_support: false,
  is_active: true,
  is_free: false,
  is_public: true,
  sort_order: "0",
  trial_days: "0",
  is_recommended: false,
  feature_bullets: "",
  cta_label: "",
  price_label: "",
  modules: [] as string[],
}

type PlanForm = typeof emptyForm

const field = "w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
const label = "block text-xs font-medium text-slate-600 mb-1"

function FormField({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className={label}>{title}</label>
      {children}
    </div>
  )
}

function Toggle({ id, checked, onChange, title }: { id: string; checked: boolean; onChange: (v: boolean) => void; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <input type="checkbox" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id} className="text-sm">{title}</label>
    </div>
  )
}

export default function PlansPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [form, setForm] = useState<PlanForm>(emptyForm)

  const { data, isLoading } = useQuery({ queryKey: ["plans"], queryFn: plansApi.list })

  const buildPayload = () => ({
    name: form.name,
    description: form.description,
    price: Number(form.price) || 0,
    interval: form.interval,
    currency: form.currency,
    max_clients: Number(form.max_clients) || 0,
    max_orders: Number(form.max_orders) || 0,
    max_staff: Number(form.max_staff) || 0,
    max_inventory_items: Number(form.max_inventory_items) || 0,
    has_reports: form.has_reports,
    has_analytics: form.has_analytics,
    has_payroll: form.has_payroll,
    has_vendor_management: form.has_vendor_management,
    has_api_access: form.has_api_access,
    has_priority_support: form.has_priority_support,
    is_active: form.is_active,
    is_free: form.is_free,
    is_public: form.is_public,
    sort_order: Number(form.sort_order) || 0,
    trial_days: Number(form.trial_days) || 0,
    is_recommended: form.is_recommended,
    feature_bullets: form.feature_bullets.split("\n").map((s) => s.trim()).filter(Boolean),
    cta_label: form.cta_label.trim(),
    price_label: form.price_label.trim(),
    modules: form.modules,
  })

  const createMutation = useMutation({
    mutationFn: () => plansApi.create(buildPayload() as Partial<Plan>),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["plans"] }); resetForm() },
  })

  const updateMutation = useMutation({
    mutationFn: () => plansApi.update(editing!.id, buildPayload() as Partial<Plan>),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["plans"] }); resetForm() },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      plansApi.update(id, { is_active: active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plans"] }),
  })

  function resetForm() {
    setShowForm(false)
    setEditing(null)
    setForm(emptyForm)
  }

  function editPlan(p: Plan) {
    setEditing(p)
    setShowForm(true)
    setForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      interval: p.interval || "monthly",
      currency: p.currency || "NGN",
      max_clients: String(p.max_clients),
      max_orders: String(p.max_orders),
      max_staff: String(p.max_staff),
      max_inventory_items: String(p.max_inventory_items),
      has_reports: p.has_reports,
      has_analytics: p.has_analytics,
      has_payroll: p.has_payroll,
      has_vendor_management: p.has_vendor_management,
      has_api_access: p.has_api_access,
      has_priority_support: p.has_priority_support,
      is_active: p.is_active,
      is_free: p.is_free,
      is_public: p.is_public !== false,
      sort_order: String(p.sort_order),
      trial_days: String(p.trial_days),
      is_recommended: p.is_recommended,
      feature_bullets: (p.feature_bullets || []).join("\n"),
      cta_label: p.cta_label || "",
      price_label: p.price_label || "",
      modules: p.modules || [],
    })
  }

  const set = <K extends keyof PlanForm>(key: K, value: PlanForm[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  return (
    <AppShell>
      <PageHeader title="Subscription Plans" description="Build the plans and features shown on the pricing pages"
        actions={<Button size="sm" onClick={() => { if (showForm) { resetForm() } else { setEditing(null); setForm(emptyForm); setShowForm(true) } }}>
          <Plus size={14} className="mr-1" /> {showForm ? "Cancel" : "New Plan"}
        </Button>}
      />

      {showForm && (
        <Card className="mb-6 border-slate-200">
          <CardHeader><CardTitle className="text-base">{editing ? `Edit Plan - ${editing.name}` : "Create Plan"}</CardTitle></CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Basics</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField title="Name"><input className={field} value={form.name} onChange={(e) => set("name", e.target.value)} /></FormField>
                <FormField title="Price"><input type="number" className={field} value={form.price} onChange={(e) => set("price", e.target.value)} /></FormField>
                <FormField title="Interval">
                  <select className={field} value={form.interval} onChange={(e) => set("interval", e.target.value)}>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </FormField>
                <FormField title="Currency"><input className={field} value={form.currency} onChange={(e) => set("currency", e.target.value)} /></FormField>
                <FormField title="Description" className="sm:col-span-2 lg:col-span-4"><input className={field} value={form.description} onChange={(e) => set("description", e.target.value)} /></FormField>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Limits (-1 = unlimited)</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField title="Max Clients"><input type="number" className={field} value={form.max_clients} onChange={(e) => set("max_clients", e.target.value)} /></FormField>
                <FormField title="Max Orders / month"><input type="number" className={field} value={form.max_orders} onChange={(e) => set("max_orders", e.target.value)} /></FormField>
                <FormField title="Max Staff Logins"><input type="number" className={field} value={form.max_staff} onChange={(e) => set("max_staff", e.target.value)} /></FormField>
                <FormField title="Max Inventory Items"><input type="number" className={field} value={form.max_inventory_items} onChange={(e) => set("max_inventory_items", e.target.value)} /></FormField>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Feature Flags</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Toggle id="plan-reports" title="Reports & dashboards" checked={form.has_reports} onChange={(v) => set("has_reports", v)} />
                <Toggle id="plan-analytics" title="Advanced analytics" checked={form.has_analytics} onChange={(v) => set("has_analytics", v)} />
                <Toggle id="plan-payroll" title="Payroll management" checked={form.has_payroll} onChange={(v) => set("has_payroll", v)} />
                <Toggle id="plan-vendor" title="Vendor management" checked={form.has_vendor_management} onChange={(v) => set("has_vendor_management", v)} />
                <Toggle id="plan-api" title="API access" checked={form.has_api_access} onChange={(v) => set("has_api_access", v)} />
                <Toggle id="plan-priority" title="Priority support" checked={form.has_priority_support} onChange={(v) => set("has_priority_support", v)} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Pricing Page Presentation</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField title="Price Label (e.g. Custom)"><input className={field} placeholder="Leave blank to show the price" value={form.price_label} onChange={(e) => set("price_label", e.target.value)} /></FormField>
                <FormField title="CTA Label"><input className={field} placeholder="e.g. Start Free Trial" value={form.cta_label} onChange={(e) => set("cta_label", e.target.value)} /></FormField>
                <FormField title="Sort Order"><input type="number" className={field} value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} /></FormField>
                <FormField title="Trial Days"><input type="number" className={field} value={form.trial_days} onChange={(e) => set("trial_days", e.target.value)} /></FormField>
                <FormField title="Feature Bullets (one per line - overrides derived features)" className="sm:col-span-2 lg:col-span-4">
                  <textarea className={`${field} h-24`} value={form.feature_bullets} onChange={(e) => set("feature_bullets", e.target.value)} />
                </FormField>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-5">
                <Toggle id="plan-active" title="Active" checked={form.is_active} onChange={(v) => set("is_active", v)} />
                <Toggle id="plan-public" title="Public (list on pricing pages)" checked={form.is_public} onChange={(v) => set("is_public", v)} />
                <Toggle id="plan-free" title="Free plan" checked={form.is_free} onChange={(v) => set("is_free", v)} />
                <Toggle id="plan-recommended" title="Recommended (highlighted card)" checked={form.is_recommended} onChange={(v) => set("is_recommended", v)} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Included Modules (none checked = all modules)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {PLAN_MODULES.map(([key, title]) => (
                  <Toggle
                    key={key}
                    id={`plan-module-${key}`}
                    title={title}
                    checked={form.modules.includes(key)}
                    onChange={(v) =>
                      set("modules", v ? [...form.modules, key] : form.modules.filter((m) => m !== key))
                    }
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Subscription and Settings stay reachable so subscribers can always upgrade or manage their account.
              </p>
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={() => (editing ? updateMutation.mutate() : createMutation.mutate())}>
                {editing ? "Update Plan" : "Create Plan"}
              </Button>
              <Button variant="outline" size="sm" onClick={resetForm}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <DataTable
        columns={[
          { key: "name", header: "Name" },
          { key: "price", header: "Price", render: (p: Plan) => p.price_label || formatCurrency(p.price) },
          { key: "interval", header: "Interval", render: (p: Plan) => p.interval },
          { key: "max_staff", header: "Max Staff", render: (p: Plan) => p.max_staff === -1 ? "Unlimited" : p.max_staff },
          { key: "max_clients", header: "Max Clients", render: (p: Plan) => p.max_clients === -1 ? "Unlimited" : p.max_clients },
          { key: "is_recommended", header: "Highlighted", render: (p: Plan) => p.is_recommended ? <Check size={16} className="text-blue-600" /> : <span className="text-slate-400">-</span> },
          { key: "is_public", header: "Visibility", render: (p: Plan) => p.is_public === false
            ? <span className="text-xs font-medium text-amber-600">Internal</span>
            : <span className="text-xs font-medium text-slate-500">Public</span> },
          { key: "is_active", header: "Active", render: (p: Plan) => p.is_active ? <Check size={16} className="text-emerald-600" /> : <X size={16} className="text-slate-500" /> },
          { key: "active_subscriptions", header: "Subscribers" },
          { key: "actions", header: "Actions", render: (p: Plan) => (
            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => editPlan(p)}><Edit size={14} /></Button>
              <Button variant="ghost" size="sm" onClick={() => toggleMutation.mutate({ id: p.id, active: !p.is_active })}>
                {p.is_active ? <X size={14} className="text-red-500" /> : <Check size={14} className="text-emerald-500" />}
              </Button>
            </div>
          )},
        ]}
        data={data?.results || []} loading={isLoading}
      />
    </AppShell>
  )
}
