"use client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { subsApi, plansApi, orgApi } from "@/lib/api"
import { DataTable } from "@/components/shared/data-table"
import { StatusBadge } from "@/components/shared/status-badge"
import { PageHeader } from "@/components/shared/page-header"
import { AppShell } from "@/components/layout/app-shell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDate, formatCurrency } from "@/lib/utils"
import { useEffect, useState } from "react"
import { Plus, Search } from "lucide-react"
import type { Organization, Subscription } from "@/lib/types"

export default function SubscriptionsPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [showOverride, setShowOverride] = useState(false)
  const emptyForm = { org_id: "", plan_id: "", status: "active", extend_days: "", reason: "" }
  const [overrideForm, setOverrideForm] = useState(emptyForm)
  const [orgQuery, setOrgQuery] = useState("")
  const [debouncedOrgQuery, setDebouncedOrgQuery] = useState("")

  const { data, isLoading } = useQuery({
    queryKey: ["subscriptions", page, search],
    queryFn: () => subsApi.list({ page: String(page), page_size: "15", search }),
  })
  const { data: plans } = useQuery({ queryKey: ["plans"], queryFn: plansApi.list })

  // Organization search drives the override picker. Searching the org list (not
  // a capped subscription dropdown) means every organization is reachable, no
  // matter how many exist.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedOrgQuery(orgQuery.trim()), 300)
    return () => clearTimeout(t)
  }, [orgQuery])

  const { data: orgs, isFetching: orgsLoading } = useQuery({
    queryKey: ["organizations-picker", debouncedOrgQuery],
    queryFn: () => orgApi.list({ search: debouncedOrgQuery, page_size: "20" }),
  })

  // The selected organization's subscription record (what the override acts on).
  const selectedOrg = overrideForm.org_id
    ? (orgs?.results || []).find((o: Organization) => o.id === overrideForm.org_id)
    : undefined
  const { data: selectedSub } = useQuery({
    queryKey: ["organization-subscription", overrideForm.org_id],
    queryFn: () => subsApi.forOrganization(overrideForm.org_id),
    enabled: Boolean(overrideForm.org_id),
  })

  const overrideMutation = useMutation({
    mutationFn: () => subsApi.override(selectedSub!.id, {
      plan_id: overrideForm.plan_id || undefined,
      status: overrideForm.status || undefined,
      extend_days: overrideForm.extend_days ? Number(overrideForm.extend_days) : undefined,
      reason: overrideForm.reason || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["subscriptions"] })
      qc.invalidateQueries({ queryKey: ["organization-subscription", overrideForm.org_id] })
      setShowOverride(false)
      setOverrideForm(emptyForm)
      setOrgQuery("")
    },
  })

  const totalPages = data ? Math.ceil(data.count / 15) : 0
  const canApply = Boolean(selectedSub) && (overrideForm.plan_id || overrideForm.extend_days) && !overrideMutation.isPending

  return (
    <AppShell>
      <PageHeader title="Subscriptions" description="Manage all subscription records"
        actions={
          <Button size="sm" variant="outline" onClick={() => setShowOverride(!showOverride)}>
            <Plus size={14} className="mr-1" /> Override
          </Button>
        }
      />

      {showOverride && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-base">Subscription Override</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2"><label className="block text-xs font-medium text-slate-600 mb-1">Organization</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input
                    className="w-full rounded border border-slate-300 pl-8 pr-3 py-1.5 text-sm"
                    placeholder="Search by name or email…"
                    value={orgQuery}
                    onChange={(e) => { setOrgQuery(e.target.value); setOverrideForm(f => ({ ...f, org_id: "" })) }}
                  />
                </div>
                <select className="mt-2 w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white" value={overrideForm.org_id} onChange={e => setOverrideForm(f => ({ ...f, org_id: e.target.value }))}>
                  <option value="">{orgsLoading ? "Searching…" : (orgs?.results?.length ? "Select an organization…" : "No organizations found")}</option>
                  {(orgs?.results || []).map((o: Organization) => (
                    <option key={o.id} value={o.id}>{o.full_name || o.email} ({o.email})</option>
                  ))}
                </select>
                {selectedOrg && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    {selectedSub
                      ? `Current: ${selectedSub.plan_name || "No plan"} (${selectedSub.status})${selectedSub.current_period_end ? ` · ends ${formatDate(selectedSub.current_period_end)}` : ""}`
                      : overrideForm.org_id ? "No subscription record for this organization." : ""}
                  </p>
                )}
              </div>
              <div><label className="block text-xs font-medium text-slate-600 mb-1">Plan</label>
                <select className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white" value={overrideForm.plan_id} onChange={e => setOverrideForm(f => ({ ...f, plan_id: e.target.value }))}>
                  <option value="">Keep current plan</option>
                  {(plans?.results || []).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}{p.is_public === false ? " (internal)" : ""}</option>
                  ))}
                </select></div>
              <div><label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm bg-white" value={overrideForm.status} onChange={e => setOverrideForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="">Keep current status</option>
                  <option value="active">Active</option><option value="trialing">Trialing</option><option value="free">Free</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option><option value="past_due">Past Due</option>
                </select></div>
              <div><label className="block text-xs font-medium text-slate-600 mb-1">Extend (days)</label>
                <input type="number" min="0" placeholder="0" className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm" value={overrideForm.extend_days} onChange={e => setOverrideForm(f => ({ ...f, extend_days: e.target.value }))} /></div>
              <div className="sm:col-span-3"><label className="block text-xs font-medium text-slate-600 mb-1">Reason</label>
                <input className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm" placeholder="Why is this override being applied?" value={overrideForm.reason} onChange={e => setOverrideForm(f => ({ ...f, reason: e.target.value }))} /></div>
            </div>
            {overrideMutation.isError && (
              <p className="mt-3 text-sm text-red-600">
                {(overrideMutation.error as any)?.response?.data?.detail || "Override failed. Please try again."}
              </p>
            )}
            <Button size="sm" className="mt-3" disabled={!canApply}
              onClick={() => overrideMutation.mutate()}>
              {overrideMutation.isPending ? "Applying…" : "Apply Override"}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3 mb-6">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-600">Total</p><p className="text-lg font-bold">{data?.count ?? "—"}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-600">Active</p><p className="text-lg font-bold text-emerald-600">{(data?.results || []).filter((s: Subscription) => s.status === "active").length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-600">Showing</p><p className="text-lg font-bold">{data?.results?.length ?? 0} of {data?.count ?? 0}</p></CardContent></Card>
      </div>

      <DataTable
        columns={[
          { key: "organization", header: "Organization", render: (s: any) => s.organization_email || s.organization_name || s.organization || "—" },
          { key: "plan", header: "Plan", render: (s: any) => s.plan_name || s.plan || "—" },
          { key: "status", header: "Status", render: (s: Subscription) => <StatusBadge status={s.status} /> },
          { key: "amount", header: "Amount", render: (s: Subscription) => formatCurrency(s.amount || s.price || 0) },
          { key: "start_date", header: "Start", render: (s: Subscription) => formatDate(s.start_date) },
          { key: "end_date", header: "End", render: (s: Subscription) => formatDate(s.end_date) },
        ]}
        data={data?.results || []} loading={isLoading}
        searchable onSearch={(q) => { setSearch(q); setPage(1) }}
        page={page} totalPages={totalPages} onPageChange={setPage} total={data?.count}
      />
    </AppShell>
  )
}
