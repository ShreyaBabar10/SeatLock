
import "dotenv/config";
import mongoose from "mongoose";
import { performance } from "node:perf_hooks";

import Ticket from "../src/models/Ticket.js";
import Booking from "../src/models/Booking.js";

const BASE_URL = "http://localhost:8080/api";
const TOTAL_REQUESTS = 100;
const TOKEN = process.env.ADMIN_TEST_TOKEN;

async function sendRequest(endpoint, body) {
  const start = performance.now();

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${TOKEN}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    });

    const data = await response.json();

    return {
      status: response.status,
      data,
      instance:
        response.headers.get("x-backend-instance") || "Unknown",
      latency: performance.now() - start,
    };
  } catch (error) {
    return {
      status: 0,
      data: { message: error.message },
      instance: "Unknown",
      latency: performance.now() - start,
    };
  }
}

async function runTest() {
  if (!TOKEN) {
    throw new Error("ADMIN_TEST_TOKEN is missing.");
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing.");
  }

  await mongoose.connect(process.env.MONGO_URI, {
    dbName: "seatlock",
  });

  console.log("\nConnected to MongoDB.");

  const ticket = await Ticket.findOne({
    status: "VALID",
  })
    .sort({ issuedAt: -1 })
    .select("+qrToken")
    .lean();

  if (!ticket) {
    throw new Error(
      "No VALID ticket found. Create a new successful booking first."
    );
  }

  const booking = await Booking.findOne({
    _id: ticket.booking,
    status: "CONFIRMED",
  }).lean();

  if (!booking) {
    throw new Error("Confirmed booking not found.");
  }

  const payload = {
    qrToken: ticket.qrToken,
    eventId: String(ticket.event),
  };

  const inspection = await sendRequest(
    "/admin/tickets/inspect",
    payload
  );

  if (
    inspection.status !== 200 ||
    inspection.data?.data?.eligible !== true
  ) {
    throw new Error(
      `Ticket inspection failed: ${inspection.data?.message}`
    );
  }

  console.log("\n========================================");
  console.log(" SEATLOCK - QR CONCURRENCY TEST");
  console.log("========================================");
  console.log("Ticket:", ticket.ticketReference);
  console.log("Booking:", booking.bookingReference);
  console.log("Requests:", TOTAL_REQUESTS);
  console.log("Gateway:", BASE_URL);
  console.log("\nSending concurrent entry requests...\n");

  const start = performance.now();

  const results = await Promise.all(
    Array.from({ length: TOTAL_REQUESTS }, () =>
      sendRequest("/admin/tickets/confirm-entry", payload)
    )
  );

  const duration = performance.now() - start;

  const successful = results.filter(
    (result) =>
      result.status === 200 &&
      result.data?.data?.verified === true
  );

  const conflicts = results.filter(
    (result) =>
      result.status === 409 &&
      /already.*used/i.test(result.data?.message || "")
  );

  const unexpected = results.filter(
    (result) =>
      !successful.includes(result) &&
      !conflicts.includes(result)
  );

  const instances = {};

  for (const result of results) {
    instances[result.instance] =
      (instances[result.instance] || 0) + 1;
  }

  const knownInstances = Object.keys(instances).filter(
    (instance) => instance !== "Unknown"
  );

  const distributedPassed =
    knownInstances.length === 3 && !instances.Unknown;

  const latencies = results
    .map((result) => result.latency)
    .sort((a, b) => a - b);

  const averageLatency =
    latencies.reduce((sum, latency) => sum + latency, 0) /
    latencies.length;

  const p95 =
    latencies[Math.ceil(latencies.length * 0.95) - 1];

  const finalTicket = await Ticket.findById(ticket._id).lean();

  const correctnessPassed =
    successful.length === 1 &&
    conflicts.length === TOTAL_REQUESTS - 1 &&
    unexpected.length === 0 &&
    finalTicket?.status === "USED" &&
    Boolean(finalTicket?.usedAt);

  const passed = correctnessPassed && distributedPassed;

  console.log("========================================");
  console.log(" TEST RESULTS");
  console.log("========================================");

  console.table({
    "Total Requests": TOTAL_REQUESTS,
    "Successful Entries": successful.length,
    "Duplicate Entry Rejections": conflicts.length,
    "Unexpected Errors": unexpected.length,
    "Extra Successful Entries": Math.max(
      0,
      successful.length - 1
    ),
    "Final Ticket Status": finalTicket?.status,
    "Backend Instances": knownInstances.length,
    "Total Duration (ms)": duration.toFixed(2),
    "Average Latency (ms)": averageLatency.toFixed(2),
    "P95 Latency (ms)": p95.toFixed(2),
    "Requests Per Second": (
      TOTAL_REQUESTS /
      (duration / 1000)
    ).toFixed(2),
  });

  console.log("\nBackend Instance Distribution:");
  console.table(instances);

  console.log(
    "\nConcurrency Correctness:",
    correctnessPassed ? "PASS" : "FAIL"
  );

  console.log(
    "Distributed Verification:",
    distributedPassed ? "PASS" : "FAIL"
  );

  if (unexpected.length > 0) {
    console.log("\nUnexpected response samples:");

    console.table(
      unexpected.slice(0, 5).map((result) => ({
        status: result.status,
        message: result.data?.message,
        instance: result.instance,
      }))
    );
  }

  console.log("\n========================================");
  console.log(` FINAL RESULT: ${passed ? "PASS" : "FAIL"}`);
  console.log("========================================\n");

  if (!passed) {
    process.exitCode = 1;
  }
}

runTest()
  .catch((error) => {
    console.error("\nTest failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
