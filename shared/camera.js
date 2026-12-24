// The camera box is a small thumbnail in the bottom left corner, so it never covers the title.
// Its shape follows the camera: 3:4 when the picture is portrait (phone held upright), 4:3 otherwise.
(() => {
    const LONG_SIDE = 76;
    document.head.insertAdjacentHTML('beforeend', `<style>
        #camera-preview, #webcam-wrapper { top: auto !important; right: auto !important; z-index: 80;
            left: 12px !important; bottom: calc(env(safe-area-inset-bottom) + 12px) !important; }
        body.camera-on #ui-layer:not(.stay) { bottom: calc(env(safe-area-inset-bottom) + 100px); }
        #debug-info { display: none; }
    </style>`);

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
            document.body.classList.add('camera-on');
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
