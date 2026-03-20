import { create } from 'zustand';
import { apiFetch } from '@/lib/api-client';

export interface Upload {
  id: string;
  warehouseId: string;
  uploadedBy: string | null;
  fileName: string;
  fileType: string;
  status: string;
  totalRows: number | null;
  processedRows: number | null;
  errorRows: number | null;
  errors: Array<{ row: number; field: string; message: string }> | null;
  createdAt: string;
  completedAt: string | null;
}

interface UploadResult {
  upload: Upload;
  ingestion: {
    totalRows: number;
    processedRows: number;
    errorRows: number;
    errors: Array<{ row: number; field: string; message: string }>;
  };
  reconciliation: {
    discrepanciesFound: number;
    discrepancies: Array<{ type: string; material: string; description: string }>;
  };
}

interface UploadStore {
  uploads: Upload[];
  loading: boolean;
  uploading: boolean;
  lastResult: UploadResult | null;
  error: string | null;
  fetchUploads: (warehouseId?: string) => Promise<void>;
  uploadCsv: (warehouseId: string, fileName: string, csvContent: string) => Promise<UploadResult>;
}

export const useUploadStore = create<UploadStore>((set) => ({
  uploads: [],
  loading: false,
  uploading: false,
  lastResult: null,
  error: null,

  fetchUploads: async (warehouseId?: string) => {
    set({ loading: true, error: null });
    try {
      const query = warehouseId ? `?warehouse_id=${warehouseId}` : '';
      const uploads = await apiFetch<Upload[]>(`/uploads${query}`);
      set({ uploads, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch uploads',
        loading: false,
      });
    }
  },

  uploadCsv: async (warehouseId: string, fileName: string, csvContent: string) => {
    set({ uploading: true, error: null, lastResult: null });
    try {
      const result = await apiFetch<UploadResult>('/uploads/csv', {
        method: 'POST',
        body: JSON.stringify({ warehouseId, fileName, csvContent }),
      });
      set({ uploading: false, lastResult: result });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      set({ uploading: false, error: message });
      throw err;
    }
  },
}));
