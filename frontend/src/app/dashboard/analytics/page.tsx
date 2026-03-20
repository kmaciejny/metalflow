'use client';

import { useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useMarketStore } from '@/store/market';

export default function AnalyticsPage() {
  const {
    supplyDemand,
    priceAnalysis,
    reports,
    loading,
    error,
    fetchSupplyDemand,
    fetchPriceAnalysis,
    fetchReports,
    generateReport,
  } = useMarketStore();

  useEffect(() => {
    fetchSupplyDemand();
    fetchPriceAnalysis();
    fetchReports();
  }, [fetchSupplyDemand, fetchPriceAnalysis, fetchReports]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Market Analytics</h2>
        <Button onClick={() => generateReport('weekly')} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Weekly Report'}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Supply vs Demand */}
      {supplyDemand && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Supply
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {supplyDemand.supply.totalTons.toLocaleString()} tons
              </div>
              <p className="text-xs text-muted-foreground">
                {supplyDemand.supply.materials} materials across{' '}
                {supplyDemand.supply.warehouses} warehouses
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Demand
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {supplyDemand.demand.totalTons.toLocaleString()} tons
              </div>
              <p className="text-xs text-muted-foreground">
                {supplyDemand.demand.trades} active trades
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Trade Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${supplyDemand.demand.totalValue.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">Confirmed + pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Market Condition
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold capitalize ${
                supplyDemand.marketCondition === 'oversupply' ? 'text-blue-600' :
                supplyDemand.marketCondition === 'balanced' ? 'text-green-600' :
                'text-orange-600'
              }`}>
                {supplyDemand.marketCondition.replace('_', ' ')}
              </div>
              <p className="text-xs text-muted-foreground">
                S/D ratio: {supplyDemand.supplyDemandRatio}x
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Price Analysis */}
      {priceAnalysis && priceAnalysis.sampleSize > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Price Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <p className="text-sm text-muted-foreground">Average Price</p>
                <p className="text-xl font-bold">${priceAnalysis.avgPrice}/ton</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Min Price</p>
                <p className="text-xl font-bold">${priceAnalysis.minPrice}/ton</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Max Price</p>
                <p className="text-xl font-bold">${priceAnalysis.maxPrice}/ton</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Price Spread</p>
                <p className="text-xl font-bold">${priceAnalysis.spread}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium">Materials by Price</p>
              <div className="space-y-1">
                {priceAnalysis.materials
                  .sort((a, b) => b.price - a.price)
                  .map((m, i) => (
                    <div key={i} className="flex items-center justify-between rounded bg-muted/50 px-3 py-1.5 text-sm">
                      <span>{m.material}</span>
                      <div className="flex gap-4">
                        <span className="text-muted-foreground">{m.quantity.toLocaleString()} tons</span>
                        <span className="font-medium">${m.price.toFixed(2)}/ton</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reports History */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No reports generated yet. Click &ldquo;Generate Weekly Report&rdquo; to create one.
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div key={report.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{report.title}</h4>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{report.frequency}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{report.summary}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Generated {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
