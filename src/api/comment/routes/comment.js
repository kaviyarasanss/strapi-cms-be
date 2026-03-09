'use strict';

/**
 * Comment routes
 *
 * All routes defined explicitly — avoids createCoreRouter().routes being
 * evaluated at module-load time before Strapi's content-type registry is ready.
 *
 * Custom /articles/:articleId/comments MUST come before /comments/:id.
 */
module.exports = {
  routes: [
    // ── Custom: public comments by article ───────────────────────────────────
    {
      method:  'GET',
      path:    '/articles/:articleId/comments',
      handler: 'api::comment.comment.findByArticle',
      config:  { auth: false, policies: [], middlewares: [] },
    },

    // ── Standard CRUD ────────────────────────────────────────────────────────
    {
      method:  'GET',
      path:    '/comments',
      handler: 'api::comment.comment.find',
      config:  { auth: false, policies: [], middlewares: [] },
    },
    {
      method:  'GET',
      path:    '/comments/:id',
      handler: 'api::comment.comment.findOne',
      config:  { auth: false, policies: [], middlewares: [] },
    },
    {
      method:  'POST',
      path:    '/comments',
      handler: 'api::comment.comment.create',
      config:  { policies: [], middlewares: [] },
    },
    {
      method:  'PUT',
      path:    '/comments/:id',
      handler: 'api::comment.comment.update',
      config:  { policies: [], middlewares: [] },
    },
    {
      method:  'DELETE',
      path:    '/comments/:id',
      handler: 'api::comment.comment.delete',
      config:  { policies: [], middlewares: [] },
    },
  ],
};
