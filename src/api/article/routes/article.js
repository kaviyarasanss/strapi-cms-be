'use strict';

/**
 * Article routes
 *
 * All routes defined explicitly — avoids createCoreRouter().routes being
 * evaluated at module-load time before Strapi's content-type registry is ready.
 *
 * /articles/me MUST come before /articles/:id so Express matches it first.
 */
module.exports = {
  routes: [
    // ── Custom ───────────────────────────────────────────────────────────────
    {
      method:  'GET',
      path:    '/articles/me',
      handler: 'api::article.article.myArticles',
      config:  { policies: [], middlewares: [] },
    },

    // ── Standard CRUD ────────────────────────────────────────────────────────
    {
      method:  'GET',
      path:    '/articles',
      handler: 'api::article.article.find',
      config:  { auth: false, policies: [], middlewares: [] },
    },
    {
      method:  'GET',
      path:    '/articles/:id',
      handler: 'api::article.article.findOne',
      config:  { auth: false, policies: [], middlewares: [] },
    },
    {
      method:  'POST',
      path:    '/articles',
      handler: 'api::article.article.create',
      config:  { policies: [], middlewares: [] },
    },
    {
      method:  'PUT',
      path:    '/articles/:id',
      handler: 'api::article.article.update',
      config:  { policies: [], middlewares: [] },
    },
    {
      method:  'DELETE',
      path:    '/articles/:id',
      handler: 'api::article.article.delete',
      config:  { policies: [], middlewares: [] },
    },
  ],
};
