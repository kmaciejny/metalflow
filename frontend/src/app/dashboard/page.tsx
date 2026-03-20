'use client';

import { useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useDashboardStore } from '@/store/dashboard';

export default function DashboardPage() {
  const { stats, loading, error, fetchStats } = useDashboardStore();

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Loading...
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="text-destructive">Error: {error}</p>
        <p className="text-sm text-muted-foreground">
          Make sure the backend is running on http://localhost:4000
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      {/* KPI Row */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Inventory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(stats.inventory.totalQuantity).toLocaleString()} tons
            </div>
            <p className="text-xs text-muted-foreground">
              Across {stats.inventory.totalItems} materials
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Warehouses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.warehouses}</div>
            <p className="text-xs text-muted-foreground">Active locations</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Shipments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pendingShipments}</div>
            <p className="text-xs text-muted-foreground">Awaiting dispatch</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              CSV Uploads
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUploads}</div>
            <p className="text-xs text-muted-foreground">Total imports</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Open Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats.openDiscrepancies > 0 ? 'text-destructive' : ''}`}>
              {stats.openDiscrepancies}
            </div>
            <p className="text-xs text-muted-foreground">Discrepancies to review</p>
          </CardContent>
        </Card>
      </div>

      {/* Detail Row */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Material Categories */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Material Categories</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.materialBreakdown && stats.materialBreakdown.length > 0 ? (
              <div className="space-y-3">
                {stats.materialBreakdown.map((mb) => {
                  const labels: Record<string, string> = {
                    sand_gravel: 'Sand & Gravel',
                    limestone: 'Limestone',
                    steel: 'Steel',
                    aluminum: 'Aluminum',
                    copper: 'Copper',
                    other: 'Other',
                  };
                  return (
                    <div key={mb.category} className="flex items-center justify-between">
                      <span className="text-sm">{labels[mb.category] ?? mb.category}</span>
                      <div className="text-right">
                        <span className="text-sm font-medium">
                          {Number(mb.totalQuantity).toLocaleString()} tons
                        </span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({mb.itemCount} items)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No inventory data</p>
            )}
          </CardContent>
        </Card>

        {/* Top Counterparties */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Top Counterparties</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topCounterparties && stats.topCounterparties.length > 0 ? (
              <div className="space-y-3">
                {stats.topCounterparties.map((cp) => {
                  const score = Number(cp.trustScore);
                  const color =
                    score >= 4.0 ? 'text-green-600' :
                    score >= 3.0 ? 'text-yellow-600' :
                    'text-red-600';
                  return (
                    <div key={cp.id} className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium">{cp.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{cp.type}</span>
                      </div>
                      <span className={`text-sm font-bold ${color}`}>
                        {score.toFixed(1)}
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          ({cp.totalReviews} reviews)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No reviews yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
