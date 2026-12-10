// ==UserScript==
// @name         HaxBall Mobile + Map Picker
// @version      1.2
// @match        https://www.haxball.com/play*
// @grant        none
// ==/UserScript==

/*
 * HaxBall Mobile + Map Picker
 * Mobile port: Vixel Dev. Map Picker: -Electron-. Original game: Mario Carbajal (@basro).
 * Dijalankan di halaman utama https://www.haxball.com/play (bukan di dalam iframe).
 * Tidak butuh jQuery.
 */
(function () {
    'use strict';

    if (window.__haxMobileLoaded) return;
    window.__haxMobileLoaded = true;

    if (!localStorage.getItem('low_latency_canvas') || localStorage.getItem('low_latency_canvas') === '1') {
        localStorage.setItem('low_latency_canvas', '0');
        location.reload();
        return;
    }

    ///////////////////////////////////////// CONSTANTS /////////////////////////////////////////

    // Server pihak ketiga untuk Search & HaxMapID. Ganti di sini jika punya proxy sendiri.
    const MAP_SERVER = "https://streamlyne.stream:88";

    const PAGE_CSS = "#thumb,body{touch-action:none}body{user-select:none;height:100%}@media only screen and (max-device-width:480px){body{touch-action:manipulation}}.header,.rightbar{display:none!important}.rounded{border:none;border-radius:50%}[view|=hidden]{display:none}[view|=visible]{display:flex;justify-content:center;align-items:center}[float]{position:absolute}svg{fill:#ecf0f3cc;width:30px;height:auto}#kick svg{width:50%}";

    const GAME_CSS = ".room-view,.roomlist-view{height:100%;margin-top:0}.game-view>.top-section,.room-view{margin-top:0}.settings-view{width:100%;max-height:none}.game-view>[data-hook=popups]{background-color:#1a212585}.disconnected-view .dialog,.disconnected-view .room-view>.container{width:450px}.create-room-view>.dialog,.room-view.create-room-view>.container{max-width:450px;width:100%}body{background:#1a2125}[data-hook=leave-btn]{background:#c13535!important}[data-hook=rec-btn]{display:none!important}h1{text-align:center}.room-view>.container>.header-btns{bottom:0;right:10px;top:auto}.room-view>.container{max-width:none;max-height:max-content}.room-view{position:absolute;width:100%}.roomlist-view>.dialog{max-width:max-content;max-height:max-content}.game-state-view .bar>.scoreboard{display:flex;align-items:center;margin-right:50px}.chatbox-view{position:absolute;left:15px;margin:0;top:10px;width:30%;pointer-events:none;font-size:1rem;display:contents}.chatbox-view-contents{flex-direction:column-reverse;background:0 0;pointer-events:none}.chatbox-view-contents>.input{margin-bottom:10px;pointer-events:auto}.chatbox-view-contents>.log{flex-direction:column;pointer-events:none;overflow-y:scroll;scrollbar-width:none}.settings-view .section.selected{display:flex;align-items:center}.log-contents{display:flex;flex-direction:column-reverse;text-shadow:1px 1px 5px #000000cc}.fade-out{opacity:0;transition:opacity 10s ease-out}thead tr{display:table-row!important}svg{width:1em}.input-options{position:absolute;width:100%;height:100%;z-index:20;background-color:#1a2125}"
        + ".pick-stadium-view .buttons{flex-wrap:wrap}"
        + "#mp-overlay{position:fixed;inset:0;z-index:200;background:#000a;display:flex;align-items:center;justify-content:center}"
        + "#mp-overlay .dialog{width:90%;max-width:450px;max-height:90%;display:flex;flex-direction:column;gap:8px}"
        + "#mp-overlay .mp-body{overflow-y:auto;display:flex;flex-direction:column;gap:4px}"
        + "#mp-overlay input{width:100%;box-sizing:border-box;user-select:text}"
        + "#mp-overlay .mp-row{display:flex;gap:4px}#mp-overlay .mp-row>:first-child{flex:1;text-align:left}";

    const TIPS = [
        "maintain a good defensive position.",
        "communicate and coordinate with your teammates.",
        "practice your dribbling skills to outplay opponents.",
        "learn to anticipate the movements of the ball and players.",
        "don't rush when shooting; find the right moment.",
        "control your speed to maintain ball control.",
        "use rebounds off walls to surprise opponents.",
        "adapt your strategy based on team size and game mode.",
        "be patient in defense and wait for the right moment to attack.",
        "practice synchronization in passes and shots with your team.",
        "maintain a balance between offense and defense.",
        "study your opponents' playing style to anticipate their moves.",
        "avoid standing still; move constantly to be unpredictable.",
        "keep an eye on your teammates' positions to facilitate passes.",
        "be aware of the remaining time and adjust your strategy accordingly.",
        "learn to use rebounds in the corners to create opportunities.",
        "be a versatile player, capable of playing different roles in the team.",
        "avoid constantly colliding with teammates; maintain space.",
        "use the chat to quickly coordinate tactics with your team.",
        "analyze your mistakes and learn from them to improve your game.",
        "watch matches of experienced players to learn new strategies.",
        "do not underestimate the importance of a good pass; it can change the course of the game.",
        "stay calm in pressure situations; concentration is key.",
        "play regularly to improve your consistency and skills.",
        "coordinate pressing strategies with your teammates to force errors in the opposing team.",
        "be a fair player; respect is fundamental.",
        "adapt your playing style based on the number of players on the field.",
        "don't be afraid to try new tactics and adjust your approach.",
        "be aware of your own goalkeeper's position to avoid own goals.",
        "use wall rebounds to make unexpected shots.",
        "learn to read the plays of the opposing team to anticipate their movements.",
        "have fun and enjoy the game; a positive attitude enhances performance."
    ];

    const CONTROLS_CSS = "#joystick,#kick{z-index:100;bottom:CONTROLS_MARGINvw}.neo{opacity:CONTROLS_OPACITY;background-color:#c2c2c255;box-shadow:6px 6px 10px 0 #a5abb133,-5px -5px 9px 0 #a5abb133;color:#dedede55;font-weight:bolder;font-size:1.5rem}.sizer{width:CONTROLS_WIDTH%;aspect-ratio:1/1}#joystick{left:CONTROLS_MARGIN%;overflow:visible;touch-action:none}#thumb{width:40%;height:40%;background-color:#ecf0f3cc}#kick{right:CONTROLS_MARGIN%;touch-action:none}button.neo:active{opacity:KICK_OPACITY}#joystick,#kick,#thumb{-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;user-select:none}";

    ///////////////////////////////////////// VARIABLES /////////////////////////////////////////

    let gameFrame;      // window milik iframe game
    let gameDoc;        // document milik iframe game
    let body;           // root UI game

    const countryFilterHandler = document.createElement('style');
    const controlsHandler = document.createElement('style');
    const copyrightHandler = document.createElement('span');
    const aboutHandler = document.createElement('div');
    const inputOptionsHandler = document.createElement('div');

    let firstTime = true;
    let canResetJoystick = true;
    let lastMessage;
    let joystick;
    let thumb;
    let kickButton;
    let joystickTouchId = null;
    let joystickDirection = '';      // arah joystick saat ini (untuk hysteresis)
    let refreshQueued = false;
    const wantedKeys = new Set();    // tombol yang SEHARUSNYA sedang ditekan
    const sentKeys = new Set();      // tombol yang sudah dikirim ke game
    const DIRECTIONS = ['d', 'sd', 's', 'sa', 'a', 'wa', 'w', 'wd'];
    const DEADZONE = 0.2;            // 20% radius di tengah joystick = tidak bergerak
    const HYSTERESIS = 0.15;         // cegah arah bolak-balik di batas sektor
    const KEY_CODES = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyX: 88, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
    // Tiap arah dikirim sebagai WASD + tombol panah, supaya tetap jalan walau pengaturan tombol game berbeda.
    const DIRECTION_KEYS = { w: ['KeyW', 'ArrowUp'], a: ['KeyA', 'ArrowLeft'], s: ['KeyS', 'ArrowDown'], d: ['KeyD', 'ArrowRight'] };
    let currentMap = null;   // { id, name } peta HaxMaps yang terakhir dimuat

    ///////////////////////////////////////// MAIN /////////////////////////////////////////

    const loaderTimer = setInterval(function () {
        const frame = document.querySelector('.gameframe');
        const doc = frame && frame.contentDocument;
        if (!doc || !doc.body || doc.querySelector('.loader-view')) return;
        if (!doc.querySelector('.choose-nickname-view, .roomlist-view')) return;
        clearInterval(loaderTimer);
        gameFrame = frame.contentWindow;
        gameDoc = doc;
        body = doc.body.children[0];
        init();
    }, 500);

    function init() {
        addStyle(document, PAGE_CSS);
        addStyle(gameDoc, GAME_CSS);

        document.querySelector('.rightbar')?.remove();
        document.querySelector('.header')?.remove();
        document.querySelector('meta[name=viewport]')?.setAttribute('content',
            'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=0');

        gameDoc.head.appendChild(countryFilterHandler);
        setupControls();
        setupCopyright();
        setupAbout();

        new MutationObserver(scheduleRefresh).observe(body, { childList: true, subtree: true });
        refresh();

        // Game mereset semua tombol saat iframe kehilangan fokus; kirim ulang tombol yang masih ditahan.
        gameFrame.addEventListener('blur', function () {
            sentKeys.clear();
            setTimeout(syncKeys, 0);
        });
        // Jangan sampai ada tombol nyangkut saat app pindah ke background.
        document.addEventListener('visibilitychange', function () { if (document.hidden) { resetJoystick(); releaseAllKeys(); } });
        window.addEventListener('pagehide', releaseAllKeys);

        console.log("PAGE_LOADED");
    }

    function scheduleRefresh() {
        if (refreshQueued) return;
        refreshQueued = true;
        requestAnimationFrame(function () { refreshQueued = false; refresh(); });
    }

    function refresh() {
        // Dipisah supaya satu bagian yang gagal tidak mematikan bagian lain.
        [updateUI, updateMapUI, updateChat].forEach(function (task) {
            try { task(); } catch (err) { console.warn(task.name, err); }
        });
    }

    function setupAbout() {
        aboutHandler.setAttribute('data-hook', 'about');
        aboutHandler.style.cssText = 'background:#1a2125;position:absolute;width:100%;height:100%;display:none;justify-content:center;flex-direction:column;align-items:center;margin:0;z-index:30';
        aboutHandler.innerHTML = '<div class="dialog basic-dialog" style="max-width:50%"><h1>About us</h1><p>We are Vixel Dev, a small development studio that wants the Haxball community to grow, without hurting its owners. We do not monetize this application, as it is free and contains no ads.</p><p>We want to thank @basro for creating this game, and we hope not to disturb with this port.</p><p>To contact us:</p><p>E-mail: vixeldev@gmail.com</p><p>Instagram: @haxballmobile</p><div class="buttons"><button data-hook="closeabout">Close</button></div></div>';
        gameDoc.body.appendChild(aboutHandler);
        aboutHandler.querySelector('[data-hook="closeabout"]').addEventListener('click', function () {
            aboutHandler.style.display = 'none';
        });

        if (localStorage.getItem('firstTime') === null) {
            aboutHandler.style.display = 'flex';
            localStorage.setItem('firstTime', 'true');
            localStorage.setItem('view_mode', '1');
            localStorage.setItem('resolution_scale', '0.75');
        }
    }

    ///////////////////////////////////////// UTILS /////////////////////////////////////////

    function addStyle(doc, css) {
        const style = doc.createElement('style');
        style.textContent = css;
        doc.head.appendChild(style);
    }

    function insertAfter(ref, node) {
        ref.parentNode.insertBefore(node, ref.nextSibling);
    }

    function getByDataHook(hook) {
        return body.querySelector('[data-hook="' + hook + '"]');
    }

    function makeButton(hook, label, onClick) {
        const button = document.createElement('button');
        button.type = 'button';
        if (hook) button.setAttribute('data-hook', hook);
        button.textContent = label;
        button.addEventListener('click', onClick);
        return button;
    }

    function openHaxballURL(uri) {
        const code = uri.trim().replace(/^https?:\/\/(www\.)?haxball\.com\/play\?c=/, '');
        if (code) window.location.replace('https://www.haxball.com/play?c=' + encodeURIComponent(code));
    }

    function searchRoomlist() {
        const value = getByDataHook('search').value.toLowerCase();
        body.querySelectorAll('tr').forEach(function (row) {
            const name = row.querySelector('span[data-hook="name"]');
            if (name && !name.textContent.toLowerCase().includes(value)) row.style.display = 'none';
            else row.removeAttribute('style');
        });
    }

    ///////////////////////////////////////// DIALOG /////////////////////////////////////////
    // Pengganti prompt()/alert(), yang sering tidak muncul di WebView.

    function closeDialog() {
        gameDoc.getElementById('mp-overlay')?.remove();
    }

    function openDialog(title) {
        closeDialog();
        const overlay = document.createElement('div');
        overlay.id = 'mp-overlay';
        overlay.innerHTML = '<div class="dialog"><h1></h1><div class="mp-body"></div></div>';
        overlay.querySelector('h1').textContent = title;
        // Supaya ketikan tidak ditangkap sebagai kontrol game.
        ['keydown', 'keyup'].forEach(function (type) {
            overlay.addEventListener(type, function (e) { e.stopPropagation(); });
        });
        const dialog = overlay.firstChild;
        dialog.appendChild(makeButton(null, 'Close', closeDialog));
        gameDoc.body.appendChild(overlay);
        return dialog.querySelector('.mp-body');
    }

    function notify(message) {
        openDialog('Info').textContent = message;
    }

    function askText(title, type, onSubmit) {
        const content = openDialog(title);
        const form = document.createElement('form');
        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = type;
        const ok = document.createElement('button');
        ok.type = 'submit';
        ok.textContent = 'OK';
        form.append(input, ok);
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const value = input.value.trim();
            closeDialog();
            if (value) onSubmit(value);
        });
        content.appendChild(form);
        input.focus();
    }

    ///////////////////////////////////////// MAP PICKER /////////////////////////////////////////

    function readFavorites() {
        try { return JSON.parse(localStorage.getItem('saved_maps')) || {}; }
        catch { return {}; }
    }

    function updateMapUI() {
        const picker = body.querySelector('.pick-stadium-view');
        if (picker && !picker.querySelector('[data-hook="searchmaps"]')) {
            const anchor = picker.querySelector('.buttons');
            if (anchor) {
                anchor.append(
                    makeButton('searchmaps', 'Search', function () { askText('Cari peta', 'search', searchMaps); }),
                    makeButton('haxmapid', 'HaxMapID', function () { askText('Map ID', 'numeric', loadMap); }),
                    makeButton('favorites', 'Favorites', showFavorites)
                );
            }
        }

        const settings = body.querySelector('.room-view .settings');
        if (settings && !settings.querySelector('[data-hook="addfavorites"]')) {
            const button = makeButton('addfavorites', 'Add Map To Favorites', addFavorite);
            button.className = 'admin-only';
            button.style.width = '100%';
            settings.appendChild(button);
        }
    }

    async function fetchFromServer(path) {
        const controller = new AbortController();
        const timer = setTimeout(function () { controller.abort(); }, 10000);
        try {
            const response = await fetch(MAP_SERVER + path, { signal: controller.signal });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return await response.text();
        } finally {
            clearTimeout(timer);
        }
    }

    const SERVER_ERROR = 'Server peta tidak bisa dihubungi. Unduh file .hbs lalu pakai tombol Load di pemilih stadion.';

    async function searchMaps(query) {
        openDialog('Mencari...');
        const waiting = gameDoc.getElementById('mp-overlay');
        try {
            const data = JSON.parse(await fetchFromServer('/haxmaps/' + encodeURIComponent(query)));
            if (!waiting.isConnected) return;   // dibatalkan pengguna
            const maps = data.maps || [];
            if (!maps.length) return notify('Peta tidak ditemukan.');
            const content = openDialog('Hasil pencarian');
            maps.forEach(function (map) {
                content.appendChild(makeButton(null, map.name + ' (DL: ' + map.downloads + ')', function () {
                    loadMap(map.id);
                }));
            });
        } catch (err) {
            console.warn(err);
            if (waiting.isConnected) notify(SERVER_ERROR);
        }
    }

    function showFavorites() {
        const favorites = readFavorites();
        const content = openDialog('Favorites');
        const names = Object.keys(favorites);
        if (!names.length) content.textContent = 'Belum ada peta favorit.';
        names.forEach(function (name) {
            const row = document.createElement('div');
            row.className = 'mp-row';
            row.append(
                makeButton(null, name, function () { loadMap(favorites[name]); }),
                makeButton(null, '✕', function () {
                    const latest = readFavorites();
                    delete latest[name];
                    localStorage.setItem('saved_maps', JSON.stringify(latest));
                    showFavorites();
                })
            );
            content.appendChild(row);
        });
    }

    async function loadMap(id) {
        if (!/^\d+$/.test(String(id))) return notify('Map ID tidak valid.');
        openDialog('Memuat...');
        const waiting = gameDoc.getElementById('mp-overlay');
        try {
            const text = await fetchFromServer('/proxy?link=http://haxmaps.com/dl/' + id);
            if (!waiting.isConnected) return;   // dibatalkan pengguna
            if (text.length <= 2) return notify('Map ID di luar jangkauan.');

            const input = body.querySelector('.pick-stadium-view input[type="file"]');
            if (!input) return notify('Buka lagi pemilih stadion, lalu coba ulang.');

            const transfer = new gameFrame.DataTransfer();
            transfer.items.add(new gameFrame.File([text], 'haxmaps_' + id + '.hbs'));
            input.files = transfer.files;
            input.dispatchEvent(new gameFrame.Event('change', { bubbles: true }));

            const match = text.match(/"?name"?\s*:\s*"((?:[^"\\]|\\.)*)"/);
            let mapName = null;
            if (match) { try { mapName = JSON.parse('"' + match[1] + '"'); } catch { mapName = match[1]; } }
            currentMap = { id: Number(id), name: mapName };
            closeDialog();
        } catch (err) {
            console.warn(err);
            if (waiting.isConnected) notify(SERVER_ERROR);
        }
    }

    function addFavorite() {
        const name = getByDataHook('stadium-name')?.textContent;
        if (!currentMap || !name || (currentMap.name !== null && currentMap.name !== name)) {
            return notify('Hanya peta yang dimuat dari HaxMaps yang bisa disimpan.');
        }
        const favorites = readFavorites();
        if (Object.values(favorites).includes(currentMap.id)) return notify('Peta ini sudah disimpan.');
        favorites[name] = currentMap.id;
        localStorage.setItem('saved_maps', JSON.stringify(favorites));
        notify('Tersimpan: ' + name);
    }

    ///////////////////////////////////////// UI /////////////////////////////////////////

    function setupCopyright() {
        copyrightHandler.setAttribute('data-hook', 'copyright');
        copyrightHandler.style.cssText = 'text-align:center;position:absolute;bottom:15px;width:100%;display:block;pointer-events:none';
        copyrightHandler.textContent = '2024 Vixel Dev. Original game by Mario Carbajal (@basro)';
        document.body.appendChild(copyrightHandler);
    }

    function copyright(visible) {
        copyrightHandler.style.display = visible ? 'block' : 'none';
    }

    function updateUI() {
        if (body.querySelector('.choose-nickname-view')) {
            showControls(false);
            copyright(true);
        }
        if (body.querySelector('.roomlist-view')) {
            copyright(false);
            firstTime = true;
            if (!getByDataHook('search')) createSearchbar();
            if (!getByDataHook('url-room')) createURLButton();
            if (!getByDataHook('fil-cou')) createCountryButton();
            if (!getByDataHook('aboutbtn')) createAboutButton();
            getByDataHook('count')?.remove();
            showControls(false);
        } else if (body.querySelector('.create-room-view')) {
            copyright(true);
            showControls(false);
        } else if (body.querySelector('.settings-view')) {
            copyright(false);
            if (inputOptionsHandler.hasAttribute('hidden')) showControls(false);
            const videoSec = getByDataHook('videosec');
            if (videoSec && videoSec.children.length === 10) {
                for (let i = 0; i < 3; i++) videoSec.lastElementChild.remove();
            }
            if (!getByDataHook('newinputbtn')) createInputButton();
            canResetJoystick = true;
        } else if (body.querySelector('.g-recaptcha-response')) {
            copyright(false);
            showControls(false);
            resetJoystick();
            canResetJoystick = true;
        } else if (body.querySelector('.game-view') && !body.querySelector('.room-view')) {
            // Sedang bermain
            if (canResetJoystick) {
                canResetJoystick = false;
                copyright(false);
                showControls(true);
                setupGameUI();
                resetJoystick();
            }
        } else if (body.querySelector('.game-view') && !body.querySelector('.room-link-view')) {
            // Menu room
            copyright(false);
            showControls(false);
            if (!getByDataHook('store')) createStoreButton();
            setupGameUI();
            resetJoystick();
            canResetJoystick = true;
        } else if (body.querySelector('.room-link-view')) {
            showControls(false);
            if (!getByDataHook('share')) createShareButton();
            canResetJoystick = true;
        }
    }

    function createInputButton() {
        const original = getByDataHook('inputbtn');
        if (!original) return;
        const clone = original.cloneNode(true);
        clone.setAttribute('data-hook', 'newinputbtn');
        clone.addEventListener('click', function () {
            showControls(true);
            inputOptionsHandler.removeAttribute('hidden');
            resetJoystick();
        });
        original.replaceWith(clone);
    }

    function createShareButton() {
        const copy = getByDataHook('copy');
        if (!copy) return;
        insertAfter(copy, makeButton('share', 'Share', function () {
            console.log("SHARE_MESSAGE🎮⚽️ Join my Haxball Mobile room by copying and pasting the following link: " + getByDataHook('link').value);
        }));
    }

    function createStoreButton() {
        const rec = getByDataHook('rec-btn');
        if (!rec) return;
        const store = makeButton('store', '', function () { prefabMessage('/store'); });
        store.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 407 407" fill="white" style="height:0.85em;width:auto"><path d="M402 84 323 5c-3-3-7-5-12-5H17C8 0 0 8 0 17v373c0 9 8 17 17 17h373c9 0 17-8 17-17V96c0-4-2-9-5-12zm-101 80H67V39h234v125z"></path><path d="M214 148h43c3 0 6-2 6-6V60c0-4-3-6-6-6h-43c-3 0-6 2-6 6v82c0 4 3 6 6 6z"></path></svg> Store';
        insertAfter(rec, store);
    }

    function createSearchbar() {
        const paragraph = body.querySelector('div.dialog p:nth-child(2)');
        if (!paragraph) return;
        const container = document.createElement('div');
        container.className = 'label-input';
        container.style.backgroundColor = 'transparent';
        container.innerHTML = '<label>Search a room:</label><input data-hook="search" type="text">';
        insertAfter(paragraph, container);
        paragraph.textContent = 'Tip: ' + TIPS[Math.floor(Math.random() * TIPS.length)];
        container.querySelector('input').addEventListener('input', searchRoomlist);
    }

    function createURLButton() {
        const join = getByDataHook('join');
        if (!join) return;
        const button = makeButton('url-room', '', function () {
            if (getByDataHook('input-url')) return;
            const paragraph = body.querySelector('div.dialog > p:nth-child(2)');
            const searchBox = getByDataHook('search')?.parentNode;
            if (!paragraph) return;
            const form = document.createElement('form');
            form.innerHTML = '<div class="label-input" style="background-color:transparent"><label>URL:</label><input data-hook="input-url" type="text" inputmode="url"></div>';
            insertAfter(paragraph, form);
            if (searchBox) searchBox.style.display = 'none';
            const input = form.querySelector('input');
            input.focus();
            input.addEventListener('blur', function () {
                if (searchBox) searchBox.style.display = 'flex';
                if (form.isConnected) form.remove();
            });
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                openHaxballURL(input.value);
            });
        });
        button.innerHTML = '<i class="icon-link"></i><div>URL Room</div>';
        insertAfter(join, button);
    }

    function createAboutButton() {
        const spacer = body.querySelector('.buttons .spacer');
        if (!spacer) return;
        const button = makeButton('aboutbtn', '', function () { aboutHandler.style.display = 'flex'; });
        button.innerHTML = '<i class="icon-attention"></i><div>About us</div>';
        insertAfter(spacer, button);
    }

    function createCountryButton() {
        const filters = body.querySelector('.filters');
        if (!filters) return;
        const button = document.createElement('span');
        button.className = 'bool';
        button.setAttribute('data-hook', 'fil-cou');
        button.innerHTML = 'Show other countries <i class="icon-ok"></i>';
        countryFilterHandler.textContent = '';
        button.addEventListener('click', function () { filterCountries(button); });
        filters.prepend(button);
    }

    function filterCountries(button) {
        const geo = localStorage.getItem('geo_override') || localStorage.getItem('geo');
        if (!geo) return;
        const code = String(JSON.parse(geo).code).replace(/[^a-z]/gi, '');
        const icon = button.querySelector('i');
        if (icon.className === 'icon-cancel') {
            icon.className = 'icon-ok';
            countryFilterHandler.textContent = '';
        } else {
            icon.className = 'icon-cancel';
            countryFilterHandler.textContent = 'tr:not(:has(div.f-' + code + ')){display:none}';
        }
        const list = getByDataHook('listscroll');
        if (list) list.scrollTop = 0;
    }

    function setupGameUI() {
        const chat = body.querySelector('.chatbox-view');
        const sound = body.querySelector('.sound-button-container');

        if (!getByDataHook('chat-toggle') && sound) {
            const button = makeButton('chat-toggle', '', chatToggle);
            button.style.cssText = 'display:flex;justify-content:center;align-items:center';
            button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 20 20"><path fill="white" d="M5.8 12.2V6H2C.9 6 0 6.9 0 8v6c0 1.1.9 2 2 2h1v3l3-3h5c1.1 0 2-.9 2-2v-1.82a.943.943 0 0 1-.2.021h-7zM18 1H9c-1.1 0-2 .9-2 2v8h7l3 3v-3h1c1.1 0 2-.899 2-2V3c0-1.1-.9-2-2-2"/></svg>';
            sound.parentNode.prepend(button);
        }

        const inputBox = chat?.querySelector('.input');
        if (firstTime && inputBox) {
            firstTime = false;
            body.querySelector('.drag')?.remove();
            const stats = body.querySelector('.stats-view-container');
            if (stats) stats.style.display = 'none';
            getByDataHook('log-contents')?.firstChild?.remove();
            const menu = getByDataHook('menu');
            if (menu) menu.innerHTML = '<i class="icon-menu"></i>';
            inputBox.style.display = 'none';
            inputBox.querySelector('input')?.addEventListener('blur', function () { inputBox.style.display = 'none'; });
        }
    }

    ///////////////////////////////////////// CHAT /////////////////////////////////////////

    function prefabMessage(msg) {
        const input = body.querySelector('.chatbox-view input');
        if (!input) return;
        input.focus();
        input.value = msg;
        input.dispatchEvent(new gameFrame.KeyboardEvent('keydown', {
            key: 'Enter', bubbles: true, cancelable: true, keyCode: 13, which: 13
        }));
    }

    function updateChat() {
        const log = getByDataHook('log');
        const contents = log?.firstElementChild;
        const last = contents?.lastElementChild;
        if (!last) return;

        if (lastMessage !== last) {
            const children = contents.children;
            for (let i = 0; i < children.length - 5; i++) children[i].style.display = 'none';
            last.style.opacity = 1;
            setTimeout(function () {
                last.classList.add('fade-out');
                last.removeAttribute('style');
            }, 500);
            lastMessage = last;
        }
        log.scrollTop = 0;
    }

    function chatToggle() {
        const inputBox = body.querySelector('.chatbox-view .input');
        if (!inputBox) return;
        const show = inputBox.style.display === 'none';
        inputBox.style.display = show ? 'block' : 'none';
        if (show) inputBox.querySelector('input').focus();
    }

    ///////////////////////////////////////// CONTROLS /////////////////////////////////////////

    function showControls(visible) {
        const view = visible ? 'visible' : 'hidden';
        joystick.setAttribute('view', view);
        kickButton.setAttribute('view', view);
        if (visible) {
            if (joystickTouchId === null) centerThumb();
        } else {
            // Kontrol hilang saat jari masih menekan -> tombol bisa nyangkut. Lepas semuanya.
            joystickTouchId = null;
            joystickDirection = '';
            releaseAllKeys();
        }
    }

    function optionInputs() {
        return inputOptionsHandler.querySelectorAll('.option-row input');
    }

    function updateControlsOptions(w, m, o) {
        const values = [w, m, o];
        optionInputs().forEach(function (input, i) {
            input.value = values[i];
            input.previousElementSibling.textContent = input.value;
        });
        localStorage.setItem('controls', JSON.stringify(values));
        controlsHandler.textContent = CONTROLS_CSS
            .replace(/CONTROLS_WIDTH/g, w)
            .replace(/CONTROLS_MARGIN/g, m)
            .replace(/CONTROLS_OPACITY/g, o)
            .replace(/KICK_OPACITY/g, o / 2);
        resetJoystick();
    }

    function sendKey(type, code) {
        const keyCode = KEY_CODES[code];
        gameDoc.dispatchEvent(new gameFrame.KeyboardEvent(type, {
            code: code,
            key: code.indexOf('Arrow') === 0 ? code : code.slice(3).toLowerCase(),
            keyCode: keyCode,
            which: keyCode,
            bubbles: true,
            cancelable: true
        }));
    }

    // Hanya kirim event saat status tombol benar-benar berubah (tidak spam keyup/keydown tiap gerakan jari).
    function syncKeys() {
        Object.keys(KEY_CODES).forEach(function (code) {
            const want = wantedKeys.has(code);
            if (want === sentKeys.has(code)) return;
            if (want) sentKeys.add(code); else sentKeys.delete(code);
            sendKey(want ? 'keydown' : 'keyup', code);
        });
    }

    function setKey(code, down) {
        if (down) wantedKeys.add(code); else wantedKeys.delete(code);
        syncKeys();
    }

    function releaseAllKeys() {
        wantedKeys.clear();
        syncKeys();
    }

    function kick(type) {
        setKey('KeyX', type === 'keydown');
    }

    function emulateKeys(keys) {
        Object.keys(DIRECTION_KEYS).forEach(function (k) {
            const down = keys.includes(k);
            DIRECTION_KEYS[k].forEach(function (code) { setKey(code, down); });
        });
    }

    // Arah 8 penjuru. 'previous' dipakai untuk hysteresis supaya arah tidak bergetar di batas sektor.
    function getDirection(x, y, previous) {
        const sector = ((Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4);   // 0..8
        const prev = DIRECTIONS.indexOf(previous);
        if (prev >= 0) {
            let diff = Math.abs(sector - prev);
            diff = Math.min(diff, 8 - diff);
            if (diff < 0.5 + HYSTERESIS) return previous;
        }
        return DIRECTIONS[Math.round(sector) % 8];
    }

    // Keyboard chat yang masih fokus membuat game mengabaikan tombol gerak.
    function blurGameInput() {
        const active = gameDoc.activeElement;
        if (active && /^(INPUT|TEXTAREA)$/.test(active.tagName)) active.blur();
    }

    // Hanya baca jari yang menyentuh joystick, supaya tidak tertukar dengan jari di tombol tendang.
    function joystickTouch(list) {
        return Array.from(list).find(function (t) { return t.identifier === joystickTouchId; });
    }

    function handleTouchStart(e) {
        e.preventDefault();
        // Sisa sentuhan lama yang event 'end'-nya hilang -> anggap sudah lepas.
        if (joystickTouchId !== null && !joystickTouch(e.touches)) joystickTouchId = null;
        if (joystickTouchId !== null) return;
        blurGameInput();
        const touch = e.changedTouches[0];
        joystickTouchId = touch.identifier;
        updateJoystick(touch);
    }

    function handleTouchMove(e) {
        e.preventDefault();
        const touch = joystickTouch(e.changedTouches);
        if (touch) updateJoystick(touch);
    }

    function handleTouchEnd(e) {
        if (joystickTouch(e.changedTouches)) resetJoystick();
    }

    function updateJoystick(touch) {
        const rect = joystick.getBoundingClientRect();
        const dx = touch.clientX - (rect.left + rect.width / 2);
        const dy = touch.clientY - (rect.top + rect.height / 2);
        const angle = Math.atan2(dy, dx);
        const distance = Math.min(rect.width / 2, Math.hypot(dx, dy));

        thumb.style.left = rect.width / 2 + distance * Math.cos(angle) - thumb.clientWidth / 2 + 'px';
        thumb.style.top = rect.height / 2 + distance * Math.sin(angle) - thumb.clientHeight / 2 + 'px';

        // Deadzone di tengah: jari yang hanya menempel tidak boleh menggerakkan pemain ke arah acak.
        joystickDirection = Math.hypot(dx, dy) < (rect.width / 2) * DEADZONE
            ? ''
            : getDirection(dx, dy, joystickDirection);
        emulateKeys(joystickDirection);
    }

    function centerThumb() {
        thumb.style.left = (joystick.clientWidth - thumb.clientWidth) / 2 + 'px';
        thumb.style.top = (joystick.clientHeight - thumb.clientHeight) / 2 + 'px';
    }

    function resetJoystick() {
        joystickTouchId = null;
        joystickDirection = '';
        centerThumb();
        emulateKeys('');
    }

    function setupControls() {
        document.head.appendChild(controlsHandler);

        const row = function (label, min, max) {
            return '<div class="option-row"><div style="margin-right:10px;flex:1;min-width:60px">' + label +
                '</div><div style="width:45px">0</div><input class="slider" type="range" min="' + min + '" max="' + max + '" step="0.01"></div>';
        };
        inputOptionsHandler.className = 'input-options';
        inputOptionsHandler.setAttribute('hidden', '');
        inputOptionsHandler.innerHTML = '<div class="dialog settings-view" style="height:min-content"><h1>Controls</h1><button data-hook="closeinput" style="position:absolute;top:12px;right:10px">Back</button><div class="tabcontents"><div class="section selected">' +
            row('Size', 10, 30) + row('Margin', 0, 15) + row('Opacity', 0.2, 1) +
            '<br><button data-hook="resetinput">Reset</button></div></div></div>';
        gameDoc.body.appendChild(inputOptionsHandler);

        inputOptionsHandler.querySelector('[data-hook="closeinput"]').addEventListener('click', function () {
            inputOptionsHandler.setAttribute('hidden', '');
            showControls(false);
        });

        joystick = document.createElement('div');
        joystick.id = 'joystick';
        joystick.className = 'neo rounded sizer';
        joystick.setAttribute('view', 'hidden');
        joystick.setAttribute('float', '');
        joystick.innerHTML = '<div id="thumb" class="rounded" float></div>';
        thumb = joystick.firstChild;
        joystick.addEventListener('touchstart', handleTouchStart, { passive: false });
        joystick.addEventListener('touchmove', handleTouchMove, { passive: false });
        joystick.addEventListener('touchend', handleTouchEnd);
        joystick.addEventListener('touchcancel', handleTouchEnd);
        joystick.addEventListener('contextmenu', function (e) { e.preventDefault(); });

        kickButton = document.createElement('button');
        kickButton.id = 'kick';
        kickButton.className = 'neo rounded sizer';
        kickButton.setAttribute('view', 'hidden');
        kickButton.setAttribute('float', '');
        kickButton.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M290 49c-16 0-32 14-38 36-6 25 5 48 22 52 18 5 39-10 45-35 7-25-5-48-22-52l-7-1zM89 68 78 87c32 16 63 34 96 47l28-12c-40-16-77-34-113-54zm148 56c-48 26-98 42-154 62l9 16c52-16 111-33 161-56-7-6-12-13-16-22zm30 35c-22 11-46 20-71 29-20 45-28 95-37 140l-2 11-101-40-16 26 130 60 3-4 15-29a1672 1672 0 0 0 79-193zm-31 135-17 36c25 37 57 79 95 109l23-17c-36-40-73-85-101-128zm188 73a48 48 0 0 0-48 48 48 48 0 0 0 48 48 48 48 0 0 0 48-48 48 48 0 0 0-48-48z"/></svg>';
        kickButton.addEventListener('touchstart', function (e) { e.preventDefault(); blurGameInput(); kick('keydown'); }, { passive: false });
        kickButton.addEventListener('touchend', function () { kick('keyup'); });
        kickButton.addEventListener('touchcancel', function () { kick('keyup'); });
        kickButton.addEventListener('contextmenu', function (e) { e.preventDefault(); });

        document.body.append(joystick, kickButton);

        inputOptionsHandler.querySelector('[data-hook="resetinput"]').addEventListener('click', function () {
            updateControlsOptions(20, 5, 1);
        });
        optionInputs().forEach(function (input) {
            input.addEventListener('input', function () {
                updateControlsOptions(...Array.from(optionInputs(), function (el) { return el.value; }));
            });
        });

        let saved = null;
        try { saved = JSON.parse(localStorage.getItem('controls')); } catch {}
        updateControlsOptions(...(Array.isArray(saved) ? saved : [20, 5, 1]));

        setupGamepad();
    }

    ///////////////////////////////////////// GAMEPAD /////////////////////////////////////////

    function setupGamepad() {
        const pads = new Map();   // index -> { direction, kicking }

        function stickDirection(x, y, previous) {
            return Math.hypot(x || 0, y || 0) > 0.5 ? getDirection(x, y, previous) : '';
        }

        function poll(index) {
            const pad = navigator.getGamepads()[index];
            const state = pads.get(index);
            if (!state) return;
            if (pad) {
                const direction = stickDirection(pad.axes[0], pad.axes[1], state.direction) || stickDirection(pad.axes[2], pad.axes[3], state.direction);
                if (direction !== state.direction) {
                    state.direction = direction;
                    emulateKeys(direction);
                }
                const kicking = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
                if (kicking !== state.kicking) {
                    state.kicking = kicking;
                    kick(kicking ? 'keydown' : 'keyup');
                }
            }
            requestAnimationFrame(function () { poll(index); });
        }

        window.addEventListener('gamepadconnected', function (e) {
            if (pads.has(e.gamepad.index)) return;
            pads.set(e.gamepad.index, { direction: '', kicking: false });
            poll(e.gamepad.index);
        });

        window.addEventListener('gamepaddisconnected', function (e) {
            pads.delete(e.gamepad.index);
            emulateKeys('');
            kick('keyup');
        });
    }
})();
