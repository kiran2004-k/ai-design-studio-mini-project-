require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const axios = require('axios');

const User = require('./models/User');
const Project = require('./models/Project');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
const PORT = process.env.PORT || 4000;

const MONGO = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai-design-studio';
mongoose.connect(MONGO).then(()=>console.log('MongoDB connected')).catch(err=>console.error(err));

const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

// Helper: auth middleware
function auth(req, res, next){
  const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
  if(!token) return res.status(401).json({ error: 'Missing token' });
  try{
    const data = jwt.verify(token, JWT_SECRET);
    req.userId = data.id;
    next();
  }catch(e){
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Auth: register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if(!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  const existing = await User.findOne({ email });
  if(existing) return res.status(400).json({ error: 'Email already registered' });
  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash: hash });
  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
});

// Auth: login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if(!email || !password) return res.status(400).json({ error: 'Missing fields' });
  const user = await User.findOne({ email });
  if(!user) return res.status(400).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if(!ok) return res.status(400).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
});

// Projects
app.post('/api/projects', auth, async (req, res) => {
  const { title, content } = req.body;
  const p = await Project.create({ title: title || 'Untitled', owner: req.userId, content: content || {} });
  res.json(p);
});
app.get('/api/projects', auth, async (req, res) => {
  const list = await Project.find({ owner: req.userId }).sort({ updatedAt: -1 });
  res.json(list);
});
app.get('/api/projects/:id', auth, async (req, res) => {
  const p = await Project.findById(req.params.id);
  if(!p) return res.status(404).json({ error: 'Not found' });
  if(String(p.owner) !== String(req.userId)) return res.status(403).json({ error: 'Forbidden' });
  res.json(p);
});
app.put('/api/projects/:id', auth, async (req, res) => {
  const p = await Project.findById(req.params.id);
  if(!p) return res.status(404).json({ error: 'Not found' });
  if(String(p.owner) !== String(req.userId)) return res.status(403).json({ error: 'Forbidden' });
  p.title = req.body.title || p.title;
  p.content = req.body.content || p.content;
  await p.save();
  res.json(p);
});

// AI proxy - forwards prompt to OpenAI (requires OPENAI_API_KEY in env)
app.post('/api/ai', auth, async (req, res) => {
  const prompt = req.body.prompt;
  if(!prompt) return res.status(400).json({ error: 'Missing prompt' });
  const key = process.env.OPENAI_API_KEY;
  if(!key) return res.status(500).json({ error: 'Server missing OPENAI_API_KEY (set in .env)' });

  try{
    const resp = await axios.post('https://api.openai.com/v1/chat/completions', {
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 600
    }, {
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
    });
    const text = resp.data.choices && resp.data.choices[0] && resp.data.choices[0].message && resp.data.choices[0].message.content;
    res.json({ text: text || JSON.stringify(resp.data) });
  }catch(err){
    console.error('OpenAI error', err.response && err.response.data || err.message);
    res.status(500).json({ error: 'OpenAI request failed', detail: err.response && err.response.data });
  }
});

app.listen(PORT, ()=> console.log('Server running on', PORT));
