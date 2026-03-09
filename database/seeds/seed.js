/**
 * Seed Script
 * -----------
 * Creates demo users, categories, articles, and comments
 * so you can immediately test all API endpoints.
 *
 * Usage:
 *   npm run seed
 *   (server must already be running on http://localhost:1337)
 */

'use strict';

const axios = require('axios');

const BASE = 'http://localhost:1337/api';

// ── Demo data ──────────────────────────────────────────────────────────────

const USERS = [
  { username: 'alice', email: 'alice@example.com', password: 'Alice123!' },
  { username: 'bob',   email: 'bob@example.com',   password: 'Bob123!'   },
];

const CATEGORIES = [
  { name: 'Technology',  description: 'Tech news, tutorials, and deep dives.' },
  { name: 'Programming', description: 'Software development best practices.'   },
  { name: 'Travel',      description: 'Travel tips and destination guides.'    },
];

const ARTICLES = [
  {
    title:    'Getting Started with Node.js in 2025',
    excerpt:  'A beginner-friendly introduction to Node.js — from installation to your first HTTP server.',
    content:  `## What is Node.js?

Node.js is a JavaScript runtime built on Chrome's V8 JavaScript engine. It lets you run JavaScript outside the browser, making it perfect for building backend services.

## Installation

Download Node.js from the official website and follow the installer instructions.

## Your First HTTP Server

\`\`\`js
const http = require('http');
const server = http.createServer((req, res) => {
  res.end('Hello World!');
});
server.listen(3000);
\`\`\`

Run it with \`node server.js\` and visit http://localhost:3000.`,
    category: 1,   // Technology (1-indexed from seeded categories)
  },
  {
    title:   'PostgreSQL vs MySQL — Which Should You Choose?',
    excerpt: 'A practical comparison of two popular relational databases to help you pick the right one for your project.',
    content: `## Overview

Both PostgreSQL and MySQL are mature, production-proven relational databases. Here is a quick comparison.

## PostgreSQL Strengths

- Full ACID compliance
- Advanced data types (JSONB, arrays, hstore)
- Better for complex queries and analytics
- Strong standards compliance

## MySQL Strengths

- Extremely popular — vast hosting support
- Simpler setup for read-heavy workloads
- Faster for simple queries

## Verdict

Choose **PostgreSQL** for complex applications. Choose **MySQL** when ecosystem/hosting support is the priority.`,
    category: 2,   // Programming
  },
  {
    title:   'Top 5 Hidden Gems in Southeast Asia',
    excerpt: 'Skip the tourist traps. These five destinations offer authentic experiences without the crowds.',
    content: `## 1. Kampot, Cambodia

A sleepy riverside town famous for pepper farms and French colonial architecture.

## 2. Hpa-An, Myanmar

Stunning limestone karsts, cave temples, and zero tourist hordes.

## 3. Pai, Thailand

A mountain town beloved by backpackers for its waterfalls and hot springs.

## 4. Mrauk U, Myanmar

Ancient Buddhist temples rivaling Bagan — with almost no visitors.

## 5. Cat Ba Island, Vietnam

The largest island in Ha Long Bay, with jungle hiking and pristine beaches.`,
    category: 3,   // Travel
  },
];

const COMMENTS = [
  { content: 'Great intro! Exactly what I needed to get started.',    articleIndex: 0 },
  { content: 'Could you do a follow-up on async/await patterns?',     articleIndex: 0 },
  { content: 'We switched from MySQL to PostgreSQL last year — zero regrets.', articleIndex: 1 },
  { content: 'Kampot is magical. Went there in 2023 — highly recommend.', articleIndex: 2 },
];

// ─────────────────────────────────────────────────────────────────────────────

async function authPost(endpoint, data, token) {
  return axios.post(`${BASE}${endpoint}`, data, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function seed() {
  console.log('🌱  Starting seed...\n');

  // ── Step 1: Register / login users ────────────────────────────────────────
  const tokens = {};

  for (const user of USERS) {
    try {
      const res = await authPost('/auth/local/register', user);
      tokens[user.username] = res.data.jwt;
      console.log(`✓  Registered: ${user.username}`);
    } catch {
      try {
        const res = await authPost('/auth/local', {
          identifier: user.email,
          password:   user.password,
        });
        tokens[user.username] = res.data.jwt;
        console.log(`→  Logged in existing user: ${user.username}`);
      } catch (e) {
        console.error(`✗  Could not authenticate ${user.username}:`, e.response?.data?.error?.message);
      }
    }
  }

  const aliceToken = tokens['alice'];
  const bobToken   = tokens['bob'];

  if (!aliceToken) {
    console.error('\n✗  Alice token missing — aborting seed.');
    process.exit(1);
  }

  // ── Step 2: Create categories (as alice) ──────────────────────────────────
  const categoryIds = [];

  for (const cat of CATEGORIES) {
    try {
      const res = await authPost('/categories', { data: cat }, aliceToken);
      categoryIds.push(res.data.data.id);
      console.log(`✓  Category: ${cat.name}`);
    } catch (e) {
      const msg = e.response?.data?.error?.message || e.message;
      console.log(`→  Category "${cat.name}" skipped: ${msg}`);
      // Try to fetch existing id
      try {
        const list = await axios.get(`${BASE}/categories`);
        const found = list.data.data.find(c => c.attributes.name === cat.name);
        if (found) categoryIds.push(found.id);
      } catch {}
    }
  }

  // ── Step 3: Create articles (as alice) ────────────────────────────────────
  const articleIds = [];

  for (const art of ARTICLES) {
    try {
      const res = await authPost(
        '/articles',
        {
          data: {
            title:       art.title,
            content:     art.content,
            excerpt:     art.excerpt,
            category:    categoryIds[art.category - 1] || categoryIds[0],
            publishedAt: new Date().toISOString(),
          },
        },
        aliceToken
      );
      articleIds.push(res.data.data.id);
      console.log(`✓  Article: ${art.title}`);
    } catch (e) {
      console.log(`✗  Article failed: ${e.response?.data?.error?.message || e.message}`);
      articleIds.push(null);
    }
  }

  // ── Step 4: Add comments (as bob) ─────────────────────────────────────────
  if (bobToken) {
    for (const cmt of COMMENTS) {
      const articleId = articleIds[cmt.articleIndex];
      if (!articleId) continue;

      try {
        await authPost(
          '/comments',
          { data: { content: cmt.content, article: articleId } },
          bobToken
        );
        console.log(`✓  Comment on article ${articleId}`);
      } catch (e) {
        console.log(`✗  Comment failed: ${e.response?.data?.error?.message || e.message}`);
      }
    }
  }

  // ── Done ──────────────────────────────────────────────────────────────────
  console.log('\n✅  Seed complete!\n');
  console.log('Test tokens:');
  console.log(`  Alice: ${aliceToken}`);
  console.log(`  Bob:   ${bobToken || 'unavailable'}`);
  console.log('\nSave a token and set it in Postman / curl as:');
  console.log('  Authorization: Bearer <token>');
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
