// Older exports of this article pointed to the editor's local media server.
// Keep the mapping narrow so other posts and legitimate image URLs are untouched.
const filenames = new Set([
  'pose-character.png', 'pose-balance.png', 'xiaohei-reaching-windmill.webp',
  'xiaohei-action-line.webp', 'xiaohei-silhouette-space.webp', 'xiaohei-pose-reference.webp',
])

function resolveBlogMedia(post) {
  if (post?.slug !== 'kidstory-creative-guide-035' || typeof post.htmlContent !== 'string') return post
  const htmlContent = post.htmlContent.replace(
    /(\bsrc\s*=\s*["'])(?:(?:https?:\/\/(?:localhost|127\.0\.0\.1):4720))?\/api\/media\/1\/pose-guide-035\/([^"'/?#]+)(["'])/gi,
    (match, prefix, filename, quote) => filenames.has(filename)
      ? `${prefix}/blog-assets/pose-guide-035/${filename}${quote}`
      : match,
  )
  return { ...post, htmlContent }
}

module.exports = { resolveBlogMedia }
