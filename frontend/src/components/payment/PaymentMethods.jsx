
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';

import {
  Smartphone,
  CreditCard,
  Landmark,
  QrCode,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  Clock3,
  LoaderCircle,
  ChevronDown,
} from 'lucide-react';

export const paymentMethods = [
  {
    id: 'UPI',
    icon: Smartphone,
    title: 'UPI Payment',
    description: 'Scan QR or enter UPI ID',
  },
  {
    id: 'CARD',
    icon: CreditCard,
    title: 'Credit / Debit Card',
    description: 'Visa and Mastercard',
  },
  {
    id: 'NET_BANKING',
    icon: Landmark,
    title: 'Net Banking',
    description: 'Pay using your preferred bank',
  },
];

const upiApps = [
  { id: 'GPAY', name: 'Google Pay', logo: 'google-pay.svg' },
  { id: 'PHONEPE', name: 'PhonePe', logo: 'phonepe.svg' },
  { id: 'PAYTM', name: 'Paytm', logo: 'paytm.svg' },
  { id: 'BHIM', name: 'BHIM', logo: 'bhim.svg' },
];

const cards = [
  {
    id: 'VISA_TEST',
    name: 'Visa',
    logo: 'visa.svg',
    number: '4242',
    gradient: 'from-indigo-950 to-blue-700',
  },
  {
    id: 'MASTERCARD_TEST',
    name: 'Mastercard',
    logo: 'mastercard.svg',
    number: '4444',
    gradient: 'from-slate-900 to-purple-800',
  },
];

const banks = [
  { id: 'SBI', name: 'State Bank of India', logo: 'sbi.svg' },
  { id: 'HDFC', name: 'HDFC Bank', logo: 'hdfc.svg' },
  { id: 'ICICI', name: 'ICICI Bank', logo: 'icici.svg' },
  { id: 'AXIS', name: 'Axis Bank', logo: 'axis.svg' },
  { id: 'KOTAK', name: 'Kotak Mahindra Bank' },
  { id: 'BOB', name: 'Bank of Baroda' },
  { id: 'PNB', name: 'Punjab National Bank' },
  { id: 'INDUSIND', name: 'IndusInd Bank' },
];

export const initialPaymentDetails = {
  method: '',
  upiMode: 'QR',
  upiApp: '',
  upiId: '',
  testCard: '',
  bank: '',
  customerId: '',
};

export function validatePaymentDetails(details) {
  if (!details.method) {
    return 'Please select a payment method.';
  }

  if (details.method === 'UPI') {
    if (details.upiMode === 'QR') {
      return '';
    }

    if (!upiApps.some(app => app.id === details.upiApp)) {
      return 'Please select a UPI application.';
    }

    if (!/^[a-zA-Z0-9._-]+@demo$/.test(details.upiId.trim())) {
      return 'Enter a valid demo UPI ID, such as customer@demo.';
    }
  }

  if (details.method === 'CARD') {
    if (!cards.some(card => card.id === details.testCard)) {
      return 'Please select a test card.';
    }
  }

  if (details.method === 'NET_BANKING') {
    if (!banks.some(bank => bank.id === details.bank)) {
      return 'Please select your bank.';
    }

    if (!/^DEMO[A-Z0-9]{4,16}$/.test(
      details.customerId.trim().toUpperCase()
    )) {
      return 'Enter a valid demo customer ID.';
    }
  }

  return '';
}

export function getPaymentMethodLabel(details) {
  if (details.method === 'UPI') {
    if (details.upiMode === 'QR') {
      return 'UPI Scan & Pay';
    }

    return upiApps.find(
      app => app.id === details.upiApp
    )?.name || 'UPI Payment';
  }

  if (details.method === 'CARD') {
    return cards.find(
      card => card.id === details.testCard
    )?.name || 'Card Payment';
  }

  if (details.method === 'NET_BANKING') {
    return banks.find(
      bank => bank.id === details.bank
    )?.name || 'Net Banking';
  }

  return 'Not selected';
}

