import { db } from "./db";
import { users, checkinResponses, anonymousFeedback } from "@shared/schema";
import bcrypt from "bcrypt";
import { sql } from "drizzle-orm";

const COMPANY_ID = "db1bebca-0307-4d39-8f3f-f37e3d1e18a4"; // DEMO company
const DEPARTMENT_ID = "0832adc4-7754-4cf7-9a22-5b49a1634d60"; // Отдел Фандрайзинга

const EMPLOYEES = [
  { email: "anna.ivanova@demo.com", firstName: "Анна", lastName: "Иванова" },
  { email: "dmitry.petrov@demo.com", firstName: "Дмитрий", lastName: "Петров" },
  { email: "elena.smirnova@demo.com", firstName: "Елена", lastName: "Смирнова" },
  { email: "ivan.kozlov@demo.com", firstName: "Иван", lastName: "Козлов" },
  { email: "maria.novikova@demo.com", firstName: "Мария", lastName: "Новикова" },
  { email: "pavel.sokolov@demo.com", firstName: "Павел", lastName: "Соколов" },
  { email: "svetlana.morozova@demo.com", firstName: "Светлана", lastName: "Морозова" },
];

// Получаем ISO week year в формате 2024-W45
function getWeekYear(date: Date): string {
  const onejan = new Date(date.getFullYear(), 0, 1);
  const week = Math.ceil((((date.getTime() - onejan.getTime()) / 86400000) + onejan.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${week.toString().padStart(2, '0')}`;
}

// Генерирует реалистичные значения метрик с небольшими вариациями
function generateMetrics(weekIndex: number, employeeIndex: number) {
  // Базовые значения для каждого сотрудника (разные профили) - 8 метрик
  const baseProfiles = [
    { clarity: 4, recognition: 3, meaning: 4, control: 3, teamCohesion: 4, lifeBalance: 3, psychologicalSafety: 4, energy: 50 },   // Anna - stable high
    { clarity: 3, recognition: 3, meaning: 3, control: 3, teamCohesion: 3, lifeBalance: 3, psychologicalSafety: 3, energy: 0 },     // Dmitry - average
    { clarity: 5, recognition: 4, meaning: 5, control: 4, teamCohesion: 5, lifeBalance: 4, psychologicalSafety: 5, energy: 80 },    // Elena - very high
    { clarity: 2, recognition: 2, meaning: 3, control: 2, teamCohesion: 2, lifeBalance: 2, psychologicalSafety: 2, energy: -30 },   // Ivan - struggling
    { clarity: 4, recognition: 4, meaning: 4, control: 4, teamCohesion: 4, lifeBalance: 4, psychologicalSafety: 4, energy: 60 },    // Maria - good
    { clarity: 3, recognition: 2, meaning: 2, control: 2, teamCohesion: 3, lifeBalance: 2, psychologicalSafety: 3, energy: -20 },   // Pavel - low recognition
    { clarity: 4, recognition: 3, meaning: 3, control: 3, teamCohesion: 3, lifeBalance: 4, psychologicalSafety: 3, energy: 30 },    // Svetlana - moderate
  ];

  const base = baseProfiles[employeeIndex % baseProfiles.length];
  
  // Добавляем небольшие случайные вариации по неделям
  const variation = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
  const energyVariation = Math.floor(Math.random() * 40) - 20; // -20 to +20

  return {
    clarity: Math.max(1, Math.min(5, base.clarity + variation)),
    recognition: Math.max(1, Math.min(5, base.recognition + variation)),
    meaning: Math.max(1, Math.min(5, base.meaning + variation)),
    control: Math.max(1, Math.min(5, base.control + variation)),
    teamCohesion: Math.max(1, Math.min(5, base.teamCohesion + variation)),
    lifeBalance: Math.max(1, Math.min(5, base.lifeBalance + variation)),
    psychologicalSafety: Math.max(1, Math.min(5, base.psychologicalSafety + variation)),
    energy: Math.max(-100, Math.min(100, base.energy + energyVariation)),
  };
}

async function seedEmployees() {
  console.log("🌱 Starting employee seeding...");

  const passwordHash = await bcrypt.hash("11111111", 10);

  // 1. Создаем сотрудников
  console.log("Creating employees...");
  const createdUsers = [];
  
  for (const employee of EMPLOYEES) {
    try {
      const [user] = await db.insert(users).values({
        email: employee.email,
        passwordHash,
        firstName: employee.firstName,
        lastName: employee.lastName,
        role: "user",
        companyId: COMPANY_ID,
        departmentId: DEPARTMENT_ID,
        onboardingCompleted: true,
        isActive: true,
      }).returning();
      
      createdUsers.push(user);
      console.log(`✅ Created: ${employee.firstName} ${employee.lastName} (${employee.email})`);
    } catch (error: any) {
      if (error.code === '23505') { // Duplicate key error
        console.log(`⚠️  Skipping ${employee.email} - already exists`);
        // Get existing user
        const [existingUser] = await db.select().from(users).where(sql`email = ${employee.email}`);
        if (existingUser) {
          createdUsers.push(existingUser);
        }
      } else {
        throw error;
      }
    }
  }

  console.log(`\n📊 Created/found ${createdUsers.length} employees`);

  // 2. Создаем чекины за последние 6 недель
  console.log("\nCreating check-ins for the past 6 weeks...");
  const now = new Date();
  
  for (let weekOffset = 5; weekOffset >= 0; weekOffset--) {
    const weekDate = new Date(now);
    weekDate.setDate(weekDate.getDate() - (weekOffset * 7));
    const weekYear = getWeekYear(weekDate);
    
    console.log(`\nWeek ${weekYear}:`);
    
    for (let i = 0; i < createdUsers.length; i++) {
      const user = createdUsers[i];
      
      // Некоторые сотрудники могут пропустить чекин (70% участие)
      if (Math.random() > 0.7) {
        console.log(`  ⏭️  ${user.firstName} skipped`);
        continue;
      }

      const metrics = generateMetrics(weekOffset, i);
      
      // Проверяем, есть ли уже чекин для этого пользователя и недели
      const [existingCheckin] = await db
        .select()
        .from(checkinResponses)
        .where(sql`user_id = ${user.id} AND week_year = ${weekYear}`);

      if (existingCheckin) {
        console.log(`  ⚠️  ${user.firstName} already has check-in for ${weekYear}`);
        continue;
      }

      // Создаем личный чекин
      await db.insert(checkinResponses).values({
        userId: user.id,
        weekYear,
        ...metrics,
      });

      // Создаем анонимный чекин для аналитики с новым random UUID
      await db.insert(anonymousFeedback).values({
        anonymousId: sql`gen_random_uuid()`,
        departmentId: DEPARTMENT_ID,
        weekYear,
        ...metrics,
      });

      console.log(`  ✅ ${user.firstName}: clarity=${metrics.clarity}, energy=${metrics.energy}`);
    }
  }

  // 3. Обновляем lastCheckinAt для всех пользователей
  console.log("\nUpdating last check-in timestamps...");
  for (const user of createdUsers) {
    await db.update(users)
      .set({ lastCheckinAt: new Date() })
      .where(sql`id = ${user.id}`);
  }

  console.log("\n✨ Employee seeding completed!");
  console.log("\nCredentials for all employees:");
  console.log("Password: 11111111");
  console.log("\nEmails:");
  EMPLOYEES.forEach(emp => {
    console.log(`  - ${emp.email} (${emp.firstName} ${emp.lastName})`);
  });
}

seedEmployees()
  .then(() => {
    console.log("\n🎉 Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  });
