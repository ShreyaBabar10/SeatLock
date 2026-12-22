
# SeatLock

### High-Concurrency Ticketing Platform

A scalable, high-concurrency event ticketing platform leveraging the MERN stack, designed to ensure booking consistency, prevent double bookings, and handle concurrent user traffic through atomic seat locking, real-time inventory synchronization, time-bound reservations, and asynchronous processing.

## Project Overview

SeatLock addresses the challenges of concurrent event ticket booking, where multiple users may attempt to reserve the same seat simultaneously.

The platform combines database-level concurrency control, time-bound reservations, transactional payment processing, and asynchronous ticket generation to maintain booking consistency across multiple backend instances.

## Key Features

### Customer Portal

- Secure registration and JWT-based authentication.
- Event discovery, search, and category-based filtering.
- Interactive seat selection with real-time availability.
- Standard, Premium, and VIP seating categories.
- Five-minute seat reservation timer.
- Automatic release of expired reservations.
- Simulated UPI, card, and net banking payments.
- Booking confirmation and downloadable QR codes.
- Personal booking history.

### Administrator Portal

- Role-based administrator access.
- Event creation and automatic seat inventory generation.
- Seat occupancy and booking analytics.
- Customer booking and payment monitoring.
- QR verification through camera scanning or image upload.
- Event-specific ticket validation.
- Duplicate ticket entry prevention.

### Technical Features

- Atomic seat locking using MongoDB conditional updates.
- Transaction-based multi-seat reservations.
- Idempotent reservation and payment processing.
- Horizontal application scaling using multiple API instances.
- Nginx-based load balancing.
- Redis-backed real-time inventory synchronization.
- Transactional outbox pattern.
- SQS-compatible asynchronous message processing.
- Idempotent ticket generation.
- Retry handling and dead-letter queue.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| UI and Animation | Framer Motion, Lucide React |
| Data Visualization | Recharts |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Input Validation | Zod |
| Real-Time Communication | Socket.IO |
| Cross-Instance Communication | Redis Pub/Sub |
| Message Queue | ElasticMQ, AWS SDK for SQS |
| Load Balancing | Nginx |
| Containerization | Docker, Docker Compose |
| QR Generation | QRCode |
| QR Verification | html5-qrcode |
| AI Development Assistant | Code0 |

## System Architecture

```mermaid
flowchart TD
    C[Customer Portal] --> F[React Frontend]
    A[Administrator Portal] --> F

    F --> N[Nginx Load Balancer]

    N --> API1[API Instance 1]
    N --> API2[API Instance 2]
    N --> API3[API Instance 3]

    API1 --> DB[(MongoDB Atlas)]
    API2 --> DB
    API3 --> DB

    API1 <--> R[(Redis Pub/Sub)]
    API2 <--> R
    API3 <--> R

    DB --> O[Outbox Publishers]
    O --> Q[ElasticMQ - SQS Compatible Queue]
    Q --> W[Ticket Worker]
    W --> DB
    Q --> D[Dead Letter Queue]
```

The application uses three containerized backend instances behind an Nginx load balancer. All instances share the same MongoDB database, ensuring that seat ownership is controlled at the database level rather than through instance-specific memory.

Redis enables cross-instance Socket.IO communication, while the message queue decouples booking confirmation from ticket generation.

## Concurrency Control Mechanism

SeatLock uses atomic conditional database updates and MongoDB transactions to prevent conflicting seat reservations.

When multiple users attempt to reserve the same seat:

1. The backend validates the requested event and seats.
2. Seat availability is checked within a database transaction.
3. The server calculates the reservation amount.
4. Available seats are conditionally transitioned to HELD.
5. A reservation is created with a five-minute expiration.
6. Conflicting requests are rejected.
7. If any requested seat cannot be reserved, the entire transaction is rolled back.

The database acts as the authoritative source of seat ownership across all backend instances.

