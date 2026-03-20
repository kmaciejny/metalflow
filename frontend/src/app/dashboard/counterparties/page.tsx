'use client';

import { useEffect } from 'react';
import { useCounterpartyStore } from '@/store/counterparties';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

function TrustBadge({ score, reviews }: { score: string | null; reviews: number }) {
  if (!score || reviews === 0) {
    return <span className="text-xs text-muted-foreground">No reviews</span>;
  }

  const num = Number(score);
  const color =
    num >= 4.0 ? 'bg-green-50 text-green-700' :
    num >= 3.0 ? 'bg-yellow-50 text-yellow-700' :
    'bg-red-50 text-red-700';

  return (
    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${color}`}>
      {num.toFixed(1)} / 5.0
      <span className="ml-1 text-muted-foreground">({reviews})</span>
    </span>
  );
}

export default function CounterpartiesPage() {
  const { counterparties, loading, error, fetchCounterparties } = useCounterpartyStore();

  useEffect(() => {
    fetchCounterparties();
  }, [fetchCounterparties]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Counterparties</h2>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Counterparties</h2>
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Counterparties</h2>
        <span className="text-sm text-muted-foreground">
          {counterparties.length} partners
        </span>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Trust Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {counterparties.map((cp) => (
            <TableRow key={cp.id}>
              <TableCell className="font-medium">{cp.name}</TableCell>
              <TableCell>
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                  {cp.type}
                </span>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {cp.addressCity && cp.addressState
                  ? `${cp.addressCity}, ${cp.addressState}`
                  : '\u2014'}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {cp.contactEmail ?? '\u2014'}
              </TableCell>
              <TableCell>
                <TrustBadge score={cp.trustScore} reviews={cp.totalReviews} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
