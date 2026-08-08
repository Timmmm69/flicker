import { InlineKeyboard, Keyboard } from "grammy";
import type { MyConversation, MyContext } from "./types";

// Create main menu keyboard
function getMainMenuKeyboard() {
  return new Keyboard()
    .text("📝 Чекин")
    .text("📊 Моя статистика")
    .row()
    .text("❓ Помощь")
    .text("🔓 Отвязать аккаунт")
    .resized()
    .persistent();
}

// Checkin questions with options
const checkinQuestions = [
  {
    id: "clarity",
    title: "Диагностика Ясности",
    question: "Насколько ясным для тебя был процесс выполнения задач на этой неделе?",
    options: [
      "Полная неопределенность",
      "Много неясных моментов",
      "В целом понятно",
      "Процесс был четким",
      "Кристальная ясность"
    ]
  },
  {
    id: "meaning",
    title: "Диагностика Смысла",
    question: "Насколько ты понимал(а), как твои задачи влияют на успех команды?",
    options: [
      "Не видел(а) общей картины",
      "Смутно представлял(а)",
      "Понимал(а) смысл задач",
      "Хорошо понимал(а) вклад",
      "Четко видел(а) влияние"
    ]
  },
  {
    id: "recognition",
    title: "Диагностика Признания",
    question: "На этой неделе я чувствовал(а), что мой вклад…",
    options: [
      "Остается незамеченным",
      "Редко замечают",
      "Иногда признают",
      "Чаще всего ценят",
      "Был высоко оценен"
    ]
  },
  {
    id: "control",
    title: "Диагностика Контроля",
    question: "Насколько ты контролировал(а) свои задачи и процессы?",
    options: [
      "Полная беспомощность",
      "Минимальный контроль",
      "Баланс контроля",
      "В основном контролировал(а)",
      "Полный контроль"
    ]
  },
  {
    id: "teamCohesion",
    title: "Диагностика командной сплочённости",
    question: "Насколько ты чувствовал(а) поддержку и связь с командой на этой неделе?",
    options: [
      "Полная разобщённость",
      "Слабая связь с командой",
      "Нейтральные отношения",
      "Хорошая командная работа",
      "Сильная сплочённость"
    ]
  },
  {
    id: "lifeBalance",
    title: "Диагностика Баланса",
    question: "Насколько тебе удавалось сохранять баланс между работой и личной жизнью?",
    options: [
      "Работа поглотила всё",
      "Сложно находить время",
      "Есть баланс",
      "Хороший баланс",
      "Отличный баланс"
    ]
  },
  {
    id: "psychologicalSafety",
    title: "Диагностика Безопасности",
    question: "Насколько безопасно ты чувствовал(а) себя, чтобы высказывать идеи и мнения?",
    options: [
      "Совсем небезопасно",
      "Скорее небезопасно",
      "Нейтрально",
      "Достаточно безопасно",
      "Полностью безопасно"
    ]
  },
  {
    id: "energy",
    title: "Диагностика энергии от задач",
    question: "Мои рабочие задачи в основном",
    options: [
      "Сильно истощали (-100)",
      "Умеренно истощали (-50)",
      "Были нейтральны (0)",
      "Умеренно заряжали (+50)",
      "Сильно заряжали (+100)"
    ]
  }
];

// Energy mapping: scale option (1-5) to energy value (-100 to +100)
const energyMapping: Record<number, number> = {
  1: -100,
  2: -50,
  3: 0,
  4: 50,
  5: 100
};

