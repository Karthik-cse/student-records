const Student = require('../models/Student');
const ApiError = require('../middleware/ApiError');

// Only these fields can be set by a client (blocks changes to _id, createdAt, etc.)
const FIELDS = ['rollNumber', 'name', 'email', 'course', 'year', 'marks'];
const SORTABLE = ['name', 'rollNumber', 'year', 'marks', 'createdAt'];

function pickFields(body = {}) {
  return Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
}

// Treat user input as plain text inside a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toPositiveInt(value, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

exports.createStudent = async (req, res) => {
  const student = await Student.create(pickFields(req.body));
  res.status(201).json({ success: true, data: student });
};

exports.getStudents = async (req, res) => {
  const { search, course, year, sort = '-createdAt' } = req.query;
  const page = Math.min(toPositiveInt(req.query.page, 1), 100000);
  const limit = Math.min(toPositiveInt(req.query.limit, 10), 100);

  const filter = {};
  if (typeof course === 'string' && course) filter.course = course;
  if (year !== undefined) {
    if (!/^[1-5]$/.test(year)) throw new ApiError(400, 'Year must be between 1 and 5');
    filter.year = Number(year);
  }
  if (typeof search === 'string' && search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { rollNumber: pattern }, { email: pattern }];
  }

  if (typeof sort !== 'string' || !SORTABLE.includes(sort.replace(/^-/, ''))) {
    throw new ApiError(400, `Sort must be one of: ${SORTABLE.join(', ')} (prefix - for descending)`);
  }

  const [students, total] = await Promise.all([
    Student.find(filter).sort(`${sort} _id`).skip((page - 1) * limit).limit(limit),
    Student.countDocuments(filter),
  ]);

  res.json({
    success: true,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    data: students,
  });
};

exports.getStudent = async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');
  res.json({ success: true, data: student });
};

exports.updateStudent = async (req, res) => {
  const updates = pickFields(req.body);
  if (Object.keys(updates).length === 0) throw new ApiError(400, 'No valid fields to update');

  // Load then save, so every schema validator runs exactly as it does on create
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');
  student.set(updates);
  await student.save();
  res.json({ success: true, data: student });
};

exports.deleteStudent = async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');
  res.json({ success: true, message: 'Student deleted' });
};
