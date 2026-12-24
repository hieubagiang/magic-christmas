// Photos for the current page: /<slug>.html (or a domain below) -> users/<slug>/photos.json,
// otherwise the samples.
(() => {
    // Domains that open one user's page directly
    const hosts = { 'christmas.hieuit.top': 'thanh' };
    const match = location.pathname.match(/^\/([a-z0-9-]+)\.html$/);
    const slug = match && match[1] !== 'index' ? match[1] : hosts[location.hostname] || null;
    window.XMAS_SLUG = slug;
    const samples = [1, 2, 3, 4].map(i => `/shared/sample/sample-${i}.jpg`);

    window.getPhotoUrls = async () => {
        if (!slug) return samples;
        try {
            const res = await fetch(`/users/${slug}/photos.json`, { cache: 'no-cache' });
            if (!res.ok) return samples;
            const names = await res.json();
            return names.map(name => `/users/${slug}/${name}`);
        } catch (e) {
            console.warn('Failed to load user photos', e);
            return samples;
        }
    };
})();
