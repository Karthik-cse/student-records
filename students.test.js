const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Student = require('../src/models/Student');

let mongo;
const sample = {
  rollNumber: 'cs101',
  name: 'Asha Verma',
  email: 'asha@example.com',
  course: 'Computer Science',
  year: 2,
  marks: 88,
};
const create = (data = sample) => request(app).post('/api/students').send(data);

before(async () => {
  // Uses TEST_MONGODB_URI if given, otherwise starts a temporary in-memory MongoDB
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await mongoose.connect(uri, { dbName: 'student_records_test' });
  await Student.init();
});

beforeEach(() => Student.deleteMany({}));

after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('creates a student', async () => {
  const res = await create().expect(201);
  assert.equal(res.body.data.rollNumber, 'CS101');
});

test('rejects missing and invalid fields', async () => {
  await create({}).expect(400);
  await create({ ...sample, email: 'wrong' }).expect(400);
  await create({ ...sample, year: 9 }).expect(400);
  await create({ ...sample, marks: 'abc' }).expect(400);
});

test('rejects duplicate roll number or email', async () => {
  await create().expect(201);
  await create({ ...sample, email: 'other@example.com' }).expect(409);
  await create({ ...sample, rollNumber: 'CS102' }).expect(409);
});

test('lists with search, filter, sort and pagination', async () => {
  await create();
  await create({ ...sample, rollNumber: 'EC201', name: 'Ravi Kumar', email: 'ravi@example.com', course: 'Electronics', marks: 72 });

  const search = await request(app).get('/api/students?search=ravi').expect(200);
  assert.equal(search.body.total, 1);

  const filtered = await request(app).get('/api/students?course=Electronics&year=2').expect(200);
  assert.equal(filtered.body.data[0].rollNumber, 'EC201');

  const paged = await request(app).get('/api/students?sort=-marks&limit=1&page=2').expect(200);
  assert.equal(paged.body.totalPages, 2);
  assert.equal(paged.body.data[0].marks, 72);

  const special = await request(app).get('/api/students?search=(').expect(200);
  assert.equal(special.body.total, 0);

  await request(app).get('/api/students?sort=password').expect(400);
  await request(app).get('/api/students?year=abc').expect(400);
});

test('views, updates and deletes a student', async () => {
  const { body } = await create();
  const url = `/api/students/${body.data._id}`;

  await request(app).get(url).expect(200);
  const updated = await request(app).put(url).send({ marks: 95 }).expect(200);
  assert.equal(updated.body.data.marks, 95);
  assert.equal(updated.body.data.name, sample.name);

  await request(app).put(url).send({ marks: 200 }).expect(400);
  await request(app).put(url).send({ name: null }).expect(400);
  await request(app).put(url).send({}).expect(400);

  await request(app).delete(url).expect(200);
  await request(app).get(url).expect(404);
  await request(app).put(url).send({ marks: 1 }).expect(404);
  await request(app).delete(url).expect(404);
});

test('handles bad ids, bad JSON and unknown routes', async () => {
  await request(app).get('/api/students/123').expect(400);
  await request(app).post('/api/students').set('Content-Type', 'application/json').send('{bad').expect(400);
  await request(app).get('/nope').expect(404);
});