function BrandLogo({ file, name, className = '' }) {
  return (
    <div className={`bg-white rounded-lg flex items-center
      justify-center p-2 ${className}`}>
      <img
        src={`/logos/${file}`}
        alt={name}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

function formatAmount(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(amount) || 0);
}

function formatTimer(seconds) {
  const value = Math.max(0, Math.ceil(seconds || 0));

  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(
    value % 60
  ).padStart(2, '0')}`;
}

export default function PaymentMethods({
  details,
  onChange,
  disabled = false,
  error,
  simulateFailure,
  onSimulateFailureChange,
  amount = 0,
  reservationId = '',
  expiresAt = '',
  remaining = 0,
}) {
  const [qrImage, setQrImage] = useState('');
  const [qrError, setQrError] = useState('');

  const reference = reservationId
    ? `DEMO-${reservationId.slice(-10).toUpperCase()}`
    : '';

  function update(field, value) {
    onChange({
      ...details,
      [field]: value,
    });
  }

  useEffect(() => {
    let cancelled = false;

    setQrImage('');
    setQrError('');

    if (
      details.method !== 'UPI' ||
      details.upiMode !== 'QR' ||
      !reservationId ||
      Number(amount) <= 0
    ) {
      return;
    }

    const payload = JSON.stringify({
      type: 'SEATLOCK_DEMO_PAYMENT',
      merchant: 'SeatLock',
      reservationId,
      reference,
      amount: Number(amount),
      currency: 'INR',
      expiresAt,
      payable: false,
    });

    QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#111111',
        light: '#ffffff',
      },
    })
      .then(image => {
        if (!cancelled) setQrImage(image);
      })
      .catch(() => {
        if (!cancelled) {
          setQrError('Unable to generate demo payment QR.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    details.method,
    details.upiMode,
    reservationId,
    reference,
    amount,
    expiresAt,
  ]);

  const upiValid = /^[a-zA-Z0-9._-]+@demo$/.test(
    details.upiId.trim()
  );

  return (
    <section
      id="payment-methods"
      className="glass-panel p-5 md:p-6"
    >
      <div className="flex items-center justify-between
        gap-3 mb-5">
        <div>
          <h2 className="text-xl font-extrabold">
            Payment Method
          </h2>

          <p className="text-xs text-muted mt-1">
            Choose how you would like to pay
          </p>
        </div>

        <ShieldCheck
          size={23}
          className="text-success"
        />
      </div>

      <fieldset disabled={disabled} className="space-y-3">

        {paymentMethods.map(method => {
          const Icon = method.icon;
          const selected = details.method === method.id;

          return (
            <div
              key={method.id}
              className={`rounded-xl border overflow-hidden
                transition-colors ${
                  selected
                    ? 'border-primary/60 bg-primary/5'
                    : 'border-white/10 bg-background'
                }`}
            >
              <button
                type="button"
                aria-expanded={selected}
                onClick={() => update('method', method.id)}
                className="w-full flex items-center
                  gap-4 p-4 text-left"
              >
                <div className={`w-11 h-11 rounded-xl
                  flex items-center justify-center ${
                    selected
                      ? 'bg-primary/20 text-primary-light'
                      : 'bg-white/5 text-muted'
                  }`}>
                  <Icon size={22} />
                </div>

                <div className="flex-1">
                  <p className="font-bold">
                    {method.title}
                  </p>

                  <p className="text-xs text-muted mt-1">
                    {method.description}
                  </p>
                </div>

                {selected ? (
                  <CheckCircle2
                    size={20}
                    className="text-primary-light"
                  />
                ) : (
                  <ChevronDown
                    size={18}
                    className="text-muted"
                  />
                )}
              </button>

              <AnimatePresence initial={false}>
                {selected && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 pt-0 space-y-4">

                      {/* UPI PAYMENT */}

                      {method.id === 'UPI' && (
                        <>
                          <div className="grid grid-cols-2
                            gap-2 bg-background p-1.5
                            rounded-xl border border-white/10">

                            <button
                              type="button"
                              onClick={() => update('upiMode', 'QR')}
                              className={`flex items-center
                                justify-center gap-2 p-3
                                rounded-lg text-xs font-bold
                                transition-all ${
                                  details.upiMode === 'QR'
                                    ? 'bg-primary text-white'
                                    : 'text-muted hover:text-white'
                                }`}
                            >
                              <QrCode size={17} />
                              Scan QR Code
                            </button>

                            <button
                              type="button"
                              onClick={() => update('upiMode', 'ID')}
                              className={`flex items-center
                                justify-center gap-2 p-3
                                rounded-lg text-xs font-bold
                                transition-all ${
                                  details.upiMode === 'ID'
                                    ? 'bg-primary text-white'
                                    : 'text-muted hover:text-white'
                                }`}
                            >
                              <Smartphone size={17} />
                              Enter UPI ID
                            </button>

                          </div>

                          {/* SCAN AND PAY */}

                          {details.upiMode === 'QR' && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="rounded-xl bg-background
                                border border-white/10
                                p-5 text-center"
                            >
                              <p className="font-bold text-base">
                                Scan & Pay
                              </p>

                              <p className="text-xs text-muted mt-2">
                                Scan the demo payment QR
                                using your phone camera
                              </p>

                              <div className="relative mx-auto
                                w-48 h-48 mt-5 bg-white
                                rounded-xl p-2 flex items-center
                                justify-center">

                                {qrError ? (
                                  <p className="text-xs text-red-600">
                                    {qrError}
                                  </p>
                                ) : qrImage ? (
                                  <img
                                    src={qrImage}
                                    alt="SeatLock demo payment QR"
                                    className="w-full h-full
                                      object-contain"
                                  />
                                ) : (
                                  <LoaderCircle
                                    className="animate-spin text-black"
                                    size={28}
                                  />
                                )}

                                {remaining <= 0 && (
                                  <div className="absolute inset-0
                                    rounded-xl bg-black/85
                                    flex items-center justify-center
                                    text-white font-bold">
                                    QR Expired
                                  </div>
                                )}

                              </div>

                              <p className="text-3xl font-extrabold mt-4">
                                {formatAmount(amount)}
                              </p>

                              <p className="text-sm text-muted mt-2">
                                Pay to SeatLock
                              </p>

                              <p className="text-[11px]
                                text-muted mt-2">
                                Ref: {reference}
                              </p>

                              <div className="inline-flex
                                items-center gap-2 mt-4
                                bg-warning/10 text-warning
                                px-3 py-2 rounded-lg text-xs">

                                <Clock3 size={15} />

                                Expires in {formatTimer(remaining)}

                              </div>

                              <p className="text-sm font-semibold text-muted mt-5">
                              Scan using any UPI app
                              </p>

                              <div className="grid grid-cols-4
                                gap-3 mt-5 max-w-xs mx-auto">

                                {upiApps.map(app => (
                                  <div key={app.id}>
                                    <BrandLogo
                                      file={app.logo}
                                      name={app.name}
                                      className="h-10"
                                    />

                                    <p className="text-[10px]
                                      text-muted mt-1">
                                      {app.name}
                                    </p>
                                  </div>
                                ))}

                              </div>

                              <p className="text-[11px]
                                text-muted mt-5">
                                Demo QR only. No real UPI transaction
                                will be initiated.
                              </p>

                              <p className="text-xs
                                text-primary-light mt-2">
                                Use the Pay button to simulate
                                payment confirmation.
                              </p>

                            </motion.div>
                          )}

                          {/* UPI ID PAYMENT */}

                          {details.upiMode === 'ID' && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="space-y-4"
                            >
                              <p className="text-xs font-semibold
                                text-muted">
                                Choose your UPI application
                              </p>

                              <div className="grid grid-cols-2
                                sm:grid-cols-4 gap-3">

                                {upiApps.map(app => (
                                  <motion.button
                                    key={app.id}
                                    type="button"
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() =>
                                      update('upiApp', app.id)
                                    }
                                    className={`relative p-3
                                      rounded-xl border
                                      transition-all ${
                                        details.upiApp === app.id
                                          ? 'border-primary bg-primary/10'
                                          : 'border-white/10 bg-background'
                                      }`}
                                  >
                                    <BrandLogo
                                      file={app.logo}
                                      name={app.name}
                                      className="h-11"
                                    />

                                    <p className="text-xs font-semibold mt-3">
                                      {app.name}
                                    </p>

                                    {details.upiApp === app.id && (
                                      <CheckCircle2
                                        size={15}
                                        className="absolute top-1 right-1
                                          text-primary-light"
                                      />
                                    )}

                                  </motion.button>
                                ))}

                              </div>

                              <label className="block text-xs font-semibold">
                                Enter UPI ID

                                <input
                                  type="text"
                                  value={details.upiId}
                                  onChange={e =>
                                    update('upiId', e.target.value)
                                  }
                                  placeholder="customer@demo"
                                  autoComplete="off"
                                  className="input-field w-full mt-2"
                                />
                              </label>

                              <div className="flex flex-wrap
                                items-center justify-between gap-2">

                                <button
                                  type="button"
                                  onClick={() =>
                                    update('upiId', 'customer@demo')
                                  }
                                  className="text-xs
                                    text-primary-light font-semibold"
                                >
                                  Use demo UPI ID
                                </button>

                                {upiValid && (
                                  <span className="flex items-center
                                    gap-1 text-xs text-success">
                                    <CheckCircle2 size={14} />
                                    Valid demo format
                                  </span>
                                )}

                              </div>

                            </motion.div>
                          )}
                        </>
                      )}

                      {/* CARD PAYMENT */}

                      {method.id === 'CARD' && (
                        <>
                          <p className="text-xs text-muted">
                            Select a demo payment card
                          </p>

                          <div className="grid sm:grid-cols-2 gap-3">

                            {cards.map(card => (
                              <motion.button
                                key={card.id}
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={() =>
                                  update('testCard', card.id)
                                }
                                className={`relative rounded-xl
                                  p-4 text-left bg-gradient-to-br
                                  ${card.gradient} border ${
                                    details.testCard === card.id
                                      ? 'border-primary-light'
                                      : 'border-white/10'
                                  }`}
                              >
                                <div className="flex
                                  justify-between items-center">

                                  <div className="w-8 h-6
                                    rounded bg-amber-200/80" />

                                  <BrandLogo
                                    file={card.logo}
                                    name={card.name}
                                    className="w-16 h-9"
                                  />

                                </div>

                                <p className="font-mono text-sm
                                  tracking-widest mt-7">
                                  •••• •••• •••• {card.number}
                                </p>

                                <div className="flex
                                  justify-between mt-5">

                                  <div>
                                    <p className="text-[9px] text-white/60">
                                      CARD HOLDER
                                    </p>

                                    <p className="text-xs mt-1">
                                      DEMO CUSTOMER
                                    </p>
                                  </div>

                                  <div>
                                    <p className="text-[9px] text-white/60">
                                      EXPIRES
                                    </p>

                                    <p className="text-xs mt-1">
                                      12/30
                                    </p>
                                  </div>

                                </div>

                                {details.testCard === card.id && (
                                  <CheckCircle2
                                    size={18}
                                    className="absolute top-2 left-2
                                      text-success"
                                  />
                                )}

                              </motion.button>
                            ))}

                          </div>

                          <p className="text-xs text-muted">
                            Preconfigured test cards only.
                            No real card details are required.
                          </p>
                        </>
                      )}

                      {/* NET BANKING */}

                      {method.id === 'NET_BANKING' && (
                        <>
                          <p className="text-xs text-muted">
                            Popular banks
                          </p>

                          <div className="grid grid-cols-2
                            sm:grid-cols-4 gap-3">

                            {banks.filter(bank => bank.logo)
                              .map(bank => (
                                <motion.button
                                  key={bank.id}
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => update('bank', bank.id)}
                                  className={`rounded-xl border p-3 ${
                                    details.bank === bank.id
                                      ? 'border-primary bg-primary/10'
                                      : 'border-white/10 bg-background'
                                  }`}
                                >
                                  <BrandLogo
                                    file={bank.logo}
                                    name={bank.name}
                                    className="h-11"
                                  />

                                  <p className="text-[11px] mt-2">
                                    {bank.name}
                                  </p>

                                </motion.button>
                              ))}

                          </div>

                          <label className="block text-xs font-semibold">
                            Select bank

                            <select
                              value={details.bank}
                              onChange={e =>
                                update('bank', e.target.value)
                              }
                              className="input-field w-full mt-2"
                            >
                              <option value="">
                                Choose your bank
                              </option>

                              {banks.map(bank => (
                                <option key={bank.id} value={bank.id}>
                                  {bank.name}
                                </option>
                              ))}
                            </select>

                          </label>

                          <label className="block text-xs font-semibold">
                            Demo Customer ID

                            <input
                              value={details.customerId}
                              onChange={e =>
                                update(
                                  'customerId',
                                  e.target.value.toUpperCase()
                                )
                              }
                              placeholder="DEMOUSER01"
                              autoComplete="off"
                              className="input-field w-full mt-2"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              update('customerId', 'DEMOUSER01')
                            }
                            className="text-xs text-primary-light"
                          >
                            Use demo customer ID
                          </button>
                        </>
                      )}

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2
              rounded-xl bg-red-500/10
              border border-red-500/20
              p-3 text-xs text-red-400"
          >
            <AlertCircle size={17} className="shrink-0" />
            {error}
          </div>
        )}

        <div className="rounded-xl bg-warning/5
          border border-warning/20 p-4 mt-5">

          <div className="flex items-center gap-2
            text-warning text-xs font-bold">

            <ShieldCheck size={17} />
            Demo Payment Environment

          </div>

          <p className="text-xs text-muted mt-2 leading-relaxed">
            All payment methods are simulated.
            No real money is deducted and no banking
            credentials are collected.
          </p>

          <label className="flex items-center gap-3
            text-xs text-muted mt-4 cursor-pointer">

            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={e =>
                onSimulateFailureChange(e.target.checked)
              }
              className="accent-purple-500"
            />

            Simulate payment failure (testing)

          </label>

        </div>

      </fieldset>
    </section>
  );
}
