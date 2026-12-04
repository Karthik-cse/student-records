const router = require('express').Router();
const students = require('../controllers/studentController');

router.route('/').get(students.getStudents).post(students.createStudent);

router
  .route('/:id')
  .get(students.getStudent)
  .put(students.updateStudent)
  .delete(students.deleteStudent);

module.exports = router;
