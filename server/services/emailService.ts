interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

class EmailService {
  private transporter: any = null;
  private isEmailEnabled: boolean = false;
  private nodemailer: any = null;

  constructor() {
    // Lazy initialization - will be done on first email send attempt
    console.warn("Email service initialized - will check config on first use");
  }

  private async initializeIfNeeded(): Promise<void> {
    if (this.transporter !== null || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return; // Already initialized or no credentials
    }

    try {
      // Lazy import nodemailer to avoid startup crashes
      this.nodemailer = await import('nodemailer');
      
      this.transporter = this.nodemailer.default.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      this.isEmailEnabled = true;
      console.log("Email service initialized with SMTP configuration");
    } catch (error) {
      console.warn("Email service disabled: nodemailer unavailable or config error:", error);
      this.isEmailEnabled = false;
      this.transporter = null;
    }
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    await this.initializeIfNeeded();
    
    const resetUrl = `${process.env.APP_URL || "http://localhost:5000"}/reset-password/confirm?token=${token}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: linear-gradient(135deg, hsl(221, 83%, 53%) 0%, hsl(262, 83%, 58%) 100%); padding: 20px; text-align: center; }
          .logo { color: white; font-size: 24px; font-weight: bold; }
          .content { padding: 30px 20px; background: white; }
          .button { display: inline-block; background: hsl(221, 83%, 53%); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">⚡ Flicker</div>
          </div>
          <div class="content">
            <h2>Восстановление пароля</h2>
            <p>Здравствуйте!</p>
            <p>Вы запросили сброс пароля для вашего аккаунта в Flicker. Нажмите на кнопку ниже, чтобы создать новый пароль:</p>
            <a href="${resetUrl}" class="button">Сбросить пароль</a>
            <p>Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.</p>
            <p>Ссылка действительна в течение 1 часа.</p>
            <p>С уважением,<br>Команда Flicker</p>
          </div>
          <div class="footer">
            <p>Это автоматическое письмо, пожалуйста, не отвечайте на него.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: "Восстановление пароля - Flicker",
      html,
    });
  }

  async sendWelcomeEmail(email: string, companyName: string): Promise<void> {
    await this.initializeIfNeeded();
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: linear-gradient(135deg, hsl(221, 83%, 53%) 0%, hsl(262, 83%, 58%) 100%); padding: 20px; text-align: center; }
          .logo { color: white; font-size: 24px; font-weight: bold; }
          .content { padding: 30px 20px; background: white; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">⚡ Flicker</div>
          </div>
          <div class="content">
            <h2>Добро пожаловать в Flicker!</h2>
            <p>Здравствуйте!</p>
            <p>Добро пожаловать в Flicker! Ваша компания "${companyName}" была успешно зарегистрирована.</p>
            <p>Flicker поможет вам:</p>
            <ul>
              <li>Предотвратить выгорание сотрудников</li>
              <li>Получать анонимную обратную связь</li>
              <li>Отслеживать динамику благополучия команды</li>
            </ul>
            <p>Теперь вы можете создавать отделы и приглашать сотрудников для участия в еженедельных чекинах.</p>
            <p>С уважением,<br>Команда Flicker</p>
          </div>
          <div class="footer">
            <p>Это автоматическое письмо, пожалуйста, не отвечайте на него.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: "Добро пожаловать в Flicker!",
      html,
    });
  }

  async sendWeeklyReminder(email: string, firstName?: string): Promise<void> {
    await this.initializeIfNeeded();
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
          .header { background: linear-gradient(135deg, hsl(221, 83%, 53%) 0%, hsl(262, 83%, 58%) 100%); padding: 20px; text-align: center; }
          .logo { color: white; font-size: 24px; font-weight: bold; }
          .content { padding: 30px 20px; background: white; }
          .button { display: inline-block; background: hsl(221, 83%, 53%); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">⚡ Flicker</div>
          </div>
          <div class="content">
            <h2>Время для еженедельного чекина!</h2>
            <p>Привет${firstName ? `, ${firstName}` : ''}!</p>
            <p>Пришло время поделиться тем, как прошла ваша рабочая неделя. Это займет всего 30 секунд.</p>
            <p>Ваши ответы полностью анонимны и помогают сделать рабочую среду лучше для всех.</p>
            <a href="${process.env.APP_URL || "http://localhost:5000"}" class="button">Пройти чекин</a>
            <p>Спасибо за участие!</p>
            <p>С уважением,<br>Команда Flicker</p>
          </div>
          <div class="footer">
            <p>Это автоматическое письмо, пожалуйста, не отвечайте на него.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: "Время для еженедельного чекина - Flicker",
      html,
    });
  }

  private async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.isEmailEnabled || !this.transporter) {
      console.warn("Email sending skipped: Email service not configured");
      return;
    }
    
    try {
      await this.transporter.sendMail({
        from: `"Flicker" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        ...options,
      });
      console.log(`Email sent successfully to ${options.to}`);
    } catch (error) {
      console.error("Failed to send email:", error);
      throw new Error("Failed to send email");
    }
  }
}

export const emailService = new EmailService();