'use strict';

const { createCoreController } = require('@strapi/strapi').factories;

/**
 * Comment controller
 *
 * - create: auto-assign author, validate article exists and is published
 * - update: only comment owner may edit (content only)
 * - delete: only comment owner may delete
 * - findByArticle: public read — returns approved comments for a given article
 */
module.exports = createCoreController('api::comment.comment', ({ strapi }) => ({

  // ── CREATE ────────────────────────────────────────────────────────────────
  async create(ctx) {
    const { id: userId }   = ctx.state.user;
    const { article, content } = ctx.request.body.data || {};

    if (!article) {
      return ctx.badRequest('article ID is required in data.article');
    }

    // Confirm the article exists and is published
    const articleEntity = await strapi.entityService.findOne(
      'api::article.article',
      article,
      { fields: ['id', 'publishedAt'] }
    );

    if (!articleEntity) {
      return ctx.notFound('Article not found');
    }

    if (!articleEntity.publishedAt) {
      return ctx.badRequest('Cannot comment on a draft article');
    }

    ctx.request.body.data = {
      content,
      article,
      author:     userId,
      isApproved: true,
    };

    const response = await super.create(ctx);
    return response;
  },

  // ── UPDATE (owner only — content field only) ──────────────────────────────
  async update(ctx) {
    const { id }     = ctx.params;
    const { id: userId } = ctx.state.user;

    const comment = await strapi.entityService.findOne(
      'api::comment.comment',
      id,
      { populate: { author: { fields: ['id'] } } }
    );

    if (!comment) return ctx.notFound('Comment not found');

    if (String(comment.author?.id) !== String(userId)) {
      return ctx.forbidden('You can only edit your own comments');
    }

    // Prevent tampering with article / author / isApproved
    ctx.request.body.data = { content: ctx.request.body.data?.content };

    return await super.update(ctx);
  },

  // ── DELETE (owner only) ───────────────────────────────────────────────────
  async delete(ctx) {
    const { id }     = ctx.params;
    const { id: userId } = ctx.state.user;

    const comment = await strapi.entityService.findOne(
      'api::comment.comment',
      id,
      { populate: { author: { fields: ['id'] } } }
    );

    if (!comment) return ctx.notFound('Comment not found');

    if (String(comment.author?.id) !== String(userId)) {
      return ctx.forbidden('You can only delete your own comments');
    }

    return await super.delete(ctx);
  },

  // ── FIND BY ARTICLE (public custom route) ─────────────────────────────────
  async findByArticle(ctx) {
    const { articleId } = ctx.params;

    // Confirm article exists
    const articleEntity = await strapi.entityService.findOne(
      'api::article.article',
      articleId,
      { fields: ['id'] }
    );

    if (!articleEntity) {
      return ctx.notFound('Article not found');
    }

    const comments = await strapi.entityService.findMany('api::comment.comment', {
      filters: {
        article:    { id: articleId },
        isApproved: true,
      },
      populate: {
        author: { fields: ['id', 'username'] },
      },
      sort: { createdAt: 'asc' },
    });

    return ctx.send({ data: comments });
  },

}));
