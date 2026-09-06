'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { adminApi } from '@/lib/api'
import { useWarmUp } from '@/lib/hooks'
import {
  BarChart3,
  Users,
  TrendingUp,
  Trophy,
  Loader2,
  Building2,
  AlertCircle,
  DollarSign,
  Wallet,
} from 'lucide-react'

interface EventBreakdown {
  id: string
  name: string
  status: string
  totalVotes: number
  totalRevenue: number
  totalPlatformFees: number
  transactionCount: number
  organizer: string
}

interface Dashboard {
  totalOrganizations: number
  totalVoters: number
  totalEvents: number
  totalNominees: number
  totalVotes: number
  totalRevenue: number
  totalPlatformFees: number
  pendingTickets: number
  pendingWithdrawals?: number
  pendingWithdrawalAmount?: number
  eventBreakdown?: EventBreakdown[]
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Warm up the backend so the dashboard request finds a warm server.
  useWarmUp()

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await adminApi.getDashboard()
        setDashboard(response.data.dashboard)
      } catch {
        setError('Failed to load dashboard.')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-destructive">{error}</p>
      </div>
    )
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: `GHS ${(dashboard?.totalRevenue ?? 0).toFixed(2)}`,
      icon: DollarSign,
      sub: 'All transactions',
    },
    {
      label: 'Platform Fees',
      value: `GHS ${(dashboard?.totalPlatformFees ?? 0).toFixed(2)}`,
      icon: TrendingUp,
      sub: 'Net earnings',
    },
    {
      label: 'Organizations',
      value: dashboard?.totalOrganizations ?? 0,
      icon: Building2,
      sub: 'Registered organizers',
    },
    {
      label: 'Total Votes',
      value: (dashboard?.totalVotes ?? 0).toLocaleString(),
      icon: BarChart3,
      sub: 'All time',
    },
    {
      label: 'Total Events',
      value: dashboard?.totalEvents ?? 0,
      icon: Trophy,
      sub: 'Created on platform',
    },
    {
      label: 'Total Nominees',
      value: dashboard?.totalNominees ?? 0,
      icon: Users,
      sub: 'Across all events',
    },
    {
      label: 'Voters',
      value: dashboard?.totalVoters ?? 0,
      icon: Users,
      sub: 'Registered accounts',
    },
    {
      label: 'Open Tickets',
      value: dashboard?.pendingTickets ?? 0,
      icon: AlertCircle,
      sub: 'Awaiting response',
    },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">Platform overview and key metrics</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-2xl font-bold text-foreground mt-1">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{kpi.sub}</p>
                </div>
                <kpi.icon className="w-8 h-8 text-primary/20 flex-shrink-0" />
              </div>
            </CardContent>
          </Card>
          
        ))}
      </div>

      {/* Event Breakdown */}
      {dashboard?.eventBreakdown && dashboard.eventBreakdown.length > 0 && (
        <div className="mb-10">
          <h2 className="text-xl font-bold text-foreground mb-4">Per-Event Breakdown</h2>
          <Card className="border-border/60">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60">
                      <th className="text-left p-4 font-medium text-muted-foreground">Event</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Organizer</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                      <th className="text-right p-4 font-medium text-muted-foreground">Votes</th>
                      <th className="text-right p-4 font-medium text-muted-foreground">Revenue</th>
                      <th className="text-right p-4 font-medium text-muted-foreground">Platform Fees</th>
                      <th className="text-right p-4 font-medium text-muted-foreground">Transactions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.eventBreakdown.map((event) => (
                      <tr key={event.id} className="border-b border-border/30 last:border-0 hover:bg-muted/30">
                        <td className="p-4 font-medium text-foreground">{event.name}</td>
                        <td className="p-4 text-muted-foreground">{event.organizer}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            event.status === 'published' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : event.status === 'closed' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
                          }`}>
                            {event.status}
                          </span>
                        </td>
                        <td className="p-4 text-right font-bold text-foreground">{event.totalVotes.toLocaleString()}</td>
                        <td className="p-4 text-right font-medium text-foreground">GHS {event.totalRevenue.toFixed(2)}</td>
                        <td className="p-4 text-right text-muted-foreground">GHS {event.totalPlatformFees.toFixed(2)}</td>
                        <td className="p-4 text-right text-muted-foreground">{event.transactionCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick links */}
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="hover:shadow-sm transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Organizations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Manage organizer accounts, subscriptions and event access.
            </p>
            
            <a
              href="/admin/organizations"
              className="text-sm text-primary hover:underline font-medium"
            >
              View all organizations
            </a>

          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              View all transactions, platform fees and payment records.
            </p>
            
              <a href="/admin/payments"
              className="text-sm text-primary hover:underline font-medium"
            >
              View all payments
            </a>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Withdrawals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              {dashboard?.pendingWithdrawals
                ? `${dashboard.pendingWithdrawals} payout request${dashboard.pendingWithdrawals > 1 ? 's' : ''} worth GHS ${(dashboard?.pendingWithdrawalAmount ?? 0).toFixed(2)} waiting.`
                : 'No pending payouts. All withdrawal requests processed.'}
            </p>

            <a
              href="/admin/withdrawals"
              className="text-sm text-primary hover:underline font-medium"
            >
              Process withdrawals
            </a>
          </CardContent>
        </Card>

        <Card className="hover:shadow-sm transition">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Support Tickets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              {dashboard?.pendingTickets
                ? `${dashboard.pendingTickets} ticket${dashboard.pendingTickets > 1 ? 's' : ''} waiting for response.`
                : 'No open tickets. All issues resolved.'}
            </p>

            <a
              href="/admin/support"
              className="text-sm text-primary hover:underline font-medium"
          >
              View support tickets
          </a>  
          </CardContent>
        </Card>
        </div>
      </div>
  )
}