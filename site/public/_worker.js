// Cloudflare Pages advanced-mode worker: www.mxarc.com → mxarc.com (301), everything else = the static site.
export default {
  async fetch(req, env) {
    const u = new URL(req.url)
    if (u.hostname === 'www.mxarc.com') { u.hostname = 'mxarc.com'; return Response.redirect(u.toString(), 301) }
    return env.ASSETS.fetch(req)
  },
}
