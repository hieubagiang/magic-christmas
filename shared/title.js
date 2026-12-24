// The "Merry Christmas" above the 3D trees: arched gold letters with a red rim, a moving shine and sparkles.
// paintTitle(canvas, texture, material) draws it into the canvas a title mesh already uses.
(() => {
    const TEXT = 'Merry Christmas', SAG = 80;
    document.head.insertAdjacentHTML('beforeend',
        '<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap" rel="stylesheet">');

    const layer = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

    function arc(ctx, width, method) {
        ctx.save();
        ctx.translate(width / 2, 0);
        const total = ctx.measureText(TEXT).width;
        let before = '';
        for (const letter of TEXT) {
            const x = ctx.measureText(before).width + ctx.measureText(letter).width / 2 - total / 2;
            const u = x / (total / 2);
            ctx.save();
            ctx.translate(x, 138 + SAG * u * u);
            ctx.rotate(Math.atan(2 * SAG * u / (total / 2)));
            ctx[method](letter, 0, 0);
            ctx.restore();
            before += letter;
        }
        ctx.restore();
    }

    // four-pointed sparkle
    function sparkle(ctx, x, y, r) {
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y);
        ctx.quadraticCurveTo(x, y, x, y - r);
        ctx.fill();
    }

    window.paintTitle = (canvas, texture, material) => {
        const { width, height } = canvas;
        const base = layer(width, height), letters = layer(width, height), shine = layer(width, height);
        const out = canvas.getContext('2d');

        // drawn once: blurs are too slow to repeat every frame on a phone
        function prepare() {
            const b = base.getContext('2d'), l = letters.getContext('2d');
            let size = 150;
            b.font = `700 ${size}px "Dancing Script", cursive`;
            size = Math.min(size, size * (width * 0.9) / b.measureText(TEXT).width);
            for (const ctx of [b, l]) {
                ctx.clearRect(0, 0, width, height);
                ctx.font = `700 ${size}px "Dancing Script", cursive`;
                ctx.textAlign = 'center';
                ctx.lineJoin = 'round';
            }
            // warm glow, then a dark red rim with a drop shadow
            b.shadowColor = '#ff2a4d';
            b.shadowBlur = 38;
            b.strokeStyle = '#c4002f';
            b.lineWidth = 16;
            arc(b, width, 'strokeText');
            arc(b, width, 'strokeText');
            b.shadowColor = 'rgba(0, 0, 0, 0.7)';
            b.shadowBlur = 6;
            b.shadowOffsetY = 7;
            b.strokeStyle = '#6d0019';
            b.lineWidth = 11;
            arc(b, width, 'strokeText');
            b.shadowColor = 'transparent';

            // measured from the baseline, because every letter is drawn with its own origin
            const gold = l.createLinearGradient(0, -size * 0.72, 0, size * 0.2);
            [[0, '#fff6c8'], [0.35, '#ffd43b'], [0.62, '#f29f05'], [0.8, '#ffe27a'], [1, '#e08e00']]
                .forEach(([at, color]) => gold.addColorStop(at, color));
            l.fillStyle = gold;
            arc(l, width, 'fillText');
        }

        function draw(time) {
            out.clearRect(0, 0, width, height);
            out.drawImage(base, 0, 0);
            out.drawImage(letters, 0, 0);

            // a band of light sweeping across the letters every few seconds
            const s = shine.getContext('2d');
            const x = (time % 3200) / 1600 * width - width * 0.25;
            s.globalCompositeOperation = 'source-over';
            s.clearRect(0, 0, width, height);
            s.drawImage(letters, 0, 0);
            s.globalCompositeOperation = 'source-in';
            const band = s.createLinearGradient(x - 90, 0, x + 90, 60);
            band.addColorStop(0, 'rgba(255,255,255,0)');
            band.addColorStop(0.5, 'rgba(255,255,255,0.95)');
            band.addColorStop(1, 'rgba(255,255,255,0)');
            s.fillStyle = band;
            s.fillRect(0, 0, width, height);
            out.drawImage(shine, 0, 0);

            out.fillStyle = '#fff';
            [[0.09, 120, 16], [0.31, 40, 11], [0.64, 34, 14], [0.9, 112, 12], [0.77, 196, 9]].forEach(([at, y, r], i) => {
                const twinkle = Math.max(0, Math.sin(time / 420 + i * 1.9));
                sparkle(out, width * at, y, r * twinkle);
            });
            texture.needsUpdate = true;
        }

        material.blending = THREE.NormalBlending;   // the additive blend would wash out the dark rim
        material.depthTest = false;
        material.needsUpdate = true;

        prepare();
        draw(0);
        document.fonts.load('700 150px "Dancing Script"').then(() => { prepare(); draw(0); });

        let last = 0;
        requestAnimationFrame(function animate(time) {
            requestAnimationFrame(animate);
            if (time - last < 70) return;
            last = time;
            draw(time);
        });
    };
})();
