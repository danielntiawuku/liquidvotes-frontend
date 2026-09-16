'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import { useWarmUp } from '@/lib/hooks'
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Clock,
  Zap,
  ToggleLeft,
  ToggleRight,
  Calendar,
  AlertCircle,
} from 'lucide-react'

interface BulkTier {
  id: string
  amount: string
  votes: number
  label: string | null
  startsAt: string | null
  endsAt: string | null
  isActive: boolean
  createdAt: string
}

export default function BulkTiersPage({
  params,
}: {
  params: Promise<{ eventId: string }>
}) {
  const { eventId } = use(params)

  const [tiers, setTiers] = useState<BulkTier[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [amount, setAmount] = useState('')
  const [votes, setVotes] = useState('')
  const [label, setLabel] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Delete confirmation
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useWarmUp()

  const fetchTiers = async () => {
    try {
      const response = await api.get(`/events/${eventId}/bulk-tiers`)
      setTiers(response.data.tiers)
    } catch {
      setError('Failed to load bulk tiers.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTiers()
  }, [eventId])

  const handleCreate = async () => {
    setFormError('')
    const tierAmount = parseFloat(amount)
    const tierVotes = parseInt(votes, 10)

    if (!tierAmount || tierAmount <= 0) {
      setFormError('Amount must be a positive number.')
      return
    }
    if (!tierVotes || tierVotes <= 0) {
      setFormError('Votes must be a positive whole number.')
      return
    }

    setSaving(true)
    try {
      await api.post(`/events/${eventId}/bulk-tiers`, {
        amount: tierAmount,
        votes: tierVotes,
        label: label.trim() || `${tierAmount} GHS = ${tierVotes} votes`,
        startsAt: startDate || undefined,
        endsAt: endDate || undefined,
      })
      // Reset form
      setAmount('')
      setVotes('')
      setLabel('')
      setStartDate('')
      setEndDate('')
      setShowForm(false)
      await fetchTiers()
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to create tier.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (tier: BulkTier) => {
    try {
      await api.put(`/events/${eventId}/bulk-tiers/${tier.id}`, {
        isActive: !tier.isActive,
      })
      await fetchTiers()
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update tier.')
    }
  }

  const handleDelete = async (tierId: string) => {
    try {
      await api.delete(`/events/${eventId}/bulk-tiers/${tierId}`)
      setDeletingId(null)
      await fetchTiers()
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete tier.')
    }
  }

  const now = new Date()

  const getTierStatus = (tier: BulkTier) => {
    if (!tier.isActive) return { label: 'Disabled', color: 'secondary' as const }
    if (tier.startsAt && new Date(tier.startsAt) > now) return { label: 'Scheduled', color: 'secondary' as const }
    if (tier.endsAt && new Date(tier.endsAt) <= now) return { label: 'Expired', color: 'destructive' as const }
    return { label: 'Active', color: 'default' as const }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link
          href={`/organizer/events/${eventId}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Event
        </Link>
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Bulk Voting Tiers</h1>
            <p className="text-muted-foreground mt-1">
              Set special pricing that overrides the normal per-vote price for a limited time
            </p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="gap-2 shadow-md"
            style={{ backgroundImage: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}
          >
            <Plus className="w-4 h-4" />
            New Tier
          </Button>
        </div>
      </div>

      {/* Info card */}
      <Card className="mb-6 border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800 dark:text-blue-300">
              <p className="font-medium mb-1">How bulk voting works</p>
              <p className="leading-relaxed">
                Bulk tiers let you offer special pricing to voters — for example, &ldquo;10 GHS gets you 12 votes&rdquo;
                instead of the normal per-vote price. When a tier is active, voters will see the bulk pricing
                option on the nominee page and can choose to pay the tier amount instead of the normal price.
                You can schedule tiers with start/end dates or toggle them on/off manually.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create form */}
      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Create Bulk Tier</CardTitle>
            <CardDescription>
              Define a price point and how many votes it grants
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Price (GHS)
                </label>
                <Input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Votes Granted
                </label>
                <Input
                  type="number"
                  min="1"
                  value={votes}
                  onChange={(e) => setVotes(e.target.value)}
                  placeholder="e.g. 12"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Label <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. 10 GHS = 12 votes (auto-generated if empty)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Start Date <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <Input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">Leave empty to activate immediately</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  End Date <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <Input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">Leave empty for no expiry</p>
              </div>
            </div>

            {formError && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3 text-sm text-destructive">
                {formError}
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={handleCreate}
                disabled={saving}
                className="gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Tier
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowForm(false)
                  setFormError('')
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error */}
      {error && (
        <div className="text-center py-12">
          <p className="text-destructive">{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!error && tiers.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-7 h-7 text-primary" />
          </div>
          <p className="text-foreground font-medium mb-1">No bulk tiers yet</p>
          <p className="text-sm text-muted-foreground mb-6">
            Create special pricing tiers to offer voters bonus votes for a set price
          </p>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Create First Tier
          </Button>
        </div>
      )}

      {/* Tiers list */}
      {tiers.length > 0 && (
        <div className="space-y-3">
          {tiers.map((tier) => {
            const status = getTierStatus(tier)
            return (
              <Card key={tier.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary/15 to-primary/15 flex items-center justify-center flex-shrink-0">
                        <Zap className="w-5 h-5 text-secondary" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground text-lg">
                          {tier.label || `${Number(tier.amount)} GHS = ${tier.votes} votes`}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span className="font-medium text-secondary">
                            {Number(tier.amount).toFixed(2)} GHS
                          </span>
                          <span>→</span>
                          <span className="font-medium text-foreground">
                            {tier.votes} votes
                          </span>
                          <span>·</span>
                          <span>
                            {((Number(tier.amount) / tier.votes) * 100).toFixed(1)} GHp/vote
                          </span>
                        </div>
                        {(tier.startsAt || tier.endsAt) && (
                          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {tier.startsAt && (
                              <span>From {new Date(tier.startsAt).toLocaleDateString()}</span>
                            )}
                            {tier.startsAt && tier.endsAt && <span>—</span>}
                            {tier.endsAt && (
                              <span>Until {new Date(tier.endsAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge variant={status.color}>{status.label}</Badge>
                      <button
                        onClick={() => handleToggle(tier)}
                        className="p-1.5 rounded-lg hover:bg-muted/50 transition"
                        title={tier.isActive ? 'Disable tier' : 'Enable tier'}
                      >
                        {tier.isActive ? (
                          <ToggleRight className="w-6 h-6 text-green-500" />
                        ) : (
                          <ToggleLeft className="w-6 h-6 text-muted-foreground" />
                        )}
                      </button>
                      {deletingId === tier.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(tier.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeletingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeletingId(tier.id)}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition"
                          title="Delete tier"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
