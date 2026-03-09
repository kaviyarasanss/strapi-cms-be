'use strict';

const { createCoreController } = require('@strapi/strapi').factories;

/**
 * Article controller
 *
 * Extends Strapi's default CRUD controller with:
 * - Auto-generate slug from title (uid fields don't auto-generate via REST)
 * - Auto-assign author on create
 * - Auto-calculate reading time
 * - Ownership check on update/delete
 * - Increment view count on findOne
 * - Custom myArticles action
 */
module.exports = createCoreController('api::article.article', ({ strapi }) => ({

  // ── CREATE ────────────────────────────────────────────────────────────────
  async create(ctx) {
    const { id: userId } = ctx.state.user;
    const { content, title, ...rest } = ctx.request.body.data || {};

    // Auto-calculate reading time (~200 words per minute)
    const wordCount   = content ? content.trim().split(/\s+/).length : 0;
    const readingTime = Math.max(1, Math.ceil(wordCount / 200));

    // uid fields don't auto-generate via REST API — build slug from title
    const slug = slugify(title) + '-' + Date.now();

    ctx.request.body.data = {
      ...rest,
      title,
      content,
      slug,
      author: userId,
      readingTime,
    };

    const response = await super.create(ctx);
    return response;
  },

  // ── FIND (list) ───────────────────────────────────────────────────────────
  async find(ctx) {
    ctx.query.populate = {
      author:     { fields: ['id', 'username', 'email'] },
      category:   { fields: ['id', 'name', 'slug'] },
      coverImage: { fields: ['url', 'alternativeText', 'width', 'height'] },
    };

    const response = await super.find(ctx);
    return response;
  },

  // ── FIND ONE ──────────────────────────────────────────────────────────────
  async findOne(ctx) {
    const { id } = ctx.params;

    ctx.query.populate = {
      author:     { fields: ['id', 'username', 'email'] },
      category:   { fields: ['id', 'name', 'slug'] },
      coverImage: { fields: ['url', 'alternativeText'] },
      comments: {
        populate: { author: { fields: ['id', 'username'] } },
        filters:  { isApproved: true },
        sort:     ['createdAt:asc'],
      },
    };

    const response = await super.findOne(ctx);

    // Passive view tracking — fire-and-forget
    if (response?.data) {
      const current = response.data.attributes?.viewCount || 0;
      strapi.entityService
        .update('api::article.article', id, { data: { viewCount: current + 1 } })
        .catch(() => {}); // non-critical
    }

    return response;
  },

  // ── UPDATE (owner only) ───────────────────────────────────────────────────
  async update(ctx) {
    const forbidden = await assertOwnership(ctx, strapi, 'api::article.article');
    if (forbidden) return;

    // Recalculate reading time if content is included in the update
    if (ctx.request.body.data?.content) {
      const wordCount   = ctx.request.body.data.content.trim().split(/\s+/).length;
      ctx.request.body.data.readingTime = Math.max(1, Math.ceil(wordCount / 200));
    }

    return await super.update(ctx);
  },

  // ── DELETE (owner only) ───────────────────────────────────────────────────
  async delete(ctx) {
    const forbidden = await assertOwnership(ctx, strapi, 'api::article.article');
    if (forbidden) return;

    return await super.delete(ctx);
  },

  // ── MY ARTICLES (custom) ──────────────────────────────────────────────────
  async myArticles(ctx) {
    const { id: userId } = ctx.state.user;

    const { pagination, sort } = ctx.query;

    const articles = await strapi.entityService.findMany('api::article.article', {
      filters: { author: { id: userId } },
      populate: {
        category:   { fields: ['id', 'name', 'slug'] },
        coverImage: { fields: ['url'] },
      },
      sort: sort || { createdAt: 'desc' },
      ...(pagination && { start: pagination.start, limit: pagination.limit }),
    });

    return ctx.send({ data: articles });
  },

}));

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Convert a string into a URL-safe slug.
 * e.g. "Hello World!" → "hello-world"
 */
function slugify(str = '') {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')   // remove non-word chars except spaces/hyphens
    .replace(/[\s_]+/g, '-')    // spaces and underscores → hyphens
    .replace(/--+/g, '-')       // collapse consecutive hyphens
    .replace(/^-+|-+$/g, '');   // strip leading/trailing hyphens
}

// Shared helper: verify the authenticated user owns the resource.
// Returns true and sets a 403 response if ownership check fails.
async function assertOwnership(ctx, strapi, uid) {
  const { id }     = ctx.params;
  const { id: userId } = ctx.state.user;

  const entity = await strapi.entityService.findOne(uid, id, {
    populate: { author: { fields: ['id'] } },
  });

  if (!entity) {
    ctx.notFound('Resource not found');
    return true;
  }

  if (String(entity.author?.id) !== String(userId)) {
    ctx.forbidden('You are not allowed to modify this resource');
    return true;
  }

  return false;
}
