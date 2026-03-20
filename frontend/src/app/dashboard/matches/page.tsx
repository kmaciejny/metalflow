'use client';

import { useEffect } from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useMatchStore } from '@/store/matches';

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? 'bg-green-50 text-green-700' :
    score >= 60 ? 'bg-yellow-50 text-yellow-700' :
    'bg-gray-50 text-gray-600';

  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>
      {score}/100
    </span>
  );
}

export default function MatchesPage() {
  const { suggestions, lastScan, loading, scanning, error, fetchSuggestions, runScan, updateStatus } = useMatchStore();

  useEffect(() => {
    fetchSuggestions();
  }, [fetchSuggestions]);

  const pending = suggestions.filter((s) => s.status === 'pending');
  const accepted = suggestions.filter((s) => s.status === 'accepted');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Match Suggestions</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            {pending.length} pending, {accepted.length} accepted
          </span>
          <Button onClick={runScan} disabled={scanning}>
            {scanning ? 'Scanning...' : 'Run Match Scan'}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Last scan results */}
      {lastScan && (
        <Card className="border-blue-200">
          <CardHeader>
            <CardTitle className="text-sm">Scan Results</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Scanned {lastScan.scanned.inventoryItems} inventory items across{' '}
              {lastScan.scanned.buyers} buyers — found {lastScan.matchesFound} potential matches.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Suggestions table */}
      {suggestions.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground">No match suggestions yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Click &ldquo;Run Match Scan&rdquo; to find buyer-seller matches
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Score</TableHead>
              <TableHead>Material</TableHead>
              <TableHead className="text-right">Qty Available</TableHead>
              <TableHead className="text-right">Suggested Qty</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {suggestions.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <ScoreBadge score={s.score} />
                </TableCell>
                <TableCell className="font-medium">{s.materialName}</TableCell>
                <TableCell className="text-right">
                  {Number(s.availableQuantity).toLocaleString()} {s.unit}
                </TableCell>
                <TableCell className="text-right">
                  {Number(s.suggestedQuantity).toLocaleString()} {s.unit}
                </TableCell>
                <TableCell className="text-right">
                  ${Number(s.suggestedPrice).toFixed(2)}/{s.unit}
                </TableCell>
                <TableCell className="max-w-xs text-sm text-muted-foreground">
                  {s.reason}
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    s.status === 'pending' ? 'bg-yellow-50 text-yellow-700' :
                    s.status === 'accepted' ? 'bg-green-50 text-green-700' :
                    s.status === 'rejected' ? 'bg-red-50 text-red-700' :
                    'bg-gray-50 text-gray-500'
                  }`}>
                    {s.status}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {s.status === 'pending' && (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" onClick={() => updateStatus(s.id, 'accepted')}>
                        Accept
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => updateStatus(s.id, 'rejected')}>
                        Reject
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
