'use client';

import { useEffect, useState } from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useShipmentStore } from '@/store/shipments';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-50 text-yellow-700',
  loading: 'bg-blue-50 text-blue-700',
  in_transit: 'bg-purple-50 text-purple-700',
  delivered: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-700',
};

const nextStatus: Record<string, string> = {
  pending: 'loading',
  loading: 'in_transit',
  in_transit: 'delivered',
};

export default function ShipmentsPage() {
  const { shipments, rateShopResult, loading, error, fetchShipments, updateStatus, rateShop } = useShipmentStore();
  const [origin, setOrigin] = useState('New Johnsonville');
  const [destination, setDestination] = useState('Nashville');
  const [quantity, setQuantity] = useState('500');

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Shipments</h2>
        <span className="text-sm text-muted-foreground">{shipments.length} total</span>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Rate Shopping Tool */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Rate Shopping</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Origin</label>
              <Input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="City" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Destination</label>
              <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="City" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Quantity (tons)</label>
              <Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => rateShop(origin, destination, Number(quantity), 'ton')}
                disabled={loading}
                className="w-full"
              >
                Get Quotes
              </Button>
            </div>
          </div>

          {rateShopResult && (
            <div className="space-y-2">
              <p className="text-sm font-medium">
                {rateShopResult.route} — {rateShopResult.distance} miles
              </p>
              <div className="space-y-1">
                {rateShopResult.quotes.map((q, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between rounded px-3 py-2 text-sm ${
                      i === 0 ? 'bg-green-50 ring-1 ring-green-200' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{q.carrier}</span>
                      {i === 0 && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                          Best Rate
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-muted-foreground">
                      <span>{q.truckLoads} truck{q.truckLoads > 1 ? 's' : ''}</span>
                      <span>{q.estimatedDays}d</span>
                      <span>{Math.round(q.reliability * 100)}% reliable</span>
                      <span className="font-medium text-foreground">
                        ${q.totalCost.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shipments Table */}
      {shipments.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground">No shipments found</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Material</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead>Origin</TableHead>
              <TableHead>Destination</TableHead>
              <TableHead>Carrier</TableHead>
              <TableHead>Scheduled</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shipments.map(({ shipment, warehouse, counterparty }) => (
              <TableRow key={shipment.id}>
                <TableCell className="font-medium">{shipment.materialName}</TableCell>
                <TableCell className="text-right">
                  {Number(shipment.quantity).toLocaleString()} {shipment.unit}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {warehouse?.name ?? '\u2014'}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {counterparty ? `${counterparty.name}${counterparty.addressCity ? ` (${counterparty.addressCity})` : ''}` : '\u2014'}
                </TableCell>
                <TableCell>{shipment.carrierName ?? '\u2014'}</TableCell>
                <TableCell className="text-muted-foreground">
                  {shipment.scheduledAt
                    ? new Date(shipment.scheduledAt).toLocaleDateString()
                    : '\u2014'}
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[shipment.status] ?? 'bg-gray-50 text-gray-700'}`}>
                    {shipment.status.replace('_', ' ')}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {nextStatus[shipment.status] && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateStatus(shipment.id, nextStatus[shipment.status])}
                    >
                      Mark {nextStatus[shipment.status].replace('_', ' ')}
                    </Button>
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
