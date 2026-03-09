'use strict';

const { createCoreController } = require('@strapi/strapi').factories;

/**
 * Category controller
 */
module.exports = createCoreController('api::category.category', ({ strapi }) => ({

  // ── CREATE — auto-generate slug ───────────────────────────────────────────
  async create(ctx) {
    const { name, ...rest } = ctx.request.body.data || {};
    ctx.request.body.data = {
      ...rest,
      name,
      slug: slugify(name),
    };
    return await super.create(ctx);
  },

  // ── FIND (list) ───────────────────────────────────────────────────────────
  async find(ctx) {
    ctx.query.populate = {
      articles: {
        fields:  ['id', 'title', 'slug', 'excerpt', 'publishedAt'],
        filters: { publishedAt: { $notNull: true } },
      },
    };

    return await super.find(ctx);
  },

  // ── FIND ONE ──────────────────────────────────────────────────────────────
  async findOne(ctx) {
    ctx.query.populate = {
      articles: {
        fields:   ['id', 'title', 'slug', 'excerpt', 'publishedAt', 'viewCount', 'readingTime'],
        filters:  { publishedAt: { $notNull: true } },
        sort:     ['createdAt:desc'],
        populate: { author: { fields: ['id', 'username'] } },
      },
    };

    return await super.findOne(ctx);
  },

}));

function slugify(str = '') {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}
