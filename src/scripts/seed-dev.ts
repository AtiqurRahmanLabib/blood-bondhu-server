import "dotenv/config";
import { ObjectId, type Db } from "mongodb";
import { initAuth } from "../config/auth.js";
import {
  connectDatabase,
  disconnectDatabase,
  getMongoClient,
} from "../config/db.js";
import { logger } from "../config/logger.js";
import {
  getDistricts,
  getUpazilasByDistrict,
} from "../modules/donors/geocode.js";
import type { DonationRequestDocument } from "../modules/donation-requests/donationRequests.types.js";
import type {
  FundingDocument,
  PaymentStatus,
} from "../modules/fundings/fundings.types.js";
import {
  BLOOD_GROUPS,
  type BloodGroup,
} from "../shared/constants/bloodGroups.js";
import type { DonationStatus } from "../shared/constants/donationStatus.js";
import type { UserRole, UserStatus } from "../shared/constants/roles.js";

export const SEED_BATCH_MARKER = "blood-bondhu-dev-v1";

interface SeedUserRef {
  id: ObjectId;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
}

const DONOR_NAMES = [
  "Arifur Rahman",
  "Nusrat Jahan",
  "Tanvir Ahmed",
  "Farhana Akter",
  "Mehedi Hasan",
  "Sadia Islam",
  "Rakibul Islam",
  "Tanjina Chowdhury",
  "Shakil Hossain",
  "Tasnim Tabassum",
  "Sajidul Karim",
  "Mim Akter",
  "Imran Khan",
  "Nadia Sultana",
  "Kamrul Hasan",
  "Sumaiya Rahman",
  "Fahim Faysal",
  "Jannatul Ferdous",
  "Mahmudul Hasan",
  "Raisa Tabassum",
  "Ashraful Alam",
  "Fariha Islam",
  "Naimur Rahman",
  "Maliha Hossain",
  "Rashedul Islam",
  "Samira Khatun",
  "Tariqul Islam",
  "Anika Tasnim",
  "Hasibur Rahman",
  "Ishrat Jahan",
] as const;

const VOLUNTEER_NAMES = [
  "Sabbir Hossain",
  "Sabrina Akter",
  "Zahidul Islam",
  "Lamia Rahman",
  "Mominul Haque",
] as const;

const ADMIN_NAMES = [
  "Dev Admin One",
  "Dev Admin Two",
] as const;

const RECIPIENT_NAMES = [
  "Abdul Karim",
  "Halima Begum",
  "Rafiqul Islam",
  "Salma Khatun",
  "Shamsul Haque",
  "Monira Begum",
  "Mizanur Rahman",
  "Ayesha Siddika",
  "Delwar Hossain",
  "Rokeya Begum",
] as const;

const HOSPITALS = [
  { name: "Dhaka Medical College Hospital", address: "Secretariat Rd, Dhaka 1000" },
  { name: "Bangabandhu Sheikh Mujib Medical University", address: "Shahbagh, Dhaka 1000" },
  { name: "Chattogram Medical College Hospital", address: "KB Fazlul Kader Rd, Chattogram" },
  { name: "Rajshahi Medical College Hospital", address: "Laxmipur, Rajshahi" },
  { name: "Sylhet MAG Osmani Medical College Hospital", address: "Kajolshah, Sylhet" },
  { name: "Khulna Medical College Hospital", address: "Boyra, Khulna" },
  { name: "Mymensingh Medical College Hospital", address: "Charpara, Mymensingh" },
  { name: "Sher-e-Bangla Medical College Hospital", address: "Band Rd, Barishal" },
  { name: "Rangpur Medical College Hospital", address: "Dhap, Rangpur" },
  { name: "Cumilla Medical College Hospital", address: "Kuchaitoli, Cumilla" },
] as const;

const FUNDING_AMOUNTS_BDT = [
  250, 500, 500, 750, 1000, 1000, 1200, 1500, 2000, 2000, 2500, 3000, 3500,
  4000, 5000,
] as const;

const FUNDING_NON_VERIFIED_STATUSES: readonly Exclude<
  PaymentStatus,
  "succeeded"
