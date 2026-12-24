// The camera box sits in the top right corner, like a video call.
// Its shape follows the camera: 3:4 when the picture is portrait (phone held upright), 4:3 otherwise.
// On upright screens the tree and its title are lowered so the box does not cover them.
(() => {
    const LONG_SIDE = 96, TOP = 12;
    document.head.insertAdjacentHTML('beforeend', `<style>
        #camera-preview, #webcam-wrapper { position: fixed !important; z-index: 80;
            top: calc(env(safe-area-inset-top) + ${TOP}px) !important; right: 12px !important;
            left: auto !important; bottom: auto !important; }
        #debug-info { display: none; }
        @media (orientation: portrait) {
            #ui-layer h1 { padding-top: 34px; background: none; }
        }
    </style>`);

    // Title bent into an arch: the middle at baseY, both ends `sag` pixels lower
    window.fillArcText = (ctx, text, centerX, baseY, sag) => {
        const total = ctx.measureText(text).width, align = ctx.textAlign;
        ctx.textAlign = 'center';
        let before = '';
        for (const letter of text) {
            const width = ctx.measureText(letter).width;
            const x = ctx.measureText(before).width + width / 2 - total / 2;
            const u = x / (total / 2);
            ctx.save();
            ctx.translate(centerX + x, baseY + sag * u * u);
            ctx.rotate(Math.atan(2 * sag * u / (total / 2)));
            ctx.fillText(letter, 0, 0);
            ctx.restore();
            before += letter;
        }
        ctx.textAlign = align;
    };

    // Three.js pages with a title above the tree (globals: camera, titleMesh, state)
    let shift = 0, target = 0;
    const lower = () => {
        requestAnimationFrame(lower);
        if (typeof titleMesh === 'undefined' || !titleMesh || !camera) return;
        if (innerHeight <= innerWidth) {
            if (camera.view && camera.view.enabled) camera.clearViewOffset();
            shift = 0;
            return;
        }
        if (state === 'TREE') {
            // only the ends of the arch reach under the box: where their top would be without lowering
            const top = new THREE.Vector3(0, titleMesh.position.y + titleMesh.geometry.parameters.height * -0.02, 0)
                .applyMatrix4(titleMesh.parent.matrixWorld).project(camera);
            target = Math.max(0, TOP + LONG_SIDE + 8 - ((1 - top.y) / 2 * innerHeight - shift));
        } else {
            target = 0;   // photos use the whole screen
        }
        shift += (target - shift) * 0.12;
        camera.setViewOffset(innerWidth, innerHeight, 0, -shift, innerWidth, innerHeight);
    };
    requestAnimationFrame(lower);

    const boxSize = (width, height, longSide) => height > width
        ? [longSide * 3 / 4, longSide]
        : [longSide, longSide * 3 / 4];

    const fit = (element, width, height, longSide) => {
        const [w, h] = boxSize(width, height, longSide);
        element.style.width = w + 'px';
        element.style.height = h + 'px';
    };

    // Draw a frame into a preview canvas, cropped from the middle instead of stretched
    window.showCameraFrame = (canvas, image) => {
        const width = image.videoWidth || image.width, height = image.videoHeight || image.height;
        if (!width || !height) return;
        const [boxW, boxH] = boxSize(width, height, LONG_SIDE);
        if (canvas.width !== boxW * 2 || canvas.height !== boxH * 2) {
            canvas.width = boxW * 2;      // twice the CSS size, for sharp phone screens
            canvas.height = boxH * 2;
            fit(canvas, width, height, LONG_SIDE);
            canvas.dataset.live = '1';
        }
        const scale = Math.max(canvas.width / width, canvas.height / height);
        const cropW = canvas.width / scale, cropH = canvas.height / scale;
        canvas.getContext('2d').drawImage(image, (width - cropW) / 2, (height - cropH) / 2, cropW, cropH,
            0, 0, canvas.width, canvas.height);
    };

    // For pages that show the <video> itself inside a box with object-fit: cover
    window.fitCameraBox = (box, video) => {
        const update = () => video.videoWidth && fit(box, video.videoWidth, video.videoHeight, LONG_SIDE);
        video.addEventListener('loadedmetadata', update);
        video.addEventListener('resize', update);   // fires when the phone is rotated
    };
})();
