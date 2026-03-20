'use client';

import { useEffect } from 'react';
import { useDiscrepancyStore } from '@/store/discrepancies';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

const typeLabels: Record<string, string> = {
  quantity_mismatch: 'Quantity Mismatch',
  missing_item: 'Missing Data',
  extra_item: 'Duplicate',
  price_mismatch: 'Price Mismatch',
};

const typeBadgeColors: Record<string, string> = {
  quantity_mismatch: 'bg-red-50 text-red-700',
  missing_item: 'bg-yellow-50 text-yellow-700',
  extra_item: 'bg-blue-50 text-blue-700',
  price_mismatch: 'bg-orange-50 text-orange-700',
};

const statusBadgeColors: Record<string, string> = {
  open: 'bg-red-50 text-red-700',
  acknowledged: 'bg-yellow-50 text-yellow-700',
  resolved: 'bg-green-50 text-green-700',
  dismissed: 'bg-gray-50 text-gray-500',
};

export default function AlertsPage() {
  const { items, loading, error, fetchDiscrepancies, updateStatus } = useDiscrepancyStore();

  useEffect(() => {
    fetchDiscrepancies();
  }, [fetchDiscrepancies]);

  const openCount = items.filter((d) => d.status === 'open').length;

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Discrepancy Alerts</h2>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Discrepancy Alerts</h2>
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Discrepancy Alerts</h2>
        <div className="flex items-center gap-3">
          {openCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-sm font-medium text-red-700">
              {openCount} open
            </span>
          )}
          <span className="text-sm text-muted-foreground">
            {items.length} total
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground">No discrepancies found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload inventory data to trigger automatic reconciliation
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Material</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                      typeBadgeColors[item.type] ?? 'bg-gray-50 text-gray-700'
                    }`}
                  >
                    {typeLabels[item.type] ?? item.type}
                  </span>
                </TableCell>
                <TableCell className="font-medium">{item.materialName}</TableCell>
                <TableCell className="max-w-md text-sm text-muted-foreground">
                  {item.description}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                      statusBadgeColors[item.status] ?? 'bg-gray-50 text-gray-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {item.status === 'open' && (
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateStatus(item.id, 'acknowledged')}
                      >
                        Acknowledge
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateStatus(item.id, 'resolved')}
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateStatus(item.id, 'dismissed')}
                      >
                        Dismiss
                      </Button>
                    </div>
                  )}
                  {item.status === 'acknowledged' && (
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateStatus(item.id, 'resolved')}
                      >
                        Resolve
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