>[] = ["pending", "initiated", "failed", "canceled"];

function assertSafeDevelopmentEnv(): string {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (nodeEnv === "production") {
    throw new Error("Refusing to run dev seed script when NODE_ENV=production.");
  }
  if (nodeEnv !== "development") {
    throw new Error(
      `Refusing to run dev seed script for NODE_ENV="${nodeEnv}". Set NODE_ENV=development.`
    );
  }
  if (process.env.ALLOW_DEV_SEED !== "true") {
    throw new Error(
      "Refusing to run dev seed script without explicit opt-in: set ALLOW_DEV_SEED=true."
    );
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is required to run the seed script.");
  }
  if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET (min 32 chars) is required.");
  }

  return process.env.DEV_SEED_PASSWORD ?? "DevSeed@2026!";
}

function buildLocationPairs(): Array<{ district: string; upazila: string }> {
  const districts = getDistricts();
  const pairs: Array<{ district: string; upazila: string }> = [];

  for (const district of districts) {
    const upazilas = getUpazilasByDistrict(district.name);
    if (upazilas.length > 0 && upazilas[0]) {
      pairs.push({ district: district.name, upazila: upazilas[0].name });
    }
    if (upazilas.length > 1 && upazilas[1]) {
      pairs.push({ district: district.name, upazila: upazilas[1].name });
    }
  }

  return pairs;
}

function formatBdPhone(index: number): string {
  const operators = ["017", "018", "019", "016", "015", "013", "014"];
  const prefix = operators[index % operators.length] ?? "017";
  const suffix = String(10000000 + index * 3719).slice(0, 8);
  return `${prefix}${suffix}`;
}