export async function checkinConversation(conversation: MyConversation, ctx: MyContext) {
  // Check if user has already completed checkin this week
  if (!ctx.from) {
    await ctx.reply("❌ Ошибка: не удалось получить информацию о пользователе.");
    return;
  }
  
  const telegramId = ctx.from.id.toString();
  
  try {
    // Check checkin status before starting conversation
    const statusResponse = await fetch(`http://localhost:5000/api/telegram/checkin-status?telegramId=${telegramId}`);
    
    if (statusResponse.ok) {
      const statusData = await statusResponse.json();
      
      if (statusData.hasCheckedInThisWeek) {
        await ctx.reply(
          "✅ Вы уже прошли чекин на этой неделе!\n\n" +
          `Текущая неделя: ${statusData.currentWeek}\n\n` +
          `${statusData.availability.message}\n\n` +
          "Спасибо за вашу активность! 💙",
          { reply_markup: getMainMenuKeyboard() }
        );
        return;
      }
    }
  } catch (error) {
    console.error("Error checking checkin status:", error);
    // Continue with checkin if status check fails
  }
  
  // Use local variables instead of session - Grammy conversations pattern
  const checkinData: {
    clarity?: number;
    meaning?: number;
    recognition?: number;
    control?: number;
    teamCohesion?: number;
    lifeBalance?: number;
    psychologicalSafety?: number;
    energy?: number;
  } = {};
  
  await ctx.reply(
    "🎯 Начинаем еженедельный чекин!\n\n" +
    "Я задам тебе 8 вопросов о твоей рабочей неделе. " +
    "Это займет около 2 минут.\n\n" +
    "Все ответы полностью анонимны и используются только для анализа трендов команды."
  );

  // Ask each question
  for (let index = 0; index < checkinQuestions.length; index++) {
    const q = checkinQuestions[index];
    // Create inline keyboard with options
    const keyboard = new InlineKeyboard();
    
    for (let i = 0; i < q.options.length; i++) {
      const score = i + 1;
      keyboard.text(`${score}. ${q.options[i]}`, `checkin_${q.id}_${score}`);
      if (i < q.options.length - 1) {
        keyboard.row();
      }
    }

    // Send question
    await ctx.reply(
      `📊 Вопрос ${index + 1}/8\n\n` +
      `${q.title}\n\n` +
      `${q.question}`,
      { reply_markup: keyboard }
    );

    // Wait for callback query with answer
    const answer = await conversation.waitForCallbackQuery(new RegExp(`^checkin_${q.id}_\\d+$`));
    
    // Extract score from callback data
    const scoreMatch = answer.callbackQuery.data.match(/checkin_\w+_(\d+)/);
    if (!scoreMatch) {
      await answer.answerCallbackQuery({ text: "Ошибка обработки ответа" });
      await ctx.reply("❌ Произошла ошибка. Попробуйте снова с помощью /checkin");
      return;
    }
    
    const score = parseInt(scoreMatch[1], 10);
    
    // Save answer to local variable
    if (q.id === "energy") {
      // Convert energy score to -100/+100 scale
      checkinData.energy = energyMapping[score];
    } else {
      checkinData[q.id as keyof typeof checkinData] = score;
    }
    
    // Acknowledge answer
    await answer.answerCallbackQuery({ text: `✅ Ответ ${index + 1}/8 сохранен` });
    await answer.editMessageReplyMarkup({ reply_markup: undefined });
  }

  // Prepare checkin data
  const { clarity, meaning, recognition, control, teamCohesion, lifeBalance, psychologicalSafety, energy } = checkinData;
  
  await ctx.reply("📤 Отправляю твои ответы...");
  
  // Submit checkin to API
  try {
    if (!ctx.from) {
      await ctx.reply("❌ Ошибка: не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    // Use localhost for internal API calls (bot runs on same server)
    const response = await fetch('http://localhost:5000/api/telegram/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        telegramId,
        clarity,
        meaning,
        recognition,
        control,
        teamCohesion,
        lifeBalance,
        psychologicalSafety,
        energy
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      // Handle error cases
      await ctx.reply(`❌ ${data.message || 'Не удалось сохранить чекин. Попробуйте позже.'}`);
      return;
    }
    
    // Success!
    await ctx.reply(
      "✅ Чекин успешно отправлен!\n\n" +
      "📊 Твои ответы:\n" +
      `• Ясность: ${clarity}/5\n` +
      `• Смысл: ${meaning}/5\n` +
      `• Признание: ${recognition}/5\n` +
      `• Контроль: ${control}/5\n` +
      `• Сплочённость: ${teamCohesion}/5\n` +
      `• Баланс: ${lifeBalance}/5\n` +
      `• Безопасность: ${psychologicalSafety}/5\n` +
      `• Энергия: ${energy}\n\n` +
      "Спасибо за участие! Твои ответы помогут команде стать лучше. 💙"
    );
    
  } catch (error) {
    console.error("Error submitting checkin to API:", error);
    await ctx.reply("❌ Произошла ошибка при отправке данных. Пожалуйста, попробуйте позже.");
  }
}

export async function loginConversation(conversation: MyConversation, ctx: MyContext) {
  await ctx.reply(
    "🔐 Привязка аккаунта\n\n" +
    "Для привязки Telegram к вашему аккаунту Flicker введите email и пароль.\n\n" +
    "⚠️ Ваши данные передаются по защищенному соединению и не сохраняются в Telegram."
  );
  
  // Ask for email
  await ctx.reply("📧 Введите ваш email:");
  
  const emailCtx = await conversation.wait();
  
  if (!emailCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректный email.");
    return;
  }
  
  const email = emailCtx.message.text.trim();
  
  // Basic email validation
  if (!email.includes('@') || !email.includes('.')) {
    await ctx.reply("❌ Неверный формат email. Попробуйте снова с помощью /start");
    return;
  }
  
  // Ask for password
  await ctx.reply(
    "🔑 Введите ваш пароль:\n\n" +
    "💡 Ваше сообщение с паролем будет автоматически удалено для безопасности."
  );
  
  const passwordCtx = await conversation.wait();
  
  if (!passwordCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректный пароль.");
    return;
  }
  
  const password = passwordCtx.message.text;
  const passwordMessageId = passwordCtx.message.message_id;
  
  // Delete password message immediately for security
  try {
    await ctx.api.deleteMessage(ctx.chat!.id, passwordMessageId);
  } catch (error) {
    console.error("Failed to delete password message:", error);
  }
  
  await ctx.reply("🔄 Проверяю данные...");
  
  // Submit credentials to API
  try {
    if (!ctx.from) {
      await ctx.reply("❌ Ошибка: не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    // Use localhost for internal API calls (bot runs on same server)
    const apiUrl = 'http://localhost:5000/api/telegram/link-by-credentials';
    
    console.log("🤖 [BOT] Attempting to link account:", { email, telegramId, apiUrl });
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        telegramId
      }),
    });
    
    console.log("🤖 [BOT] API response status:", response.status);
    
    const data = await response.json();
    
    if (!response.ok) {
      // Handle error cases
      if (response.status === 401) {
        await ctx.reply(
          "❌ Неверный email или пароль.\n\n" +
          "Попробуйте снова: /start"
        );
      } else {
        await ctx.reply(`❌ ${data.message || 'Не удалось привязать аккаунт.'}`);
      }
      return;
    }
    
    // Success!
    const userName = data.user ? `${data.user.firstName} ${data.user.lastName}` : 'Пользователь';
    
    await ctx.reply(
      `✅ Отлично, ${userName}!\n\n` +
      "🎉 Ваш Telegram аккаунт успешно привязан к Flicker.\n\n" +
      "Используйте кнопки ниже для быстрого доступа к функциям:\n" +
      "📝 Чекин - Еженедельный опрос\n" +
      "📊 Моя статистика - Серии и достижения\n\n" +
      "Добро пожаловать! 💙",
      { reply_markup: getMainMenuKeyboard() }
    );
    
  } catch (error) {
    console.error("Error linking account via credentials:", error);
    await ctx.reply(
      "❌ Произошла ошибка при подключении к серверу.\n\n" +
      "Пожалуйста, попробуйте позже или обратитесь в поддержку."
    );
  }
}

