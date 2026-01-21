import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Check, Zap, Crown, Building } from 'lucide-react';

export const Pricing = () => {
    const plans = [
        {
            name: 'Free',
            icon: <Zap className="text-zinc-500" size={24} />,
            price: 0,
            description: 'For personal home security',
            features: [
                'Model 1: Basic Security',
                'Up to 5 enrolled faces',
                '1 camera feed',
                '7-day event history',
                'Email support',
            ],
            cta: 'Current Plan',
            variant: 'outline' as const,
        },
        {
            name: 'Pro',
            icon: <Crown className="text-amber-500" size={24} />,
            price: 499,
            description: 'For families & small businesses',
            features: [
                'All Free features',
                'All 5 AI Models',
                'Unlimited enrolled faces',
                'Staff attendance tracking',
                'Full visitor analytics',
                '90-day history',
                'Priority support',
            ],
            cta: 'Upgrade to Pro',
            variant: 'primary' as const,
            recommended: true,
        },
        {
            name: 'Enterprise',
            icon: <Building className="text-brand-500" size={24} />,
            price: 'Custom',
            description: 'For large organizations',
            features: [
                'All Pro features',
                'Multiple locations',
                'Unlimited cameras',
                'Custom AI training',
                'API access',
                'Dedicated support',
                'SLA guarantee',
            ],
            cta: 'Contact Sales',
            variant: 'outline' as const,
        },
    ];

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-12 animate-fade-in">
            <div className="text-center">
                <h1 className="text-4xl font-bold text-zinc-900 dark:text-white mb-4">
                    Simple, Transparent Pricing
                </h1>
                <p className="text-xl text-zinc-500 dark:text-zinc-400 max-w-2xl mx-auto">
                    Choose the plan that fits your security needs. All plans include local processing for complete privacy.
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                {plans.map((plan) => (
                    <div
                        key={plan.name}
                        className={`relative rounded-2xl p-8 transition-all duration-300 
              ${plan.recommended
                                ? 'bg-gradient-to-b from-brand-50 to-white dark:from-brand-900/20 dark:to-zinc-900 border-2 border-brand-500 shadow-xl shadow-brand-500/20 scale-105'
                                : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                    >
                        {plan.recommended && (
                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-brand-500 text-white text-sm font-semibold rounded-full">
                                Recommended
                            </div>
                        )}

                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
                                {plan.icon}
                            </div>
                            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">{plan.name}</h2>
                        </div>

                        <div className="mb-4">
                            {typeof plan.price === 'number' ? (
                                <div className="flex items-baseline gap-1">
                                    <span className="text-4xl font-bold text-zinc-900 dark:text-white">₹{plan.price}</span>
                                    <span className="text-zinc-500">/month</span>
                                </div>
                            ) : (
                                <div className="text-4xl font-bold text-zinc-900 dark:text-white">{plan.price}</div>
                            )}
                            <p className="text-zinc-500 mt-2">{plan.description}</p>
                        </div>

                        <ul className="space-y-3 mb-8">
                            {plan.features.map((feature, i) => (
                                <li key={i} className="flex items-center gap-3 text-zinc-700 dark:text-zinc-300">
                                    <Check size={18} className="text-green-500 flex-shrink-0" />
                                    {feature}
                                </li>
                            ))}
                        </ul>

                        <Button
                            variant={plan.variant}
                            size="lg"
                            className="w-full"
                            disabled={plan.name === 'Free'}
                        >
                            {plan.cta}
                        </Button>
                    </div>
                ))}
            </div>

            <div className="text-center">
                <p className="text-zinc-500">
                    All plans include a 7-day free trial. No credit card required.
                </p>
                <Link to="/docs" className="text-brand-500 hover:underline mt-2 inline-block">
                    View full feature comparison →
                </Link>
            </div>
        </div>
    );
};
