import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { motion } from 'framer-motion';

import {
    ScanLine,
    Camera,
    CameraOff,
    Upload,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
    Ticket,
    UserRound,
    CalendarDays,
    MapPin,
    Armchair,
    RotateCcw
} from 'lucide-react';

import {
    ticketVerificationAPI
} from '../../services/ticketVerification';

import {
    eventAPI,
    getErrorMessage
} from '../../services/api';

import {
    formatDate,
    formatTime
} from '../../utils/formatters';

const SCANNER_ID = 'seatlock-ticket-scanner';

export default function TicketVerification() {

    const [events, setEvents] = useState([]);
    const [eventId, setEventId] = useState('');
    const [qrToken, setQrToken] = useState('');

    const [loadingEvents, setLoadingEvents] = useState(true);
    const [scanning, setScanning] = useState(false);
    const [busy, setBusy] = useState(false);

    const [ticket, setTicket] = useState(null);
    const [verified, setVerified] = useState(false);
    const [error, setError] = useState('');

    const scannerRef = useRef(null);
    const fileRef = useRef(null);
    const busyRef = useRef(false);
    const scannerBusyRef = useRef(false);
    const mountedRef = useRef(true);

    useEffect(() => {

        mountedRef.current = true;
        let active = true;

        async function loadEvents() {

            try {

                const allEvents = [];
                let page = 1;

                while (active) {

                    const response = await eventAPI.getAll({
                        page,
                        limit: 50
                    });

                    const data = response.data.data;

                    const list = Array.isArray(data)
                        ? data
                        : data?.events;

                    if (!Array.isArray(list)) {
                        throw new Error('Invalid event response');
                    }

                    allEvents.push(...list);

                    if (list.length < 50) break;

                    page++;
                }

                if (active) {
                    setEvents(allEvents);
                }

            } catch (err) {

                if (active) {
                    setError(getErrorMessage(err));
                }

            } finally {

                if (active) {
                    setLoadingEvents(false);
                }
            }
        }

        loadEvents();

        return () => {

            active = false;
            mountedRef.current = false;

            const scanner = scannerRef.current;

            if (scanner) {

                const cleanup = async () => {

                    try {

                        if (scanner.isScanning) {
                            await scanner.stop();
                        }

                        scanner.clear();

                    } catch {
                        // Scanner may already be stopped.
                    }
                };

                cleanup();
            }
        };

    }, []);

    async function stopCamera() {

        const scanner = scannerRef.current;

        try {

            if (scanner?.isScanning) {
                await scanner.stop();
            }

            scanner?.clear();

        } catch {

            // Camera may already be stopped.

        } finally {

            if (mountedRef.current) {
                setScanning(false);
            }
        }
    }

    async function inspectToken(value) {

        const token = String(value || '').trim();

        if (busyRef.current) return;

        setError('');
        setTicket(null);
        setVerified(false);

        if (!eventId) {

            setError('Please select an event first.');
            return;
        }

        if (!/^[a-f0-9]{64}$/i.test(token)) {

            setError('Invalid SeatLock QR ticket.');
            return;
        }

        busyRef.current = true;
        setBusy(true);
        setQrToken(token);

        try {

            const response =
                await ticketVerificationAPI.inspect({
                    qrToken: token,
                    eventId
                });

            if (mountedRef.current) {
                setTicket(response.data.data.ticket);
            }

        } catch (err) {

            if (mountedRef.current) {
                setError(getErrorMessage(err));
            }

        } finally {

            busyRef.current = false;

            if (mountedRef.current) {
                setBusy(false);
            }
        }
    }

    async function startCamera() {

        if (
            scannerBusyRef.current ||
            busyRef.current ||
            scanning
        ) return;

        if (!eventId) {

            setError('Please select an event first.');
            return;
        }

        scannerBusyRef.current = true;

        setError('');
        setTicket(null);
        setVerified(false);

        let detected = false;

        try {

            if (!scannerRef.current) {

                scannerRef.current =
                    new Html5Qrcode(SCANNER_ID);
            }

            const scanner = scannerRef.current;

            await scanner.start(

                {
                    facingMode: 'environment'
                },

                {
                    fps: 10,
                    qrbox: {
                        width: 220,
                        height: 220
                    }
                },

                async (decodedText) => {

                    if (detected) return;

                    detected = true;

                    await stopCamera();
                    await inspectToken(decodedText);
                },

                () => {
                    // Ignore frames without QR codes.
                }
            );

            if (!mountedRef.current) {

                await stopCamera();
                return;
            }

            setScanning(!detected);

        } catch {

            await stopCamera();

            if (mountedRef.current) {

                setError(
                    'Camera unavailable. Allow camera access or upload a QR image.'
                );
            }

        } finally {

            scannerBusyRef.current = false;
        }
    }

    async function handleUpload(e) {

        const file = e.target.files?.[0];

        e.target.value = '';

        if (!file || busyRef.current) return;

        if (!eventId) {

            setError('Please select an event first.');
            return;
        }

        if (scannerBusyRef.current) return;

        scannerBusyRef.current = true;

        setError('');
        setTicket(null);
        setVerified(false);

        let decodedText;

        try {

            await stopCamera();

            if (!scannerRef.current) {

                scannerRef.current =
                    new Html5Qrcode(SCANNER_ID);
            }

            decodedText =
                await scannerRef.current.scanFile(
                    file,
                    true
                );

            scannerRef.current.clear();

        } catch {

            setError(
                'No readable QR code found in this image.'
            );

        } finally {

            scannerBusyRef.current = false;
        }

        if (decodedText) {

            await inspectToken(decodedText);
        }
    }

    async function confirmEntry() {

        if (
            !ticket ||
            verified ||
            busyRef.current
        ) return;

        busyRef.current = true;

        setBusy(true);
        setError('');

        try {

            const response =
                await ticketVerificationAPI.confirmEntry({
                    qrToken,
                    eventId
                });

            if (mountedRef.current) {

                setTicket(response.data.data.ticket);
                setVerified(true);
                setQrToken('');
            }

        } catch (err) {

            if (mountedRef.current) {

                setError(getErrorMessage(err));
                setTicket(null);
                setQrToken('');
            }

        } finally {

            busyRef.current = false;

            if (mountedRef.current) {
                setBusy(false);
            }
        }
    }

    async function resetScanner() {

        await stopCamera();

        setTicket(null);
        setQrToken('');
        setVerified(false);
        setError('');
    }

    return (

        <div className="space-y-6">

            {/* Header */}

            <div className="glass-panel p-6">

                <div className="flex items-center gap-4">

                    <div className="w-14 h-14 rounded-2xl
                        bg-primary/15 flex items-center
                        justify-center"
                    >

                        <ScanLine
                            size={28}
                            className="text-primary-light"
                        />

                    </div>

                    <div>

                        <h2 className="text-2xl font-extrabold">
                            Ticket Verification
                        </h2>

                        <p className="text-muted text-sm mt-1">
                            Secure venue access and duplicate
                            entry prevention.
                        </p>

                    </div>

                </div>

            </div>

            <div className="grid lg:grid-cols-2 gap-6">

                {/* Scanner Panel */}

                <section className="glass-panel p-6">

                    <h3 className="text-lg font-bold mb-5">
                        Scan Customer Ticket
                    </h3>

                    <label className="text-sm font-semibold">
                        Select Event
                    </label>

                    <select
                        value={eventId}
                        disabled={
                            loadingEvents ||
                            scanning ||
                            busy
                        }
                        onChange={(e) => {

                            setEventId(e.target.value);
                            setTicket(null);
                            setVerified(false);
                            setQrToken('');
                            setError('');
                        }}
                        className="input-field w-full mt-2"
                    >

                        <option value="">
                            {loadingEvents
                                ? 'Loading events...'
                                : 'Choose an event'}
                        </option>

                        {events.map((event) => (

                            <option
                                key={event._id || event.id}
                                value={event._id || event.id}
                            >
                                {event.title} — {event.city}
                            </option>

                        ))}

                    </select>

                    {/* Camera View */}

                    <div className="relative rounded-2xl
                        overflow-hidden border border-white/10
                        bg-background mt-6 min-h-[260px]"
                    >

                        <div
                            id={SCANNER_ID}
                            className="w-full"
                        />

                        {!scanning && !busy && (

                            <div className="flex flex-col
                                items-center justify-center
                                py-14 text-muted"
                            >

                                <ScanLine
                                    size={65}
                                    className="text-primary-light
                                        opacity-70 mb-4"
                                />

                                <p className="font-semibold">
                                    Ready to scan
                                </p>

                                <p className="text-xs mt-2">
                                    Use camera or upload ticket QR
                                </p>

                            </div>

                        )}

                        {busy && (

                            <div className="flex items-center
                                justify-center gap-3 py-14"
                            >

                                <LoaderCircle
                                    className="animate-spin
                                        text-primary-light"
                                />

                                Verifying ticket...

                            </div>

                        )}

                    </div>

                    <div className="grid sm:grid-cols-2
                        gap-3 mt-5"
                    >

                        <button
                            type="button"
                            disabled={!eventId || busy}
                            onClick={
                                scanning
                                    ? stopCamera
                                    : startCamera
                            }
                            className="btn-primary
                                disabled:opacity-40"
                        >

                            {scanning ? (

                                <>
                                    <CameraOff size={18} />
                                    Stop Camera
                                </>

                            ) : (

                                <>
                                    <Camera size={18} />
                                    Start Camera
                                </>

                            )}

                        </button>

                        <button
                            type="button"
                            disabled={!eventId || busy}
                            onClick={() =>
                                fileRef.current?.click()
                            }
                            className="btn-secondary
                                disabled:opacity-40"
                        >

                            <Upload size={18} />
                            Upload QR

                        </button>

                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            onChange={handleUpload}
                            className="hidden"
                        />

                    </div>

                    {/* Manual Verification */}

                    <div className="border-t
                        border-white/10 mt-6 pt-5"
                    >

                        <label className="text-sm font-semibold">
                            Manual QR Token
                        </label>

                        <input
                            type="password"
                            value={qrToken}
                            disabled={busy || scanning}
                            autoComplete="off"
                            onChange={(e) => {

                                setQrToken(e.target.value);
                                setTicket(null);
                                setVerified(false);
                                setError('');
                            }}
                            placeholder="Paste decoded QR token"
                            className="input-field w-full mt-2"
                        />

                        <button
                            type="button"
                            disabled={
                                !eventId ||
                                !qrToken ||
                                busy ||
                                scanning
                            }
                            onClick={() =>
                                inspectToken(qrToken)
                            }
                            className="btn-secondary w-full
                                mt-3 disabled:opacity-40"
                        >

                            <ShieldCheck size={18} />
                            Validate Ticket

                        </button>

                    </div>

                </section>

                {/* Verification Result */}

                <section className="glass-panel p-6">

                    <h3 className="text-lg font-bold mb-5">
                        Verification Result
                    </h3>

                    {error && (

                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl p-5
                                bg-red-500/10
                                border border-red-500/30
                                text-red-400 mb-5"
                        >

                            <AlertCircle size={30} />

                            <h4 className="font-bold mt-3">
                                Verification Failed
                            </h4>

                            <p className="text-sm mt-2">
                                {error}
                            </p>

                        </motion.div>

                    )}

                    {!ticket && !error && (

                        <div className="flex flex-col
                            items-center justify-center
                            min-h-[350px] text-muted"
                        >

                            <ShieldCheck
                                size={65}
                                className="opacity-30 mb-5"
                            />

                            <p className="font-semibold">
                                Awaiting verification
                            </p>

                            <p className="text-sm mt-2
                                text-center"
                            >
                                Scan a ticket to view booking
                                and attendee information.
                            </p>

                        </div>

                    )}

                    {ticket && (

                        <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                        >

                            {/* Ticket Status */}

                            <div className="rounded-2xl
                                border border-success/30
                                bg-success/10 p-5 text-center"
                            >

                                <CheckCircle2
                                    size={48}
                                    className="text-success
                                        mx-auto mb-3"
                                />

                                <h3 className="text-xl
                                    font-extrabold text-success"
                                >

                                    {verified
                                        ? 'Entry Approved'
                                        : 'Valid Ticket'}

                                </h3>

                                <p className="text-xs
                                    text-muted mt-2"
                                >

                                    {verified
                                        ? 'Ticket successfully marked as used.'
                                        : 'Ticket is eligible for entry.'}

                                </p>

                            </div>

                            {/* Ticket Details */}

                            <div className="space-y-4 mt-6">

                                <Detail
                                    icon={Ticket}
                                    label="Ticket Reference"
                                    value={
                                        ticket.ticketReference
                                    }
                                />

                                <Detail
                                    icon={Ticket}
                                    label="Booking Reference"
                                    value={
                                        ticket.booking
                                            ?.bookingReference
                                    }
                                />

                                <Detail
                                    icon={UserRound}
                                    label="Customer"
                                    value={ticket.user?.name}
                                />

                                <Detail
                                    icon={CalendarDays}
                                    label="Event"
                                    value={ticket.event?.title}
                                />

                                <Detail
                                    icon={MapPin}
                                    label="Venue"
                                    value={[
                                        ticket.event?.venue,
                                        ticket.event?.city
                                    ].filter(Boolean).join(', ')}
                                />

                                <Detail
                                    icon={CalendarDays}
                                    label="Event Date"
                                    value={
                                        ticket.event?.eventDate
                                            ? formatDate(
                                                ticket.event.eventDate
                                            )
                                            : '—'
                                    }
                                />

                                <Detail
                                    icon={Armchair}
                                    label="Reserved Seats"
                                    value={
                                        ticket.booking?.seats
                                            ?.map(
                                                (seat) =>
                                                    seat.seatNumber
                                            )
                                            .join(', ')
                                    }
                                />

                                <Detail
                                    icon={ShieldCheck}
                                    label="Ticket Status"
                                    value={ticket.status}
                                />

                                {verified && ticket.usedAt && (

                                    <Detail
                                        icon={CheckCircle2}
                                        label="Entry Time"
                                        value={
                                            `${formatDate(
                                                ticket.usedAt
                                            )} ${formatTime(
                                                ticket.usedAt
                                            )}`
                                        }
                                    />

                                )}

                            </div>

                            {!verified && (

                                <div className="mt-6">

                                    <p className="text-xs
                                        text-warning mb-3"
                                    >
                                        Confirming entry consumes
                                        this ticket for all seats
                                        in the booking.
                                    </p>

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={confirmEntry}
                                        className="btn-primary
                                            w-full
                                            disabled:opacity-40"
                                    >

                                        {busy ? (

                                            <LoaderCircle
                                                size={18}
                                                className="animate-spin"
                                            />

                                        ) : (

                                            <ShieldCheck
                                                size={18}
                                            />

                                        )}

                                        Confirm Entry

                                    </button>

                                </div>

                            )}

                        </motion.div>

                    )}

                    <button
                        type="button"
                        disabled={busy}
                        onClick={resetScanner}
                        className="btn-secondary
                            w-full mt-5"
                    >

                        <RotateCcw size={17} />
                        Scan Another Ticket

                    </button>

                </section>

            </div>

            {/* Security Information */}

            <div className="glass-panel p-5
                flex items-start gap-4"
            >

                <ShieldCheck
                    size={25}
                    className="text-primary-light shrink-0"
                />

                <div>

                    <h4 className="font-bold text-sm">
                        Concurrency-Safe Entry Validation
                    </h4>

                    <p className="text-xs text-muted mt-2">
                        Ticket entry is confirmed through an atomic
                        database status update. Once consumed,
                        the same ticket cannot be used again,
                        including simultaneous verification
                        requests from multiple entry gates.
                    </p>

                </div>

            </div>

        </div>
    );
}

function Detail({ icon: Icon, label, value }) {

    return (

        <div className="flex items-center gap-3
            border-b border-white/5 pb-3"
        >

            <div className="w-10 h-10 rounded-xl
                bg-primary/10 flex items-center
                justify-center shrink-0"
            >

                <Icon
                    size={18}
                    className="text-primary-light"
                />

            </div>

            <div className="min-w-0">

                <p className="text-xs text-muted">
                    {label}
                </p>

                <p className="text-sm font-semibold
                    break-words mt-1"
                >
                    {value || '—'}
                </p>

            </div>

        </div>
    );
}