export async function registerConversation(conversation: MyConversation, ctx: MyContext) {
  await ctx.reply(
    "📝 Регистрация нового аккаунта\n\n" +
    "Создайте новый аккаунт Flicker прямо в Telegram.\n" +
    "Вам понадобится инвайт-код от вашего HR-менеджера.\n\n" +
    "⚠️ Все данные передаются по защищенному соединению."
  );
  
  // Step 1: Ask for invite code
  await ctx.reply("🎫 Введите инвайт-код (формат: XXX-XXXX-XXXX):");
  
  const inviteCodeCtx = await conversation.wait();
  
  if (!inviteCodeCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректный инвайт-код.");
    return;
  }
  
  const inviteCode = inviteCodeCtx.message.text.trim().toUpperCase();
  
  // Validate invite code format
  if (!/^[A-Z0-9]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(inviteCode)) {
    await ctx.reply("❌ Неверный формат инвайт-кода.\nФормат должен быть: XXX-XXXX-XXXX\n\nПопробуйте снова: /start");
    return;
  }
  
  // Step 2: Ask for email
  await ctx.reply("📧 Введите ваш email:");
  
  const emailCtx = await conversation.wait();
  
  if (!emailCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректный email.");
    return;
  }
  
  const email = emailCtx.message.text.trim().toLowerCase();
  
  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    await ctx.reply("❌ Неверный формат email.\n\nПопробуйте снова: /start");
    return;
  }
  
  // Step 3: Ask for password
  await ctx.reply(
    "🔑 Введите пароль (минимум 8 символов):\n\n" +
    "💡 Ваше сообщение с паролем будет автоматически удалено для безопасности."
  );
  
  const passwordCtx = await conversation.wait();
  
  if (!passwordCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректный пароль.");
    return;
  }
  
  const password = passwordCtx.message.text;
  const passwordMessageId = passwordCtx.message.message_id;
  
  // Delete password message immediately for security
  try {
    await ctx.api.deleteMessage(ctx.chat!.id, passwordMessageId);
  } catch (error) {
    console.error("Failed to delete password message:", error);
  }
  
  // Validate password length
  if (password.length < 8) {
    await ctx.reply("❌ Пароль должен содержать минимум 8 символов.\n\nПопробуйте снова: /start");
    return;
  }
  
  // Step 4: Ask for first name
  await ctx.reply("👤 Введите ваше имя:");
  
  const firstNameCtx = await conversation.wait();
  
  if (!firstNameCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректное имя.");
    return;
  }
  
  const firstName = firstNameCtx.message.text.trim();
  
  if (firstName.length === 0) {
    await ctx.reply("❌ Имя не может быть пустым.\n\nПопробуйте снова: /start");
    return;
  }
  
  // Step 5: Ask for last name
  await ctx.reply("👥 Введите вашу фамилию:");
  
  const lastNameCtx = await conversation.wait();
  
  if (!lastNameCtx.message?.text) {
    await ctx.reply("❌ Пожалуйста, введите корректную фамилию.");
    return;
  }
  
  const lastName = lastNameCtx.message.text.trim();
  
  if (lastName.length === 0) {
    await ctx.reply("❌ Фамилия не может быть пустой.\n\nПопробуйте снова: /start");
    return;
  }
  
  await ctx.reply("🔄 Создаю ваш аккаунт...");
  
  // Submit registration to API
  try {
    if (!ctx.from) {
      await ctx.reply("❌ Ошибка: не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    const apiUrl = 'http://localhost:5000/api/telegram/register';
    
    console.log("🤖 [BOT] Attempting to register new user:", { email, telegramId, inviteCode, apiUrl });
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        telegramId,
        inviteCode,
        email,
        password,
        firstName,
        lastName
      }),
    });
    
    console.log("🤖 [BOT] API response status:", response.status);
    
    const data = await response.json();
    
    if (!response.ok) {
      // Handle error cases
      await ctx.reply(`❌ ${data.message || 'Не удалось создать аккаунт.'}`);
      return;
    }
    
    // Success!
    await ctx.reply(
      `✅ Отлично, ${firstName}!\n\n` +
      "🎉 Ваш аккаунт успешно создан и привязан к Telegram.\n\n" +
      `📧 Email: ${email}\n\n` +
      "Теперь вы можете:\n" +
      "📝 Проходить еженедельные чекины\n" +
      "📊 Отслеживать свою статистику\n" +
      "🌐 Войти в веб-версию с этим email и паролем\n\n" +
      "Используйте кнопки ниже для быстрого доступа к функциям. Добро пожаловать! 💙",
      { reply_markup: getMainMenuKeyboard() }
    );
    
  } catch (error) {
    console.error("Error registering new user:", error);
    await ctx.reply(
      "❌ Произошла ошибка при подключении к серверу.\n\n" +
      "Пожалуйста, попробуйте позже или обратитесь в поддержку."
    );
  }
}