async function ensureSeedUser(
  db: Db,
  auth: ReturnType<typeof initAuth>,
  spec: {
    email: string;
    name: string;
    password: string;
    role: UserRole;
    status: UserStatus;
    bloodGroup: BloodGroup;
    district: string;
    upazila: string;
  }
): Promise<{ ref: SeedUserRef; created: boolean }> {
  const users = db.collection("user");
  const normalizedEmail = spec.email.trim().toLowerCase();

  const existing = await users.findOne(
    { email: normalizedEmail },
    {
      projection: {
        _id: 1,
        email: 1,
        name: 1,
        role: 1,
        status: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
      },
    }
  );

  if (existing) {
    return {
      ref: {
        id: existing._id as ObjectId,
        email: existing.email as string,
        name: existing.name as string,
        role: (existing.role as UserRole) ?? spec.role,
        status: (existing.status as UserStatus) ?? spec.status,
        bloodGroup: (existing.bloodGroup as BloodGroup) ?? spec.bloodGroup,
        district: (existing.district as string) ?? spec.district,
        upazila: (existing.upazila as string) ?? spec.upazila,
      },
      created: false,
    };
  }

  await auth.api.signUpEmail({
    body: {
      email: normalizedEmail,
      password: spec.password,
      name: spec.name,
      bloodGroup: spec.bloodGroup,
      district: spec.district,
      upazila: spec.upazila,
    },
  });

  const createdDoc = await users.findOneAndUpdate(
    { email: normalizedEmail },
    {
      $set: {
        role: spec.role,
        status: spec.status,
        seedBatch: SEED_BATCH_MARKER,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!createdDoc) {
    throw new Error(`Failed to finalize seeded user: ${normalizedEmail}`);
  }

  return {
    ref: {
      id: createdDoc._id as ObjectId,
      email: createdDoc.email as string,
      name: createdDoc.name as string,
      role: spec.role,
      status: spec.status,
      bloodGroup: spec.bloodGroup,
      district: spec.district,
      upazila: spec.upazila,
    },
    created: true,
  };
}

function addDays(base: Date, days: number): Date {
  const result = new Date(base);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

async function seedDatabase(): Promise<void> {
  const devPassword = assertSafeDevelopmentEnv();
  const db = await connectDatabase();
  if (!db) {
    throw new Error("Database connection failed.");
  }

  const client = getMongoClient();
  const auth = initAuth(db, client);
  const locations = buildLocationPairs();
  if (locations.length < 10) {
    throw new Error("Failed to load Bangladesh geocode dataset.");
  }

  const donors: SeedUserRef[] = [];
  const volunteers: SeedUserRef[] = [];
  const admins: SeedUserRef[] = [];
  let usersCreated = 0;
  let usersSkipped = 0;

  // 1. Seed 30 donors (27 active, 3 blocked)
  for (let i = 0; i < DONOR_NAMES.length; i++) {
    const loc = locations[i % locations.length]!;
    const bloodGroup = BLOOD_GROUPS[i % BLOOD_GROUPS.length]!;
    const status: UserStatus = i >= 27 ? "blocked" : "active";
    const result = await ensureSeedUser(db, auth, {
      email: `seed.donor.${String(i + 1).padStart(2, "0")}@bloodbondhu.dev`,
      name: DONOR_NAMES[i]!,
      password: devPassword,
      role: "donor",
      status,
      bloodGroup,
      district: loc.district,
      upazila: loc.upazila,
    });
    donors.push(result.ref);
    if (result.created) usersCreated++;
    else usersSkipped++;
  }

  // 2. Seed 5 volunteers (all active)
  for (let i = 0; i < VOLUNTEER_NAMES.length; i++) {
    const loc = locations[(i + 30) % locations.length]!;
    const bloodGroup = BLOOD_GROUPS[(i + 2) % BLOOD_GROUPS.length]!;
    const result = await ensureSeedUser(db, auth, {
      email: `seed.volunteer.${String(i + 1).padStart(2, "0")}@bloodbondhu.dev`,
      name: VOLUNTEER_NAMES[i]!,
      password: devPassword,
      role: "volunteer",
      status: "active",
      bloodGroup,
      district: loc.district,
      upazila: loc.upazila,
    });
    volunteers.push(result.ref);
    if (result.created) usersCreated++;
    else usersSkipped++;
  }

  // 3. Seed 2 admins (all active)
  for (let i = 0; i < ADMIN_NAMES.length; i++) {
    const loc = locations[(i + 35) % locations.length]!;
    const bloodGroup = BLOOD_GROUPS[(i + 4) % BLOOD_GROUPS.length]!;
    const result = await ensureSeedUser(db, auth, {
      email: `seed.admin.${String(i + 1).padStart(2, "0")}@bloodbondhu.dev`,
      name: ADMIN_NAMES[i]!,
      password: devPassword,
      role: "admin",
      status: "active",
      bloodGroup,
      district: loc.district,
      upazila: loc.upazila,
    });
    admins.push(result.ref);
    if (result.created) usersCreated++;
    else usersSkipped++;
  }

  // 4. Seed 40 donation requests (14 pending, 10 inprogress, 10 done, 6 canceled)
  const activeDonors = donors.filter((d) => d.status === "active");
  const requestStatuses: DonationStatus[] = [
    ...Array<DonationStatus>(14).fill("pending"),
    ...Array<DonationStatus>(10).fill("inprogress"),
    ...Array<DonationStatus>(10).fill("done"),
    ...Array<DonationStatus>(6).fill("canceled"),
  ];

  const requestsCol = db.collection<
    DonationRequestDocument & { seedBatch?: string; seedKey?: string }
  >("donationRequests");

  let requestsCreated = 0;
  let requestsSkipped = 0;
  const now = new Date();

  for (let i = 0; i < requestStatuses.length; i++) {
    const seedKey = `SEED-BB-REQ-${String(i + 1).padStart(3, "0")}`;
    const existing = await requestsCol.findOne(
      { seedKey },
      { projection: { _id: 1 } }
    );
    if (existing) {
      requestsSkipped++;
      continue;
    }

    const status = requestStatuses[i]!;
    const requester = activeDonors[i % activeDonors.length]!;
    const hasDonor =
      status === "inprogress" ||
      status === "done" ||
      (status === "canceled" && i % 2 === 0);
    const assignedDonor = hasDonor
      ? activeDonors[(i + 5) % activeDonors.length]!
      : null;

    const loc = locations[(i * 2) % locations.length]!;
    const hospital = HOSPITALS[i % HOSPITALS.length]!;
    const bloodGroup = BLOOD_GROUPS[i % BLOOD_GROUPS.length]!;
    const recipientName = `${RECIPIENT_NAMES[i % RECIPIENT_NAMES.length]!} (${i + 1})`;
    const phone = formatBdPhone(i + 1);

    const dayOffset =
      status === "pending"
        ? i + 2
        : status === "inprogress"
          ? 1 + (i % 5)
          : -(1 + (i % 20));
    const donationDate = addDays(now, dayOffset);
    const createdAt = addDays(now, -(40 - i));
    const donatedAt = assignedDonor ? addDays(createdAt, 1) : null;
    const donationTime = `${String(8 + (i % 12)).padStart(2, "0")}:${
      i % 2 === 0 ? "00" : "30"
    }`;

    await requestsCol.insertOne({
      _id: new ObjectId(),
      requesterId: requester.id,
      requesterName: requester.name,
      requesterEmail: requester.email,
      recipientName,
      recipientDistrict: loc.district,
      recipientUpazila: loc.upazila,
      hospitalName: hospital.name,
      fullAddress: hospital.address,
      bloodGroup,
      donationDate,
      donationTime,
      requestMessage: `Urgent ${bloodGroup} blood needed for medical care. Contact phone (dev seed): ${phone}.`,
      donationStatus: status,
      donorId: assignedDonor ? assignedDonor.id : null,
      donorName: assignedDonor ? assignedDonor.name : null,
      donorEmail: assignedDonor ? assignedDonor.email : null,
      donatedAt,
      createdAt,
      updatedAt: now,
      seedBatch: SEED_BATCH_MARKER,
      seedKey,
    });
    requestsCreated++;
  }

  // 5. Seed 15 funding records (realistic BDT amounts; NEVER marked "succeeded")
  const fundingsCol = db.collection<FundingDocument & { seedBatch?: string }>(
    "fundings"
  );
  let fundingsCreated = 0;
  let fundingsSkipped = 0;

  for (let i = 0; i < FUNDING_AMOUNTS_BDT.length; i++) {
    const transactionId = `SEED-BB-FUND-${String(i + 1).padStart(3, "0")}`;
    const existing = await fundingsCol.findOne(
      { transactionId },
      { projection: { _id: 1 } }
    );
    if (existing) {
      fundingsSkipped++;
      continue;
    }

    const contributor = activeDonors[(i * 2) % activeDonors.length]!;
    const paymentStatus =
      FUNDING_NON_VERIFIED_STATUSES[i % FUNDING_NON_VERIFIED_STATUSES.length]!;
    const fundingDate = addDays(now, -(30 - i * 2));

    await fundingsCol.insertOne({
      _id: new ObjectId(),
      userId: contributor.id,
      contributorName: contributor.name,
      contributorEmail: contributor.email,
      amount: FUNDING_AMOUNTS_BDT[i]!,
      currency: "BDT",
      provider: "sslcommerz",
      transactionId,
      gatewaySessionId: null,
      paymentStatus,
      verifiedAt: null,
      fundingDate,
      createdAt: fundingDate,
      updatedAt: now,
      seedBatch: SEED_BATCH_MARKER,
    });
    fundingsCreated++;
  }

  logger.info(
    {
      seedBatch: SEED_BATCH_MARKER,
      usersCreated,
      usersSkipped,
      requestsCreated,
      requestsSkipped,
      fundingsCreated,
      fundingsSkipped,
      counts: {
        donors: donors.length,
        volunteers: volunteers.length,
        admins: admins.length,
      },
    },
    "Development seed completed"
  );
}

void seedDatabase()
  .then(async () => {
    await disconnectDatabase();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    logger.fatal(
      { err: error instanceof Error ? error.message : "Seed failed" },
      "Development seed failed"
    );
    await disconnectDatabase();
    process.exit(1);
  });
