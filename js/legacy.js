// GitHub Pages cannot redirect based on a query string at the server.
(() => {
    const current = new URL(location.href)
    const slug = current.searchParams.get('id')
    const target = Array.from(document.querySelectorAll('[data-slug]')).find(a => a.dataset.slug === slug)
    if (!target) {
        document.head.insertAdjacentHTML('beforeend','<meta name="robots" content="noindex,follow">')
        if (slug) document.getElementById('message').textContent = 'App not found. Choose an app below.'
        return
    }
    const next = new URL(target.href)
    const canonical = document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = next.href
    document.head.append(canonical)
    current.searchParams.delete('id')
    next.search = current.search
    next.hash = current.hash
    location.replace(next)
})()
