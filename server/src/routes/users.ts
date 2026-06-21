import { getAll, getById, create, update, remove, query } from '../database/db.js';
import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  const { role } = req.query;
  const filters: Record<string, any> = {};
  
  if (role) {
    filters.role = role;
  }
  
  const users = Object.keys(filters).length > 0 
    ? query('users', filters).list 
    : getAll('users');
  res.json(users);
});

router.get('/:id', (req, res) => {
  const user = getById('users', req.params.id);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  res.json(user);
});

router.post('/', (req, res) => {
  const { name, role, department } = req.body;
  
  const user = create('users', {
    name,
    role,
    department: department || '',
  });
  
  res.status(201).json(user);
});

router.put('/:id', (req, res) => {
  const { name, role, department } = req.body;
  
  const user = update('users', req.params.id, {
    name,
    role,
    department: department || '',
  });
  
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  
  res.json(user);
});

router.delete('/:id', (req, res) => {
  const success = remove('users', req.params.id);
  if (!success) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  res.json({ success: true });
});

router.post('/login', (req, res) => {
  const { userId } = req.body;
  const user = getById('users', userId);
  if (!user) {
    res.status(404).json({ error: '用户不存在' });
    return;
  }
  res.json(user);
});
