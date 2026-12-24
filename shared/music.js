// Music for every style: a 🎵 button to pick a song, paste a YouTube link, or pause.
// Pages call Music.play() from the first tap. ?music=<YouTube link> picks the song for that link.
(() => {
    const MP3 = '/audio/audio.mp3';
    const PRESETS = [
        { id: 'F074LkX6zr4', name: 'MIN – Hoà Nhịp Giáng Sinh' },
        { id: 'mp3', name: 'Nhạc Giáng Sinh (mặc định cũ)' }
    ];
    const videoId = text => {
        const match = String(text || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);
        return match ? match[1] : /^[\w-]{11}$/.test(text) ? text : null;
    };
    const stored = () => { try { return localStorage.getItem('xmas-music'); } catch (e) { return null; } };
    const store = id => { try { localStorage.setItem('xmas-music', id); } catch (e) { /* private mode */ } };
    const fromLink = videoId(new URLSearchParams(location.search).get('music'));

    let song = fromLink || stored() || PRESETS[0].id;
    let wanted = false;          // the viewer wants sound
    let player = null, ready = false, watchdog;
    const audio = new Audio(MP3);
    audio.loop = true;

    let button, panel, holder, select;

    const playing = on => button && button.classList.toggle('on', on);
    audio.onplay = () => playing(true);
    audio.onpause = () => playing(false);

    function useMp3() {
        clearTimeout(watchdog);
        if (player && ready) player.stopVideo();
        audio.play().catch(e => console.warn('Music blocked', e));
    }

    function start() {
        if (!wanted) return;
        if (song === 'mp3') return useMp3();
        audio.pause();
        clearTimeout(watchdog);
        // if YouTube cannot play (blocked, no network, video removed), fall back to the mp3
        watchdog = setTimeout(useMp3, 7000);
        if (ready) player.playVideo();
    }

    function load() {
        if (!player || !ready || song === 'mp3') return;
        if (wanted) player.loadVideoById(song);
        else player.cueVideoById(song);
    }

    function createPlayer() {
        player = new YT.Player(holder, {
            width: 240, height: 135,
            videoId: song === 'mp3' ? PRESETS[0].id : song,
            playerVars: { playsinline: 1, rel: 0 },
            events: {
                onReady: () => { ready = true; if (wanted) start(); },
                onStateChange: event => {
                    if (event.data === YT.PlayerState.PLAYING) { clearTimeout(watchdog); audio.pause(); playing(true); }
                    if (event.data === YT.PlayerState.PAUSED) playing(false);
                    if (event.data === YT.PlayerState.ENDED) player.playVideo();
                },
                onError: () => { if (wanted) useMp3(); }
            }
        });
    }

    window.Music = {
        play() {
            if (wanted) return;
            wanted = true;
            start();
        },
        pause() {
            wanted = false;
            clearTimeout(watchdog);
            audio.pause();
            if (player && ready) player.pauseVideo();
            playing(false);
        },
        set(link) {
            const id = link === 'mp3' ? 'mp3' : videoId(link);
            if (!id) return false;
            song = id;
            store(id);
            wanted = true;
            if (id !== 'mp3') { audio.pause(); load(); }
            start();
            showSelected();
            return true;
        }
    };

    function showSelected() {
        if (!select) return;
        if (![...select.options].some(o => o.value === song)) select.add(new Option('Bài từ link của bạn', song));
        select.value = song;
    }

    addEventListener('DOMContentLoaded', () => {
        document.head.insertAdjacentHTML('beforeend', `<style>
            .mu-button, .mu-panel button { font: 14px sans-serif; color: #fff; border: 0; cursor: pointer; margin: 0; letter-spacing: 0;
                                          text-transform: none; animation: none; box-shadow: none; pointer-events: auto; }
            .mu-button { position: fixed; z-index: 100; left: 12px; top: calc(env(safe-area-inset-top) + 12px); width: 40px; height: 40px;
                         padding: 0; border-radius: 50%; background: #2b3a6bd9; font-size: 18px; }
            #toggle-settings ~ .mu-button { top: calc(env(safe-area-inset-top) + 60px); }
            .mu-button.on { animation: mu-spin 3s linear infinite; }
            @keyframes mu-spin { to { transform: rotate(360deg); } }
            .mu-panel { position: fixed; z-index: 125; left: 12px; top: calc(env(safe-area-inset-top) + 60px); width: 240px; padding: 12px;
                        border-radius: 14px; background: #101a3cf2; color: #fff; font: 14px sans-serif; display: flex; flex-direction: column; gap: 8px; }
            .mu-panel.closed { left: -999px; }
            .mu-panel select, .mu-panel input { font: 14px sans-serif; padding: 8px; border-radius: 8px; border: 0; width: 100%; box-sizing: border-box; }
            .mu-panel .row { display: flex; gap: 8px; }
            .mu-panel button { flex: 1; padding: 9px; border-radius: 8px; background: #3b4f94; }
            /* the YouTube player only provides sound: kept off screen */
            .mu-player { position: fixed; left: -9999px; top: 0; width: 240px; height: 135px; pointer-events: none; }
            .mu-panel small { color: #ff9aa8; min-height: 1em; }
        </style>`);
        document.body.insertAdjacentHTML('beforeend', `
            <button type="button" class="mu-button" aria-label="Nhạc">🎵</button>
            <div class="mu-panel closed">
                <select aria-label="Chọn bài"></select>
                <input type="url" placeholder="Dán link YouTube" aria-label="Link YouTube">
                <small></small>
                <div class="row"><button type="button" data-do="set">Phát link</button><button type="button" data-do="toggle">Bật / tắt</button></div>
            </div>
            <div class="mu-player" aria-hidden="true"><div></div></div>`);
        button = document.querySelector('.mu-button');
        panel = document.querySelector('.mu-panel');
        holder = document.querySelector('.mu-player').firstElementChild;
        select = panel.querySelector('select');
        const input = panel.querySelector('input'), note = panel.querySelector('small');
        PRESETS.forEach(p => select.add(new Option(p.name, p.id)));
        showSelected();
        if (!audio.paused) playing(true);

        button.onclick = () => panel.classList.toggle('closed');
        select.onchange = () => Music.set(select.value === 'mp3' ? 'mp3' : `https://youtu.be/${select.value}`);
        panel.querySelector('[data-do=set]').onclick = () => {
            note.textContent = Music.set(input.value.trim()) ? '' : 'Link YouTube chưa đúng';
        };
        panel.querySelector('[data-do=toggle]').onclick = () => wanted ? Music.pause() : Music.play();

        window.onYouTubeIframeAPIReady = createPlayer;
        const api = document.createElement('script');
        api.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(api);
    });
})();
