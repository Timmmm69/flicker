import { Bot, session, Keyboard, InlineKeyboard } from "grammy";
import { conversations, createConversation } from "@grammyjs/conversations";
import type { MyContext, SessionData } from "./types";
import { checkinConversation, loginConversation, registerConversation } from "./conversations";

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

// Initialize bot with token from environment (will be checked on startup)
const token = process.env.TELEGRAM_BOT_TOKEN || '';

// Bot instance - will fail gracefully if token is not set
export const bot = token ? new Bot<MyContext>(token) : null as any;

// Install session middleware (only if bot is initialized)
if (bot) {
  bot.use(session({
    initial(): SessionData {
      return {};
    },
  }));
  
  // Install conversations middleware
  bot.use(conversations());
  
  // Register conversations
  bot.use(createConversation(checkinConversation, "checkin"));
  bot.use(createConversation(loginConversation, "login"));
  bot.use(createConversation(registerConversation, "register"));
}

// Commands and handlers (only if bot is initialized)
if (bot) {
  // Error handler
  bot.catch((err: any) => {
    const ctx = err.ctx;
    console.error(`Error while handling update ${ctx.update.update_id}:`);
    const e = err.error;
    console.error("Error:", e);
    
    // Send error message to user
    ctx.reply("Произошла ошибка. Пожалуйста, попробуйте снова позже.");
  });

  // Health check command
  bot.command("ping", (ctx: MyContext) => ctx.reply("Pong! 🏓"));
  
  // Checkin command - starts checkin conversation
  bot.command("checkin", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    
    // Start checkin conversation
    // Note: User authentication will be checked when submitting to API
    await ctx.conversation.enter("checkin");
  });
  
  // Stats command - shows user statistics
  bot.command("stats", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    try {
      // Fetch user stats from API
      const response = await fetch(`http://localhost:5000/api/telegram/stats?telegramId=${telegramId}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          await ctx.reply(
            "❌ Аккаунт не привязан.\n\n" +
            "Используйте /start для привязки аккаунта."
          );
        } else {
          await ctx.reply("❌ Не удалось получить статистику. Попробуйте позже.");
        }
        return;
      }
      
      const data = await response.json();
      
      // Format stats message
      let message = "📊 Ваша статистика чекинов\n\n";
      
      if (data.totalCheckins === 0) {
        message += "У вас пока нет чекинов.\n\nПройдите первый чекин с помощью команды /checkin";
      } else {
        message += `✅ Всего чекинов: ${data.totalCheckins}\n`;
        message += `🔥 Текущая серия: ${data.currentStreak} ${data.currentStreak === 1 ? 'неделя' : data.currentStreak < 5 ? 'недели' : 'недель'}\n`;
        message += `🏆 Самая длинная серия: ${data.longestStreak} ${data.longestStreak === 1 ? 'неделя' : data.longestStreak < 5 ? 'недели' : 'недель'}\n\n`;
        
        // Show badge info
        if (data.badge) {
          const badgeEmojis: Record<string, string> = {
            bronze: '🥉',
            silver: '🥈',
            gold: '🥇',
            diamond: '💎'
          };
          
          message += `${badgeEmojis[data.badge] || '⭐'} Текущий значок: ${data.badge === 'bronze' ? 'Бронзовый' : data.badge === 'silver' ? 'Серебряный' : data.badge === 'gold' ? 'Золотой' : 'Бриллиантовый'}\n`;
        }
        
        // Show progress to next badge
        if (data.nextBadge && data.weeksToNextBadge !== undefined) {
          const badgeNames: Record<string, string> = {
            bronze: 'Бронзовому',
            silver: 'Серебряному',
            gold: 'Золотому',
            diamond: 'Бриллиантовому'
          };
          message += `🎯 До ${badgeNames[data.nextBadge]}: ${data.weeksToNextBadge} ${data.weeksToNextBadge === 1 ? 'неделя' : data.weeksToNextBadge < 5 ? 'недели' : 'недель'}\n`;
        }
        
        message += "\n💙 Продолжайте в том же духе!";
      }
      
      await ctx.reply(message);
      
    } catch (error) {
      console.error("Error fetching user stats:", error);
      await ctx.reply("❌ Произошла ошибка при подключении к серверу. Попробуйте позже.");
    }
  });
  
  // Help command - shows available commands
  bot.command("help", async (ctx: MyContext) => {
    await ctx.reply(
      "📚 Доступные команды:\n\n" +
      "🔗 /start - Привязать Telegram аккаунт\n" +
      "   • Без параметров: введите email и пароль\n" +
      "   • С кодом: /start <код> из веб-приложения\n\n" +
      "📊 /checkin - Пройти еженедельный чекин\n" +
      "   5 быстрых вопросов о вашей неделе\n\n" +
      "📈 /stats - Посмотреть свою статистику\n" +
      "   Серии чекинов, значки и достижения\n\n" +
      "❓ /help - Показать эту справку\n\n" +
      "🔓 /unlink - Отвязать Telegram аккаунт\n" +
      "   Удалить связь с веб-приложением\n\n" +
      "💡 Все ответы чекинов полностью анонимны и используются\n" +
      "только для анализа трендов команды.",
      { reply_markup: getMainMenuKeyboard() }
    );
  });
  
  // Unlink command - unlink Telegram account
  bot.command("unlink", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    try {
      // Use localhost for internal API calls (bot runs on same server)
      const response = await fetch('http://localhost:5000/api/telegram/unlink-bot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ telegramId }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 404) {
          await ctx.reply("❌ Ваш аккаунт не привязан.");
        } else {
          await ctx.reply(`❌ ${data.message || 'Не удалось отвязать аккаунт.'}`);
        }
        return;
      }
      
      await ctx.reply(
        "✅ Аккаунт успешно отвязан!\n\n" +
        "Вы больше не будете получать уведомления и не сможете проходить чекины через Telegram.\n\n" +
        "Для повторной привязки используйте /start с новым кодом из веб-приложения."
      );
    } catch (error) {
      console.error("Error unlinking Telegram account:", error);
      await ctx.reply("❌ Произошла ошибка при подключении к серверу. Попробуйте позже.");
    }
  });

  // Text message handlers for keyboard buttons
  bot.hears("📝 Чекин", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    await ctx.conversation.enter("checkin");
  });
  
  bot.hears("📊 Моя статистика", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    try {
      const response = await fetch(`http://localhost:5000/api/telegram/stats?telegramId=${telegramId}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          await ctx.reply(
            "❌ Аккаунт не привязан.\n\n" +
            "Используйте /start для привязки аккаунта."
          );
        } else {
          await ctx.reply("❌ Не удалось получить статистику. Попробуйте позже.");
        }
        return;
      }
      
      const data = await response.json();
      
      let message = "📊 Ваша статистика чекинов\n\n";
      
      if (data.totalCheckins === 0) {
        message += "У вас пока нет чекинов.\n\nПройдите первый чекин с помощью кнопки 📝 Чекин";
      } else {
        message += `✅ Всего чекинов: ${data.totalCheckins}\n`;
        message += `🔥 Текущая серия: ${data.currentStreak} ${data.currentStreak === 1 ? 'неделя' : data.currentStreak < 5 ? 'недели' : 'недель'}\n`;
        message += `🏆 Самая длинная серия: ${data.longestStreak} ${data.longestStreak === 1 ? 'неделя' : data.longestStreak < 5 ? 'недели' : 'недель'}\n\n`;
        
        if (data.badge) {
          const badgeEmojis: Record<string, string> = {
            bronze: '🥉',
            silver: '🥈',
            gold: '🥇',
            diamond: '💎'
          };
          
          message += `${badgeEmojis[data.badge] || '⭐'} Текущий значок: ${data.badge === 'bronze' ? 'Бронзовый' : data.badge === 'silver' ? 'Серебряный' : data.badge === 'gold' ? 'Золотой' : 'Бриллиантовый'}\n`;
        }
        
        if (data.nextBadge && data.weeksToNextBadge !== undefined) {
          const badgeNames: Record<string, string> = {
            bronze: 'Бронзовому',
            silver: 'Серебряному',
            gold: 'Золотому',
            diamond: 'Бриллиантовому'
          };
          message += `🎯 До ${badgeNames[data.nextBadge]}: ${data.weeksToNextBadge} ${data.weeksToNextBadge === 1 ? 'неделя' : data.weeksToNextBadge < 5 ? 'недели' : 'недель'}\n`;
        }
        
        message += "\n💙 Продолжайте в том же духе!";
      }
      
      await ctx.reply(message);
      
    } catch (error) {
      console.error("Error fetching user stats:", error);
      await ctx.reply("❌ Произошла ошибка при подключении к серверу. Попробуйте позже.");
    }
  });
  
  bot.hears("❓ Помощь", async (ctx: MyContext) => {
    await ctx.reply(
      "📚 Доступные команды:\n\n" +
      "📝 Чекин - Пройти еженедельный чекин\n" +
      "   5 быстрых вопросов о вашей неделе\n\n" +
      "📊 Моя статистика - Посмотреть свою статистику\n" +
      "   Серии чекинов, значки и достижения\n\n" +
      "❓ Помощь - Показать эту справку\n\n" +
      "🔓 Отвязать аккаунт - Удалить связь\n" +
      "   с веб-приложением\n\n" +
      "💡 Все ответы чекинов полностью анонимны и используются\n" +
      "только для анализа трендов команды."
    );
  });
  
  bot.hears("🔓 Отвязать аккаунт", async (ctx: MyContext) => {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    try {
      const response = await fetch('http://localhost:5000/api/telegram/unlink-bot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ telegramId }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 404) {
          await ctx.reply("❌ Ваш аккаунт не привязан.");
        } else {
          await ctx.reply(`❌ ${data.message || 'Не удалось отвязать аккаунт.'}`);
        }
        return;
      }
      
      await ctx.reply(
        "✅ Аккаунт успешно отвязан!\n\n" +
        "Вы больше не будете получать уведомления и не сможете проходить чекины через Telegram.\n\n" +
        "Для повторной привязки используйте /start с новым кодом из веб-приложения."
      );
    } catch (error) {
      console.error("Error unlinking Telegram account:", error);
      await ctx.reply("❌ Произошла ошибка при подключении к серверу. Попробуйте позже.");
    }
  });
  
  // Callback query handlers for choice buttons
  bot.on("callback_query:data", async (ctx: MyContext) => {
    if (!ctx.callbackQuery) return;
    
    const data = ctx.callbackQuery.data;
    
    if (data === "choice_login") {
      await ctx.answerCallbackQuery();
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      await ctx.conversation.enter("login");
      return;
    }
    
    if (data === "choice_register") {
      await ctx.answerCallbackQuery();
      await ctx.editMessageReplyMarkup({ reply_markup: undefined });
      await ctx.conversation.enter("register");
      return;
    }
  });
  
  // Start command - handles account linking via deep link or credentials
  bot.command("start", async (ctx: MyContext) => {
  const linkCode = typeof ctx.match === 'string' ? ctx.match.trim() : undefined;
  
  // Check if user is already linked
  if (!linkCode && ctx.from) {
    const telegramId = ctx.from.id.toString();
    
    try {
      // Check if user is already linked
      const checkResponse = await fetch(`http://localhost:5000/api/telegram/check-link?telegramId=${telegramId}`);
      
      if (checkResponse.ok) {
        const data = await checkResponse.json();
        
        if (data.linked) {
          // User is already linked, show welcome message with keyboard
          await ctx.reply(
            `👋 С возвращением${data.user?.firstName ? ', ' + data.user.firstName : ''}!\n\n` +
            "Вы уже привязаны к Flicker. Используйте кнопки ниже для быстрого доступа к командам.",
            { reply_markup: getMainMenuKeyboard() }
          );
          return;
        }
      }
    } catch (error) {
      console.error("Error checking link status:", error);
    }
  }
  
  // If no code provided, show choice buttons
  if (!linkCode) {
    const choiceKeyboard = new InlineKeyboard()
      .text("У меня есть аккаунт", "choice_login")
      .row()
      .text("Я новый пользователь", "choice_register");
    
    await ctx.reply(
      "👋 Добро пожаловать в Flicker!\n\n" +
      "Я помогу вам подключиться к Flicker.\n\n" +
      "Выберите вариант:",
      { reply_markup: choiceKeyboard }
    );
    return;
  }
  
  // Try to link account with provided code
  try {
    if (!ctx.from) {
      await ctx.reply("❌ Не удалось получить информацию о пользователе Telegram.");
      return;
    }
    
    const telegramId = ctx.from.id.toString();
    
    // Use localhost for internal API calls (bot runs on same server)
    const response = await fetch('http://localhost:5000/api/telegram/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code: linkCode,
        telegramId: telegramId,
      }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      // Handle error cases
      if (response.status === 404) {
        await ctx.reply("❌ Код не найден. Пожалуйста, сгенерируйте новый код в веб-приложении.");
      } else if (response.status === 400) {
        await ctx.reply(`❌ ${data.message || 'Неверный код или код уже использован.'}`);
      } else {
        await ctx.reply("❌ Произошла ошибка при привязке аккаунта. Пожалуйста, попробуйте снова.");
      }
      return;
    }
    
    // Success!
    const userName = data.user?.firstName || ctx.from?.first_name || 'друг';
    await ctx.reply(
      `✅ Аккаунт успешно привязан!\n\n` +
      `Привет, ${userName}! 👋\n\n` +
      `Используйте кнопки ниже для быстрого доступа к функциям:\n` +
      `📝 Чекин - Еженедельный опрос\n` +
      `📊 Моя статистика - Серии и достижения\n\n` +
      `Добро пожаловать! 💙`,
      { reply_markup: getMainMenuKeyboard() }
    );
  } catch (error) {
    console.error("Error linking Telegram account:", error);
    await ctx.reply("❌ Произошла ошибка при подключении к серверу. Пожалуйста, попробуйте позже.");
  }
  });
}

// Start bot function
export async function startTelegramBot() {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    throw new Error("TELEGRAM_BOT_TOKEN environment variable is not set");
  }
  
  if (!bot) {
    throw new Error("Bot instance is not initialized");
  }
  
  try {
    console.log("🤖 Starting Telegram bot...");
    
    // Start bot with long polling
    await bot.start({
      onStart: (botInfo: any) => {
        console.log(`✅ Telegram bot started: @${botInfo.username}`);
      },
    });
  } catch (error) {
    console.error("Failed to start Telegram bot:", error);
    throw error;
  }
}

// Graceful shutdown
export async function stopTelegramBot() {
  if (!bot) {
    return;
  }
  
  try {
    console.log("🛑 Stopping Telegram bot...");
    await bot.stop();
    console.log("✅ Telegram bot stopped");
  } catch (error) {
    console.error("Failed to stop Telegram bot:", error);
  }
}
