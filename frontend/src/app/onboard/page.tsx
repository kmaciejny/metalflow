'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';

type Step = 'account' | 'warehouse' | 'done';

interface OnboardData {
  name: string;
  email: string;
  companyName: string;
  warehouseName: string;
  city: string;
  state: string;
  zip: string;
  addressLine1: string;
  capacityTons: string;
}

export default function OnboardPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('account');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<OnboardData>({
    name: '',
    email: '',
    companyName: '',
    warehouseName: '',
    city: '',
    state: '',
    zip: '',
    addressLine1: '',
    capacityTons: '',
  });

  const update = (field: keyof OnboardData, value: string) => {
    setData((prev) => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await apiFetch('/auth/onboard', {
        method: 'POST',
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          companyName: data.companyName,
          warehouseName: data.warehouseName,
          city: data.city,
          state: data.state,
          zip: data.zip,
          addressLine1: data.addressLine1 || undefined,
          capacityTons: data.capacityTons ? Number(data.capacityTons) : undefined,
        }),
      });
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'done') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome to MetalFlow!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-muted-foreground">
              Your account and warehouse have been created. You can now start
              uploading your inventory data.
            </p>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">
            {step === 'account' ? 'Create Your Account' : 'Set Up Your Warehouse'}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {step === 'account'
              ? 'Step 1 of 2 — Tell us about yourself'
              : 'Step 2 of 2 — Where is your material stored?'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 'account' && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Full Name</label>
                <Input
                  placeholder="Jake Cumberland"
                  value={data.name}
                  onChange={(e) => update('name', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  placeholder="jake@cumberland-agg.com"
                  value={data.email}
                  onChange={(e) => update('email', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Company Name</label>
                <Input
                  placeholder="Cumberland River Aggregates"
                  value={data.companyName}
                  onChange={(e) => update('companyName', e.target.value)}
                />
              </div>
              <Button
                className="w-full"
                disabled={!data.name || !data.email || !data.companyName}
                onClick={() => setStep('warehouse')}
              >
                Next: Warehouse Details
              </Button>
            </>
          )}

          {step === 'warehouse' && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Warehouse / Yard Name</label>
                <Input
                  placeholder="Main Storage Yard"
                  value={data.warehouseName}
                  onChange={(e) => update('warehouseName', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Address</label>
                <Input
                  placeholder="123 River Rd"
                  value={data.addressLine1}
                  onChange={(e) => update('addressLine1', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">City</label>
                  <Input
                    placeholder="Nashville"
                    value={data.city}
                    onChange={(e) => update('city', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">State</label>
                  <Input
                    placeholder="TN"
                    maxLength={2}
                    value={data.state}
                    onChange={(e) => update('state', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">ZIP</label>
                  <Input
                    placeholder="37184"
                    value={data.zip}
                    onChange={(e) => update('zip', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Storage Capacity (tons) <span className="text-muted-foreground">— optional</span>
                </label>
                <Input
                  type="number"
                  placeholder="50000"
                  value={data.capacityTons}
                  onChange={(e) => update('capacityTons', e.target.value)}
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('account')} className="flex-1">
                  Back
                </Button>
                <Button
                  className="flex-1"
                  disabled={!data.warehouseName || !data.city || !data.state || !data.zip || submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
