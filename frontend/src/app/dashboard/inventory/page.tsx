'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useInventoryStore } from '@/store/inventory';
import { useUploadStore } from '@/store/uploads';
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
import { Upload, CheckCircle, AlertCircle, FileUp } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All Categories',
  sand_gravel: 'Sand & Gravel',
  limestone: 'Limestone',
  steel: 'Steel',
  aluminum: 'Aluminum',
  copper: 'Copper',
  other: 'Other',
};

export default function InventoryPage() {
  const { items, loading, error, fetchItems } = useInventoryStore();
  const { uploading, lastResult, error: uploadError, uploadCsv } = useUploadStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredItems = categoryFilter === 'all'
    ? items
    : items.filter((item) => item.materialCategory === categoryFilter);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.name.endsWith('.csv')) {
        alert('Please upload a CSV file');
        return;
      }

      const content = await file.text();
      // For now, use a hardcoded warehouse ID (first warehouse)
      // In production, user would select their warehouse
      const warehouseId = items[0]?.warehouseId ?? '00000000-0000-0000-0000-000000000000';

      try {
        await uploadCsv(warehouseId, file.name, content);
        // Refresh inventory after upload
        fetchItems();
      } catch {
        // Error is already set in store
      }
    },
    [items, uploadCsv, fetchItems]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [handleFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <p className="text-destructive">Error: {error}</p>
        <p className="text-sm text-muted-foreground">
          Make sure the backend is running on http://localhost:4000
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Inventory</h2>
        <div className="flex items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
          >
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <span className="text-sm text-muted-foreground">
            {filteredItems.length} items
          </span>
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload className="mr-2 h-4 w-4" />
            {uploading ? 'Uploading...' : 'Upload CSV'}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      {/* Drag-and-drop zone */}
      <div
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          dragOver
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <FileUp className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-2 text-sm text-muted-foreground">
          Drag and drop a CSV file here, or click &ldquo;Upload CSV&rdquo; above
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Expected columns: Material Name, Quantity, Unit, Price, Location, Status
        </p>
      </div>

      {/* Upload result */}
      {lastResult && (
        <Card className={lastResult.ingestion.errorRows > 0 ? 'border-yellow-500' : 'border-green-500'}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              {lastResult.ingestion.errorRows > 0 ? (
                <AlertCircle className="h-4 w-4 text-yellow-500" />
              ) : (
                <CheckCircle className="h-4 w-4 text-green-500" />
              )}
              Upload Complete: {lastResult.upload.fileName}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              Processed {lastResult.ingestion.processedRows} of{' '}
              {lastResult.ingestion.totalRows} rows
            </p>
            {lastResult.ingestion.errorRows > 0 && (
              <div className="space-y-1">
                <p className="text-sm text-yellow-600">
                  {lastResult.ingestion.errorRows} rows had errors:
                </p>
                <ul className="list-inside list-disc text-xs text-muted-foreground">
                  {lastResult.ingestion.errors.slice(0, 5).map((err, i) => (
                    <li key={i}>
                      Row {err.row}: {err.message} ({err.field})
                    </li>
                  ))}
                  {lastResult.ingestion.errors.length > 5 && (
                    <li>...and {lastResult.ingestion.errors.length - 5} more</li>
                  )}
                </ul>
              </div>
            )}
            {lastResult.reconciliation.discrepanciesFound > 0 && (
              <div className="mt-2 rounded bg-yellow-50 p-2">
                <p className="text-sm font-medium text-yellow-800">
                  {lastResult.reconciliation.discrepanciesFound} discrepancies detected
                </p>
                <ul className="mt-1 list-inside list-disc text-xs text-yellow-700">
                  {lastResult.reconciliation.discrepancies.map((d, i) => (
                    <li key={i}>{d.description}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {uploadError && (
        <p className="text-sm text-destructive">Upload error: {uploadError}</p>
      )}

      {/* Inventory table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Quantity</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead className="text-right">Price/Unit</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredItems.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium">{item.materialName}</TableCell>
              <TableCell className="text-muted-foreground">
                {item.materialCode ?? '\u2014'}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {CATEGORY_LABELS[item.materialCategory] ?? item.materialCategory}
              </TableCell>
              <TableCell className="text-right">
                {Number(item.quantity).toLocaleString()}
              </TableCell>
              <TableCell>{item.unit}</TableCell>
              <TableCell className="text-right">
                {item.pricePerUnit ? `$${Number(item.pricePerUnit).toFixed(2)}` : '\u2014'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {item.locationInYard ?? '\u2014'}
              </TableCell>
              <TableCell>
                <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700">
                  {item.status}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
