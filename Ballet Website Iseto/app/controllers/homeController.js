const Child = require('../models/Child');
const Message = require('../models/Message');

exports.homePage = (req, res) => {
  res.render('home', { title: 'Dance Studio Spark — Начало', currentPage: 'home' });
};

exports.schedulePage = (req, res) => {
  res.render('schedule', { title: 'График — Dance Studio Spark', currentPage: 'schedule' });
};

exports.teacherPage = (req, res) => {
  res.render('teacher', { title: 'Преподавател — Dance Studio Spark', currentPage: 'teacher' });
};

exports.contactsPage = (req, res) => {
  res.render('contacts', { title: 'Контакт — Dance Studio Spark', currentPage: 'contacts' });
};

exports.postContact = async (req, res) => {
  try {
    const { name, email, message } = req.body;
    await Message.create(name, email, message);
    req.flash('success', 'Благодарим ви! Вашето запитване беше изпратено успешно.');
  } catch (err) {
    console.error('Error saving contact message:', err);
    req.flash('error', 'Възникна грешка при изпращането на съобщението. Моля, опитайте отново.');
  }
  res.redirect('/contacts');
};

exports.beginnersPage = (req, res) => {
  res.render('groups/beginners', { title: 'Начинаещи деца — Dance Studio Spark', currentPage: 'groups' });
};

exports.advancedPage = (req, res) => {
  res.render('groups/advanced', { title: 'Напреднали деца — Dance Studio Spark', currentPage: 'groups' });
};

exports.adultsPage = (req, res) => {
  res.render('groups/adults', { title: 'Възрастни — Dance Studio Spark', currentPage: 'groups' });
};

exports.costumeDesignerPage = (req, res) => {
  res.render('costume-designer', { title: 'AI Дизайнер на костюми — Dance Studio Spark', currentPage: 'costume-designer' });
};
