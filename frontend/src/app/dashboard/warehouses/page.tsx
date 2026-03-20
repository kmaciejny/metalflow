'use client';

import { useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useWarehouseStore } from '@/store/warehouses';

export default function WarehousesPage() {
  const { warehouses, loading, error, fetchWarehouses } = useWarehouseStore();

  useEffect(() => {
    fetchWarehouses();
  }, [fetchWarehouses]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Warehouses</h2>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Warehouses</h2>
        <p className="text-destructive">Error: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Warehouses</h2>
        <span className="text-sm text-muted-foreground">{warehouses.length} locations</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {warehouses.map((wh) => (
          <Card key={wh.id}>
            <CardHeader>
              <CardTitle>{wh.name}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {wh.addressLine1 ? `${wh.addressLine1}, ` : ''}{wh.city}, {wh.state} {wh.zip}
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Capacity</p>
                  <p className="text-lg font-semibold">
                    {wh.capacityTons
                      ? `${Number(wh.capacityTons).toLocaleString()} tons`
                      : '\u2014'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Coordinates</p>
                  <p className="text-sm text-muted-foreground">
                    {wh.lat && wh.lng
                      ? `${Number(wh.lat).toFixed(4)}, ${Number(wh.lng).toFixed(4)}`
                      : '\u2014'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
