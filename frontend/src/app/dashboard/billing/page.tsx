'use client';

import { useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useBillingStore } from '@/store/billing';

export default function BillingPage() {
  const { plans, subscription, loading, error, fetchPlans, fetchSubscription, subscribe } = useBillingStore();

  useEffect(() => {
    fetchPlans();
    fetchSubscription();
  }, [fetchPlans, fetchSubscription]);

  const currentPlan = subscription?.plan?.name ?? 'Free';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Billing & Plans</h2>
        <p className="text-sm text-muted-foreground">
          Current plan: <span className="font-medium text-foreground">{currentPlan}</span>
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.name === currentPlan;
          const price = plan.priceMonthly / 100;

          return (
            <Card
              key={plan.id}
              className={isCurrent ? 'border-primary ring-1 ring-primary' : ''}
            >
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {plan.name}
                  {isCurrent && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                      Current
                    </span>
                  )}
                </CardTitle>
                <div className="mt-2">
                  {price === 0 ? (
                    <span className="text-3xl font-bold">Free</span>
                  ) : (
                    <span>
                      <span className="text-3xl font-bold">${price}</span>
                      <span className="text-muted-foreground">/mo</span>
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="mt-0.5 text-green-600">&#10003;</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                {!isCurrent && (
                  <Button
                    className="w-full"
                    variant={plan.priceMonthly > 0 ? 'default' : 'outline'}
                    disabled={loading}
                    onClick={() => subscribe(plan.id)}
                  >
                    {plan.priceMonthly > 0 ? `Upgrade to ${plan.name}` : 'Switch to Free'}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Billing Note
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Stripe integration is configured but running in test mode. No real charges will be made.
            In production, clicking &ldquo;Upgrade&rdquo; will redirect to Stripe Checkout.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
