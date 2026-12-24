// Photo heart view: photos laid out as a heart, butterflies, and a gift box that opens a card.
// photoHeart.toggle(on, urls) is safe to call every frame.
(() => {
    const query = new URLSearchParams(location.search);
    const TITLE = query.get('to') || 'Chào Công Chúa';
    const WISH = query.get('msg') ||
        'Giáng sinh an lành nhé!\nMong em luôn vui, luôn được thương,\nngày nào cũng có điều nhỏ xinh để mỉm cười.\nMerry Christmas 🎄';

    // X = small photo, o = under the big one
    const SHAPE = ['.XXX.XXX.', 'XXXXXXXXX', 'XXXoooXXX', 'XXXoooXXX', '.XXoooXX.', '..XXXXX..', '...XXX...', '....X....'];

    document.head.insertAdjacentHTML('beforeend', `<style>
        .ph { position: fixed; inset: 0; z-index: 90; background: #0d1530ee; overflow: hidden; }
        .ph[hidden], .ph [hidden] { display: none !important; }
        .ph-grid { position: absolute; }
        .ph-grid img { position: absolute; object-fit: cover; border-radius: 18%; box-shadow: 0 3px 10px #0007; cursor: pointer;
                       opacity: 0; transform: translateY(60vh) scale(.3); transition: transform .9s cubic-bezier(.2,.9,.3,1.15), opacity .5s; }
        .ph.open .ph-grid img { opacity: 1; transform: none; }
        .ph-grid img.ph-center { border-radius: 14px; border: 2px solid #ffffffd0; box-sizing: border-box; box-shadow: 0 0 28px #ffd76a80; }
        .ph-snow { position: absolute; left: 0; bottom: 0; width: 100%; height: 110px; fill: #e9efff; pointer-events: none; }
        .ph-fly { position: absolute; pointer-events: none; font-size: 36px; filter: drop-shadow(0 0 8px #ffd76a); animation: ph-fly 11s ease-in-out infinite alternate; }
        .ph-fly i { display: block; font-style: normal; animation: ph-flap .5s ease-in-out infinite alternate; }
        @keyframes ph-fly { 0% { transform: translate(0,0) rotate(-12deg); } 33% { transform: translate(22vw,-9vh) rotate(14deg); }
                            66% { transform: translate(-10vw,11vh) rotate(-8deg); } 100% { transform: translate(16vw,4vh) rotate(10deg); } }
        @keyframes ph-flap { to { transform: scaleX(.7); } }
        .ph-gift { position: absolute; right: 18px; bottom: 26px; z-index: 2; background: none; border: 0; box-shadow: none; padding: 6px; font-size: 56px; cursor: pointer;
                   animation: ph-wiggle 1.6s ease-in-out infinite; filter: drop-shadow(0 4px 8px #0008); }
        @keyframes ph-wiggle { 0%, 60%, 100% { transform: rotate(0) scale(1); } 70% { transform: rotate(-14deg) scale(1.12); } 85% { transform: rotate(12deg) scale(1.12); } }
        .ph-over { position: fixed; inset: 0; z-index: 130; display: flex; align-items: center; justify-content: center; background: #050a18d9; }
        .ph-over img { max-width: 94vw; max-height: 86vh; border-radius: 12px; border: 3px solid #fff; }
        .ph-card { width: min(340px, 86vw); max-height: 80vh; overflow: auto; padding: 22px; border-radius: 18px; background: #06221d; border: 1px solid #5f8f5a;
                   color: #fff; font-family: 'Quicksand', sans-serif; animation: ph-pop .6s cubic-bezier(.2,.9,.3,1.3); }
        @keyframes ph-pop { from { transform: translateY(40vh) scale(.1) rotate(-20deg); opacity: 0; } }
        .ph-card h2 { margin: 0 0 14px; text-align: center; color: #d9d77a; font-size: 21px; }
        .ph-card p { margin: 0; white-space: pre-wrap; font-size: 15px; line-height: 1.7; min-height: 7em; }
    </style>`);

    const element = (parent, tag, className) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        parent.appendChild(node);
        return node;
    };

    const root = element(document.body, 'div', 'ph');
    root.hidden = true;
    const grid = element(root, 'div', 'ph-grid');
    root.insertAdjacentHTML('beforeend', `<svg class="ph-snow" viewBox="0 0 400 110" preserveAspectRatio="none">
        <path d="M0 45 C60 20 120 62 200 45 S340 22 400 42 V110 H0 Z"/></svg>`);
    [['8%', '20%', 0], ['68%', '14%', -4], ['12%', '68%', -7], ['62%', '62%', -2]].forEach(([left, top, delay]) => {
        const fly = element(root, 'div', 'ph-fly');
        Object.assign(fly.style, { left, top, animationDelay: delay + 's' });
        element(fly, 'i').textContent = '🦋';
    });
    const gift = element(root, 'button', 'ph-gift');
    gift.textContent = '🎁';
    gift.setAttribute('aria-label', 'Mở quà');

    const viewer = element(document.body, 'div', 'ph-over');
    const big = element(viewer, 'img');
    viewer.hidden = true;
    viewer.onclick = () => { viewer.hidden = true; };

    const letter = element(document.body, 'div', 'ph-over');
    const card = element(letter, 'div', 'ph-card');
    element(card, 'h2').textContent = TITLE;
    const text = element(card, 'p');
    letter.hidden = true;
    let typing;
    const closeLetter = () => { clearInterval(typing); letter.hidden = true; };
    letter.onclick = closeLetter;
    gift.onclick = () => {
        letter.hidden = false;
        text.textContent = '';
        const letters = [...WISH];
        let n = 0;
        clearInterval(typing);
        typing = setInterval(() => {
            text.textContent = letters.slice(0, ++n).join('');
            if (n >= letters.length) clearInterval(typing);
        }, 45);
    };
    // the [hidden] attribute must beat the flex layout above
    document.head.insertAdjacentHTML('beforeend', '<style>.ph-over[hidden] { display: none; }</style>');

    let photos = [], tiles = [], center, centerIndex = 0, timer;

    function layout() {
        if (!center) return;
        const cell = Math.floor(Math.min(innerWidth * .98 / 9, (innerHeight - 190) / 8, 74));
        Object.assign(grid.style, { width: cell * 9 + 'px', height: cell * 8 + 'px',
            left: (innerWidth - cell * 9) / 2 + 'px', top: Math.max(10, (innerHeight - 110 - cell * 8) / 2) + 'px' });
        const place = (img, col, row, span) => Object.assign(img.style,
            { left: col * cell + 2 + 'px', top: row * cell + 2 + 'px', width: cell * span - 4 + 'px', height: cell * span - 4 + 'px' });
        tiles.forEach(t => place(t.img, t.col, t.row, 1));
        place(center, 3, 2, 3);
    }
    addEventListener('resize', layout);

    function showCenter(i) {
        centerIndex = (i + photos.length) % photos.length;
        center.src = photos[centerIndex];
        clearInterval(timer);
        timer = setInterval(() => showCenter(centerIndex + 1), 3500);
    }

    function zoom() {
        big.src = photos[centerIndex];
        viewer.hidden = false;
    }

    function build(urls) {
        photos = urls;
        const add = src => {
            const img = element(grid, 'img');
            img.src = src;
            img.alt = '';
            return img;
        };
        SHAPE.forEach((line, row) => [...line].forEach((mark, col) => {
            if (mark !== 'X') return;
            const i = tiles.length % photos.length;
            const img = add(photos[i]);
            img.style.transitionDelay = tiles.length * 25 + 'ms';
            img.onclick = () => { showCenter(i); zoom(); };
            tiles.push({ img, row, col });
        }));
        center = add(photos[0]);
        center.className = 'ph-center';
        center.style.transitionDelay = tiles.length * 25 + 'ms';
        center.onclick = zoom;
    }

    let shown = false;
    window.photoHeart = {
        toggle(on, urls) {
            if (on === shown || (on && !urls.length)) return;
            shown = on;
            root.hidden = !on;
            if (!on) {
                root.classList.remove('open');
                clearInterval(timer);
                viewer.hidden = true;
                closeLetter();
                return;
            }
            if (!center) build(urls);
            layout();
            showCenter(0);
            root.offsetWidth;          // apply the starting position before animating
            root.classList.add('open');
        }
    };
})();
