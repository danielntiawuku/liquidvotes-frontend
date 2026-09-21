'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { adminApi } from '@/lib/api'
import { useWarmUp } from '@/lib/hooks'
import {
  Loader2,
  ArrowLeft,
  Printer,
  FileText,
  Users,
  Zap,
  Receipt,
  Landmark,
  Mail,
} from 'lucide-react'

interface InvoiceTransaction {
  date: string
  reference: string
  voter: string
  nominee: string
  nomineeCode: string | null
  category: string | null
  type: 'normal' | 'bulk'
  tierLabel: string | null
  votes: number
  amount: number
  platformFee: number
  organizerAmount: number
  currency: string
}

interface InvoiceData {
  invoiceNumber: string
  generatedAt: string
  event: {
    id: string
    name: string
    status: string
    startDate: string
    endDate: string
    votePrice: number
    currency: string
    totalVotes: number
  }
  organizer: {
    name: string
    organizationName: string | null
    email: string
    platformFeePercent: number
    payoutAccount:
      | { method: 'bank'; bankName: string | null; accountName: string | null; accountNumber: string | null }
      | { method: 'mobile_money'; provider: string | null; number: string | null }
      | null
  }
  totals: {
    transactions: number
    votes: number
    grossAmount: number
    platformFees: number
    organizerAmount: number
    effectiveFeePercent: number
  }
  normal: { transactions: number; votes: number; grossAmount: number; platformFees: number; organizerAmount: number }
  bulk: {
    transactions: number
    votes: number
    grossAmount: number
    platformFees: number
    organizerAmount: number
    tiersUsed: { label: string; transactions: number; votes: number; grossAmount: number; organizerAmount: number }[]
  }
  transactions: InvoiceTransaction[]
}

