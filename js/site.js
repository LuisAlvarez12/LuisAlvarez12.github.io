// Everything needed to find a product or download it is already in the HTML.
(() => {
    if (location.pathname === '/support.html' && !location.hash) {
        const id = new URLSearchParams(location.search).get('id')
        if (id && document.getElementById(id)?.matches('section')) location.hash = id
    }
    const menu = document.querySelector('.menu')
    document.addEventListener('click', event => {
        if (!menu.contains(event.target)) menu.open = false
    })
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.open) {
            menu.open = false
            menu.querySelector('summary').focus()
        }
    })

    // Anchors expose both collections with JavaScript disabled. Enhance them together
    // so history navigation and a direct /#games visit select the same panel.
    const catalog = document.getElementById('catalog')
    if (catalog) {
        const list = catalog.querySelector('.catalog-tabs')
        const links = [...list.querySelectorAll('a')]
        const panels = [document.getElementById('apps-panel'), document.getElementById('games'), document.getElementById('stickers')]
        list.setAttribute('role', 'tablist')
        function select(index, focus = false) {
            links.forEach((link, i) => {
                const selected = index === i
                link.tabIndex = selected ? 0 : -1
                link.setAttribute('aria-selected', String(selected))
                panels[i].hidden = !selected
            })
            if (focus) links[index].focus({preventScroll: true})
        }
        function navigate(index) {
            const next = links[index].hash
            if (location.hash !== next) history.pushState(null, '', next)
            select(index, true)
        }
        links.forEach((link, index) => {
            link.setAttribute('role', 'tab')
            link.setAttribute('aria-controls', panels[index].id)
            panels[index].setAttribute('role', 'tabpanel')
            panels[index].setAttribute('aria-labelledby', link.id)
            panels[index].tabIndex = 0
            link.addEventListener('click', event => {
                if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
                event.preventDefault()
                navigate(index)
            })
            link.addEventListener('keydown', event => {
                const keys = { ArrowRight: (index + 1) % links.length,
                    ArrowLeft: (index + links.length - 1) % links.length,
                    Home: 0, End: links.length - 1 }
                if (!Object.hasOwn(keys, event.key)) return
                event.preventDefault()
                navigate(keys[event.key])
            })
        })
        function restore() {
            select(Math.max(0, links.findIndex(tab => tab.hash === location.hash)))
            if (links.some(link => link.hash === location.hash)) {
                requestAnimationFrame(() => list.scrollIntoView({block: 'start', behavior: 'instant'}))
            }
        }
        for (const link of document.querySelectorAll('.menu-category, .end a')) {
            if (!links.some(tab => tab.hash === link.hash)) continue
            link.addEventListener('click', event => {
                if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
                event.preventDefault()
                menu.open = false
                navigate(links.findIndex(tab => tab.hash === link.hash))
                list.scrollIntoView({block: 'start'})
            })
        }
        window.addEventListener('hashchange', restore)
        window.addEventListener('pageshow', event => { if (event.persisted) restore() })
        restore()
        const play = catalog.querySelector('.wufii-play')
        if (play) {
            play.hidden = false
            play.addEventListener('click', () => {
                const start = play.textContent === 'Play animations'
                for (const image of play.closest('article').querySelectorAll('[data-animation]')) {
                    image.dataset.poster ||= image.src
                    image.src = start ? image.dataset.animation : image.dataset.poster
                }
                play.textContent = start ? 'Pause animations' : 'Play animations'
            })
        }
    }

    const filters = document.querySelector('.filters')
    if (filters) {
        const cards = [...document.querySelectorAll('#apps .tile')]
        const device = document.getElementById('device')
        const category = document.getElementById('group')
        const apply = () => {
            for (const tile of cards) {
                tile.hidden = Boolean((device.value && !tile.dataset.devices.split(' ').includes(device.value)) ||
                    (category.value && tile.dataset.group !== category.value))
            }
            const count = cards.filter(card => !card.hidden).length
            document.getElementById('results').textContent = count === cards.length ? '' :
                count ? count + (count === 1 ? ' app' : ' apps') : 'No matching apps. Try another device or category.'
        }
        filters.hidden = false
        filters.addEventListener('change', apply)
        apply()
        window.initAppGalaxy?.(cards.map(card => ({
            href: card.querySelector('a').href,
            name: card.querySelector('h3').textContent,
            icon: card.querySelector('.identity img').src
        })))
    }

    const tabs = document.querySelector('.switch')
    if (tabs) {
        const buttons = [...tabs.querySelectorAll('button')]
        const show = active => {
            for (const button of buttons) {
                const panel = document.getElementById(button.getAttribute('aria-controls'))
                panel.hidden = button !== active
                button.setAttribute('aria-pressed', String(!panel.hidden))
                if (!panel.hidden) {
                    for (const t of panel.querySelectorAll('template')) t.replaceWith(t.content)
                }
            }
        }
        tabs.hidden = buttons.length < 2
        for (const b of buttons) b.addEventListener('click', () => show(b))
        show(buttons[0])
    }

    const search = document.getElementById('topic-search')
    if (search) {
        search.parentElement.hidden = false
        search.oninput = () => {
            const terms = search.value.trim().toLowerCase().split(/\s+/)
            for (const group of document.querySelectorAll('.topic-group')) {
                for (const a of group.querySelectorAll('a')) {
                    const text = (group.querySelector('h2').textContent + ' ' + a.textContent).toLowerCase()
                    a.hidden = !terms.every(term => text.includes(term))
                }
                group.hidden = !group.querySelector('a:not([hidden])')
            }
            document.getElementById('no-match').hidden = Boolean(document.querySelector('.topic-group:not([hidden])'))
        }
        document.addEventListener('keydown', e => {
            if (e.key === '/' && e.target !== search) { e.preventDefault(); search.focus() }
            if (e.key === 'Enter' && e.target === search) document.querySelector('.topic-group a:not([hidden])')?.click()
        })
    }
    for (const l of document.querySelectorAll('.languages a')) {
        l.onclick = () => { try { localStorage.setItem('docs.locale', l.lang) } catch {} }
    }
    for (const b of document.querySelectorAll('[data-copy],[data-copy-code]')) {
        b.hidden = !navigator.clipboard
        b.onclick = async () => {
            const original = b.textContent
            const code = b.closest('.md-code')?.querySelector('code')
            try {
                await navigator.clipboard.writeText(code ? code.textContent : location.href)
                b.textContent = '✓'
            } catch { b.textContent = 'Copy unavailable' }
            setTimeout(() => b.textContent = original, 1800)
        }
    }

    // Local integration point. No visitor identifiers, storage or external analytics requests.
    const record = (event,app,placement) => window.dispatchEvent(new CustomEvent('portfolio:metric',
        {detail:{event,app,placement,language:document.documentElement.lang,path:location.pathname}}))
    record('view',document.body.dataset.product || '', 'page')
    document.addEventListener('click', e => {
        const a = e.target.closest('a')
        if (a?.dataset.app) record('store_click',a.dataset.app,a.dataset.placement)
        else if (a?.origin === location.origin && location.pathname.startsWith('/guides/') && /^\/apps\/[a-z0-9-]+\/$/.test(a.pathname))
            record('guide_to_app',a.pathname.split('/')[2],'guide')
    })
})()
