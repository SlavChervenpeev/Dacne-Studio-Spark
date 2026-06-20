const User = require('../models/User');
const { sendResetEmail } = require('../utils/email');

exports.getLogin = (req, res) => {
  const error = req.session.authError || null;
  delete req.session.authError;
  res.render('auth/login', { title: 'Вход — Dance Studio Spark', currentPage: 'login', error: error });
};

exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      req.session.authError = 'Невалиден email или парола.';
      req.flash('error', 'Невалиден email или парола.');
      return res.redirect('/auth/login');
    }

    const isValid = await User.verifyPassword(password, user.password_hash);
    if (!isValid) {
      req.session.authError = 'Невалиден email или парола.';
      req.flash('error', 'Невалиден email или парола.');
      return res.redirect('/auth/login');
    }

    req.session.userId = user.id;
    req.session.userName = user.name;
    req.session.userRole = user.role;
    req.flash('success', `Добре дошли, ${user.name}!`);
    res.redirect('/profile');
  } catch (err) {
    console.error('Login error:', err);
    req.session.authError = 'Възникна грешка. Опитайте отново.';
    req.flash('error', 'Възникна грешка. Опитайте отново.');
    res.redirect('/auth/login');
  }
};

exports.getRegister = (req, res) => {
  const error = req.session.registerError || null;
  const oldInput = req.session.registerOldInput || {};
  delete req.session.registerError;
  delete req.session.registerOldInput;
  res.render('auth/register', { 
    title: 'Регистрация — Dance Studio Spark', 
    currentPage: 'register', 
    error: error,
    oldInput: oldInput
  });
};

exports.postRegister = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    const saveInputAndRedirect = (errorMessage) => {
      req.session.registerError = errorMessage;
      req.session.registerOldInput = { name, email };
      req.flash('error', errorMessage);
      return res.redirect('/auth/register');
    };

    if (!name || !email || !password) {
      return saveInputAndRedirect('Всички полета са задължителни.');
    }

    if (password.length < 6) {
      return saveInputAndRedirect('Паролата трябва да е поне 6 символа.');
    }

    const hasUppercase = /[A-Z]/.test(password) || /[А-Я]/.test(password);
    const hasLowercase = /[a-z]/.test(password) || /[а-я]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9А-Яа-я]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasDigit || !hasSpecial) {
      return saveInputAndRedirect('Паролата трябва да съдържа поне 1 главна буква, 1 малка буква, 1 цифра и 1 специален знак.');
    }

    if (password !== confirmPassword) {
      return saveInputAndRedirect('Паролите не съвпадат.');
    }

    const existing = await User.findByEmail(email);
    if (existing) {
      return saveInputAndRedirect('Този email вече е регистриран.');
    }

    await User.create(email, password, name, 'parent');
    req.flash('success', 'Регистрацията е успешна! Моля, влезте.');
    res.redirect('/auth/login');
  } catch (err) {
    console.error('Register error:', err);
    req.session.registerError = 'Възникна грешка. Опитайте отново.';
    req.flash('error', 'Възникна грешка. Опитайте отново.');
    res.redirect('/auth/register');
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
};

// --- Forgot Password ---

exports.getForgotPassword = (req, res) => {
  res.render('auth/forgot-password', {
    title: 'Забравена парола — Dance Studio Spark',
    currentPage: 'forgot-password'
  });
};

exports.postForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      req.flash('error', 'Моля, въведете email адрес.');
      return res.redirect('/auth/forgot-password');
    }

    const user = await User.findByEmail(email);

    let resetLink = null;
    let previewLink = null;

    if (user) {
      const token = await User.createResetToken(email);
      resetLink = `${req.protocol}://${req.get('host')}/auth/reset-password/${token}`;
      console.log(`🔑 Password reset link for ${email}: ${resetLink}`);
      
      // Send the email (returns Ethereal preview link if local mock SMTP, or null if real SMTP)
      previewLink = await sendResetEmail(email, resetLink);
    } else {
      // Small delay for non-existing users to prevent timing attacks
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    res.render('auth/forgot-password-sent', {
      title: 'Проверете имейла си — Dance Studio Spark',
      currentPage: 'forgot-password',
      resetLink: resetLink,
      previewLink: previewLink
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    req.flash('error', 'Възникна грешка. Опитайте отново.');
    res.redirect('/auth/forgot-password');
  }
};

// --- Reset Password ---

exports.getResetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const resetRecord = await User.findByResetToken(token);

    if (!resetRecord) {
      req.flash('error', 'Този линк за нулиране е невалиден или изтекъл.');
      return res.redirect('/auth/forgot-password');
    }

    res.render('auth/reset-password', {
      title: 'Нова парола — Dance Studio Spark',
      currentPage: 'reset-password',
      token: token
    });
  } catch (err) {
    console.error('Reset password page error:', err);
    req.flash('error', 'Възникна грешка. Опитайте отново.');
    res.redirect('/auth/forgot-password');
  }
};

exports.postResetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    const resetRecord = await User.findByResetToken(token);

    if (!resetRecord) {
      req.flash('error', 'Този линк за нулиране е невалиден или изтекъл.');
      return res.redirect('/auth/forgot-password');
    }

    if (!password || password.length < 6) {
      req.flash('error', 'Паролата трябва да е поне 6 символа.');
      return res.redirect(`/auth/reset-password/${token}`);
    }

    const hasUppercase = /[A-Z]/.test(password) || /[А-Я]/.test(password);
    const hasLowercase = /[a-z]/.test(password) || /[а-я]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9А-Яа-я]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasDigit || !hasSpecial) {
      req.flash('error', 'Паролата трябва да съдържа поне 1 главна буква, 1 малка буква, 1 цифра и 1 специален знак.');
      return res.redirect(`/auth/reset-password/${token}`);
    }

    if (password !== confirmPassword) {
      req.flash('error', 'Паролите не съвпадат.');
      return res.redirect(`/auth/reset-password/${token}`);
    }

    // Update the password and invalidate the token
    await User.updatePassword(resetRecord.email, password);
    await User.invalidateResetToken(token);

    req.flash('success', 'Паролата е сменена успешно! Моля, влезте с новата парола.');
    res.redirect('/auth/login');
  } catch (err) {
    console.error('Reset password error:', err);
    req.flash('error', 'Възникна грешка. Опитайте отново.');
    res.redirect('/auth/forgot-password');
  }
};