const money = (n: number, currency = 'GHS') =>
  `${currency} ${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

export default function EventInvoicePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [invoice, setInvoice] = useState<InvoiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useWarmUp()

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const response = await adminApi.getEventInvoice(eventId as string)
        setInvoice(response.data.invoice)
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            'Could not load the invoice. The event may not exist or you may not have access.'
        )
      } finally {
        setLoading(false)
      }
    }
    if (eventId) fetchInvoice()
  }, [eventId])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-3 text-sm text-destructive">
          {error || 'Invoice not found.'}
        </div>
      </div>
    )
  }

  const { event, organizer, totals, normal, bulk, transactions } = invoice
  const currency = event.currency || 'GHS'

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 print:px-0">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
        <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Button>
        <Button size="sm" onClick={() => window.print()} className="gap-1.5">
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </Button>
      </div>

      {/* Invoice header */}
      <div className="rounded-2xl border bg-card p-6 mb-6 print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="w-4 h-4" />
              Settlement Invoice
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">{event.name}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {dateFmt(event.startDate)} — {dateFmt(event.endDate)} ·{' '}
              <Badge variant="secondary" className="text-[10px] uppercase">{event.status}</Badge>
            </p>
          </div>
          <div className="text-right text-sm">
            <div className="font-mono font-semibold">{invoice.invoiceNumber}</div>
            <div className="text-muted-foreground">Generated {dateFmt(invoice.generatedAt)}</div>
            <div className="text-muted-foreground mt-1">
              Vote price: <strong>{money(event.votePrice, currency)}</strong> / vote
            </div>
          </div>
        </div>

        {/* Organizer block */}
        <div className="grid sm:grid-cols-2 gap-4 mt-6 pt-5 border-t text-sm">
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide font-semibold mb-1">Organizer</div>
            <div className="font-semibold">{organizer.organizationName || organizer.name}</div>
            {organizer.organizationName && <div className="text-muted-foreground">{organizer.name}</div>}
            <div className="text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <Mail className="w-3.5 h-3.5" /> {organizer.email}
            </div>
            <div className="text-muted-foreground mt-1">
              Platform fee: <strong>{organizer.platformFeePercent}%</strong>
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs uppercase tracking-wide font-semibold mb-1 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5" /> Payout account
            </div>
            {organizer.payoutAccount ? (
              organizer.payoutAccount.method === 'bank' ? (
                <div>
                  <div className="font-semibold">{organizer.payoutAccount.bankName}</div>
                  <div className="text-muted-foreground">
                    {organizer.payoutAccount.accountName} · {organizer.payoutAccount.accountNumber}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="font-semibold">{organizer.payoutAccount.provider} Mobile Money</div>
                  <div className="text-muted-foreground">{organizer.payoutAccount.number}</div>
                </div>
              )
            ) : (
              <div className="text-muted-foreground italic">No payout account set up yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Card className="print:border">
          <CardHeader className="pb-1"><CardTitle className="text-xs font-semibold text-muted-foreground">Gross Revenue</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{money(totals.grossAmount, currency)}</div>
            <div className="text-xs text-muted-foreground">{totals.transactions} transactions</div>
          </CardContent>
        </Card>
        <Card className="print:border">
          <CardHeader className="pb-1"><CardTitle className="text-xs font-semibold text-muted-foreground">Platform Fees ({totals.effectiveFeePercent}%)</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-amber-600">{money(totals.platformFees, currency)}</div>
            <div className="text-xs text-muted-foreground">deducted</div>
          </CardContent>
        </Card>
        <Card className="print:border">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" /> Organizer Receives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-emerald-600">{money(totals.organizerAmount, currency)}</div>
            <div className="text-xs text-muted-foreground">net payout</div>
          </CardContent>
        </Card>
        <Card className="print:border">
          <CardHeader className="pb-1"><CardTitle className="text-xs font-semibold text-muted-foreground">Total Votes</CardTitle></CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{totals.votes.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground">{normal.votes.toLocaleString()} normal · {bulk.votes.toLocaleString()} bulk</div>
          </CardContent>
        </Card>
      </div>

      {/* Normal vs Bulk breakdown */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <Card className="print:border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Normal Votes
              <Badge variant="secondary" className="ml-auto">{normal.transactions} transactions</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Votes</span><strong>{normal.votes.toLocaleString()}</strong></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Gross</span><span>{money(normal.grossAmount, currency)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Fees</span><span>-{money(normal.platformFees, currency)}</span></div>
            <div className="flex justify-between border-t pt-1.5 mt-1.5">
              <span className="font-semibold">Organizer gets</span>
              <strong className="text-emerald-600">{money(normal.organizerAmount, currency)}</strong>
            </div>
          </CardContent>
        </Card>
        <Card className="print:border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-500" /> Bulk Tier Votes
              <Badge variant="secondary" className="ml-auto">{bulk.transactions} transactions</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Votes</span><strong>{bulk.votes.toLocaleString()}</strong></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Gross</span><span>{money(bulk.grossAmount, currency)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Fees</span><span>-{money(bulk.platformFees, currency)}</span></div>
            <div className="flex justify-between border-t pt-1.5 mt-1.5">
              <span className="font-semibold">Organizer gets</span>
              <strong className="text-emerald-600">{money(bulk.organizerAmount, currency)}</strong>
            </div>
            {bulk.tiersUsed.length > 0 && (
              <div className="text-xs text-muted-foreground pt-2 border-t mt-2 space-y-0.5">
                {bulk.tiersUsed.map((t) => (
                  <div key={t.label} className="flex justify-between gap-2">
                    <span className="truncate">{t.label}</span>
                    <span className="flex-shrink-0">{t.votes.toLocaleString()} votes · {t.transactions} tx</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Transactions table */}
      <div className="rounded-2xl border bg-card overflow-hidden print:border print:rounded-none">
        <div className="px-5 py-4 border-b flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold">All Transactions ({transactions.length})</h2>
          <span className="text-xs text-muted-foreground">Successful payments only</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted/50 text-left">
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">Reference</th>
                <th className="px-4 py-2.5 font-semibold">Voter</th>
                <th className="px-4 py-2.5 font-semibold">Nominee</th>
                <th className="px-4 py-2.5 font-semibold">Category</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold text-right">Votes</th>
                <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                <th className="px-4 py-2.5 font-semibold text-right">Fee</th>
                <th className="px-4 py-2.5 font-semibold text-right">Organizer</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.reference} className="border-t hover:bg-muted/20 print:hover:bg-transparent">
                  <td className="px-4 py-2 whitespace-nowrap">{dateFmt(t.date)}</td>
                  <td className="px-4 py-2 font-mono text-[10px]">{t.reference}</td>
                  <td className="px-4 py-2 max-w-[160px] truncate" title={t.voter}>{t.voter}</td>
                  <td className="px-4 py-2">
                    <span className="font-medium">{t.nominee}</span>
                    {t.nomineeCode && <span className="text-muted-foreground ml-1">#{t.nomineeCode}</span>}
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{t.category ?? '—'}</td>
                  <td className="px-4 py-2">
                    {t.type === 'bulk' ? (
                      <Badge className="text-[10px] bg-violet-500/10 text-violet-600 border-violet-500/20" variant="outline">
                        {t.tierLabel || 'Bulk'}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">Normal</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold">{t.votes.toLocaleString()}</td>
                  <td className="px-4 py-2 text-right">{money(t.amount, currency)}</td>
                  <td className="px-4 py-2 text-right text-amber-600">-{money(t.platformFee, currency)}</td>
                  <td className="px-4 py-2 text-right font-semibold text-emerald-600">{money(t.organizerAmount, currency)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 bg-muted/30 font-bold">
                <td className="px-4 py-2.5" colSpan={6}>Totals</td>
                <td className="px-4 py-2.5 text-right">{totals.votes.toLocaleString()}</td>
                <td className="px-4 py-2.5 text-right">{money(totals.grossAmount, currency)}</td>
                <td className="px-4 py-2.5 text-right text-amber-600">-{money(totals.platformFees, currency)}</td>
                <td className="px-4 py-2.5 text-right text-emerald-600">{money(totals.organizerAmount, currency)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground mt-4 print:hidden">
        Only successful payments are included. Failed and pending transactions never count toward the payout.
      </p>
    </div>
  )
}