### Seat Lifecycle

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE
    AVAILABLE --> HELD: Reserve
    HELD --> BOOKED: Payment successful
    HELD --> AVAILABLE: Reservation expired
    HELD --> AVAILABLE: Reservation cancelled
    HELD --> AVAILABLE: Payment failed
```

Expired reservations are preserved for historical tracking, while their seats are released through a background expiry job.

## Reservation and Payment Workflow

```mermaid
sequenceDiagram
    participant U as Customer
    participant A as Backend API
    participant D as MongoDB
    participant Q as Message Queue
    participant W as Ticket Worker

    U->>A: Select and reserve seats
    A->>D: Atomic reservation transaction
    D-->>A: Seats held
    A-->>U: Reservation with five-minute timer

    U->>A: Submit simulated payment
    A->>D: Payment and booking transaction
    D-->>A: Booking and outbox committed
    A-->>U: Booking confirmation

    A->>Q: Publish booking event
    Q->>W: Deliver booking event
    W->>D: Generate and persist ticket
    U->>A: Request ticket
    A-->>U: QR ticket
```

Successful payment processing updates the reservation, seats, payment, booking, and outbox records within a single transaction.

Idempotency keys protect against repeated reservation and payment requests.

Failed payments release the reserved seats, while expired reservations cannot be confirmed.

All payment methods are simulated and do not initiate real financial transactions.

## Asynchronous Ticket Generation

The transactional outbox pattern ensures that booking confirmation and its corresponding event are persisted together.

The asynchronous workflow consists of:

1. Booking confirmation and outbox event creation.
2. Atomic claiming of pending outbox events.
3. Publishing booking events to the SQS-compatible queue.
4. Message consumption by a dedicated ticket worker.
5. Unique QR ticket generation.
6. Message acknowledgment after successful processing.

Unique database constraints prevent duplicate ticket generation when messages are delivered more than once.

ElasticMQ provides a local SQS-compatible environment without requiring an AWS account.

## Real-Time Inventory Synchronization

Socket.IO provides real-time seat inventory change notifications.

Redis Pub/Sub distributes these notifications across backend instances, allowing connected clients to refresh seat availability after reservation, cancellation, expiration, or payment confirmation.

Database transactions remain responsible for booking correctness.

## QR Ticket Verification

Each confirmed booking receives a QR ticket containing a cryptographically generated token.

```mermaid
flowchart TD
    A[Scan or Upload QR] --> B[Validate Token]
    B --> C[Verify Event and Booking]
    C --> D{Ticket VALID?}
    D -->|No| E[Reject Entry]
    D -->|Yes| F[Display Ticket Details]
    F --> G[Administrator Confirms Entry]
    G --> H[Atomic VALID to USED Update]
    H --> I{Update Successful?}
    I -->|Yes| J[Entry Approved]
    I -->|No| E
```

Ticket verification is restricted to administrators.

An atomic conditional update prevents a consumed ticket from being successfully used again.

## Database Design

| Collection | Responsibility |
|---|---|
| users | User authentication and roles |
| events | Event information and configuration |
| seats | Seat inventory and reservation locks |
| reservations | Temporary seat reservations |
| payments | Simulated payment records |
| bookings | Confirmed booking information |
| tickets | QR tickets and entry status |
| outboxes | Asynchronous event publication |

Unique indexes, conditional updates, and replica-set transactions are used to maintain data consistency.

## Project Structure

```text
SeatLock/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── queues/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── workers/
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/
│   ├── tests/
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── .env.example
├── docker/
│   ├── elasticmq/
│   └── nginx/
├── screenshots/
├── docker-compose.yml
├── .gitignore
├── CODE0_USAGE.md
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js 24
- npm
- Git
- Docker Desktop
- Docker Compose
- MongoDB Atlas account with replica-set database access

### 1. Clone the Repository

```bash
git clone https://github.com/ShreyaBabar10/SeatLock.git
cd SeatLock
```

### 2. Configure Backend Environment

