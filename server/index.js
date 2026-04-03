const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const authenticate = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Access denied' });
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.user.create({
      data: { email, password: hashedPassword }
    });
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    res.status(400).json({ error: 'User already exists' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET);
  res.json({ token, user: { id: user.id, email: user.email } });
});

app.get('/api/todos', authenticate, async (req, res) => {
  const todos = await prisma.todo.findMany({ where: { userId: req.user.id } });
  res.json(todos);
});

app.post('/api/todos', authenticate, async (req, res) => {
  const { title, dueAt } = req.body;
  const todo = await prisma.todo.create({
    data: {
      title,
      completed: false,
      dueAt: dueAt ? new Date(dueAt) : null,
      userId: req.user.id,
    },
  });
  res.json(todo);
});

app.put('/api/todos/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { title, completed, dueAt } = req.body;
  const existing = await prisma.todo.findFirst({
    where: { id: parseInt(id), userId: req.user.id },
  });
  if (!existing) return res.status(404).json({ error: 'Todo not found' });

  const todo = await prisma.todo.update({
    where: { id: parseInt(id) },
    data: {
      ...(title !== undefined ? { title } : {}),
      ...(completed !== undefined ? { completed } : {}),
      ...(dueAt !== undefined ? { dueAt: dueAt ? new Date(dueAt) : null } : {}),
    },
  });
  res.json(todo);
});

app.delete('/api/todos/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  await prisma.todo.deleteMany({
    where: { id: parseInt(id), userId: req.user.id }
  });
  res.json({ message: 'Deleted' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));