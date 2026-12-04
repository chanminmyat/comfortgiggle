'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { getCart, clearCart, getCartTotal, CartItem } from '@/lib/cart';
import { ArrowLeft, Lock, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

declare global {
  interface Window {
    Dashboard?: {
      mount: (target: string | HTMLElement, options: any) => Promise<{ destroy?: () => void; refresh?: (options: { currency: string; amount: number }) => Promise<any> }>;
      unmount: (target: string | HTMLElement) => void;
    };
  }
}

const SHIPPING_FEE = 30;
const FREE_SHIPPING_THRESHOLD = 50;
type Currency = 'USD' | 'EUR' | 'GBP' | 'AUD';
const SHIPPING_COUNTRIES: Array<{ name: string; currency: Currency }> = [
  { name: 'United States', currency: 'USD' },
  { name: 'Canada', currency: 'USD' },
  { name: 'Australia', currency: 'AUD' },
  { name: 'United Kingdom', currency: 'GBP' },
  ...['Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Portugal', 'Slovakia', 'Slovenia', 'Spain'].map((name) => ({ name, currency: 'EUR' as const })),
];
const REGIONS: Record<string, string[]> = {
  'United States': ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'District of Columbia'],
  Australia: ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'],
};
const PORTAL_BASE_URL = process.env.NEXT_PUBLIC_PORTAL_BASE_URL || '';
const WIDGET_ROOT_ID = 'dashboard-widget-root';
const SDK_SCRIPT_ID = 'dashboard-sdk-script';