Create `backend/.env` using `backend/.env.example`.

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=local
AWS_SECRET_ACCESS_KEY=local

SQS_ENDPOINT=http://localhost:9324
SQS_QUEUE_NAME=seatlock-booking-confirmed

REDIS_URL=redis://localhost:6379
```

Configure MongoDB Atlas network access and database credentials.

Generate a secure JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Never commit actual credentials or environment files.

### 3. Start Backend Infrastructure

From the root directory:

```bash
docker compose up -d --build
```

Verify running containers:

```bash
docker compose ps
```

API health endpoint:

```text
http://localhost:8080/api/health
```

### 4. Configure Frontend Environment

Create `frontend/.env` using `frontend/.env.example`.

```env
VITE_API_URL=http://localhost:8080/api
VITE_SOCKET_URL=http://localhost:8080
```

### 5. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the application:

```text
http://localhost:5173
```

### 6. Administrator Setup

Register an account through the application.

Using authorized database access, update the account role from `user` to `admin`.

Sign in again to access the administrator dashboard and create events.

## Service Endpoints

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Nginx API Gateway | http://localhost:8080 |
| API Health | http://localhost:8080/api/health |
| ElasticMQ API | http://localhost:9324 |
| ElasticMQ Dashboard | http://localhost:9325 |
| Redis | localhost:6379 |

## REST API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| GET | /api/events | Public |
| GET | /api/events/:id | Public |
| GET | /api/events/:id/seats | Public |
| POST | /api/events | Admin |
| POST | /api/reservations | Customer |
| GET | /api/reservations/:id | Customer |
| DELETE | /api/reservations/:id | Customer |
| POST | /api/payments | Customer |
| GET | /api/bookings | Customer |
| GET | /api/bookings/:id | Customer |
| GET | /api/tickets | Customer |
| GET | /api/tickets/booking/:bookingId | Customer |
| GET | /api/admin/bookings | Admin |
| POST | /api/admin/tickets/inspect | Admin |
| POST | /api/admin/tickets/confirm-entry | Admin |

## Testing and Results

### Concurrency Testing

Custom test runners were developed to evaluate simultaneous reservation requests, payment confirmation requests, and QR ticket entry requests.

The following baseline results were recorded during single-instance backend testing.

| Metric | Seat Reservation | Payment Confirmation |
|---|---:|---:|
| Concurrent requests | 100 | 100 |
| Successful requests | 1 | 1 |
| Rejected conflicts | 99 | 99 |
| Unexpected errors | 0 | 0 |
| Duplicate successful operations | 0 | 0 |
| Total duration | 14.02 s | 13.00 s |
| Average latency | 13,332.21 ms | 12,451.34 ms |
| P95 latency | 13,996.97 ms | 12,970.82 ms |
| Requests per second | 7.13 | 7.69 |

These results demonstrate concurrency correctness under the tested workload. They are not production-scale performance benchmarks.

The tests used overlapping requests from a single authenticated customer account.

### Functional Testing

| Test Scenario | Status |
|---|---|
| User registration and authentication | Passed |
| Event creation and seat generation | Passed |
| Concurrent seat reservation | Passed |
| Reservation idempotency | Passed |
| Reservation expiration and seat release | Passed |
| Successful simulated payment | Passed |
| Failed payment handling | Passed |
| Expired reservation payment rejection | Passed |
| Concurrent payment confirmation | Passed |
| Outbox event publishing | Passed |
| Asynchronous QR ticket generation | Passed |
| Sequential duplicate QR entry rejection | Passed |
| Multi-instance backend deployment | Passed |
| API gateway health check | Passed |
| Distributed reservation testing | Passed |
| Distributed payment testing | Passed |
| Concurrent QR entry testing | Passed |

### Running Test Scripts

Install backend dependencies:

```bash
cd backend
npm install
```

Set a valid customer JWT in the `TEST_TOKEN` environment variable before running:

```bash
node tests/concurrency.test-runner.js
node tests/payment-concurrency.test-runner.js
```

Set a valid administrator JWT in the `ADMIN_TEST_TOKEN` environment variable before running:

```bash
node tests/ticket-concurrency.test-runner.js
```

Tests must be executed against an isolated development database because they modify reservation, booking, and ticket records.

## Security and Reliability

- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based authorization.
- Server-side input validation.
- Reservation and booking ownership checks.
- Server-side pricing calculations.
- Authentication rate limiting.
- Cryptographically generated QR tokens.
- Atomic database operations.
- Idempotent request processing.
- Environment-based secret management.
- Centralized error handling.

## Application Screenshots

### Customer Portal

#### Homepage

![SeatLock Homepage](screenshots/homepage.png)

#### Event Discovery and Browsing

![Explore Events](screenshots/events.png)

![Event Browsing](screenshots/events1.png)

#### Interactive Seat Selection

Interactive seating map with real-time seat availability, seating categories, and reservation controls.

![Interactive Seat Selection](screenshots/seat-selection.png.png)

#### Checkout and Reservation Timer

![Checkout](screenshots/checkout.png)

#### Payment Interface

![Payment Interface](screenshots/payment.png)

#### QR-Based Simulated Payment

Demonstration of the QR-based payment interface with a reservation countdown, server-validated pricing, and order summary. No real financial transactions are initiated.

![QR-Based Simulated Payment](screenshots/QR.verification.png)

#### Booking Confirmation

![Booking Confirmation](screenshots/confirmation.png)

#### My Bookings

![My Bookings](screenshots/my-bookings.png)

![Booking Details](screenshots/my-bookings1.png)

### Administrator Portal

#### Dashboard and Analytics

![Admin Dashboard](screenshots/admin-dashboard.png)

![Dashboard Analytics](screenshots/admin-dashboard1.png)

#### Event Management

![Manage Events](screenshots/ManageEvents.png)

#### Event Creation

![Create Event](screenshots/CreateEvents.png)

#### Customer Booking Management

![Customer Bookings](screenshots/bookings.png)

#### QR Ticket Validation

Administrators can scan or upload a customer's QR ticket, validate its authenticity, and verify its eligibility for the selected event.

![QR Ticket Validation](screenshots/Verification.png.png)

#### Successful Entry Approval

After successful validation, the administrator confirms entry. The ticket is atomically marked as USED to prevent duplicate entry.

![Successful Entry Approval](screenshots/verification1.png.png)

## AI-Assisted Development

Code0 was used to review concurrency-sensitive components and evaluate implementation correctness.

The development activities included:

1. Database schema and concurrency architecture review.
2. Atomic seat reservation and locking review.
3. Payment transaction and race condition review.
4. QR ticket verification and concurrency test runner review.

AI-generated recommendations were independently evaluated. Inaccurate suggestions were rejected, and critical workflows were validated through functional and concurrency testing.

Detailed documentation is available in [CODE0_USAGE.md](CODE0_USAGE.md).

## Known Limitations

- Payment processing is simulated.
- The demonstration UPI QR does not initiate a real payment.
- ElasticMQ is used instead of a managed AWS SQS deployment.
- Local message queue persistence is not configured.
- Backend instances run within a local Docker environment.
- MongoDB replication does not provide horizontal write scaling.
- One QR ticket represents all seats within a booking.
- Event-time restrictions for ticket entry are not implemented.
- Verifying administrator identity is not recorded in the ticket.
- Production-level security auditing and monitoring remain future work.

## Future Enhancements

- Real payment gateway integration.
- Cloud deployment and infrastructure autoscaling.
- Managed AWS SQS integration.
- Individual attendee QR tickets.
- Event-specific entry windows and gate management.
- Administrator audit logs.
- Database sharding.
- Advanced performance monitoring and observability.

## Author

**Shreya Babar**

Final-year B.Tech Computer Engineering  
MIT Academy of Engineering, Pune

GitHub: [ShreyaBabar10](https://github.com/ShreyaBabar10)

