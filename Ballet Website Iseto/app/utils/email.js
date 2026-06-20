const nodemailer = require('nodemailer');

/**
 * Sends a password reset email.
 * If SMTP credentials are provided in .env, it uses them to send a real email.
 * Otherwise, it automatically creates a free Ethereal test account and logs the inbox link.
 */
async function sendResetEmail(toEmail, resetLink) {
  let transporter;

  const useRealSMTP = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (useRealSMTP) {
    // Configured for production / real SMTP (Gmail, SendGrid, Host SMTP, etc.)
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } else {
    // Fallback: Create a test account on Ethereal Email on the fly (perfect for development)
    console.log('✉️ No SMTP configured in .env. Creating temporary Ethereal test account...');
    const testAccount = await nodemailer.createTestAccount();
    
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  }

  const fromName = 'Dance Studio Spark';
  const fromEmail = process.env.EMAIL_FROM || 'no-reply@sparkdance.bg';

  const mailOptions = {
    from: `"${fromName}" <${fromEmail}>`,
    to: toEmail,
    subject: 'Нулиране на парола — Dance Studio Spark',
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <span style="font-size: 40px;">🩰</span>
          <h2 style="color: #be3455; margin-top: 10px;">Dance Studio Spark</h2>
        </div>
        
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">Здравейте,</p>
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">Получихме заявка за нулиране на паролата за вашия профил в платформата на Dance Studio Spark.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #be3455; color: white; padding: 12px 24px; text-decoration: none; border-radius: 20px; font-weight: bold; display: inline-block; font-size: 16px; box-shadow: 0 4px 6px rgba(190, 52, 85, 0.2);">
            Нулирай паролата
          </a>
        </div>
        
        <p style="font-size: 14px; color: #6b7280; line-height: 1.6;">Ако бутонът не работи, копирайте и поставете следния линк в браузъра си:</p>
        <p style="font-size: 14px; color: #be3455; word-break: break-all;"><a href="${resetLink}" style="color: #be3455;">${resetLink}</a></p>
        
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        
        <p style="font-size: 12px; color: #9ca3af; line-height: 1.6; text-align: center;">
          Този линк е валиден за 1 час. Ако не сте заявявали нулиране на паролата, моля игнорирайте този имейл.
        </p>
      </div>
    `
  };

  const info = await transporter.sendMail(mailOptions);

  if (!useRealSMTP) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`✉️ Email sent successfully!`);
    console.log(`✉️ Preview sent email at: ${previewUrl}`);
    return previewUrl; // Return the preview URL so we can show it on screen
  }

  console.log(`📧 Real email sent to ${toEmail} (ID: ${info.messageId})`);
  return null;
}

async function sendTrainingReminderEmail(toEmail, childName, startTime, ageGroup) {
  let transporter;
  const useRealSMTP = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

  if (useRealSMTP) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } else {
    console.log('✉️ No SMTP configured in .env. Creating temporary Ethereal test account...');
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  }

  const fromName = 'Dance Studio Spark';
  const fromEmail = process.env.EMAIL_FROM || 'no-reply@sparkdance.bg';

  const mailOptions = {
    from: `"${fromName}" <${fromEmail}>`,
    to: toEmail,
    subject: `Напомняне за тренировка на ${childName} — Dance Studio Spark`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <span style="font-size: 40px;">🩰</span>
          <h2 style="color: #be3455; margin-top: 10px;">Предстояща Тренировка!</h2>
        </div>
        
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">Здравейте,</p>
        <p style="font-size: 16px; color: #374151; line-height: 1.6;">Искаме да ви напомним, че вашето дете <strong>${childName}</strong> има планирана балетна тренировка днес от <strong>${startTime} ч.</strong></p>
        
        <div style="background-color: #fff5f6; border-left: 4px solid #be3455; padding: 15px; margin: 20px 0; border-radius: 4px;">
          <h4 style="margin: 0 0 5px 0; color: #be3455;">Детайли за часа:</h4>
          <p style="margin: 0; color: #4b5563; font-size: 15px;">
            <strong>Група:</strong> ${ageGroup} години<br>
            <strong>Час на започване:</strong> ${startTime} ч.<br>
            <strong>Подготовка:</strong> Не забравяйте балетните пачки, палците и бутилка с вода!
          </p>
        </div>
        
        <p style="font-size: 14px; color: #6b7280; line-height: 1.6;">Можете да потвърдите или прегледате графика в профила си на нашия сайт.</p>
        
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        
        <p style="font-size: 12px; color: #9ca3af; line-height: 1.6; text-align: center;">
          Dance Studio Spark — Балетна академия за малки и големи мечтатели.
        </p>
      </div>
    `
  };

  const info = await transporter.sendMail(mailOptions);

  if (!useRealSMTP) {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`✉️ Reminder email sent successfully!`);
    console.log(`✉️ Preview sent reminder email at: ${previewUrl}`);
    return previewUrl;
  }

  console.log(`📧 Real reminder email sent to ${toEmail} (ID: ${info.messageId})`);
  return null;
}

module.exports = { sendResetEmail, sendTrainingReminderEmail };
