import { db } from "../server/db";
import { companies, departments, users, checkinResponses, anonymousFeedback } from "../shared/schema";
import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";

const DEMO_PASSWORD = "demo1234";

async function seedDemoData() {
  console.log("🌱 Starting demo data seed...");

  // Hash password once
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Create demo company
  console.log("📦 Creating demo company...");
  const [company] = await db.insert(companies).values({
    name: "Flicker Demo",
  }).returning();

  console.log(`✅ Company created: ${company.id}`);

  // 2. Create departments
  console.log("🏢 Creating departments...");
  const [marketingDept] = await db.insert(departments).values({
    name: "Маркетинг",
    companyId: company.id,
    inviteCode: "DMO-MRKT-2024",
    checkinDay: 5,
  }).returning();

  const [devDept] = await db.insert(departments).values({
    name: "Разработка", 
    companyId: company.id,
    inviteCode: "DMO-DEVL-2024",
    checkinDay: 5,
  }).returning();

  const [salesDept] = await db.insert(departments).values({
    name: "Продажи",
    companyId: company.id,
    inviteCode: "DMO-SALE-2024",
    checkinDay: 5,
  }).returning();

  console.log(`✅ Departments created: Marketing(${marketingDept.id}), Dev(${devDept.id}), Sales(${salesDept.id})`);

  // 3. Create HR admin
  console.log("👔 Creating HR admin...");
  const [hrAdmin] = await db.insert(users).values({
    email: "hr@flickerdemo.com",
    passwordHash,
    firstName: "Алексей",
    lastName: "Петров",
    role: "admin",
    companyId: company.id,
    onboardingCompleted: true,
    isActive: true,
  }).returning();

  console.log(`✅ HR Admin created: ${hrAdmin.email}`);

  // 4. Create employees with different wellbeing profiles
  console.log("👥 Creating employees...");

  const employeeProfiles = [
    // Marketing department - mixed wellbeing
    { email: "maria.k@flickerdemo.com", firstName: "Мария", lastName: "Козлова", deptId: marketingDept.id, profile: "healthy" },
    { email: "ivan.s@flickerdemo.com", firstName: "Иван", lastName: "Соколов", deptId: marketingDept.id, profile: "moderate" },
    { email: "elena.v@flickerdemo.com", firstName: "Елена", lastName: "Волкова", deptId: marketingDept.id, profile: "stressed" },
    
    // Dev department - generally stressed
    { email: "dmitry.n@flickerdemo.com", firstName: "Дмитрий", lastName: "Новиков", deptId: devDept.id, profile: "burnout" },
    { email: "anna.m@flickerdemo.com", firstName: "Анна", lastName: "Морозова", deptId: devDept.id, profile: "stressed" },
    { email: "sergey.p@flickerdemo.com", firstName: "Сергей", lastName: "Попов", deptId: devDept.id, profile: "moderate" },
    
    // Sales department - healthy team
    { email: "olga.f@flickerdemo.com", firstName: "Ольга", lastName: "Федорова", deptId: salesDept.id, profile: "healthy" },
    { email: "pavel.l@flickerdemo.com", firstName: "Павел", lastName: "Лебедев", deptId: salesDept.id, profile: "healthy" },
  ];

  const createdEmployees: { id: string; deptId: string; profile: string }[] = [];

  for (const emp of employeeProfiles) {
    const [user] = await db.insert(users).values({
      email: emp.email,
      passwordHash,
      firstName: emp.firstName,
      lastName: emp.lastName,
      role: "user",
      companyId: company.id,
      departmentId: emp.deptId,
      onboardingCompleted: true,
      isActive: true,
    }).returning();

    createdEmployees.push({ id: user.id, deptId: emp.deptId, profile: emp.profile });
    console.log(`  ✅ Employee: ${emp.email}`);
  }

  // 5. Generate checkins for last 6 weeks
  console.log("📊 Generating check-in data...");

  const weeks = getLastNWeeks(6);
  
  // Wellbeing profiles for generating realistic data
  const profiles: Record<string, { clarity: [number, number], recognition: [number, number], meaning: [number, number], control: [number, number], energy: [number, number], teamCohesion: [number, number], lifeBalance: [number, number], psychologicalSafety: [number, number] }> = {
    healthy: {
      clarity: [4, 5], recognition: [4, 5], meaning: [4, 5], control: [4, 5],
      energy: [30, 80], teamCohesion: [4, 5], lifeBalance: [4, 5], psychologicalSafety: [4, 5]
    },
    moderate: {
      clarity: [3, 4], recognition: [3, 4], meaning: [3, 4], control: [3, 4],
      energy: [-10, 40], teamCohesion: [3, 4], lifeBalance: [3, 4], psychologicalSafety: [3, 4]
    },
    stressed: {
      clarity: [2, 3], recognition: [2, 3], meaning: [2, 4], control: [2, 3],
      energy: [-40, 10], teamCohesion: [2, 4], lifeBalance: [2, 3], psychologicalSafety: [2, 3]
    },
    burnout: {
      clarity: [1, 2], recognition: [1, 3], meaning: [1, 3], control: [1, 2],
      energy: [-80, -20], teamCohesion: [1, 3], lifeBalance: [1, 2], psychologicalSafety: [1, 3]
    }
  };

  for (const employee of createdEmployees) {
    const profile = profiles[employee.profile];
    
    for (const weekYear of weeks) {
      // Generate personal checkin
      const checkinData = {
        userId: employee.id,
        weekYear,
        clarity: randomInRange(profile.clarity[0], profile.clarity[1]),
        recognition: randomInRange(profile.recognition[0], profile.recognition[1]),
        meaning: randomInRange(profile.meaning[0], profile.meaning[1]),
        control: randomInRange(profile.control[0], profile.control[1]),
        energy: randomInRange(profile.energy[0], profile.energy[1]),
        teamCohesion: randomInRange(profile.teamCohesion[0], profile.teamCohesion[1]),
        lifeBalance: randomInRange(profile.lifeBalance[0], profile.lifeBalance[1]),
        psychologicalSafety: randomInRange(profile.psychologicalSafety[0], profile.psychologicalSafety[1]),
      };

      await db.insert(checkinResponses).values(checkinData);

      // Generate anonymous feedback for department analytics
      await db.insert(anonymousFeedback).values({
        anonymousId: uuidv4(),
        departmentId: employee.deptId,
        weekYear,
        clarity: checkinData.clarity,
        recognition: checkinData.recognition,
        meaning: checkinData.meaning,
        control: checkinData.control,
        energy: checkinData.energy,
        teamCohesion: checkinData.teamCohesion,
        lifeBalance: checkinData.lifeBalance,
        psychologicalSafety: checkinData.psychologicalSafety,
      });
    }
    
    console.log(`  ✅ Check-ins for ${employee.profile} employee`);
  }

  console.log("\n🎉 Demo data seeding complete!");
  console.log("\n📋 DEMO ACCOUNTS:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("\n👔 HR ADMIN:");
  console.log(`   Email: hr@flickerdemo.com`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log("\n👥 EMPLOYEES (all use same password):");
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log("\n   Marketing:");
  console.log("   - maria.k@flickerdemo.com (healthy)");
  console.log("   - ivan.s@flickerdemo.com (moderate)");
  console.log("   - elena.v@flickerdemo.com (stressed)");
  console.log("\n   Development:");
  console.log("   - dmitry.n@flickerdemo.com (burnout)");
  console.log("   - anna.m@flickerdemo.com (stressed)");
  console.log("   - sergey.p@flickerdemo.com (moderate)");
  console.log("\n   Sales:");
  console.log("   - olga.f@flickerdemo.com (healthy)");
  console.log("   - pavel.l@flickerdemo.com (healthy)");
  console.log("\n📊 DEPARTMENT INVITE CODES:");
  console.log("   - Маркетинг: DMO-MRKT-2024");
  console.log("   - Разработка: DMO-DEVL-2024");
  console.log("   - Продажи: DMO-SALE-2024");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  process.exit(0);
}

function getLastNWeeks(n: number): string[] {
  const weeks: string[] = [];
  const now = new Date();
  
  for (let i = 0; i < n; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - (i * 7));
    weeks.push(getWeekYear(date));
  }
  
  return weeks.reverse(); // oldest first
}

function getWeekYear(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo.toString().padStart(2, '0')}`;
}

function randomInRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

seedDemoData().catch(console.error);
