'use client';

import { useEffect, useState } from 'react';

export type Currency = 'USD' | 'AUD' | 'GBP' | 'EUR';
const CURRENCY_KEY = 'comfortgiggles-currency';

export function useCurrency() {
  const [currency, setCurrency] = useState<Currency>('USD');
  const [rates, setRates] = useState<Partial<Record<Currency, number>>>({});

  useEffect(() => {
    const saved = window.localStorage.getItem(CURRENCY_KEY) as Currency | null;
    if (saved && ['USD', 'AUD', 'GBP', 'EUR'].includes(saved)) setCurrency(saved);
    const handleChange = (event: Event) => {
      const next = (event as CustomEvent<Currency>).detail;
      if (['USD', 'AUD', 'GBP', 'EUR'].includes(next)) setCurrency(next);
    };
    window.addEventListener('comfortgigglesCurrencyChanged', handleChange);
    fetch('/api/currency-rates')
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data: { rates?: Partial<Record<Currency, number>> }) => setRates(data.rates || {}))
      .catch(() => undefined);
    return () => window.removeEventListener('comfortgigglesCurrencyChanged', handleChange);
  }, []);

  const formatPrice = (value: number | string) => {
    const amount = typeof value === 'number' ? value : parseFloat(value);
    if (Number.isNaN(amount)) return String(value);
    const converted = currency === 'USD' ? amount : amount * (rates[currency] || 1);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(converted);
  };

  return { currency, rates, formatPrice };
}