function formatPrice(value: number | string, currency: Currency = 'USD') {
  const amount = typeof value === 'number' ? value : parseFloat(value);
  if (Number.isNaN(amount)) return String(value);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

const fieldClass =
  'w-full border border-bone/20 bg-charcoal-dark px-3 py-2.5 text-sm text-bone placeholder:text-bone/60 focus:border-ember focus:outline-none';
const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-bone/60';

function makeMerchantOrderId() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function ensurePortalSdk(baseUrl: string) {
  if (typeof window === 'undefined') return;
  if (window.Dashboard) return;

  const existingScript = document.getElementById(SDK_SCRIPT_ID) as HTMLScriptElement | null;
  if (existingScript) {
    await new Promise<void>((resolve, reject) => {
      if (window.Dashboard) {
        resolve();
        return;
      }
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Failed to load the payment service.')), { once: true });
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = SDK_SCRIPT_ID;
    script.src = `${baseUrl.replace(/\/$/, '')}/api/sdk`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load the payment service.'));
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [widgetError, setWidgetError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingData, setBillingData] = useState({ firstName: '', lastName: '', address: '', address2: '', city: '', state: '', zipCode: '', country: 'United States' });
  const [rates, setRates] = useState<Partial<Record<Currency, number>>>({});
  const [ratesDate, setRatesDate] = useState('');
  const [activeCurrency, setActiveCurrency] = useState<Currency>('USD');
  const [merchantOrderId, setMerchantOrderId] = useState('');
  const widgetHandleRef = useRef<{ destroy?: () => void; refresh?: (options: { currency: string; amount: number }) => Promise<any> } | null>(null);

  const qualifiesForFreeShipping = cartTotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = qualifiesForFreeShipping ? 0 : SHIPPING_FEE;
  const orderTotal = cartTotal + shippingCost;

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    address2: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States',
  });

  const hasSdkConfig = !!PORTAL_BASE_URL;
  const rate = activeCurrency === 'USD' ? 1 : rates[activeCurrency] || 1;
  const displayTotal = Math.round(orderTotal * rate * 100) / 100;
  const displayCartTotal = Math.round(cartTotal * rate * 100) / 100;
  const displayFreeShippingThreshold = Math.round(FREE_SHIPPING_THRESHOLD * rate * 100) / 100;
  const displayAmountToFreeShipping = Math.max(0, displayFreeShippingThreshold - displayCartTotal);
  const formatSelectedPrice = (value: number) => formatPrice(Math.round(value * rate * 100) / 100, activeCurrency);
  const formDataRef = useRef(formData);
  const ratesRef = useRef(rates);
  const currencyRef = useRef<Currency>(activeCurrency);
  const billingDataRef = useRef(billingData);
  const billingSameAsShippingRef = useRef(billingSameAsShipping);
  const acceptedTermsRef = useRef(acceptedTerms);
  const cartItemsLengthRef = useRef(cartItems.length);
  const cartItemsRef = useRef<CartItem[]>(cartItems);
  const merchantOrderIdRef = useRef(merchantOrderId);
  const totalsRef = useRef({ cartTotal, orderTotal, shippingCost, currency: activeCurrency, rate });

  useEffect(() => {
    formDataRef.current = formData;
    ratesRef.current = rates;
    currencyRef.current = activeCurrency;
    billingDataRef.current = billingData;
    billingSameAsShippingRef.current = billingSameAsShipping;
    acceptedTermsRef.current = acceptedTerms;
    cartItemsLengthRef.current = cartItems.length;
    cartItemsRef.current = cartItems;
    merchantOrderIdRef.current = merchantOrderId;
    totalsRef.current = { cartTotal, orderTotal, shippingCost, currency: activeCurrency, rate };
  }, [acceptedTerms, activeCurrency, billingData, billingSameAsShipping, cartItems, cartItems.length, cartTotal, formData, merchantOrderId, orderTotal, rate, rates, shippingCost]);

  useEffect(() => {
    const savedCurrency = window.localStorage.getItem('comfortgiggles-currency') as Currency | null;
    if (savedCurrency && ['USD', 'AUD', 'GBP', 'EUR'].includes(savedCurrency)) setActiveCurrency(savedCurrency);
    const handleCurrencyUpdate = (event: Event) => {
      const nextCurrency = (event as CustomEvent<Currency>).detail;
      if (['USD', 'AUD', 'GBP', 'EUR'].includes(nextCurrency)) setActiveCurrency(nextCurrency);
    };
    window.addEventListener('comfortgigglesCurrencyChanged', handleCurrencyUpdate);
    return () => window.removeEventListener('comfortgigglesCurrencyChanged', handleCurrencyUpdate);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/currency-rates')
      .then((response) => {
        if (!response.ok) throw new Error('Currency rates unavailable');
        return response.json();
      })
      .then((data: { rates?: Partial<Record<Currency, number>>; date?: string }) => {
        if (active) {
          setRates(data.rates || {});
          setRatesDate(data.date || '');
        }
      })
      .catch(() => { if (active) setWidgetError('Currency rates are temporarily unavailable. Please try again later.'); });
    return () => { active = false; };
  }, []);

  const validateCheckoutForm = useCallback(() => {
    const latestFormData = formDataRef.current;
    if (currencyRef.current !== 'USD' && !ratesRef.current[currencyRef.current]) {
      throw new Error('The selected currency rate is unavailable. Please try again before paying.');
    }
    const requiredFields: Array<keyof typeof formData> = [
      'firstName',
      'lastName',
      'email',
      'phone',
      'address',
      'city',
      'zipCode',
      'country',
    ];

    for (const field of requiredFields) {
      if (!String(latestFormData[field] || '').trim()) {
        throw new Error('Please complete all required billing fields before continuing.');
      }
    }

    if (!billingSameAsShippingRef.current) {
      const billing = billingDataRef.current;
      if (!billing.firstName.trim() || !billing.lastName.trim() || !billing.address.trim() || !billing.city.trim() || !billing.zipCode.trim() || !billing.country.trim()) {
        throw new Error('Please complete your billing address before continuing.');
      }
    }

    if (!acceptedTermsRef.current) {
      throw new Error('Please accept the terms before continuing to payment.');
    }

    if (!cartItemsLengthRef.current) {
      throw new Error('Your cart is empty.');
    }
  }, []);

  const buildCheckoutData = useCallback(
    (selectedMethod?: string) => {
      validateCheckoutForm();

      const latestFormData = formDataRef.current;
      const totals = totalsRef.current;
      const orderId = merchantOrderIdRef.current || makeMerchantOrderId();
      if (!merchantOrderIdRef.current) {
        merchantOrderIdRef.current = orderId;
        setMerchantOrderId(orderId);
      }

      const convertedTotal = Math.round(totals.orderTotal * totals.rate * 100) / 100;
      const redirectUrl = `${window.location.origin}/thank-you?order=${encodeURIComponent(orderId)}&method=${encodeURIComponent(selectedMethod || 'unknown')}&amount=${encodeURIComponent(convertedTotal.toFixed(2))}&currency=${encodeURIComponent(totals.currency)}`;

      return {
        orderId,
        merchantOrderId: orderId,
        visualOrderId: orderId,
        subtotal: Math.round(totals.cartTotal * totals.rate * 100) / 100,
        totalAmount: convertedTotal,
        shippingAmount: Math.round(totals.shippingCost * totals.rate * 100) / 100,
        currency: totals.currency,
        redirectUrl,
        billingDetails: {
          firstName: (billingSameAsShippingRef.current ? latestFormData.firstName : billingDataRef.current.firstName).trim(),
          lastName: (billingSameAsShippingRef.current ? latestFormData.lastName : billingDataRef.current.lastName).trim(),
          email: latestFormData.email.trim(),
          phone: latestFormData.phone.trim(),
          address1: (billingSameAsShippingRef.current ? latestFormData.address : billingDataRef.current.address).trim(),
          address2: (billingSameAsShippingRef.current ? latestFormData.address2 : billingDataRef.current.address2).trim(),
          city: (billingSameAsShippingRef.current ? latestFormData.city : billingDataRef.current.city).trim(),
          state: (billingSameAsShippingRef.current ? latestFormData.state : billingDataRef.current.state).trim(),
          postcode: (billingSameAsShippingRef.current ? latestFormData.zipCode : billingDataRef.current.zipCode).trim(),
          country: (billingSameAsShippingRef.current ? latestFormData.country : billingDataRef.current.country).trim(),
        },
        shippingDetails: {
          firstName: latestFormData.firstName.trim(), lastName: latestFormData.lastName.trim(),
          address1: latestFormData.address.trim(), address2: latestFormData.address2.trim(), city: latestFormData.city.trim(),
          state: latestFormData.state.trim(), postcode: latestFormData.zipCode.trim(), country: latestFormData.country.trim(),
        },
        items: cartItemsRef.current.map((item) => ({
          name: item.product.name,
          quantity: item.quantity,
          price: Math.round(Number(item.product.price || 0) * totals.rate * 100) / 100,
        })),
      };
    },
    [validateCheckoutForm],
  );

  useEffect(() => {
    const items = getCart();
    if (items.length === 0) {
      router.push('/cart');
      return;
    }
    setCartItems(items);
    setCartTotal(getCartTotal());
    const nextOrderId = makeMerchantOrderId();
    merchantOrderIdRef.current = nextOrderId;
    setMerchantOrderId(nextOrderId);
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const loadSdk = async () => {
      if (!hasSdkConfig) {
        setWidgetError('Online payment is not configured yet. Add the required payment environment variables on the server and storefront.');
        return;
      }

      try {
        await ensurePortalSdk(PORTAL_BASE_URL);
        if (!cancelled) {
          setSdkReady(true);
          setWidgetError('');
        }
      } catch (error: any) {
        if (!cancelled) {
          setWidgetError(error?.message || 'Unable to load checkout.');
        }
      }
    };

    loadSdk();

    return () => {
      cancelled = true;
    };
  }, [hasSdkConfig]);

  useEffect(() => {
    if (!sdkReady || !window.Dashboard || !cartItems.length) {
      return;
    }

    let active = true;

    const mountWidget = async () => {
      try {
        if (widgetHandleRef.current?.destroy) {
          widgetHandleRef.current.destroy();
        } else if (window.Dashboard) {
          window.Dashboard.unmount(`#${WIDGET_ROOT_ID}`);
        }

        const dashboard = window.Dashboard;
        if (!dashboard) {
          throw new Error('The payment service did not initialize correctly.');
        }

        const handle = await dashboard.mount(`#${WIDGET_ROOT_ID}`, {
          configUrl: `/api/payment/config?currency=${activeCurrency}&amount=${displayTotal}`,
          sessionUrl: '/api/payment/session',
          baseUrl: PORTAL_BASE_URL,
          amount: displayTotal,
          getCheckoutData: (selectedMethod: string) => buildCheckoutData(selectedMethod),
          onSuccess: () => {
            clearCart();
          },
          onError: (error: any) => {
            const message = error?.message || 'Unable to start checkout.';
            setWidgetError(message);
            toast.error(message);
          },
          onClose: () => {
            setLoading(false);
          },
        });

        if (!active) {
          handle?.destroy?.();
          return;
        }

        widgetHandleRef.current = handle || null;
        setWidgetError('');
      } catch (error: any) {
        const message = error?.message || 'Unable to load payment methods.';
        setWidgetError(message);
      }
    };

    mountWidget();

    return () => {
      active = false;
      if (widgetHandleRef.current?.destroy) {
        widgetHandleRef.current.destroy();
      } else if (window.Dashboard) {
        window.Dashboard.unmount(`#${WIDGET_ROOT_ID}`);
      }
      widgetHandleRef.current = null;
    };
  }, [sdkReady, cartItems.length, buildCheckoutData]);

  useEffect(() => {
    const refresh = widgetHandleRef.current?.refresh;
    if (refresh) {
      void refresh({ currency: activeCurrency, amount: displayTotal }).catch((error: any) => {
        console.error('Payment widget refresh failed', error);
        setWidgetError('Unable to update payment options. Please reload checkout.');
      });
    }
  }, [activeCurrency, displayTotal]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((current) => ({ ...current, [e.target.name]: e.target.value }));
  };

  const handleCountryChange = (country: string) => {
    setFormData((current) => ({ ...current, country, state: '' }));
    const nextCurrency = SHIPPING_COUNTRIES.find((entry) => entry.name === country)?.currency || 'USD';
    setActiveCurrency(nextCurrency);
    window.localStorage.setItem('comfortgiggles-currency', nextCurrency);
    window.dispatchEvent(new CustomEvent('comfortgigglesCurrencyChanged', { detail: nextCurrency }));
  };

  if (cartItems.length === 0) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-soot font-sans text-bone">
      <Header />

      <main className="flex-1 py-10 md:py-14">
        <div className="container mx-auto px-4">
          <Link
            href="/cart"
            className="mb-8 inline-flex items-center gap-2 text-sm text-bone/60 transition-colors hover:text-ember"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Link>

          <h1 className="mb-8 font-display text-4xl text-bone md:text-5xl">Checkout</h1>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="space-y-6">
                <div className="border border-bone/15 bg-charcoal-dark p-6">
                  <h2 className="font-display text-2xl text-bone">Shipping Address</h2>
                  <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label htmlFor="firstName" className={labelClass}>First Name *</label>
                        <input id="firstName" name="firstName" required value={formData.firstName} onChange={handleInputChange} className={fieldClass} />
                      </div>
                      <div>
                        <label htmlFor="lastName" className={labelClass}>Last Name *</label>
                        <input id="lastName" name="lastName" required value={formData.lastName} onChange={handleInputChange} className={fieldClass} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="address" className={labelClass}>Street Address *</label>
                      <input id="address" name="address" required value={formData.address} onChange={handleInputChange} className={fieldClass} />
                    </div>
                    <div>
                      <label htmlFor="address2" className={labelClass}>Apartment, Suite, Etc.</label>
                      <input id="address2" name="address2" value={formData.address2} onChange={handleInputChange} className={fieldClass} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label htmlFor="country" className={labelClass}>Country / Region *</label>
                      <select id="country" name="country" required value={formData.country} onChange={(e) => handleCountryChange(e.target.value)} className={`${fieldClass} h-[42px]`}>
                          {SHIPPING_COUNTRIES.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="city" className={labelClass}>Town / City *</label>
                        <input id="city" name="city" required value={formData.city} onChange={handleInputChange} className={fieldClass} />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label htmlFor="state" className={labelClass}>{formData.country === 'United States' ? 'State' : formData.country === 'Australia' ? 'State / Territory' : 'Province / Region'}</label>
                        {REGIONS[formData.country] ? (
                          <select id="state" name="state" value={formData.state} onChange={handleInputChange} className={`${fieldClass} h-[42px]`}>
                            <option value="">Select {formData.country === 'United States' ? 'State' : 'State / Territory'}</option>
                            {REGIONS[formData.country].map((region) => <option key={region} value={region}>{region}</option>)}
                          </select>
                        ) : <input id="state" name="state" value={formData.state} onChange={handleInputChange} className={fieldClass} />}
                      </div>
                      <div>
                        <label htmlFor="zipCode" className={labelClass}>{formData.country === 'United States' ? 'ZIP Code' : formData.country === 'United Kingdom' || formData.country === 'Australia' ? 'Postcode' : 'Postal Code'} *</label>
                        <input id="zipCode" name="zipCode" required value={formData.zipCode} onChange={handleInputChange} className={fieldClass} />
                      </div>
                    </div>
                    <h3 className="pt-2 font-display text-xl text-bone">Contact Details</h3>
                    <div>
                      <label htmlFor="email" className={labelClass}>Email *</label>
                      <input id="email" name="email" type="email" required value={formData.email} onChange={handleInputChange} className={fieldClass} />
                    </div>
                    <div>
                      <label htmlFor="phone" className={labelClass}>Phone *</label>
                      <input id="phone" name="phone" type="tel" required value={formData.phone} onChange={handleInputChange} className={fieldClass} />
                    </div>
                    <label className="flex items-center gap-3 border border-bone/15 bg-soot/50 px-4 py-3 text-sm text-bone/80">
                      <input type="checkbox" checked={billingSameAsShipping} onChange={(e) => setBillingSameAsShipping(e.target.checked)} className="h-4 w-4 accent-ember" />
                      <span>Billing address is the same as shipping address.</span>
                    </label>
                  </div>
                </div>

                {!billingSameAsShipping ? (
                  <div className="border border-bone/15 bg-charcoal-dark p-6">
                    <h2 className="font-display text-2xl text-bone">Billing Details</h2>
                    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {(['firstName', 'lastName', 'address', 'city', 'state', 'zipCode'] as const).map((key) => (
                        <div key={key}>
                          <label className={labelClass}>{({ firstName: 'First Name', lastName: 'Last Name', address: 'Street Address', city: 'Town / City', state: 'State / Region', zipCode: 'ZIP / Postal Code' })[key]} *</label>
                          <input required value={billingData[key]} onChange={(e) => setBillingData((current) => ({ ...current, [key]: e.target.value }))} className={fieldClass} />
                        </div>
                      ))}
                      <div className="md:col-span-2">
                        <label htmlFor="billingAddress2" className={labelClass}>Apartment, Suite, Etc.</label>
                        <input id="billingAddress2" value={billingData.address2} onChange={(e) => setBillingData((current) => ({ ...current, address2: e.target.value }))} className={fieldClass} />
                      </div>
                      <div className="md:col-span-2">
                        <label htmlFor="billingCountry" className={labelClass}>Country / Region *</label>
                        <select id="billingCountry" required value={billingData.country} onChange={(e) => setBillingData((current) => ({ ...current, country: e.target.value }))} className={`${fieldClass} h-[42px]`}>
                          {SHIPPING_COUNTRIES.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div className="border border-bone/15 bg-charcoal-dark p-6">
                  <h2 className="flex items-center gap-2 font-display text-2xl text-bone">
                    <Lock className="h-5 w-5 text-ember" />
                    Payment Information
                  </h2>
                  <p className="mt-4 text-sm leading-7 text-bone/70">
                    Choose your payment method below. Hosted methods will redirect to the processor. Manual methods will open payment instructions during checkout.
                  </p>

                  <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-bone/70">
                    <input
                      type="checkbox"
                      name="transactional_sms_consent"
                      defaultChecked={false}
                      className="mt-1 h-4 w-4 shrink-0 accent-ember"
                    />
                    <span>
                      By checking this box, you agree to receive transactional text messages from Comfort Giggles LLC about your payments (payment links and reminders). Reply STOP to opt out. Reply HELP for help. Message and data rates may apply. Message frequency may vary. Your mobile number will not be sold or shared with third parties. View our <Link href="/terms-and-conditions" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">Terms and Conditions</Link>. View our <Link href="/privacy-policy" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">Privacy Policy</Link>.
                    </span>
                  </label>

                  <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-bone/70">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 accent-ember"
                    />
                    <span>
                      By continuing, I agree to the{' '}
                      <Link href="/terms-and-conditions" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">
                        Terms &amp; Conditions
                      </Link>
                      ,{' '}
                      <Link href="/privacy-policy" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">
                        Privacy Policy
                      </Link>
                      ,{' '}
                      <Link href="/refund-return-policy" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">
                        Refund &amp; Return Policy
                      </Link>
                      , and{' '}
                      <Link href="/shipping-policy" className="font-medium text-ember underline underline-offset-2 hover:text-ember-dark">
                        Shipping Policy
                      </Link>
                      . I confirm my order and billing details are accurate.
                    </span>
                  </label>

                  {!acceptedTerms && (
                    <div className="mt-4 border border-bone/15 bg-soot px-4 py-3 text-xs leading-6 text-bone/60">
                      Accept the terms to continue with checkout.
                    </div>
                  )}

                  <div className="mt-5 rounded-2xl border border-bone/15 bg-soot/60 p-4">
                    {!sdkReady && !widgetError ? (
                      <div className="flex items-center gap-3 text-sm text-bone/70">
                        <Loader2 className="h-4 w-4 animate-spin text-ember" />
                        Loading secure payment methods...
                      </div>
                    ) : null}
                    <div id={WIDGET_ROOT_ID} />
                    {widgetError ? (
                      <div className="mt-4 border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {widgetError}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="sticky top-32 border border-bone/15 bg-charcoal-dark p-6">
                <h2 className="font-display text-2xl text-bone">Order Summary</h2>

                <ul className="mt-5 space-y-4 text-sm">
                  {cartItems.map((item) => {
                    const variation = item.product.categories?.find((c) => c.slug === 'variation' || c.slug === 'custom-candles')?.name;
                    const image = item.product.images?.[0]?.src;
                    return (
                      <li key={item.product.id} className="flex items-start gap-3">
                        <div className="relative h-16 w-16 flex-none overflow-hidden border border-bone/15 bg-soot">
                          {image ? (
                            <img src={image} alt={item.product.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] text-bone/40">No image</div>
                          )}
                          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ember px-1 text-[10px] font-bold text-charcoal">
                            {item.quantity}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-snug text-bone">{item.product.name}</p>
                          {variation && <p className="mt-0.5 text-xs text-bone/60">{variation}</p>}
                        </div>
                        <p className="flex-none font-medium text-bone">
                          {formatSelectedPrice(parseFloat(item.product.price) * item.quantity)}
                        </p>
                      </li>
                    );
                  })}
                </ul>

                <div className="my-4 h-px bg-bone/15" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-bone/70">
                    <span>Subtotal</span>
                    <span className="font-medium text-bone">{formatSelectedPrice(cartTotal)}</span>
                  </div>
                  <div className="flex justify-between text-bone/70">
                    <span>Shipping</span>
                    {qualifiesForFreeShipping ? (
                      <span className="font-medium text-ember">FREE</span>
                    ) : (
                      <span className="font-medium text-bone">{formatSelectedPrice(shippingCost)}</span>
                    )}
                  </div>
                </div>

                {qualifiesForFreeShipping ? (
                  <p className="mt-3 border border-ember/30 bg-ember/10 px-3 py-2 text-xs leading-5 text-ember">
                    You&apos;ve unlocked free delivery on this order.
                  </p>
                ) : (
                  <p className="mt-3 border border-bone/15 px-3 py-2 text-xs leading-5 text-bone/70">
                    Add <span className="font-semibold text-bone">{formatPrice(displayAmountToFreeShipping, activeCurrency)}</span> more to qualify for free delivery.
                  </p>
                )}

                <div className="my-4 h-px bg-bone/15" />

                <div className="flex justify-between text-lg">
                  <span className="font-display text-bone">Total</span>
                  <span className="font-display text-bone">{formatPrice(displayTotal, activeCurrency)}</span>
                </div>
                {activeCurrency !== 'USD' ? <p className="mt-3 text-xs leading-5 text-bone/60">Converted using the ECB reference rate{ratesDate ? ` dated ${ratesDate}` : ''}. Payment will be processed in {activeCurrency}.</p> : null}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
