(function (G) {
  'use strict';
  const UT = G.UT, PT = G.PT, within = G.within;
  const SEA = '#456f95';
  // The new pictures of «Langes Spiel» (27.11.2026, Teil C): for now only with ?grafik=neu, so the
  // old and the new can be compared side by side before the switch.
  const NEWLOOK = G.NEWLOOK = typeof location !== 'undefined' && /[?&]grafik=neu/.test(location.search);
  const FONT = '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif';

  // Icon shapes on a 24-unit grid, shared by the map and the menus.
  const ICON = G.ICON = {
    city: 'M1.5 21.5V11.5L6.5 7l5 4.5v10zM12.5 21.5V3.5h9v18zM14.5 6v2.2h2V6zM17.5 6v2.2h2V6zM14.5 10.2v2.2h2v-2.2zM17.5 10.2v2.2h2v-2.2zM14.5 14.4v2.2h2v-2.2zM17.5 14.4v2.2h2v-2.2zM5.3 15v6.5h2.4V15z',
    defense: 'M12 2l8.5 3.2v6.3c0 5.2-3.6 9-8.5 10.5c-4.9-1.5-8.5-5.3-8.5-10.5V5.2z',
    port: 'M12 1.4a3.1 3.1 0 1 1 0 6.2a3.1 3.1 0 1 1 0-6.2zM12 3.1a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8zM10.7 7.4h2.6V20h-2.6zM7 9.2h10v2.4H7zM20.8 13A8.8 8.8 0 0 1 3.2 13H6A6 6 0 0 0 18 13zM1.6 14.6L4.4 9.6L7.6 13.8zM22.4 14.6L16.4 13.8L19.6 9.6z',
    silo: 'M12 1c2 1.6 3 4 3 6.8V17H9V7.8C9 5 10 2.6 12 1zM9 12.2l-3.2 3.4V20L9 18zM15 12.2l3.2 3.4V20L15 18zM10 18h4v2l-2 2.2l-2-2.2z',
    // «Langes Spiel»: the air force
    airfield: 'M2 20h20v2H2zM11 3h2v4l7 4v2l-7-2v5l2 1.5V19l-3-1l-3 1v-1.5l2-1.5v-5l-7 2v-2l7-4z',
    bomber: 'M12 2l1.6 6.5L22 12v2l-8.4-2.2L13 18l2.5 2v1.5L12 20.5l-3.5 1V20l2.5-2l-.6-6.2L2 14v-2l8.4-3.5z',
    heavy: 'M11 2h2l.6 5L22 11.5v2l-8.6-1.6l-.4 5.6l2.6 1.6v1.6L12 20l-3.6.7v-1.6l2.6-1.6l-.4-5.6L2 13.5v-2L10.4 7zM5.2 13.4h1.5v2.4H5.2zM8.2 12.8h1.5v2.4H8.2zM14.3 12.8h1.5v2.4h-1.5zM17.3 13.4h1.5v2.4h-1.5z',
    stealth: 'M12 4l10 12l-4 1.5l-2-2l-2 2l-2-2l-2 2l-2-2l-2 2l-4-1.5z',
    recon: 'M12 3l1.2 6L21 11v1.6l-7.8-1L12.6 17l2 1.4V20L12 19.2L9.4 20v-1.6l2-1.4l-.6-5.4L3 12.6V11l7.8-2z',
    // «Langes Spiel»: research
    flask: 'M9 2h6v2h-1v5.2l5.6 9.7A2 2 0 0 1 17.9 22H6.1a2 2 0 0 1-1.7-3.1L10 9.2V4H9zM8.2 15l-1.8 3.2V20h11.2v-1.8L15.8 15z',
    // «Langes Spiel»: the radar, a dish on a mast
    radar: 'M4 4a11 11 0 0 1 14 14zM7.5 7.5l5 5M12.5 12.5l2-2M11 15l-2 6h6l-2-6zM3 21h18v2H3z',
    // «Langes Spiel»: the conventional weapons
    cluster: 'M12 2l3 4v5l-3 2l-3-2V6zM5 14a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM12 16a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM19 14a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM8 19a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2zM16 19a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z',
    bunker: 'M12 1l2.6 4.5V15H9.4V5.5zM9.4 15l-2 2.5h9.2l-2-2.5zM3 19.5h18V23H3zM6 19.5l2-2h8l2 2z',
    thermo: 'M12 2c4 3.5 6 6.8 6 10a6 6 0 0 1-12 0c0-2.2 1-4.4 3-6.4c.3 2 1.2 3.2 2.4 3.6C11 6.8 11.2 4.4 12 2zM12 13a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
    srbm: 'M12 1l3.2 5.5V17h-6.4V6.5zM8.8 12l-3.3 4v4l3.3-2zM15.2 12l3.3 4v4l-3.3-2zM10 18h4l-.8 4h-2.4z',
    // «Langes Spiel»: missile defence, two interceptors on a launcher
    abm: 'M2.5 19.5h19V22h-19zM6.5 18V8.2L8.5 3l2 5.2V18zM13.5 18V8.2L15.5 3l2 5.2V18zM5 18l1.5-3.5V18zM12 18l1.5-3.5V18zM10.5 18v-3.5L12 18zM17.5 18v-3.5L19 18z',
    gun: 'M5 20h14v-2.4h-3l-1.4-4.2l6.6-7.6l-1.5-1.3l-6.2 7.1l-1-.7l5-7.6l-1.7-1.1l-5.6 8.6H7.6L5.4 17.6H3V20z',
    cas: 'M12 1.500l1.200 2.500V9L23 10.500v3.500l-9.800-.200V15h2.200v5H13.200v-.500L13 21h4.500v2H6.500v-2H11l-.200-1.500v.500H8.600v-5h2.200v-1.200L1 14v-3.500L10.800 9V4z',
    jet: 'M12 2l1.5 5v4l7.5 6v2l-7.5-2.5V20l2.2 1.5V23L12 22l-3.7 1v-1.500L10.500 20v-3.500L3 19v-2l7.500-6V7z',
    sam: 'M2.5 19.5h19V22h-19zM4.5 19L7 16.2L17.6 5.6L21.5 3.5L19.4 7.4L8.8 18zM6.2 13.4l3.2-.8l-2 2.2zM10.6 17.8l.8-3.2l1.4 2z',
    factory: 'M2.5 21V10l5.2 3.4V10l5.2 3.4V3.5h3.6V12h5v9zM5.2 15.5V18h2.4v-2.5zM10.4 15.5V18h2.4v-2.5zM15.6 15.5V18H18v-2.5z',
    sub: 'M2 13.5c0-1.6 1.6-2.5 4-2.5h3l1-3h3l1 3h4c2.4 0 4 .9 4 2.5S20.4 16 18 16H6c-2.4 0-4-.9-4-2.5z',
    carrier: 'M1 10h18l4 2.5L19 16H3zM14 6.5h3V10h-3z',
    mine: 'M11 2h2v3.1a7 7 0 0 1 2.9 1.2l2.2-2.2l1.4 1.4l-2.2 2.2A7 7 0 0 1 18.9 11H22v2h-3.1a7 7 0 0 1-1.2 2.9l2.2 2.2l-1.4 1.4l-2.2-2.2a7 7 0 0 1-2.9 1.2V22h-2v-3.1a7 7 0 0 1-2.9-1.2l-2.2 2.2l-1.4-1.4l2.2-2.2A7 7 0 0 1 5.1 13H2v-2h3.1a7 7 0 0 1 1.2-2.9L4.1 5.9l1.4-1.4l2.2 2.2A7 7 0 0 1 11 5.1z',
    battleship: 'M1 12L4 8.6h13.5L23 12l-5.5 3.4H4zM15.4 10.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2zM11.4 10.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2zM5.8 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z',
    aaship: 'M1 14.5h22l-3.2 5H4.6zM6.500 14.500v-3h2V8h3v6.500zM14.500 13.500l4.500-9 1.800-1.500-.3 2.600-4 8zM18 13.500l3-6 1.600-1.300-.3 2.300-2.300 5z',
    warship: 'M1 14.5h22l-3.2 5H4.6zM7.5 14.5v-3h2V8h3.5V5.5h1.6V8h1.4v3.5H18v3zM2.5 12.6h4.2v1.4H2.5zM19 12.2h3v1.3h-3z',
    boat: 'M3 14h18l-3 6H6zM11 3h1.6v10H11zM13.4 4l5.6 8h-5.6z',
    // atom bomb (25.11.2026): Fat Man, an egg with a solid box tail and a seam round the middle;
    // hydrogen bomb: a long body with two rings and a tail cone with swept fins.
    atom: 'M5.8 18.2L5.4 17.8L5.1 17.4L4.9 16.9L4.7 16.4L4.6 15.8L4.6 15.2L4.6 14.6L4.7 13.9L4.9 13.3L5.1 12.6L5.4 12.0L5.8 11.4L6.2 10.8L6.7 10.2L7.2 9.7L7.7 9.2L8.3 8.7L8.9 8.3L9.5 8.0L10.1 7.7L10.8 7.4L11.4 7.3L12.0 7.2L12.7 7.1L14.6 7.5L12.5 5.4L15.2 2.7L21.3 8.8L18.6 11.5L16.5 9.4L16.9 11.3L16.8 12.0L16.7 12.6L16.6 13.2L16.3 13.9L16.0 14.5L15.7 15.1L15.3 15.7L14.8 16.3L14.3 16.8L13.8 17.3L13.2 17.8L12.6 18.2L12.0 18.6L11.4 18.9L10.7 19.1L10.1 19.3L9.4 19.4L8.8 19.4L8.2 19.4L7.6 19.3L7.1 19.1L6.6 18.9L6.2 18.6L5.8 18.2zM7.3 10.6L13.4 16.7L13.7 16.4L7.6 10.3zM5.5 14.4L9.6 18.5L9.9 18.2L5.8 14.1z',
    hydro: 'M5.0 19.0L4.7 18.7L4.5 18.4L4.3 18.1L4.1 17.7L4.0 17.4L4.0 17.0L3.9 16.6L3.9 16.3L4.0 15.9L4.1 15.5L4.2 15.2L4.4 14.9L4.6 14.6L4.9 14.3L12.2 7.0L14.1 6.1L13.6 1.9L14.1 1.4L17.4 4.7L18.1 5.4L18.8 4.7L19.3 5.2L18.6 5.9L19.3 6.6L22.6 9.9L22.1 10.4L17.9 9.9L17.0 11.8L9.7 19.1L9.4 19.4L9.1 19.6L8.8 19.8L8.5 19.9L8.1 20.0L7.7 20.1L7.4 20.1L7.0 20.0L6.6 20.0L6.3 19.9L5.9 19.7L5.6 19.5L5.3 19.3L5.0 19.0zM5.8 14.0L10.0 18.2L10.4 17.7L6.3 13.6zM11.5 8.4L15.6 12.5L16.1 12.1L11.9 7.9z',
    mirv: 'M4 20l2.5-13L9 20zM9.5 20L12 4l2.5 16zM15 20l2.5-13L20 20z',
    cloak: 'M12 2.5c4.4 0 7.5 3.4 7.5 8V21.5l-2.5-1.8l-2.5 1.8L12 19.7l-2.5 1.8L7 19.7l-2.5 1.8V10.5c0-4.6 3.1-8 7.5-8z',
    sword: 'M21 3l-1.5 6L10 18.5L5.5 14L15 4.5zM3.5 13L5 11.5l7.5 7.5l-1.5 1.5zM5.2 16.6l2.2 2.2l-2.9 2.9l-2.2-2.2z',
    hammer: 'M13.5 2.5l8 8l-3.5 3.5l-8-8zM11.6 9.6l2.8 2.8L5.3 21.5a2 2 0 0 1-2.8-2.8z',
    info: 'M12 2.5a9.5 9.5 0 1 0 0 19a9.5 9.5 0 0 0 0-19zM12 4.3a7.7 7.7 0 1 1 0 15.4a7.7 7.7 0 0 1 0-15.4zM12 6.3a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 0 0 0-2.6zM11 10.5h2V18h-2z',
    ally: 'M9 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11zM9 8.1a3.9 3.9 0 1 1 0 7.8a3.9 3.9 0 0 1 0-7.8zM15 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11zM15 8.1a3.9 3.9 0 1 1 0 7.8a3.9 3.9 0 0 1 0-7.8z',
    close: 'M5.3 3.9L12 10.6l6.7-6.7l1.4 1.4L13.4 12l6.7 6.7l-1.4 1.4L12 13.4l-6.7 6.7l-1.4-1.4L10.6 12L3.9 5.3z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    play: 'M7 4l13 8l-13 8z',
    menu: 'M3 5h18v2.4H3zM3 10.8h18v2.4H3zM3 16.6h18V19H3z',
    home: 'M12 3l9 8h-2.5v9h-5v-6h-3v6h-5v-9H3z',
    table: 'M3 5h5v3.5H3zM10 5h11v3.5H10zM3 10.25h5v3.5H3zM10 10.25h11v3.5H10zM3 15.5h5V19H3zM10 15.5h11V19H10z',
    full: 'M3 3h7v2.4H5.4V10H3zM14 3h7v7h-2.4V5.4H14zM3 14h2.4v4.6H10V21H3zM18.6 14H21v7h-7v-2.4h4.6z',
    fullx: 'M7.6 3H10v7H3V7.6h4.6zM14 3h2.4v4.6H21V10h-7zM3 14h7v7H7.6v-4.6H3zM14 14h7v2.4h-4.6V21H14z',
    net: 'M3 3h18v18H3zm2 2v3.5h3.5V5zm5.5 0v3.5h3V5zm5 0v3.5H19V5zM5 10.5v3h3.5v-3zm5.5 0v3h3v-3zm5 0v3H19v-3zM5 15.5V19h3.5v-3.5zm5.5 0V19h3v-3.5zm5 0V19H19v-3.5z',
    troops: 'M12 3a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z',
    gold: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 6.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 0 1 0-11z',
    sound: 'M3 9h4l5-4.5v15L7 15H3zM14.5 8.2a5 5 0 0 1 0 7.6l-1.2-1.4a3.2 3.2 0 0 0 0-4.8zM17 5.4a8.8 8.8 0 0 1 0 13.2l-1.2-1.4a7 7 0 0 0 0-10.4z',
    mute: 'M3 9h4l5-4.5v15L7 15H3zM14.3 9.3l1.4-1.4l2.3 2.3l2.3-2.3l1.4 1.4l-2.3 2.3l2.3 2.3l-1.4 1.4l-2.3-2.3l-2.3 2.3l-1.4-1.4l2.3-2.3z',
    up: 'M12 3l8 8h-5v9H9v-9H4z',
    cruise: 'M22 2l-1.2 5.2L9.5 18.5l-4-4L16.8 3.2zM4.3 15.7l4 4L3 21zM10.5 6.5H6L3.5 9.5l4 .5zM17.5 13.5V18l-3 2.5l-.5-4z',
    people: 'M8 4a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7zM16.5 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM1.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5zM16 20c0-2-.7-3.9-1.9-5.4c.8-.4 1.6-.6 2.4-.6c3 0 5.5 2.5 5.5 6z',
    copy: 'M8 3h11a2 2 0 0 1 2 2v11h-2V5H8zM5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
    flag: 'M5 2h2v20H5zM8 3h12l-3 4.5L20 12H8z',
    chev: 'M9.2 4.6L16.6 12l-7.4 7.4l-1.7-1.7l5.7-5.7l-5.7-5.7z',
    star: 'M12 2l2.9 6.6l7.1.7l-5.4 4.8l1.6 7L12 17.4L5.8 21.1l1.6-7L2 9.3l7.1-.7z',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm2.4 0h5.2V7a2.6 2.6 0 0 0-5.2 0z',
    clock: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8zM10.8 7h2.4v4.5l3.4 2-1.2 2-4.6-2.7z',
    undo: 'M9.5 3.5 3 9.5l6.5 6v-4H15a3.5 3.5 0 0 1 0 7H8v3h7a6.5 6.5 0 0 0 0-13H9.5z',
    target: 'M11 1h2v3.1a8 8 0 0 1 6.9 6.9H23v2h-3.1a8 8 0 0 1-6.9 6.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zM12 6a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z'
  };
  const STRUCT_ICON = ['city', 'defense', 'port', 'silo', 'sam', 'factory', 'cloak'];
  STRUCT_ICON[4.5] = 'abm';   // missile defence, air defence class 1 (src/07_ui.js, ABM)
  STRUCT_ICON[4.3] = 'gun';   // «Rework»: the flak gun, air defence class 3
  STRUCT_ICON[4.7] = 'radar'; // radar, air defence class 2
  STRUCT_ICON[3.5] = 'airfield'; // airfield, silo class 1
  // The sign of a kind of building, the same at every level (the level is a number above it)
  function signOf(type) { return STRUCT_ICON[type]; }
  // What moves, without the buildings (1.1.2027, minute 45: 6000 units, most of them buildings that six loops a frame went
  // through for nothing): put together once a tick
  let MVT = -1, MVN = -1, MVU = null; const MV = [];
  function movers(g) {
    const us = g.units; if (MVT === g.ticks && MVN === us.length && MVU === us) return MV;
    MVT = g.ticks; MVN = us.length; MVU = us; MV.length = 0; for (let i = 0; i < us.length; i++) if (us[i].type > UT.CLOAK) MV.push(us[i]); return MV;
  }
  // Is building u hidden from the player at this screen? Asked every frame, so kept for the tick.
  function hid(g, u) {
    if (u.hidT !== g.ticks) { u.hidT = g.ticks; u.hidV = fogHides(g, u); }
    return u.hidV;
  }
  // round 14: option «Blaue Spur» (src/06k_spur.js, pixel version only): the helpers it draws with
  if (G.Spur) G.Spur.use = { hid: hid, geo: function (e, g) { return PIXEL && PW_U && G.PixWorld ? pixRailGeo(e, g) : railGeo(e, g.W); } };
  G.pixHidden = hid;   // round 4: the landscape lays no ground for a building the player does not see (src/06j_pixworld.js)
  // ---------- «Langes Spiel»: fog (only for the eye, doku/langes-spiel.md) ----------
  // FOG holds one byte per cell of the troop net (16 x 16 tiles): 1 = in sight. In sight is what
  // lies at most G.LANG.fogSee cells beyond your own land (by steps, not in a circle), the land of
  // allies of five minutes and its edge, the circle of your radars (and your old allies'), and the
  // whole land of a realm under your spy's eye. In the fog you see whose land it is and nothing else:
  // no buildings, ships, bombs or density, and troops only as a rough guess. Worked out again at most
  // once a second, and only when something it depends on changed (fogScan). A server could later
  // send every player only this.
  let FOG = null, FOG_CW = 0;
  // own warships lift the fog SHIP_SEE tiles (x S) around them; behind them it stays open SHIP_WAKE ticks
  // (5 minutes; 30 s for a few hours on 16.12.2026, «nein schon so 5 min»)
  const SHIP_WAKE = 3000, SHIP_SEE = 40;   // («Rework»: each class sees as far as it goes out for an enemy, Game.shipEye)
  // The pixel style (doku/stil.md, src/06f_pixdraw.js): only in the version «Langes Spiel – Pixel»
  // (build/pixel.html, the only page with G.PixDraw), in its games of «Langes Spiel». Every place
  // that draws differently asks PIXEL; on the other pages the old code runs as before.
  let RL = null, PIXEL = false, PIXV = false, SPUR = null, PIX_NEAR = false, NOW = 0, ARC = false;   // ARC: «Langes Spiel» without pixel style, bombs climb steeply first (arcShape)
  const PD = G.PixDraw;
  function fogSeen(g, t) { return !FOG || FOG[g.cellOf(t)] === 1; }
  function fogHides(g, u) {
    const h = g.human;
    if (!g.lang || !FOG || !h || u.owner === h || g.friendly(u.owner, h)) return false;
    if (u.type === UT.SILO && g.ticks - (u.firedAt || -1e9) < 600) return false;   // a silo that fired gives itself away for a minute
    if (u.tid === h.id && u.type === UT.TRANSPORT) return false;                    // a boat bound for you
    if (g.spying(h, u.owner) && (!g.eco || u.type === UT.CITY || u.type === UT.FACTORY || u.type === UT.PORT)) return false;   // («Rework»: a spy finds no arms, src/04f_waffen.js)
    if (g.eco && G.isPlane(u.type) && u.type !== UT.CARGO) return !g.planeSeen(h, u);
    if (g.eco && u.type === UT.WARSHIP && u.cls === 5 && !g.subSeen(u, h)) return true;   // a radar ship is found only from near
    // 30.11.2026: cities, factories and ports are known places, seen through the fog; only military
    // things (posts, silos, airfields, flak, radar, ships, planes) stay hidden
    // (15.12.2026, plan 2, step 3, pixel version only: «no bombing deep into the land on purpose»: they
    // too only where the player sees, as the military things)
    if (!PD && (u.type === UT.CITY || u.type === UT.FACTORY || u.type === UT.PORT || u.type === UT.CARGO)) return false;
    return !fogSeen(g, u.tile);
  }
  G.fogSeen = fogSeen; G.fogHides = fogHides;
  // A bomb in the fog: unseen, unless it is bound for you and lands within ten seconds.
  function fogBomb(g, u) {
    const h = g.human;
    if (!g.lang || !h || u.owner === h || g.friendly(u.owner, h)) return false;
    if (g.eco && G.isPlane(u.type)) return !g.planeSeen(h, u);   // found by radar, air defence, ship, jet or satellite (src/04t_bomber.js)
    if (!g.eco && u.type === UT.STEALTH) { if (!g.has(h, 'auf3')) return true; for (const r of h.units) if ((r.type === UT.SAM && r.cls === 2 && r.built) || (r.type === UT.WARSHIP && r.cls === 5)) { const R = r.type === UT.SAM || g.eco ? g.radarRange(r) : G.LANG.shipRadar * g.S; if ((r.x - u.x) * (r.x - u.x) + (r.y - u.y) * (r.y - u.y) <= R * R) return false; } return true; }
    if (!FOG) return false;
    if (fogSeen(g, Math.round(u.y) * g.W + Math.round(u.x))) return false;
    if (g.has(h, 'auf5')) return false;   // research Satellit: every launch on the world is seen
    if (g.has(h, 'auf4')) for (const r of h.units) if (r.type === UT.SAM && r.cls === 2 && r.built) { const R3 = 3 * g.radarRange(r); if ((r.x - u.x) * (r.x - u.x) + (r.y - u.y) * (r.y - u.y) <= R3 * R3) return false; }   // early warning radar
    if (g.owner[u.dy * g.W + u.dx] === h.id && (1 - u.prog) * u.dist / Math.max(0.01, u.speed) <= 100) return false;
    return true;
  }
  // Troops of a realm as the player at this screen sees them: exact for himself, old allies and
  // realms under his spy's eye; two figures for one in sight; one figure (a rough guess) in the fog.
  G.troopsSeen = function (g, p) {
    const h = g.human, t = p.troops;
    if (!g.lang || !h || g.knows(h, p) || !FOG) return G.fmtTroops(t);
    const inSight = p.nameSize > 0 && fogSeen(g, Math.round(p.nameY) * g.W + Math.round(p.nameX));
    const v = t / 10, k = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - (inSight ? 1 : 0)));
    const r = Math.round(v / k) * k, short = function (x) { return String(Number(x.toPrecision(2))); };
    return '~' + (r >= 1e6 ? short(r / 1e6) + 'M' : r >= 1e3 ? short(r / 1e3) + 'K' : String(r));
  };
  View.prototype.fogScan = function (now) {
    const g = this.game, h = g && g.human;
    if (!g || !g.lang || !h || !h.post || !g.CW) { FOG = null; return; }
    // 15.12.2026 (plan 2, step 3): option «Nebel» off (pixel version; in a room the host's): no veil,
    // nothing hidden, exact troops
    if (g.opts.fog === false) { if (FOG) { FOG = null; for (const u of g.structAt.values()) u.hidT = -1; } this.fogGrid = null; return; }
    if (now - (this.fogAt || 0) < 1000) return;
    this.fogAt = now;
    let sig = h.lastChange + ':' + ((g.ticks / 100) | 0) + ':' + (h.recon ? h.recon.length : 0);
    // own planes in the air lift the fog around them: their cells go into the signature
    const CS0 = G.POST.cell;
    for (const u of h.units) if (u.active && G.isPlane(u.type)) sig += ';' + ((u.x / CS0) | 0) + '.' + ((u.y / CS0) | 0);
    // own warships too (16.12.2026): they lift the fog where they are, and their wake stays open a while
    for (const u of h.units) if (u.active && u.type === UT.WARSHIP) sig += '~' + ((u.x / CS0) | 0) + '.' + ((u.y / CS0) | 0);
    if (this.shipTrail && this.shipTrail.size) { let left = 0; for (const until of this.shipTrail.values()) if (until > g.ticks) left++; sig += '/' + left; }
    for (const id of h.allies.keys()) { const q = g.players[id]; sig += ',' + id + ':' + q.lastChange; }
    if (sig === this.fogSig && FOG) return;
    this.fogSig = sig;
    const CW = g.CW, CH = g.CH, n = CW * CH, D = G.LANG.fogSee;
    if (!this.fogBuf || this.fogBuf.length !== n) { this.fogBuf = new Uint8Array(n); this.fogDist = new Int16Array(n); this.fogQ = new Int32Array(n); }
    const grid = this.fogBuf, dist = this.fogDist, q = this.fogQ;
    grid.fill(0); dist.fill(-1);
    let qh = 0, qt = 0;
    const seed = (p) => { if (p.post) for (const id of p.post.cells.keys()) if (dist[id] < 0) { dist[id] = 0; grid[id] = 1; q[qt++] = id; } };
    seed(h);
    for (const id of h.allies.keys()) { const a = g.players[id]; if (a && g.allySees(h, a)) seed(a); }
    // steps outward from the land in sight, up to D cells
    while (qh < qt) {
      const id = q[qh++], d = dist[id];
      if (d >= D) continue;
      const cx = id % CW, cy = (id - cx) / CW;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= CW || y >= CH) continue;
        const k = y * CW + x;
        if (dist[k] >= 0) continue;
        dist[k] = d + 1; grid[k] = 1; q[qt++] = k;
      }
    }
    // radars: your own, and those of allies of fifteen minutes; own radar ships at sea (Paket 6)
    const CS = G.POST.cell;
    for (const u of h.units) {
      if (u.type !== UT.WARSHIP || u.cls !== 5) continue;
      const r = (g.eco ? g.radarRange(u) : G.LANG.shipRadar * g.S) / CS, cx = u.x / CS, cy = u.y / CS;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(CH - 1, Math.ceil(cy + r)); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(CW - 1, Math.ceil(cx + r)); x++)
          if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) grid[y * CW + x] = 1;
    }
    for (const u of g.structAt.values()) {
      if (u.type !== UT.SAM || u.cls !== 2 || !u.built) continue;
      if (u.owner !== h && !(g.friendly(u.owner, h) && g.allyRadar(h, u.owner))) continue;
      const r = g.radarRange(u) / CS, cx = u.x / CS, cy = u.y / CS, r1 = g.eco ? r * G.WAFFEN.radar.sea : r;   // («Rework»: over open water a station sees farther)
      for (let y = Math.max(0, Math.floor(cy - r1)); y <= Math.min(CH - 1, Math.ceil(cy + r1)); y++)
        for (let x = Math.max(0, Math.floor(cx - r1)); x <= Math.min(CW - 1, Math.ceil(cx + r1)); x++) {
          const d = (x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy);
          if (d <= r * r || (d <= r1 * r1 && !g.map.land[Math.min(g.H - 1, Math.round((y + 0.5) * CS)) * g.W + Math.min(g.W - 1, Math.round((x + 0.5) * CS))])) grid[y * CW + x] = 1;
        }
    }
    // own planes in flight (bomber, stealth bomber, fighter, recon): G.LANG.planeSee tiles around them
    for (const u of h.units) {
      if (!u.active || !G.isPlane(u.type)) continue;
      const r = Math.max(1, G.LANG.planeSee * g.S / CS), cx = u.x / CS, cy = u.y / CS;   // at least one cell round it (the fog's grain)
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(CH - 1, Math.ceil(cy + r)); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(CW - 1, Math.ceil(cx + r)); x++)
          if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) grid[y * CW + x] = 1;
    }
    // own warships (16.12.2026): SHIP_SEE tiles around each, and the cells they sailed through stay open
    // for SHIP_WAKE ticks, then the fog closes again behind them (only for the eye, like the planes)
    const trail = this.shipTrail || (this.shipTrail = new Map());
    const by = this.fogShip && this.fogShip.length === n ? this.fogShip : (this.fogShip = new Uint8Array(n));
    by.fill(0);
    for (const u of h.units) {
      if (!u.active || u.type !== UT.WARSHIP) continue;
      const r = Math.max(1, (g.eco ? g.shipEye(u) : SHIP_SEE * g.S) / CS), cx = u.x / CS, cy = u.y / CS;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(CH - 1, Math.ceil(cy + r)); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(CW - 1, Math.ceil(cx + r)); x++)
          if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) { grid[y * CW + x] = 1; by[y * CW + x] = 1; trail.set(y * CW + x, g.ticks + SHIP_WAKE); }
    }
    for (const [id, until] of trail) { if (until <= g.ticks || id >= n) trail.delete(id); else { grid[id] = 1; by[id] = 1; } }
    // recon flights: a circle around their target for a while
    if (h.recon) for (const e of h.recon) {
      if (e.until <= g.ticks) continue;
      const r = G.LANG.reconR / CS, cx = e.x / CS, cy = e.y / CS;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(CH - 1, Math.ceil(cy + r)); y++)
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(CW - 1, Math.ceil(cx + r)); x++)
          if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) grid[y * CW + x] = 1;
    }
    // realms under a spy's eye: all their land
    if (h.spy && !g.eco) for (const k in h.spy) { const p = g.players[k]; if (p && p.post && g.spying(h, p)) for (const id of p.post.cells.keys()) grid[id] = 1; }
    FOG = grid; FOG_CW = CW;
    this.fogCW = CW;   // the pixel landscape draws its own fog (src/06j_pixworld.js)
    // round 3, only the pixel page: the veil follows the land round, not in the square steps of the
    // cells (the steps outward count diagonals as one, so the seen area was a box). For the picture
    // only: a cell seen from the land stays seen within a round distance (chamfer 3 / 4, about
    // euclidean) of D cells; what the game shows does not change (FOG, fogHides).
    // (24.12.2026: a true circle of D cells round each cell at the rim of the land, before an octagon:
    // each row of the circle is one run, its two ends counted in cd, then summed along the row)
    if (G.PixWorld) {
      const rd = this.fogRound && this.fogRound.length === n ? this.fogRound : (this.fogRound = new Uint8Array(n)), cd = this.fogCh && this.fogCh.length === n + 1 ? this.fogCh : (this.fogCh = new Int32Array(n + 1));
      const R = Math.floor(D + 0.34), half = [];
      for (let k = 0; k <= R; k++) half.push(Math.floor(Math.sqrt((D + 0.34) * (D + 0.34) - k * k)));
      cd.fill(0);
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
        const i = y * CW + x;
        if (dist[i] !== 0 || (x > 0 && x < CW - 1 && y > 0 && y < CH - 1 && !dist[i - 1] && !dist[i + 1] && !dist[i - CW] && !dist[i + CW])) continue;
        for (let b = Math.max(0, y - R); b <= Math.min(CH - 1, y + R); b++) { const w = half[Math.abs(b - y)]; cd[b * CW + Math.max(0, x - w)]++; cd[b * CW + Math.min(CW - 1, x + w) + 1]--; }
      }
      for (let i = 0, c = 0; i < n; i++) { c += cd[i]; rd[i] = grid[i] && (dist[i] <= 0 || c > 0 || by[i]) ? 255 : 0; }   // planes, recon, spies and ships: as the game
      this.fogNew = true;   // (shown by fogShow)
    } else this.fogGrid = grid;
    if (!G.PixWorld) {
      // the veil: one pixel per cell, drawn stretched over the map
      const c = this.fogCv || (this.fogCv = document.createElement('canvas'));
      if (c.width !== CW || c.height !== CH) { c.width = CW; c.height = CH; }
      const cx2 = c.getContext('2d'), img = cx2.createImageData(CW, CH), d8 = img.data;
      const veil = NEWLOOK ? 62 : 92;   // ?grafik=neu: lighter, so land and borders stay easy to read
      const vr = NEWLOOK ? 14 : 8, vg = NEWLOOK ? 20 : 12, vb = NEWLOOK ? 32 : 20, va = veil;
      for (let i = 0; i < n; i++) { const o = i * 4; d8[o] = vr; d8[o + 1] = vg; d8[o + 2] = vb; d8[o + 3] = grid[i] ? 0 : va; }
      cx2.putImageData(img, 0, 0);
      // ?grafik=neu: a soft, rounded edge instead of the stairs of the cells: the cells blown up four
      // times and blurred once per scan (at most once a second), then only stretched over the map
      if (NEWLOOK) {
        const sc = this.fogSoft || (this.fogSoft = document.createElement('canvas')), F = 4;
        if (sc.width !== CW * F || sc.height !== CH * F) { sc.width = CW * F; sc.height = CH * F; }
        const s2 = sc.getContext('2d');
        s2.clearRect(0, 0, sc.width, sc.height); s2.imageSmoothingEnabled = true;
        if ('filter' in s2) s2.filter = 'blur(' + F * 0.9 + 'px)';
        s2.drawImage(c, 0, 0, CW * F, CH * F);
        if ('filter' in s2) s2.filter = 'none';
      }
    }
    // everything hidden or shown anew: buildings ask again
    for (const u of g.structAt.values()) u.hidT = -1;
  };
  // 24.12.2026 (Lenno: «der Nebel soll keine Leistung kosten, mit Puffer»): what the pixel page shows of the
  // fog (fogGrid: 0 unseen to 255 seen per cell). Changes are gathered: taken over together at most every
  // FOG_BEAT ms, not while the view zooms, then brought in over FOG_STEPS small steps, so the soft edge
  // glides; on a phone, a slow device or without the graphics card in one step (G.PixWorld.fogCalm). Only
  // the cells that change are worked on, only their tiles drawn again. For the eye only: FOG is the game's.
  const FOG_BEAT = 2000, FOG_STEPS = 6, FOG_STEP = 150;
  View.prototype.fogShow = function (now) {
    const g = this.game, rd = this.fogRound;
    if (!G.PixWorld || !FOG || !rd) return;
    const n = rd.length, CW = this.fogCW, CH = n / CW;
    if (!this.fogGrid || this.fogGrid.length !== n || this.fogOf !== g) {
      this.fogOf = g; this.fogGrid = rd.slice(); this.fogFrom = new Uint8Array(n); this.fogTo = rd.slice(); this.fogMov = new Int32Array(n);
      this.fogMovN = 0; this.fogNew = false; this.fogTake = now;
      this.fogPaint(CW, CH, 0, 0, CW - 1, CH - 1);
      return;
    }
    const lvl = this.fogGrid, mov = this.fogMov, calm = G.PixWorld.fogCalm(now), since = now - this.fogTake;
    if (!this.fogMovN) {
      if (!this.fogNew || (since >= 0 && since < (calm === 2 ? 2 * FOG_BEAT : FOG_BEAT))) return;
      this.fogNew = false; this.fogTake = now; this.fogK = 0; this.fogStepAt = -1e9;
      let m = 0, x0 = CW, x1 = -1, y0 = CH, y1 = -1;
      for (let i = 0; i < n; i++) if (lvl[i] !== rd[i]) {
        const x = i % CW, y = (i / CW) | 0;
        this.fogFrom[i] = lvl[i]; this.fogTo[i] = rd[i]; mov[m++] = i;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      this.fogMovN = m; this.fogBox = [x0, y0, x1, y1];
      if (!m) return;
    }
    if (calm === 2 && since < 2 * FOG_BEAT) return;   // (the view zooms: it waits)
    if (!calm && now - this.fogStepAt < FOG_STEP) return;
    this.fogStepAt = now; this.fogK = calm ? FOG_STEPS : this.fogK + 1;
    const f = this.fogK / FOG_STEPS;
    for (let j = 0; j < this.fogMovN; j++) { const i = mov[j]; lvl[i] = Math.round(this.fogFrom[i] + (this.fogTo[i] - this.fogFrom[i]) * f); }
    if (this.fogK >= FOG_STEPS) this.fogMovN = 0;
    const b = this.fogBox;
    this.fogPaint(CW, CH, b[0], b[1], b[2], b[3]);
  };
  // the small picture of the fog (one pixel per cell, fogCv) for the far map and for tiles without their own
  // yet: the same soft edge as the tiles' (FS_OVER, G.PixMap.overlay), only round the cells x0 to x1, y0 to y1
  View.prototype.fogPaint = function (CW, CH, x0, y0, x1, y1) {
    const c = this.fogCv || (this.fogCv = document.createElement('canvas')), L = this.fogGrid;
    if (c.width !== CW || c.height !== CH) { c.width = CW; c.height = CH; }
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(CW - 1, x1 + 1); y1 = Math.min(CH - 1, y1 + 1);
    const cx = c.getContext('2d'), w = x1 - x0 + 1, img = cx.createImageData(w, y1 - y0 + 1), d = img.data, FC = G.PIX_STYLE.fogC, va = 255 * G.PIX_STYLE.fogA;
    for (let y = y0; y <= y1; y++) {
      const r = y * CW, u = y > 0 ? r - CW : r, l = y < CH - 1 ? r + CW : r;
      for (let x = x0; x <= x1; x++) {
        const a = x > 0 ? x - 1 : x, b = x < CW - 1 ? x + 1 : x, o = ((y - y0) * w + x - x0) * 4;
        const v = (L[u + a] + L[u + b] + L[l + a] + L[l + b] + 4 * (L[u + x] + L[l + x] + L[r + a] + L[r + b]) + 16 * L[r + x]) / 9180;
        d[o] = FC[0]; d[o + 1] = FC[1]; d[o + 2] = FC[2]; d[o + 3] = Math.round(va * G.PixMap.fogVeil(v));
      }
    }
    cx.putImageData(img, x0, y0);
    c.__v = (c.__v || 0) + 1;   // (the pixel page on the graphics card loads it again, src/06j_pixworld.js)
    this.fogScanN = (this.fogScanN || 0) + 1;
  };
  // 15.12.2026 (plan 2, step 3: «far out the fog is missing»): the pixel page draws its fog in the tiles
  // of the landscape; where none stands (far, the map of the normal game; a gap not made yet) the
  // same veil lies on the plain map: the canvas of the fog itself (one pixel per cell, fogCv), placed
  // by the browser over the map, smoothed, between the plain map and the landscape (#cvMap, #cvFog,
  // #cvPix, #cv), so a tile covers it and nothing is drawn twice. No work per frame but its place.
  // Without the plain map on the graphics card it is drawn on the plain map before the landscape.
  View.prototype.pixFog = function (ctx, z, ox, oy, pwAll) {
    const c = this.fogCv, on = !!(FOG && this.fogGrid && c && this.game && this.game.lang && this.game.opts.fog !== false);
    if (this.glc && this.glm) {
      if (on && c.parentNode !== this.glc.parentNode) {
        c.id = 'cvFog'; c.setAttribute('aria-hidden', 'true');
        c.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;image-rendering:auto;';
        this.glc.parentNode.insertBefore(c, this.glc.nextSibling);
      }
      if (c && c.parentNode) {
        const CS = G.POST.cell, tf = on ? 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scale(' + (CS * z).toFixed(4) + ')' : '';
        if (c.hidden === on) c.hidden = !on;
        if (on && c.style.transform !== tf) c.style.transform = tf;
      }
      return;
    }
    if (!on || pwAll) return;
    const g = this.game, CS = G.POST.cell, sm = ctx.imageSmoothingEnabled;
    if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);   // (device pixels, as the landscape's own recorder on the graphics card)
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(c, ox * this.dpr, oy * this.dpr, g.CW * CS * z * this.dpr, g.CH * CS * z * this.dpr);
    ctx.imageSmoothingEnabled = sm;
  };
  View.prototype.drawFog = function (ctx, g, z, ox, oy) {
    if (!FOG || !this.fogCv) return;
    const CS = G.POST.cell, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(NEWLOOK && this.fogSoft ? this.fogSoft : this.fogCv, ox, oy, g.CW * CS * z, g.CH * CS * z);
    ctx.imageSmoothingEnabled = sm;
  };
  const paths = {};
  function glyph(ctx, name, x, y, s) {
    const p = paths[name] || (paths[name] = new Path2D(ICON[name]));
    ctx.save();
    ctx.translate(x - s / 2, y - s / 2);
    ctx.scale(s / 24, s / 24);
    ctx.fill(p, 'evenodd');   // windows and doors are holes in the sign
    ctx.restore();
  }

  function pack(r, g, b) { return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0; }
  function terrainColor(map, i) {
    const m = map.mag[i];
    if (!map.land[i]) {
      if (map.shore[i]) return pack(104, 146, 180);
      const d = Math.min(m, 14) / 14;
      return pack(Math.round(88 - 19 * d), Math.round(130 - 19 * d), Math.round(166 - 17 * d));
    }
    let r, g, b;
    if (map.shore[i]) { r = 214; g = 205; b = 160; }
    else if (m < 10) { r = 172 + 1.6 * m; g = 212 - 2.2 * m; b = 128 + 0.5 * m; }
    else if (m < 20) { r = 196 + 2.2 * (m - 10); g = 184 + 1.6 * (m - 10); b = 140 + 2.2 * (m - 10); }
    else { const v = 222 + 3 * (m - 20); r = v - 6; g = v - 3; b = v; }
    // the colder, the whiter: first snow at about -2 C, solid ice below -15 C
    const s = within((-map.temp10(i) / 10 - 2) / 13, 0, 1) * 0.9;
    if (s > 0) { r += (236 - r) * s; g += (242 - g) * s; b += (248 - b) * s; return pack(r | 0, g | 0, b | 0); }
    return calm(r, g, b);
  }
  // Land colours are taken down a notch before they reach the map: a quarter of the way to grey,
  // and a quarter of the way to a middle brightness. The ground is the stage, not the play.
  function calm(r, g, b) {
    const l = r * 0.3 + g * 0.59 + b * 0.11;
    r += (l - r) * 0.25; g += (l - g) * 0.25; b += (l - b) * 0.25;
    r = 188 + (r - 188) * 0.76; g = 188 + (g - 188) * 0.76; b = 188 + (b - 188) * 0.76;
    return pack(r > 255 ? 255 : r | 0, g > 255 ? 255 : g | 0, b > 255 ? 255 : b | 0);
  }
  // ---------- the Earth: how real terrain is painted ----------
  // Calm, flat colours per kind of ground, so a glance tells what an attack will have to cross:
  // light green grassland, pale yellow-green farmland, dark green forest (blue-green taiga,
  // deep green rain forest), sand-coloured desert, grey-olive tundra, white ice, grey-green
  // swamp. The harder the ground (highland, mountains) the more the colour turns to bare rock,
  // with snow on the highest steep peaks. A soft relief, lit from the north-west, is laid over
  // it: plains stay flat, ranges stand out. The same numbers as tools/render_preview.py.
  const COVER_RGB = [[0, 0, 0], [178, 205, 134], [208, 214, 146], [112, 154, 98], [230, 213, 164], [180, 181, 158], [241, 246, 249], [132, 168, 150]];
  // F (round 12, the pixel page): only every F-th tile each way, the middle one of each F × F, into
  // a picture F times smaller (without F: every tile, as always)
  function worldColors(map, F) {
    const W = map.W, H = map.H, N = map.N, hw = map.hw, hh = map.hh, hgt = map.hgt;
    const cover = map.cover, feat = map.feat, mag = map.mag, land = map.land, snowBit = map.snow, ct = map.ctile || null;
    // relief at half resolution: height in metres, slope towards the light, squeezed by tanh
    const lum2 = new Float32Array(hw * hh), e = new Float32Array(hw * hh);
    for (let i = 0; i < e.length; i++) { const v = hgt[i] / 255; e[i] = v * v * 8850; }
    const tanh = function (x) { const a = Math.exp(2 * x); return (a - 1) / (a + 1); };
    for (let y = 0, i = 0; y < hh; y++) for (let x = 0; x < hw; x++, i++) {
      const gx = e[x < hw - 1 ? i + 1 : i] - e[x > 0 ? i - 1 : i], gy = e[y < hh - 1 ? i + hw : i] - e[y > 0 ? i - hw : i];
      const sh = tanh((gx + gy) / 900);
      lum2[i] = 1 + (sh > 0 ? 0.08 : 0.12) * sh;
    }
    // water: light near the coast, deep blue far out (mag of a water tile is its distance to land)
    const sea = new Uint32Array(31);
    for (let m = 0; m <= 30; m++) {
      const k = Math.pow(Math.min(1, m / 26), 0.8);
      sea[m] = pack(Math.round(98 + (69 - 98) * k), Math.round(140 + (111 - 140) * k), Math.round(174 + (149 - 174) * k));   // one calm blue, a little lighter in the shallows
    }
    const LF = F > 1 ? F : 1, OW = Math.ceil(W / LF), OH = Math.ceil(H / LF), out = new Uint32Array(LF > 1 ? OW * OH : N);
    // 14.12.2026 (Blackout: «ganz weit nicht die Standard-Map, sondern wie die erste Stufe der Pixel-Map,
    // und so immer weiter rein wie Google Earth»): on the pixel page the map far out (src/06j_pixworld.js
    // plainLv) in the colours of the landscape's simple look (its middle and far stage, detail 0,
    // G.PIXMAP): the ground per cover, the calm forest, snow, the colour by height, the water in its steps
    // from the coast, the rivers; flat, no relief, as those stages. So zooming in from it only sharpens.
    const PX = G.VARIANT === 'pixel' && G.PIXMAP ? G.PIXMAP : null;
    if (PX) {
      const hx = function (h) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
      const pk = function (c) { return pack(c[0], c[1], c[2]); };
      const grd = PX.ground.map(function (h) { return h ? hx(h) : null; }), hyp = PX.hyp.map(function (h) { return hx(h.c); });
      const wat = PX.water.map(hx), deep = PX.deep, fF = hx(PX.forestFar), snow = pk(hx(PX.snow[1])), riv = pk(hx(PX.river)), shal = pk(hx(PX.shallowC[0]));
      const seaP = new Uint32Array(31);
      for (let m = 0; m <= 30; m++) { const d = m * 2; let k = 0; while (k < deep.length && d > deep[k]) k++; seaP[m] = m <= 1 ? shal : pk(wat[Math.min(wat.length - 1, k)]); }   // (2 art pixels per field, as the far stage)
      for (let oy = 0, o = 0; oy < OH; oy++) {
        const y = LF > 1 ? Math.min(H - 1, oy * LF + (LF >> 1)) : oy, y2 = Math.min(hh - 1, y >> 1);
        for (let ox = 0; ox < OW; ox++, o++) {
          const x = LF > 1 ? Math.min(W - 1, ox * LF + (LF >> 1)) : ox, i = y * W + x;
          if (!land[i]) { out[o] = seaP[Math.min(30, mag[i])]; continue; }
          const f = feat[i];
          if (f & 2) { out[o] = riv; continue; }                 // a great river (the far stage draws only those)
          if (snowBit[i] || cover[i] === 6) { out[o] = snow; continue; }
          const cv = cover[i], g0 = grd[cv] || grd[1], c = cv === 3 ? [fF[0], fF[1], fF[2]] : [g0[0], g0[1], g0[2]];
          const h = e[y2 * hw + Math.min(hw - 1, x >> 1)];
          for (let k = 0; k < 3; k++) {
            const hp = PX.hyp[k];
            let t = (h - hp.from) / hp.over;
            if (t <= 0) continue;
            t = (t > 1 ? 1 : t) * hp.k;
            c[0] += (hyp[k][0] - c[0]) * t; c[1] += (hyp[k][1] - c[1]) * t; c[2] += (hyp[k][2] - c[2]) * t;
          }
          out[o] = pack(c[0] | 0, c[1] | 0, c[2] | 0);
        }
      }
      return out;
    }
    for (let oy = 0, o = 0; oy < OH; oy++) {
      const y = LF > 1 ? Math.min(H - 1, oy * LF + (LF >> 1)) : oy;
      const fy = Math.min(hh - 1, Math.max(0, (y + 0.5) / 2 - 0.5)), y0 = fy | 0, y1 = Math.min(hh - 1, y0 + 1), ty = fy - y0;
      for (let ox = 0; ox < OW; ox++, o++) {
        const x = LF > 1 ? Math.min(W - 1, ox * LF + (LF >> 1)) : ox, i = y * W + x;
        if (!land[i]) { out[o] = sea[mag[i]]; continue; }
        const f = feat[i];
        if (f & 2) { out[o] = pack(92, 134, 172); continue; }            // a great river
        const cv = cover[i];
        let r, g, b;
        if (cv === 3 && (f & 4)) { r = 92; g = 132; b = 106; }             // taiga
        else if (cv === 3 && (f & 8)) { r = 78; g = 142; b = 90; }         // rain forest
        else { const c = COVER_RGB[cv]; r = c[0]; g = c[1]; b = c[2]; }
        if (cv !== 6) {
          const t = Math.min(1, Math.max(0, (mag[i] - 9) / 19)) * 0.6;
          r += (158 - r) * t; g += (148 - g) * t; b += (134 - b) * t;
        }
        if (snowBit[i]) { r = r * 0.12 + 244 * 0.88; g = g * 0.12 + 246 * 0.88; b = b * 0.12 + 248 * 0.88; }
        const fx = Math.min(hw - 1, Math.max(0, (x + 0.5) / 2 - 0.5)), x0 = fx | 0, x1 = Math.min(hw - 1, x0 + 1), tx = fx - x0;
        const l = (lum2[y0 * hw + x0] * (1 - tx) + lum2[y0 * hw + x1] * tx) * (1 - ty) + (lum2[y1 * hw + x0] * (1 - tx) + lum2[y1 * hw + x1] * tx) * ty;
        r *= l; g *= l; b *= l;
        { const cc = calm(r, g, b); r = cc & 255; g = (cc >>> 8) & 255; b = (cc >>> 16) & 255; }
        if (f & 1) { r = r * 0.25 + 104 * 0.75; g = g * 0.25 + 146 * 0.75; b = b * 0.25 + 182 * 0.75; }   // a river
        if (ct) {                                                    // version «Rohstoffe»: a country border, darker ground
          const c = ct[i];
          if ((x < W - 1 && ct[i + 1] && ct[i + 1] !== c) || (y < H - 1 && ct[i + W] && ct[i + W] !== c)) { r *= 0.62; g *= 0.62; b *= 0.62; }
        }
        out[o] = pack(r > 255 ? 255 : r | 0, g > 255 ? 255 : g | 0, b > 255 ? 255 : b | 0);
      }
    }
    return out;
  }

  // Flags: only in the pixel version with «Rework», drawn by src/06v_flaggen.js. Emoji flags look different on every device and cheapen the map.
  function flagOf(iso) { return G.Flaggen && G.Rework && G.Rework.on ? G.Flaggen.html(iso) : ''; }
  G.flagOf = flagOf;

  const SEA_RGB = [0x45, 0x6f, 0x95];
  // canvas: the <canvas> of the game. With WebGL 2 (src/06b_gl.js) the map is drawn on a second
  // canvas just under it, and this one, see-through, carries everything drawn over the map.
  function View(canvas) {
    this.cv = canvas;
    // (round 12: not on the pixel page, its landscape covers the map; the plain map under it is a small
    // picture there, View.lf, drawn by the landscape's own WebGL or in 2D)
    // (13.12.2026, «far the map as in the normal game»: on the pixel page too; far and while the landscape
    // of a new view comes, the map of the normal game stands there, sharp, src/06j_pixworld.js plainLv)
    this.glOn = !!(G.MapGL && G.MapGL.wanted());
    // ship hulls on the graphics card (View.hullsGL): for now only with ?schiffe=gl, until it is
    // measured on a device with a real graphics card (doku/leistung.md, 27.11.2026)
    this.sglOff = (function () { try { return new URLSearchParams(location.search).get('schiffe') !== 'gl'; } catch (e) { return true; } })();
    if (this.glOn) {
      const c = this.glc = document.createElement('canvas');
      c.id = 'cvMap'; c.setAttribute('aria-hidden', 'true');
      canvas.parentNode.insertBefore(c, canvas);
    }
    this.glm = null;
    // the pixel page (round 11, block 1): its landscape on a WebGL canvas of its own, under this one
    this.pixGL = !!(G.PixWorld && G.PixWorld.glInit && G.PixWorld.glInit(canvas));
    if (G.Ernst) G.Ernst.sheet(canvas);
    this.ctx = canvas.getContext('2d', { alpha: this.glOn || this.pixGL });
    this.cam = { x: 0, y: 0, z: 1 };
    this.fly = null; this.map = null; this.game = null;
    this.fxList = []; this.payList = []; this.mark = -1; this.aim = null;
    this.net = { on: false, edit: new Map(), at: -1e9, tint: null, mask: null, x0: 0, y0: 0, w: 0, h: 0, heavy: [], brush: null, lines: null };
    this.occ = new Uint8Array(2600); this.sq = new Uint16Array(2600);
    this.dpr = 1; this.cw = 1; this.ch = 1;
    this.resize();
  }

  // Sharpness (pixels per CSS pixel). A computer draws at up to 2, a phone or tablet (touch only)
  // at up to 1.5. Both go down in steps to 1 while a picture takes over 30 ms, back up when they
  // take under 18 ms again (26.11.2026: on a phone the browser spends most of a picture putting
  // the pixels together, sharpness 1 instead of 2 gave nearly twice the pictures; since 30.11.2026
  // also on a computer, where a sharp screen at 2 cost the same). Only the picture changes, never
  // the game. ?schaerfe=1 fixes it, for tests.
  const TOUCH = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
  const SHARP = (function () { try { const v = +new URLSearchParams(location.search).get('schaerfe'); return v > 0 ? v : 0; } catch (e) { return 0; } })();
  View.prototype.sharpCap = function () { return SHARP || Math.min(TOUCH ? 1.5 : 2, window.devicePixelRatio || 1); };
  // called once a picture: the average gap between pictures decides the sharpness
  View.prototype.sharpTick = function (now) {
    const s = this.sharp || (this.sharp = { last: now, avg: 16, since: now, k: 1 });
    const dt = now - s.last; s.last = now;
    if (SHARP || dt <= 0 || dt > 500 || document.hidden) { s.since = now; return; }
    s.avg += (dt - s.avg) * 0.05;
    const cap = this.sharpCap(), lo = Math.min(1, cap);
    if (s.avg > 30 && this.dpr > lo && now - s.since > 2000) { s.k = Math.max(lo / cap, s.k - 0.25 / cap); s.since = now; this.resize(); }
    else if (s.avg < 18 && this.dpr < cap && now - s.since > 8000) { s.k = Math.min(1, s.k + 0.25 / cap); s.since = now; this.resize(); }
    else if (!(s.avg > 30 && this.dpr > lo) && !(s.avg < 18 && this.dpr < cap)) s.since = now;
  };
  View.prototype.resize = function () {
    const r = this.cv.getBoundingClientRect();
    this.dpr = Math.max(1, Math.round(this.sharpCap() * (this.sharp ? this.sharp.k : 1) * 4) / 4) || 1;
    if (this.dpr > this.sharpCap()) this.dpr = this.sharpCap();
    this.cw = Math.max(1, r.width); this.ch = Math.max(1, r.height);
    this.cv.width = Math.round(this.cw * this.dpr);
    this.cv.height = Math.round(this.ch * this.dpr);
    if (this.glc) { this.glc.width = this.cv.width; this.glc.height = this.cv.height; }
    this.clampCam();
  };

  // The ground colour of every tile. With WebGL it lives on the graphics card only, and the copy
  // here is let go once it is up there (65 MB on the Earth, 27.11.2026); the 2D picture and
  // View.color make it again when they need it.
  // Round 12 (memory), the pixel page: its landscape covers the plain map nearly always (the overview
  // of the whole map is always kept), so the plain map there is only a stand-in, a picture LF times
  // smaller each way (View.lf; on the Earth 4: 1400 × 726 instead of 5600 × 2902, 4 instead of 62 MB
  // each for the ground colours, the picture and its canvas). Each of its pixels shows the middle
  // tile of its LF × LF (View.repOf), with the realms (the small map of the countries, round 12 block 2).
  // 17.12.2026 (Blackout: «weit weg ist die Map komplett verpixelt, auch die Gegner»): the setting
  // «Kartenschärfe» (menu, settings; cfg.schaerfe, ?schaerfe=) sets how small that picture may be:
  // the most pixels it may have (0: every tile). «normal» 6 million: the Earth at 2 (2800 × 1451, about
  // 48 instead of 12 MB), «Erde (leicht)» at 1, every tile; «spar» as round 12 (the Earth at 4); «fein»
  // every tile (the Earth about 190 MB). Never larger than the graphics card's largest texture when the
  // landscape's own WebGL shows it. Display only.
  G.SHARP = { spar: 1.5e6, normal: 6e6, fein: 0 };
  G.mapSharp = 'normal';
  G.lowF = function (W, H, texMax) {
    const n = G.SHARP[G.mapSharp] === undefined ? G.SHARP.normal : G.SHARP[G.mapSharp];
    let f = n ? Math.max(1, Math.ceil(Math.sqrt(W * H / n))) : 1;
    if (texMax > 0) while (Math.ceil(W / f) > texMax || Math.ceil(H / f) > texMax) f++;
    return f;
  };
  View.prototype.lowOf = function (t) { const W = this.map.W, F = this.lf, x = t % W, y = (t - x) / W; return ((y / F) | 0) * this.picW + ((x / F) | 0); };
  View.prototype.repOf = function (i) { const F = this.lf, x = i % this.picW, y = (i - x) / this.picW; return Math.min(this.map.H - 1, y * F + (F >> 1)) * this.map.W + Math.min(this.map.W - 1, x * F + (F >> 1)); };
  // 17.12.2026 (Blackout: «es rechnet 4 × 4, aber es soll einfach ein Bild drüber machen»): with the
  // switch «Stücke 4×4» (game.zell) the realms grow in pieces of G.CELL × G.CELL tiles, and the map
  // showed their steps. The map on the graphics card has drawn them soft since 14.12.2026 (SOFT_FN in
  // src/06b_gl.js: the nine nearest pieces vote); this picture, the pixel page without it (phones), now
  // does the same: View.shown holds the owner each tile shows (as soft() there, without the wave of a
  // piece just taken and without the wiggle), View.color and View.pickOf read it. Display only.
  const SV_ID = new Int32Array(10), SV_W = new Float64Array(10);
  View.prototype.softOn = function () { const g = this.game; return !!(g && g.zell && G.VARIANT === 'pixel' && !this.glm && g.map.land); };
  View.prototype.softAt = function (x, y) {
    const g = this.game, own = g.owner, land = g.map.land, W = g.W, H = g.H, C = G.CELL, t = y * W + x;
    if (!land[t]) return 0;
    const c = own[t];
    const fx = (x + 0.5) / C - 0.5, fy = (y + 0.5) / C - 0.5, cx = Math.floor(fx + 0.5), cy = Math.floor(fy + 0.5), ax = fx - cx + 0.5, ay = fy - cy + 0.5;
    let nu = 0, tw = 0;
    for (let ky = 0; ky < 3; ky++) {
      const wy = ky === 0 ? 0.5 * (1 - ay) * (1 - ay) : ky === 1 ? 0.5 + ay * (1 - ay) : 0.5 * ay * ay;
      const by = (cy + ky - 1) * C, py = y < by ? by : y > by + C - 1 ? by + C - 1 : y;
      if (py < 0 || py >= H) continue;
      for (let kx = 0; kx < 3; kx++) {
        const bx = (cx + kx - 1) * C, px = x < bx ? bx : x > bx + C - 1 ? bx + C - 1 : x;
        if (px < 0 || px >= W) continue;
        const q = py * W + px;
        if (!land[q]) continue;
        const w = (kx === 0 ? 0.5 * (1 - ax) * (1 - ax) : kx === 1 ? 0.5 + ax * (1 - ax) : 0.5 * ax * ax) * wy, id = own[q];
        tw += w;
        let j = 0;
        while (j < nu && SV_ID[j] !== id) j++;
        if (j === nu) { SV_ID[nu] = id; SV_W[nu] = 0; nu++; }
        SV_W[j] += w;
      }
    }
    if (tw < 0.75) { let j = 0; while (j < nu && SV_ID[j] !== c) j++; if (j === nu) { SV_ID[nu] = c; SV_W[nu] = 0; nu++; } SV_W[j] += 0.75 - tw; }
    let best = c, bw = -1;
    for (let j = 0; j < nu; j++) if (SV_W[j] > bw || (SV_W[j] === bw && SV_ID[j] === c)) { bw = SV_W[j]; best = SV_ID[j]; }
    return best;
  };
  // the shown owner of the tiles of piece (nx, ny) anew. Inside a realm (the middle tiles of the piece
  // and of the eight round it all of one owner, all land) every tile shows its own owner, without the
  // vote. chg: a list the tiles whose shown owner changed go into (or null); returns its new length
  View.prototype.softPiece = function (nx, ny, chg, cn) {
    const g = this.game, own = g.owner, land = g.map.land, W = g.W, H = g.H, C = G.CELL, h = C >> 1, sh = this.shown;
    const x0 = nx * C, y0 = ny * C, x1 = Math.min(W, x0 + C), y1 = Math.min(H, y0 + C);
    let one = x0 >= C && y0 >= C && x0 + 2 * C <= W && y0 + 2 * C <= H;
    const o = one ? own[(y0 + h) * W + x0 + h] : 0;
    for (let dy = -1; dy <= 1 && one; dy++) for (let dx = -1; dx <= 1 && one; dx++) { const q = (y0 + dy * C + h) * W + x0 + dx * C + h; one = land[q] === 1 && own[q] === o; }
    const WT = softTab(C);
    for (let y = y0; y < y1; y++) {
      const jy = (y - y0) * 3, wy0 = WT ? WT[jy] : 0, wy1 = WT ? WT[jy + 1] : 0, wy2 = WT ? WT[jy + 2] : 0;
      for (let x = x0; x < x1; x++) {
        const t = y * W + x;
        let v;
        if (!land[t]) v = 0;
        else if (one) v = own[t];
        else if (!WT) v = this.softAt(x, y);
        else {
          // (as View.softAt, unrolled: with pieces of 4 every tile of a piece votes with the 3 × 3 round
          // it, from each the tile nearest to this one, the weights of its place in the piece, softTab)
          const c = own[t], jx = (x - x0) * 3;
          let nu = 0, tw = 0;
          for (let ky = 0; ky < 3; ky++) {
            const py = ky === 0 ? y0 - 1 : ky === 2 ? y0 + C : y;
            if (py < 0 || py >= H) continue;
            const wy = ky === 0 ? wy0 : ky === 1 ? wy1 : wy2, row = py * W;
            for (let kx = 0; kx < 3; kx++) {
              const px = kx === 0 ? x0 - 1 : kx === 2 ? x0 + C : x;
              if (px < 0 || px >= W) continue;
              const q = row + px;
              if (!land[q]) continue;
              const w = WT[jx + kx] * wy, id = own[q];
              tw += w;
              let j = 0;
              while (j < nu && SV_ID[j] !== id) j++;
              if (j === nu) { SV_ID[nu] = id; SV_W[nu] = 0; nu++; }
              SV_W[j] += w;
            }
          }
          if (tw < 0.75) { let j = 0; while (j < nu && SV_ID[j] !== c) j++; if (j === nu) { SV_ID[nu] = c; SV_W[nu] = 0; nu++; } SV_W[j] += 0.75 - tw; }
          v = c;
          if (nu > 1 || SV_ID[0] !== c) { let bw = -1; for (let j = 0; j < nu; j++) if (SV_W[j] > bw || (SV_W[j] === bw && SV_ID[j] === c)) { bw = SV_W[j]; v = SV_ID[j]; } }
        }
        if (sh[t] !== v) { sh[t] = v; if (chg) { if (cn === chg.length) { const c2 = new Int32Array(cn * 2); c2.set(chg); chg = this.schg = c2; } chg[cn++] = t; } }
      }
    }
    return cn;
  };
  // the weights of View.softAt per place j in a piece (j * 3 + k, k the piece left, own, right), when
  // every tile of a piece votes with the 3 × 3 round its own (so with C = 4); else null (softAt itself)
  let SOFT_TAB = null, SOFT_TC = -1;
  function softTab(C) {
    if (SOFT_TC === C) return SOFT_TAB;
    SOFT_TC = C; SOFT_TAB = new Float64Array(C * 3);
    for (let j = 0; j < C; j++) {
      const f = (j + 0.5) / C - 0.5, ci = Math.floor(f + 0.5), a = f - ci + 0.5;
      if (ci !== 0) { SOFT_TAB = null; break; }
      SOFT_TAB[j * 3] = 0.5 * (1 - a) * (1 - a); SOFT_TAB[j * 3 + 1] = 0.5 + a * (1 - a); SOFT_TAB[j * 3 + 2] = 0.5 * a * a;
    }
    return SOFT_TAB;
  }
  // every tile's shown owner (at the start, a new picture); null when the switch is off
  View.prototype.softAll = function () {
    this.spn = 0; this.srun = 0; if (this.sp) this.sp.fill(0);   // (all anew: nothing waits for View.softRun)
    if (!this.softOn()) { this.shown = null; return; }
    const g = this.game, W = g.W, H = g.H, own = g.owner, sh = this.shown && this.shown.length === g.N ? this.shown : (this.shown = new Uint16Array(g.N));
    sh.fill(0);
    // (only near the land of a realm: a tile with no owned tile within two pieces shows no one)
    const C = G.CELL, CW = Math.ceil(W / C), CH = Math.ceil(H / C), cell = new Uint8Array(CW * CH);
    for (let t = 0; t < g.N; t++) if (own[t]) { const x = t % W; cell[((((t - x) / W) / C) | 0) * CW + ((x / C) | 0)] = 1; }
    for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) { const nx = cx + dx, ny = cy + dy; near = nx >= 0 && ny >= 0 && nx < CW && ny < CH && cell[ny * CW + nx] === 1; }
      if (!near) continue;
      this.softPiece(cx, cy, null, 0);
    }
  };
  // 17.12.2026: the tile a pixel of the small picture shows (with a game). Until now always the middle
  // one: a border (one tile wide) was hit once in LF times, small realms fell apart into specks. Now
  // a border tile of the LF × LF first, then the middle when it is owned, then any owned tile; else
  // the middle (the ground). So the borders and every realm stay, at most LF - 1 tiles wider.
  View.prototype.pickOf = function (i) {
    const g = this.game, c = this.repOf(i);
    if (!g) return c;
    const own = this.shown || g.owner, W = g.W, H = g.H, F = this.lf, x0 = (i % this.picW) * F, y0 = ((i - (i % this.picW)) / this.picW) * F;
    const x1 = Math.min(W, x0 + F), y1 = Math.min(H, y0 + F);
    let any = -1;
    for (let y = y0; y < y1; y++) {
      for (let x = x0, t = y * W + x0; x < x1; x++, t++) {
        const o = own[t];
        if (!o) continue;
        if ((x > 0 && own[t - 1] !== o) || (x < W - 1 && own[t + 1] !== o) || (y > 0 && own[t - W] !== o) || (y < H - 1 && own[t + W] !== o)) return t;
        if (any < 0) any = t;
      }
    }
    return own[c] || any < 0 ? c : any;
  };
  // the setting «Kartenschärfe» changed: the small picture made again at its new size (only on the
  // pixel page without the map on the graphics card; with it every tile is drawn anyway)
  View.prototype.resharp = function () {
    if (!this.map || this.glm || this.glOn || G.VARIANT !== 'pixel') return false;
    const lf = this.lowSize(this.map);
    if (lf === this.lf) return false;
    this.lf = lf; this.picW = Math.ceil(this.map.W / lf); this.picH = Math.ceil(this.map.H / lf);
    this.base = null; this.blk = null; this.pend = null; this.pendN = 0;
    if (this.mc && G.PixWorld && G.PixWorld.glForget) G.PixWorld.glForget(this.mc);
    this.ground(); this.picture();
    if (G.PixWorld && G.PixWorld.ctyReset) G.PixWorld.ctyReset();
    return true;
  };
  View.prototype.lowSize = function (map) {
    return G.lowF(map.W, map.H, this.pixGL && G.PixWorld && G.PixWorld.glMaxTex ? G.PixWorld.glMaxTex() : 0);
  };
  View.prototype.ground = function () {
    const map = this.map;
    if (this.base) return this.base;
    this.basePal = null;
    if (map.cover) this.base = worldColors(map, this.lf);
    else if (this.lf > 1) {
      this.base = new Uint32Array(this.picW * this.picH);
      for (let i = 0; i < this.base.length; i++) this.base[i] = terrainColor(map, this.repOf(i));
    } else {
      this.base = new Uint32Array(map.N);
      for (let i = 0; i < map.N; i++) this.base[i] = terrainColor(map, i);
    }
    if (!this.glOn) this.packBase();
    return this.base;
  };
  // 18.12.2026: the ground of the 2D picture as a number per tile (or pixel) into a table of its
  // colours, View.basePal: a few thousand colours, 2 bytes a tile instead of 4 (the Earth on a phone,
  // every tile since 17.12.2026: 7.7 MB instead of 15.5). Not for the map on the graphics card, which
  // takes the colours themselves (src/06b_gl.js); with more than 65 535 colours the colours stay
  View.prototype.packBase = function () {
    // (a small table with open addressing, colour → number: a Map took 360 ms on a phone, CPU 4×)
    const b = this.base, n = b.length, ix = new Uint16Array(n), pal = [], HK = new Int32Array(1 << 17), HV = new Int32Array(1 << 17), HM = (1 << 17) - 1;
    let last = -1, li = 0;
    for (let i = 0; i < n; i++) {
      const c = b[i];
      if (c !== last) {
        let h = Math.imul(c, -1640531535) >>> 15;
        while (HV[h] !== 0 && HK[h] !== (c | 0)) h = (h + 1) & HM;   // (HV: number + 1, 0 an empty place)
        if (HV[h] === 0) { if (pal.length === 65535) return; HK[h] = c | 0; HV[h] = pal.length + 1; pal.push(c); }
        last = c; li = HV[h] - 1;
      }
      ix[i] = li;
    }
    this.base = ix; this.basePal = Uint32Array.from(pal);
  };
  View.prototype.setMap = function (map) {
    this.map = map; this.game = null; this.shown = null; this.fxList.length = 0; this.payList.length = 0; SAM_TRAIL.clear(); this.mark = -1; this.aim = null;
    this.lf = G.VARIANT === 'pixel' && !this.glOn ? this.lowSize(map) : 1;   // (round 12: View.lowOf; only without the map on the graphics card; 17.12.2026: G.lowF)
    this.picW = Math.ceil(map.W / this.lf); this.picH = Math.ceil(map.H / this.lf);
    this.base = null; this.ground();
    if (this.glm) { this.glm.free(); this.glm = null; }
    this.mc = this.mctx = this.img = this.px = null;
    if (this.glOn) {
      try {
        this.glm = new G.MapGL(this.glc, map, this.base, G.debugChunk);
        const self = this;
        this.glm.onLost = function () { self.glLost(); };
        this.base = null;
      } catch (e) {
        if (typeof console !== 'undefined') console.warn('Karte ohne WebGL:', e.message);
        this.glm = null; this.glOn = false;
      }
    }
    if (!this.glm) this.picture();
  };
  // The map as a 2D picture (without WebGL, or after the graphics card was lost).
  View.prototype.picture = function () {
    const mc = this.mc = document.createElement('canvas');
    mc.width = this.picW; mc.height = this.picH;
    this.mctx = mc.getContext('2d');
    this.img = this.mctx.createImageData(this.picW, this.picH);
    this.px = new Uint32Array(this.img.data.buffer);
    // (the pixel page's WebGL loads only the changed blocks, a few each frame: src/06j_pixworld.js bindTex)
    mc.__px = this.img.data; mc.__blk = BLK; mc.__bw = (this.picW + BLK - 1) >> BSH; mc.__bd = new Uint8Array(mc.__bw * ((this.picH + BLK - 1) >> BSH)); mc.__bn = 0; mc.__bc = 0; mc.__all = 0;
    this.paintAll();
    // (18.12.2026: on the pixel page with WebGL its texture is loaded from __px, src/06j_pixworld.js
    // bindTex; the canvas itself stays empty, without memory behind it (the Earth on a phone: 16 MB),
    // until a frame without WebGL draws it: __stale)
    if (this.pixGL) mc.__stale = 1; else this.mctx.putImageData(this.img, 0, 0);
  };
  // the ground, and the realms over it
  View.prototype.paintAll = function () {
    const bs = this.ground(), pal = this.basePal;
    if (pal) { const px = this.px; for (let i = 0; i < px.length; i++) px[i] = pal[bs[i]]; } else this.px.set(bs);
    const g = this.game;
    if (!g) return;
    this.softAll();
    const own = this.shown || g.owner;
    if (this.lf > 1) { for (let i = 0; i < this.px.length; i++) { const t = this.pickOf(i); if (own[t] || g.fallout[t]) this.px[i] = this.color(t); } return; }
    for (let t = 0; t < g.N; t++) if (own[t] || g.fallout[t]) this.paint(t);
  };
  View.prototype.glLost = function () {
    this.glm = null; this.glOn = false;
    if (this.glc) this.glc.hidden = true;
    this.shade = null; this.shadeAt = 0; this.shadeI = undefined;
    if (this.map) this.picture();
  };
  View.prototype.setGame = function (game) {
    this.game = game; this.shade = null; this.shadeAt = 0; this.shipSel = -1; this.shipPick = new Set(); this.shipBox = null; this.shipAim = null; this.shipOrders = [];
    for (let i = 1; i < game.players.length; i++) {
      const p = game.players[i];
      // the border: the land's colour a shade darker; the player's own border is near white, so
      // the own realm is found at a glance (its defended stretches alternate with a dark shade)
      this.borderColors(p);
      // On a map in the owner's colour a sign must not be of the same colour again: the body of
      // every building and every ship is a deep shade of it, the rim a light one. That holds the
      // shape against the land under it, whoever owns that land.
      {
        const mx = Math.max(p.r, p.g, p.b), mn = Math.min(p.r, p.g, p.b), grey = mx - mn < 26;
        const d = grey ? [70, 76, 84] : G.hsl(G.hueOf([p.r, p.g, p.b]), 0.5, 0.31);
        p.cssD = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
      }
      p.cssL = 'rgb(' + Math.round(p.r * 0.3 + 172) + ',' + Math.round(p.g * 0.3 + 172) + ',' + Math.round(p.b * 0.3 + 172) + ')';
      p.css = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')';
      p.cssB = 'rgb(' + Math.round(p.r * 0.58) + ',' + Math.round(p.g * 0.58) + ',' + Math.round(p.b * 0.58) + ')';
      { const l = p.r * 0.299 + p.g * 0.587 + p.b * 0.114; p.rs = Math.round(l + (p.r - l) * 0.85); p.gs = Math.round(l + (p.g - l) * 0.85); p.bs = Math.round(l + (p.b - l) * 0.85); }
      // buildings and rails as OpenFront colours them: fill at 65 % brightness, rim and other people's rails darker
      p.cssI = 'rgb(' + Math.round(p.r * 0.65) + ',' + Math.round(p.g * 0.65) + ',' + Math.round(p.b * 0.65) + ')';
      p.cssR = 'rgb(' + Math.round(p.r * 0.1) + ',' + Math.round(p.g * 0.1) + ',' + Math.round(p.b * 0.1) + ')';
    }
    if (this.glm) this.glm.setGame(game);
    else {
      this.paintAll();
      if (this.mc.__stale) { /* (loaded from __px, View.picture) */ } else this.mctx.putImageData(this.img, 0, 0);
      this.mc.__v = (this.mc.__v || 0) + 1; this.mc.__all = 1;
    }
    game.dirtyN = 0; game.dirtyFlag.fill(0);
  };

  // Colour of one tile: terrain, tinted by its owner, with a darker rim at the border. The map
  // drawn by the graphics card (src/06b_gl.js) works out the same colours in its shader, from
  // the same numbers; test/gl.js compares the two.
  View.prototype.paint = function (t) { if (this.lf > 1) { const i = this.lowOf(t); this.px[i] = this.color(this.pickOf(i)); } else this.px[t] = this.color(t); };
  View.prototype.color = function (t) {
    const g = this.game, own = this.shown || g.owner, o = own[t], bs = this.base || this.ground(), bi = bs[this.lf > 1 ? this.lowOf(t) : t], b = this.basePal ? this.basePal[bi] : bi;
    if (!o) {
      if (!g.fallout[t]) return b;
      return pack(((b & 255) * 120 + 104 * 136) >> 8, (((b >>> 8) & 255) * 120 + 214 * 136) >> 8, (((b >>> 16) & 255) * 120 + 78 * 136) >> 8);
    }
    const p = g.players[o], W = g.W, x = t % W, y = (t - x) / W;
    const edge = (x > 0 && own[t - 1] !== o) || (x < W - 1 && own[t + 1] !== o) ||
      (y > 0 && own[t - W] !== o) || (y < g.H - 1 && own[t + W] !== o);
    if (edge) {
      let c = p.c32b;
      if (p.dposts.length && ((x + y) & 1)) {
        const r2 = g.R.defense * g.R.defense;
        for (let i = 0; i < p.dposts.length; i++) {
          const dx = p.dposts[i].x - x, dy = p.dposts[i].y - y;
          if (dx * dx + dy * dy <= r2) { c = p.c32l; break; }
        }
      }
      return c;
    } else if (g.map.feat) {
      const br = b & 255, bg = (b >>> 8) & 255, bb = (b >>> 16) & 255;
      if (g.map.feat[t] & 1) {
        // a river stays a river under any flag: it is a line of defence, and you have to see it
        return this.dense(o, t, pack((br * 120 + p.rs * 136) >> 8, (bg * 120 + p.gs * 136) >> 8, (bb * 120 + p.bs * 136) >> 8));
      }
      // 30.11.2026: on the Earth too as OpenFront (below). Until then the owner's colour nearly
      // solid (88 %, only a hint of the ground), too striking now that every map is the Earth.
      return this.dense(o, t, pack((br * 105 + p.rs * 151) >> 8, (bg * 105 + p.gs * 151) >> 8, (bb * 105 + p.bs * 151) >> 8));
    } else {
      // as OpenFront: the owner's colour at 85 % saturation laid over the ground at 59 % (until
      // 23.11.2026 67 %, full colour, and highland and mountains lightened on top)
      return this.dense(o, t, pack(((b & 255) * 105 + p.rs * 151) >> 8, (((b >>> 8) & 255) * 105 + p.gs * 151) >> 8, (((b >>> 16) & 255) * 105 + p.bs * 151) >> 8));
    }
  };
  // Density shows on the map (23.11.2026): land is darker where its owner keeps more troops than
  // on average (the net, src/03b_posture.js), so everybody can see from outside where a front is
  // strong; a thin one stays light. `shade` holds a step per cell and owner (0 = less than 1.4 times
  // the average; 2, 4, 6 = the three calm steps up to three times as dense), worked out by shadeScan; between the middles of the cells it is
  // blended, so the map shows soft bands instead of the 16 x 16 grid.
  View.prototype.dense = function (o, t, c) {
    const m = this.shade && this.shade.get(o);
    if (!m || !m.size) return c;
    const g = this.game, W = g.W, CS = G.POST.cell, CW = g.CW, x = t % W, y = (t - x) / W;
    const fx = (x + 0.5) / CS - 0.5, fy = (y + 0.5) / CS - 0.5, cx = Math.floor(fx), cy = Math.floor(fy), ax = fx - cx, ay = fy - cy;
    // the four cell middles around the tile (no closure: this runs for every painted tile)
    const okX0 = cx >= 0 && cx < CW, okX1 = cx + 1 < CW, okY0 = cy >= 0, row0 = cy * CW, row1 = row0 + CW;
    const s00 = okX0 && okY0 ? m.get(row0 + cx) || 0 : 0, s10 = okX1 && okY0 ? m.get(row0 + cx + 1) || 0 : 0;
    const s01 = okX0 ? m.get(row1 + cx) || 0 : 0, s11 = okX1 ? m.get(row1 + cx + 1) || 0 : 0;
    const st = (s00 * (1 - ax) + s10 * ax) * (1 - ay) + (s01 * (1 - ax) + s11 * ax) * ay;
    if (st < 0.25) return c;
    const f = 256 - Math.round(st * 19);
    return pack(((c & 255) * f) >> 8, (((c >>> 8) & 255) * f) >> 8, (((c >>> 16) & 255) * f) >> 8);
  };
  // The step of every cell of every realm with a posture, worked out again once a second; where a
  // step changed, the owner's tiles of that cell and the cells around it (the blend reaches into
  // them) are marked for painting. Until 24.11.2026 all realms were done in one go inside draw
  // and painted at once: on the Earth a pause of up to 100 ms every second. Now the realms are
  // taken in turn, at most SHADE_MS per picture, and the painting goes with the next flush.
  const SHADE_MS = 1.5, SHADE_LO = 0.5, SHADE_W = (Math.log2(3) - SHADE_LO) / 3, SHADE_EASE = 0.15;
  const CW0 = function (g) { return g.CW * g.CH; };
  View.prototype.shadeScan = function (now) {
    const g = this.game;
    if (!g || !g.aufstellung || !g.CW) return;
    if (this.shadeI === undefined || this.shadeI >= g.players.length) {
      if (now - (this.shadeAt || 0) < 1000) return;
      this.shadeAt = now; this.shadeI = 1;
      // «Langes Spiel»: another realm's density shows only close to your own border, up to
      // G.LANG.seeCells cells behind it (doku/langes-spiel.md); marked once per round of the scan
      if (g.lang) {
        const h = g.human, CH = g.CH, R = G.LANG.seeCells, nr = this.shadeNear && this.shadeNear.length === CW0(g) ? this.shadeNear : (this.shadeNear = new Uint8Array(CW0(g)));
        nr.fill(g.opts.fog === false ? 1 : 0);   // (option «Nebel» off: every realm's density seen)
        if (h && h.post && g.opts.fog !== false) for (const id of h.post.cells.keys()) {
          const cx = id % g.CW, cy = (id - cx) / g.CW;
          for (let y = Math.max(0, cy - R); y <= Math.min(CH - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(g.CW - 1, cx + R); x++) nr[y * g.CW + x] = 1;
        }
      }
    }
    const S = this.shade || (this.shade = new Map()), A = this.shadeAvg || (this.shadeAvg = new Map()), W = g.W, H = g.H, CW = g.CW, CS = G.POST.cell, own = g.owner;
    const t0 = performance.now();
    while (this.shadeI < g.players.length) {
      const i = this.shadeI++, p = g.players[i];
      if (!p || !p.alive || !p.post || !p.post.cells.size) { if (S.has(i)) this.shadeDrop(i); continue; }
      let m = S.get(i);
      if (!m) { m = new Map(); S.set(i, m); }
      const set = (id, st) => {
        // the graphics card blends it itself; told every time, as a cell it had no room for
        // (a third owner) gets its turn once room is free again
        if (this.glm) this.glm.shade(id, i, st);
        if ((m.get(id) || 0) === st) return;
        if (st) m.set(id, st); else m.delete(id);
        if (this.glm) return;
        const cx = id % CW, cy = (id - cx) / CW;
        const x0 = Math.max(0, cx * CS - CS), y0 = Math.max(0, cy * CS - CS), x1 = Math.min(W, cx * CS + 2 * CS), y1 = Math.min(H, cy * CS + 2 * CS);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = y * W + x; if (own[t] === i) g.markDirty(t); }
      };
      // Calm on purpose (24.11.2026): the density is smoothed over about six seconds, there are
      // only three steps from 1.4 times the average (shown as 2, 4 and 6 of the old scale), and a
      // step changes only when the smoothed value is a quarter step past its edge. Before, seven
      // raw steps jumped with every march and conquest: a nation's land (which stands evenly) was
      // spotted dark and changed every second. Measured on «welt» (150 bots): dark cells of
      // nations 24 % -> 8 %, changes per second 8 % -> 1 %.
      let av = A.get(i);
      if (!av) { av = new Map(); A.set(i, av); }
      const hide = g.lang && p !== g.human && !(g.human && (g.friendly(p, g.human) || (!g.eco && g.spying(g.human, p)))) ? this.shadeNear : null;
      for (const c of p.post.cells.values()) {
        const d = c.n > 0 && !(hide && !hide[c.id]) ? g.postDensSeen(p, c) : 1, l = Math.log2(Math.max(d, 1)), a0 = av.get(c.id);
        const a = a0 === undefined ? l : a0 + (l - a0) * SHADE_EASE;
        av.set(c.id, a);
        const old = (m.get(c.id) || 0) >> 1, raw = within((a - SHADE_LO) / SHADE_W + 1, 0, 3.999);
        let st = old;
        if (raw >= old + 1.25) st = Math.min(3, Math.floor(raw - 0.25));
        else if (raw <= old - 0.25) st = Math.max(0, Math.ceil(raw + 0.25) - 1);
        set(c.id, st * 2);
      }
      for (const id of av.keys()) if (!p.post.cells.has(id)) av.delete(id);   // deleting while going through a Map is safe, no copy needed
      // cells the realm has left: their step goes (until 24.11.2026 it stayed and still tinted
      // the realm's tiles next to them)
      for (const id of Array.from(m.keys())) if (!p.post.cells.has(id)) set(id, 0);
      if (performance.now() - t0 > SHADE_MS) break;
    }
  };
  // a realm without a posture any more: its shade goes, and its tiles are painted plain again
  View.prototype.shadeDrop = function (i) {
    const g = this.game, p = g.players[i];
    if (this.glm) for (const id of this.shade.get(i).keys()) this.glm.shade(id, i, 0);
    this.shade.delete(i);
    if (this.shadeAvg) this.shadeAvg.delete(i);
    if (!p || p.x1 < p.x0) return;
    const W = g.W, own = g.owner;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) { const t = y * W + x; if (own[t] === i) g.markDirty(t); }
  };
  // The two colours a border is drawn in: c32b for the plain stretch, c32l for the stretches a
  // defence post covers. Your own realm is rimmed near white, an ally's in green, so a glance at
  // the map says who is with you. Worked out again whenever an alliance is made or broken.
  View.prototype.borderColors = function (p) {
    const h = this.game && this.game.human;
    if (p === h) {
      // (25.12.2026, pixel version: a matt light tone of the own colour instead of white: «the borders glow like neon»)
      if (G.Rework && G.Rework.on) p.c32b = pack(Math.round(p.r + (255 - p.r) * 0.5), Math.round(p.g + (255 - p.g) * 0.5), Math.round(p.b + (255 - p.b) * 0.5)); else
      p.c32b = pack(240, 240, 240);
      p.c32l = pack(Math.round(p.r * 0.5), Math.round(p.g * 0.5), Math.round(p.b * 0.5));
      return;
    }
    const ally = !!h && h.allies.has(p.id);
    const mix = function (f, gr, gg, gb) {
      return pack(Math.round(p.r * f * (1 - gr[0]) + gr[0] * gr[1]), Math.round(p.g * f * (1 - gg[0]) + gg[0] * gg[1]), Math.round(p.b * f * (1 - gb[0]) + gb[0] * gb[1]));
    };
    if (ally) {
      // nearly half way to a deep green, so the land's own colour still shows through
      p.c32b = pack(Math.round(p.r * 0.72 * 0.55 + 0.45 * 46), Math.round(p.g * 0.72 * 0.55 + 0.45 * 186), Math.round(p.b * 0.72 * 0.55 + 0.45 * 96));
      p.c32l = pack(Math.round(p.r * 0.5 * 0.55 + 0.45 * 150), Math.round(p.g * 0.5 * 0.55 + 0.45 * 240), Math.round(p.b * 0.5 * 0.55 + 0.45 * 176));
      return;
    }
    // (13.12.2026, pixel version only: the far map's borders darker, 45 % instead of 72 %: on the
    // calm map of the countries two neighbours of like colour parted too little)
    const fk = G.VARIANT === 'pixel' ? 0.45 : 0.72;
    p.c32b = pack(Math.round(p.r * fk), Math.round(p.g * fk), Math.round(p.b * fk));
    p.c32l = pack(Math.round(p.r * 0.5 + 127), Math.round(p.g * 0.5 + 127), Math.round(p.b * 0.5 + 127));
  };
  // An alliance made or broken repaints the border of whoever it concerns.
  View.prototype.checkAllies = function () {
    const g = this.game, h = g && g.human;
    if (!h) return;
    const seen = this.allySeen || (this.allySeen = new Set()), changed = [];
    { const rw = !!(G.Rework && G.Rework.on); if (this.rwSeen !== rw) { if (this.rwSeen !== undefined) changed.push(h.id); this.rwSeen = rw; } }   // the switch «Rework»: the own rim matt or white
    for (const id of h.allies.keys()) if (!seen.has(id)) { seen.add(id); changed.push(id); }
    for (const id of Array.from(seen)) if (!h.allies.has(id)) { seen.delete(id); changed.push(id); }
    if (!changed.length) return;
    // only those whose standing changed get new colours (until 24.11.2026 every realm's border
    // was painted again)
    for (const id of changed) {
      const p = g.players[id];
      if (!p) continue;
      this.borderColors(p);
      if (!this.glm && p.alive) for (const t of p.border) g.markDirty(t);
    }
    if (this.glm) this.glm.recolour();
  };
  // The changed tiles are copied to the map picture in blocks of BLK x BLK tiles, only the blocks
  // that hold a change (runs of neighbouring blocks in a row in one go). Until 24.11.2026 one
  // rectangle around all changes was copied: with fronts all over the Earth that was nearly the
  // whole picture (16 million pixels) every tick, about 16 ms, for a few thousand changed tiles.
  const BSH = 5, BLK = 1 << BSH;   // 32 tiles (measured on the Earth: 32 clearly beats 64; 16 only a little better, with four times the calls)
  // budget: at most that many milliseconds of painting (checked every 512 tiles); what is left
  // stays marked and comes with the next call. Without a budget everything is painted.
  View.prototype.flush = function (budget) {
    const g = this.game, n = g.dirtyN, pw = g.lang && G.PixWorld;
    if (this.glm) {
      if (n && pw) pw.mark(g, g.dirty, n);   // the pixel page: tint and borders of these tiles anew
      // the graphics card: only the numbers of the changed tiles, the colours are its work
      const d = g.dirty, f = g.dirtyFlag, glm = this.glm;
      for (let i = 0; i < n; i++) { const t = d[i]; f.set(t, 0); glm.mark(t); }
      g.dirtyN = 0;
      glm.render();
      return;
    }
    if (!n) return;
    const d = g.dirty, f = g.dirtyFlag, W = g.W, H = g.H, LF = this.lf || 1, PW = this.picW || W, bw = (PW + BLK - 1) >> BSH, bh = ((this.picH || H) + BLK - 1) >> BSH;
    let mk = this.blk;
    if (!mk || mk.length !== bw * bh) mk = this.blk = new Uint8Array(bw * bh);
    let b0 = bh, b1 = -1, i = 0;
    const t0 = budget ? performance.now() : 0;
    // (the pixel page, round 11, block 1: from the end of the list, the newest first, so what is left
    // stays where it is; moving it to the front was 10 ms a frame with a backlog of 3 million tiles,
    // test/speicher.js with CPU 4×)
    const e = pw ? n - 1 : 0, s = pw ? -1 : 1;
    // (17.12.2026, View.pickOf: each pixel of the small picture once per flush, whatever number of its
    // tiles changed: a mark per pixel with the number of this flush, pm; without it the tiles of a big
    // conquest piled up by the million, each pixel worked out LF × LF times)
    let pm = null, pg = 0;
    if (LF > 1) {
      pm = this.pmark;
      if (!pm || pm.length !== PW * this.picH) { pm = this.pmark = new Uint8Array(PW * this.picH); this.pgen = 0; }
      pg = this.pgen = this.pgen % 255 + 1;
      if (pg === 1) pm.fill(0);
    }
    // (17.12.2026, soft pieces, View.softRun: a changed tile only notes its piece as waiting, once)
    const SV = !!this.shown && this.softOn(), C = G.CELL, CW = Math.ceil(W / C);
    let sp = null;
    if (SV) {
      sp = this.sp;
      if (!sp || sp.length !== CW * Math.ceil(H / C)) { sp = this.sp = new Uint8Array(CW * Math.ceil(H / C)); this.spl = new Int32Array(4096); this.spn = 0; }
    }
    while (i < n) {
      const t = d[e + s * i++];
      let x = t % W, y = (t - x) / W;
      f.set(t, 0);
      if (SV) {
        const c = ((y / C) | 0) * CW + ((x / C) | 0);
        if (!sp[c]) {
          sp[c] = 1;
          if (this.spn === this.spl.length) { const l2 = new Int32Array(this.spn * 2); l2.set(this.spl); this.spl = l2; }
          this.spl[this.spn++] = c;
        }
        if (budget && (i & 511) === 0 && performance.now() - t0 > budget) break;
        continue;
      }
      if (LF > 1) {   // (round 12, the small picture of the pixel page; 17.12.2026: its pixel shows the tile View.pickOf finds)
        const sx = (x / LF) | 0, sy = (y / LF) | 0, k = sy * PW + sx;
        if (pm[k] === pg) continue;
        pm[k] = pg;
        this.px[k] = this.color(this.pickOf(k)); x = sx; y = sy;
      } else this.paint(t);
      const by = y >> BSH;
      mk[by * bw + (x >> BSH)] = 1;
      if (by < b0) b0 = by;
      if (by > b1) b1 = by;
      if (budget && (i & 511) === 0 && performance.now() - t0 > budget) break;
    }
    // the pixel page: tint and borders of the painted tiles anew (only those: what is left over
    // budget comes again next time; until round 10 the whole backlog was counted every frame)
    if (pw) pw.mark(g, i < n ? d.subarray(n - i, n) : d, i);
    // what is left moves to the front of the list
    else if (i < n) d.copyWithin(0, i, n);
    g.dirtyN = n - i;
    // the pixel page (round 11, block 1): its landscape covers this picture nearly always; the changed
    // blocks are only noted, and laid into the picture when it is drawn (View.picFlush): putImageData
    // was a fifth of the main thread while zooming with CPU 4× in test/speicher.js
    if (pw) {
      let pd = this.pend;
      if (!pd || pd.length !== bw * bh) pd = this.pend = new Uint8Array(bw * bh);
      for (let by = b0; by <= b1; by++) for (let bx = 0, row = by * bw; bx < bw; bx++) if (mk[row + bx]) { mk[row + bx] = 0; pd[row + bx] = 1; }
      if (b1 >= b0) this.pendN = 1;
      return;
    }
    this.putBlocks(mk, b0, b1, bw);
  };
  // 17.12.2026 (soft pieces): the pieces noted by View.flush (sp, spl), in runs: a run takes those
  // waiting when it starts, at most every G.PIX_STYLE.ovBeat ms (the picture goes to the graphics card
  // no more often), so a piece touched again and again in that time is worked out once; a run goes on
  // over the next frames, SOFT_RUN_MS a frame for working out (painting what was worked out takes about as
  // long again, so some 2.5 ms a frame; measured: a frame over 13 ms with 3 ms for both). Per piece the 3 × 3 round it anew (View.softPiece, the
  // tiles of a piece vote with those), then painted: the tiles whose shown owner changed and the four
  // round each (their border), and the tiles of the piece itself (fallout). Into the blocks of View.pend.
  const SOFT_RUN_MS = 1.2;
  View.prototype.softRun = function (now) {
    if (!this.spn || !this.shown || !this.softOn()) return;
    if (!this.srun) {
      if (now - (this.srAt || 0) < (G.PIX_STYLE ? G.PIX_STYLE.ovBeat : 0) && now >= (this.srAt || 0)) return;
      this.srAt = now; this.srun = this.spn;
    }
    const g = this.game, W = g.W, H = g.H, C = G.CELL, CW = Math.ceil(W / C), CH = Math.ceil(H / C), LF = this.lf || 1, PW = this.picW || W;
    const bw = (PW + BLK - 1) >> BSH, bh = ((this.picH || H) + BLK - 1) >> BSH, sp = this.sp, spl = this.spl;
    let ca = this.sca;
    if (!ca || ca.length !== CW * CH) { ca = this.sca = new Uint8Array(CW * CH); this.sgen = 0; }
    const cg = this.sgen = this.sgen % 255 + 1;
    if (cg === 1) ca.fill(0);
    let al = this.schg || (this.schg = new Int32Array(4096)), cn = 0, j = 0;
    const t0 = performance.now();
    while (j < this.srun) {
      const c = spl[j++], cx = c % CW, cy = (c - cx) / CW;
      sp[c] = 0;
      for (let ny = Math.max(0, cy - 1); ny <= Math.min(CH - 1, cy + 1); ny++) for (let nx = Math.max(0, cx - 1); nx <= Math.min(CW - 1, cx + 1); nx++) {
        const a = ny * CW + nx;
        if (ca[a] === cg) continue;
        ca[a] = cg;
        cn = this.softPiece(nx, ny, al, cn); al = this.schg;
      }
      for (let y = cy * C; y < Math.min(H, cy * C + C); y++) for (let x = cx * C; x < Math.min(W, cx * C + C); x++) {
        if (cn === al.length) { const c2 = new Int32Array(cn * 2); c2.set(al); al = this.schg = c2; }
        al[cn++] = y * W + x;
      }
      if ((j & 3) === 0 && performance.now() - t0 > SOFT_RUN_MS) break;
    }
    spl.copyWithin(0, j, this.spn); this.spn -= j; this.srun -= j;
    // paint: each tile or pixel once (a bit per tile or pixel, cleared again after; 18.12.2026: a bit,
    // not a byte with the number of the run: the Earth on a phone 0.5 MB instead of 4 MB)
    const tn = (LF > 1 ? PW * this.picH : g.N) + 31 >> 5;
    let tm = this.smk;
    if (!tm || tm.length !== tn) tm = this.smk = new Uint32Array(tn);
    let pd = this.pend;
    if (!pd || pd.length !== bw * bh) pd = this.pend = new Uint8Array(bw * bh);
    for (let k = 0; k < cn; k++) {
      const q0 = al[k], x0 = q0 % W, y0 = (q0 - x0) / W;
      for (let r = 0; r < 5; r++) {
        const xx = r === 1 ? x0 - 1 : r === 2 ? x0 + 1 : x0, yy = r === 3 ? y0 - 1 : r === 4 ? y0 + 1 : y0;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        let x = xx, y = yy;
        if (LF > 1) {
          const sx = (xx / LF) | 0, sy = (yy / LF) | 0, i = sy * PW + sx, b = 1 << (i & 31);
          if (tm[i >> 5] & b) continue;
          tm[i >> 5] |= b;
          this.px[i] = this.color(this.pickOf(i)); x = sx; y = sy;
        } else {
          const q = yy * W + xx, b = 1 << (q & 31);
          if (tm[q >> 5] & b) continue;
          tm[q >> 5] |= b;
          this.px[q] = this.color(q);
        }
        pd[(y >> BSH) * bw + (x >> BSH)] = 1;
      }
    }
    // the bits cleared (every one set above lies in a word reached here)
    for (let k = 0; k < cn; k++) {
      const q0 = al[k], x0 = q0 % W, y0 = (q0 - x0) / W;
      for (let r = 0; r < 5; r++) {
        const xx = r === 1 ? x0 - 1 : r === 2 ? x0 + 1 : x0, yy = r === 3 ? y0 - 1 : r === 4 ? y0 + 1 : y0;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        tm[(LF > 1 ? ((yy / LF) | 0) * PW + ((xx / LF) | 0) : yy * W + xx) >> 5] = 0;
      }
    }
    if (cn) this.pendN = 1;
  };
  // the marked blocks of rows b0 to b1 into the picture (and unmarked)
  View.prototype.putBlocks = function (mk, b0, b1, bw) {
    const W = this.picW || this.game.W, H = this.picH || this.game.H, mc = this.mc;
    mc.__v = (mc.__v || 0) + 1;   // (its texture on the pixel page is loaded again)
    const bd = mc.__bd;
    for (let by = b0; by <= b1; by++) {
      const row = by * bw, y = by * BLK, h = Math.min(BLK, H - y);
      for (let bx = 0; bx < bw; bx++) {
        if (!mk[row + bx]) continue;
        let ex = bx;
        while (ex + 1 < bw && mk[row + ex + 1]) ex++;
        for (let k = bx; k <= ex; k++) { mk[row + k] = 0; if (bd && !bd[row + k]) { bd[row + k] = 1; mc.__bn++; } }   // (the blocks its texture still lacks)
        const x = bx * BLK;
        if (!mc.__stale) this.mctx.putImageData(this.img, 0, 0, x, y, Math.min(W, (ex + 1) * BLK) - x, h);
        bx = ex;
      }
    }
  };

  // ---------- name labels: the largest clear rectangle inside each territory ----------
  View.prototype.placeNames = function () {
    const g = this.game, T = g.ticks, ps = g.players;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i];
      if (!p.alive) continue;
      // at most every 12 ticks, each realm on its own tick (by its number), so not all of them in
      // the same picture (26.11.2026: with hundreds of realms a small jolt every 1.2 s)
      if (p.nameAt !== undefined && (p.lastChange < p.nameAt || T - p.nameAt < 12 || (T + p.id) % 12)) continue;
      p.nameAt = T;
      this.placeName(p);
    }
  };
  View.prototype.placeName = function (p) {
    const g = this.game;   // the box around the territory is kept tight by the simulation; never change it from here
    if (p.x1 < p.x0) { p.nameSize = 0; return; }
    const W = g.W, own = g.owner, id = p.id, occ = this.occ, sq = this.sq;
    const bw = p.x1 - p.x0 + 1, bh = p.y1 - p.y0 + 1;
    const st = Math.max(1, Math.ceil(Math.max(bw, bh) / 50));
    const gw = Math.ceil(bw / st), gh = Math.ceil(bh / st);
    let best = 0, bx = 0, by = 0;
    for (let gy = 0; gy < gh; gy++) {
      const y = Math.min(p.y1, p.y0 + gy * st + (st >> 1));
      for (let gx = 0; gx < gw; gx++) {
        const x = Math.min(p.x1, p.x0 + gx * st + (st >> 1)), i = gy * gw + gx;
        let s = 0;
        if (own[y * W + x] === id) {
          s = 1;
          if (gx > 0 && gy > 0) s = 1 + Math.min(sq[i - 1], sq[i - gw], sq[i - gw - 1]);
        }
        occ[i] = s ? 1 : 0; sq[i] = s;
        if (s > best) { best = s; bx = gx; by = gy; }
      }
    }
    if (!best) { p.nameSize = 0; return; }
    let c0 = bx - best + 1, c1 = bx;
    const r0 = by - best + 1;
    const full = function (gx) { for (let gy = r0; gy <= by; gy++) if (!occ[gy * gw + gx]) return false; return true; };
    while (c0 > 0 && c1 - c0 + 1 < best * 4 && full(c0 - 1)) c0--;
    while (c1 < gw - 1 && c1 - c0 + 1 < best * 4 && full(c1 + 1)) c1++;
    const rw = (c1 - c0 + 1) * st, rh = best * st;
    let size = Math.min(rh * 0.42, rw / (Math.max(4, p.name.length) * 0.5));
    let nx = p.x0 + (c0 + c1 + 1) / 2 * st, ny = p.y0 + (r0 + by + 1) / 2 * st;
    // The rectangle above was found on a coarse grid. Check the label against the real tiles: every
    // spot the two lines of text cover must belong to this player (so never sea, never a neighbour).
    // Shrink and nudge until it fits; the label then always sits inside the territory.
    const H = g.H, chars = Math.max(4, p.name.length) + 4;   // the extra characters leave room for flag, crown, alliance sign
    const fits = function (x, y, sz) {
      const hw = chars * 0.29 * sz, ys = [-0.86, -0.36, 0.5, 0.87], n = Math.max(2, Math.min(9, Math.ceil(hw * 2)));
      for (let a = 0; a < ys.length; a++) {
        const ty = Math.floor(y + ys[a] * sz);
        if (ty < 0 || ty >= H) return false;
        for (let b = 0; b <= n; b++) {
          const tx = Math.floor(x - hw + 2 * hw * b / n);
          if (tx < 0 || tx >= W || own[ty * W + tx] !== id) return false;
        }
      }
      return true;
    };
    let ok = false;
    for (let tries = 0; tries < 14 && !ok; tries++) {
      const hw = chars * 0.29 * size;
      for (let o = 0; o < 9 && !ok; o++) {
        const ox = ((o % 3) - 1) * hw * 0.3, oy = (((o / 3) | 0) - 1) * size * 0.4;
        if (fits(nx + ox, ny + oy, size)) { nx += ox; ny += oy; ok = true; }
      }
      if (!ok) size *= 0.85;
    }
    if (!ok) {   // too small for any label: keep it on the centre tile of the largest block
      size = Math.min(size, 1.5);
      if (own[Math.floor(ny) * W + Math.floor(nx)] !== id) { nx = p.x0 + (c0 + c1 + 1) / 2 * st; ny = p.y0 + (r0 + by + 1) / 2 * st; }
    }
    // 25.12.2026 («the names flicker and change their place too often»): the largest free rectangle jumps
    // from one end of a realm to the other when two are nearly alike. So a name stays where it is as long as
    // it still fits there and the new place is not clearly better (a third larger), and then at most every
    // NM_MOVE ticks; its size too changes only by steps worth seeing (12 %).
    if (RL && p.nameSize > 0 && p.nameT !== undefined) {
      const s0 = p.nameSize, far = Math.hypot(nx - p.nameX, ny - p.nameY) > s0 * 0.8;
      let keep = 0;
      for (const f of [1.25, 1, 0.85, 0.7]) if (fits(p.nameX, p.nameY, s0 * f)) { keep = s0 * f; break; }
      if (keep && size < keep * 1.33) { nx = p.nameX; ny = p.nameY; size = keep > size && keep > s0 ? Math.min(keep, Math.max(size, s0)) : keep; }
      else if (far && keep >= s0 * 0.5 && g.ticks - p.nameT < NM_MOVE) { nx = p.nameX; ny = p.nameY; size = keep; }
      if (Math.abs(size / s0 - 1) < 0.12 && nx === p.nameX && ny === p.nameY) size = s0;
    }
    if (nx !== p.nameX || ny !== p.nameY) p.nameT = g.ticks;
    p.nameSize = size; p.nameX = nx; p.nameY = ny;
  };
  const NM_MOVE = 80;

  // ---------- camera ----------
  // the least and the most zoom (CSS pixels per tile)
  View.prototype.zoomRange = function () {
    const m = this.map;
    const pw = G.PixWorld && this.game && this.game.lang && this.game.map === m ? G.PixWorld : null;
    return [Math.min(this.cw / m.W, this.ch / m.H) * 0.75, pw ? Math.max(28, pw.zMax(pw.K(this.game), this.dpr)) : 28];
  };
  View.prototype.clampCam = function () {
    const m = this.map, c = this.cam;
    if (!m) return;
    // the pixel page (src/06j_pixworld.js): the zoom stands at whole device pixels per art pixel
    const pw = G.PixWorld && this.game && this.game.lang && this.game.map === m ? G.PixWorld : null, K = pw ? pw.K(this.game) : 0;
    const zr = this.zoomRange(), zMax = zr[1];
    c.z = within(c.z, zr[0], zMax);
    // (round 11, final review: «the wheel and the keys hardly zoom»: zoomAt clamps twice, and the second call
    // took the snapped zoom as the wanted one, so a small step snapped back to the same stage) the wanted
    // zoom is kept while the camera still stands at its own snapped value
    if (pw && this.zFree) { c.zw = c.zs = c.z; }   // (14.12.2026: a pinch, or the glide after it: free, zoomFree)
    else if (pw) { if (c.zw === undefined || c.zs !== c.z) c.zw = c.z; c.z = c.zs = pw.snap(K, c.z, this.dpr, zMax); }
    c.x = within(c.x, 0, m.W); c.y = within(c.y, 0, m.H);
  };
  View.prototype.fit = function (cover) {
    const m = this.map, c = this.cam;
    c.z = cover ? Math.max(this.cw / m.W, this.ch / m.H) : Math.min(this.cw / m.W, this.ch / m.H);
    c.x = m.W / 2; c.y = m.H / 2; this.fly = null; this.zoomStop();
    this.clampCam();
    this.zPrev = c.z;   // a jump to the whole map, not a zoom in motion: the names stay
  };
  // Smooth zoom (10.12.2026, «zooming stutters and is too slow»): the wheel and the keys set a zoom to
  // reach (cam.zt), and View.draw glides there, about 0.2 s, the same at any frame rate (glideStep).
  // Steps come in a queue (zq) and are taken once per frame: several clicks in a row, or many wheel
  // events in one frame, add up and glide in one go. The point under the mouse stays under it all the
  // way. On the pixel page the glide runs on the zoom wanted (cam.zw); clampCam snaps as before.
  // 24.12.2026: a critically damped spring instead of «a share of the way left» (that shot off at full
  // speed at every click): it starts and stops softly, never swings over, and keeps its speed (cam.zv)
  // when further clicks move the goal, so they flow into one motion. Measured on an RTX 3070 Ti: the largest
  // change of speed from one frame to the next 0.20 instead of 0.83 of the top speed.
  const ZOOM_W = 0.026;   // per ms: how stiff; 5 % of the way left after some 0.18 s
  View.prototype.zoomGlide = function (sx, sy, f) {
    const q = this.zq || (this.zq = { f: 1, sx: 0, sy: 0, n: 0 });
    q.f *= f; q.sx = sx; q.sy = sy; q.n++;
  };
  View.prototype.zoomStop = function () {
    this.cam.zt = undefined;
    if (this.zFree === 'settle') { this.zFree = false; this.zLock = 0; }   // (another zoom ends the glide after a pinch: snapping again)
    if (this.zq) { this.zq.n = 0; this.zq.f = 1; }
  };
  View.prototype.zoomGliding = function () { return this.cam.zt !== undefined || !!(this.zq && this.zq.n); };
  View.prototype.glideStep = function (now) {
    const c = this.cam, q = this.zq;
    if (!this.map) return;
    if (q && q.n) {
      const zw = c.zw !== undefined && c.zs === c.z ? c.zw : c.z, zr = this.zoomRange();
      if (c.zt === undefined) { c.zg = c.z; c.zv = 0; this.zLast = now; }   // (from what is seen, not from the zoom wanted: no jump in the first frame)
      c.zt = within((c.zt !== undefined ? c.zt : zw) * q.f, zr[0], zr[1]);
      // the pixel page stands on whole stages above the far one (PixWorld.snap): each click goes at least
      // to the next of them, never back onto the stage it stands on (13.12.2026, «zooming is stuck»)
      const pw = G.PixWorld && this.game && this.game.lang && this.game.map === this.map ? G.PixWorld : null;
      if (pw && q.f !== 1) {
        const K = pw.K(this.game), L = pw.levels(K, this.dpr, zr[1]), from = pw.snap(K, c.zt / q.f, this.dpr, zr[1]);
        let to = pw.snap(K, c.zt, this.dpr, zr[1]);
        if (to === from && c.zt >= L[0] * 0.999) {
          if (q.f > 1) { for (const l of L) if (l > from * 1.001) { to = l; break; } }
          else for (let i = L.length - 1; i >= 0; i--) if (L[i] < from * 0.999) { to = L[i]; break; }
        }
        c.zt = within(to, zr[0], zr[1]);
        // 15.12.2026 («a little in and it jumps right in, not clean»): the glide itself runs free, the
        // stage the camera stood on held and drawn larger or smaller (as after a pinch, zoomFree), and
        // only where it arrives, on a whole magnification, does it snap again: no jump in one frame
        if (this.zFree !== 'settle') this.zLock = c.z;
        this.zFree = 'settle';
      }
      c.ax = q.sx; c.ay = q.sy; q.f = 1; q.n = 0; this.fly = null;
    }
    if (c.zt === undefined) return;
    const dt = within(now - this.zLast, 0, 100), l = Math.log(c.zg / c.zt), j = (c.zv + ZOOM_W * l) * dt, e = Math.exp(-ZOOM_W * dt), l2 = (l + j) * e;
    this.zLast = now;
    c.zv = (c.zv - ZOOM_W * j) * e;   // (the exact way of the spring over dt, so long frames change nothing)
    c.zg = Math.abs(l2) < 0.002 && Math.abs(c.zv) < 0.0002 ? c.zt : c.zt * Math.exp(l2);
    // the map point under the anchor now, put back under it at the new zoom (so a pan with the keys meanwhile stays)
    const ax = c.ax - this.cw / 2, ay = c.ay - this.ch / 2, wx = ax / c.z + c.x, wy = ay / c.z + c.y;
    c.z = c.zg; this.clampCam();
    c.x = wx - ax / c.z; c.y = wy - ay / c.z;
    this.clampCam();
    if (c.zg === c.zt) { c.zt = undefined; if (this.zFree === 'settle') { this.zFree = false; this.zLock = 0; this.clampCam(); } }
  };
  // The light picture while the zoom moves: the names, the rings of reach and the small marks of the
  // buildings are left out, and come back faded in from 150 ms after the last move (LATE: their alpha).
  const ZOOM_REST = 150, ZOOM_FADE = 150;
  let LATE = 1;
  View.prototype.zoomLight = function (now) {
    const z = this.cam.z;
    if (this.zPrev === undefined) this.zPrev = z;
    if (z !== this.zPrev) { this.zPrev = z; this.zMoveAt = now; }
    const t = this.zMoveAt === undefined ? 1e9 : now - this.zMoveAt - ZOOM_REST;
    LATE = t <= 0 ? 0 : t >= ZOOM_FADE ? 1 : t / ZOOM_FADE;
    // 17.12.2026 (Lenno: «nach dem Zoomen darf nichts mehr nachkommen»): the pixel version keeps names, rings
    // and marks while it zooms (they cost little against its landscape); they came back after each zoom
    if (PIXV) LATE = 1;
    return LATE;
  };
  View.prototype.zoomAt = function (sx, sy, f) {
    this.zoomStop();
    const c = this.cam, wx = (sx - this.cw / 2) / c.z + c.x, wy = (sy - this.ch / 2) / c.z + c.y;
    c.z = (c.zw !== undefined && c.zs === c.z ? c.zw : c.z) * f; this.clampCam();   // snapped zoom (pixel page): from the wanted one
    c.x = wx - (sx - this.cw / 2) / c.z; c.y = wy - (sy - this.ch / 2) / c.z;
    this.clampCam();
  };
  // Put the map point (wx, wy) under the screen point (sx, sy) at zoom z. A pinch holds the point
  // that was between the fingers when it began, so the map cannot drift away from the fingers.
  View.prototype.zoomTo = function (wx, wy, sx, sy, z) {
    const c = this.cam;
    this.zoomStop();   // a pinch stays right at the fingers: no glide
    c.z = z; this.clampCam();
    c.x = wx - (sx - this.cw / 2) / c.z; c.y = wy - (sy - this.ch / 2) / c.z;
    this.clampCam();
  };
  // Pinch on the pixel page (14.12.2026, «on the phone, near, zooming in and out is not smooth»): the
  // camera snaps to whole magnifications (PixWorld.snap), so under two fingers the picture jumped from
  // stage to stage, and on a new stage its tiles were not there yet. Now, while the fingers are down, the
  // zoom follows them freely and the stage of the landscape is held (zLock, PixWorld view): the tiles there
  // are drawn larger or smaller. When they lift, the zoom glides in about 0.15 s (glideStep) to the nearest
  // stage, the point between the fingers stays where it is, and then it snaps as before.
  View.prototype.zoomFree = function (on, sx, sy) {
    const pw = G.PixWorld && this.game && this.game.lang && this.game.map === this.map ? G.PixWorld : null, c = this.cam;
    if (!pw) { this.zFree = false; return; }
    if (on) { this.zoomStop(); this.zFree = true; this.zLock = c.z; return; }
    if (!this.zFree) return;
    const zr = this.zoomRange(), to = pw.snap(pw.K(this.game), c.z, this.dpr, zr[1]);
    this.zFree = 'settle';
    if (Math.abs(to - c.z) < 1e-6 * to) { this.zFree = false; this.clampCam(); return; }
    c.zg = c.z; c.zv = 0; c.zt = to; c.ax = sx !== undefined ? sx : this.cw / 2; c.ay = sy !== undefined ? sy : this.ch / 2; this.zLast = performance.now();
  };
  // Where the mouse rests, or the point between two fingers (-1: neither), in CSS pixels of the view, and
  // since when: the landscape of the pixel page is made ahead there (PixWorld aimAt, 15.12.2026)
  View.prototype.pointAt = function (x, y) {
    const p = this.ptr || (this.ptr = { x: -1, y: -1, at: 0 });
    if (p.x === x && p.y === y) return;
    p.x = x; p.y = y; p.at = performance.now();
  };
  View.prototype.pan = function (dx, dy) {
    this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z;
    this.clampCam();
  };
  View.prototype.tileAt = function (sx, sy) {
    const c = this.cam, m = this.map;
    if (!m) return -1;
    const x = Math.floor((sx - this.cw / 2) / c.z + c.x), y = Math.floor((sy - this.ch / 2) / c.z + c.y);
    if (x < 0 || y < 0 || x >= m.W || y >= m.H) return -1;
    return y * m.W + x;
  };
  View.prototype.screenOf = function (tile) {
    const c = this.cam, W = this.map.W;
    return {
      x: (tile % W + 0.5 - c.x) * c.z + this.cw / 2,
      y: (((tile / W) | 0) + 0.5 - c.y) * c.z + this.ch / 2
    };
  };
  View.prototype.flyTo = function (x, y, z) {
    const c = this.cam;
    this.zoomStop();
    this.fly = { x: x, y: y, z: z || c.z, fx: c.x, fy: c.y, fz: c.z, t0: performance.now() };
  };

  // ---------- drawing ----------
  // 18.12.2026 (the long frame at the first zoom in, 40 to 1000 ms, doku/aenderungen.md): Chrome makes a program
  // on the graphics card the first time a kind of 2D draw comes (a picture see-through at a fraction of a
  // pixel, a line see-through, ...; test with a fresh profile: the frame waits for it). These kinds once at
  // the start of a game, on a canvas of its own (the programs belong to the kind of picture, not to the
  // canvas): with only pictures, then with lines too (Chrome draws the canvas then with 4 samples, other programs)
  let PIPE_WARM = false;
  function pipeWarm() {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const x = c.getContext('2d'), sm = document.createElement('canvas'); sm.width = sm.height = 40;
      const sx = sm.getContext('2d'); sx.fillStyle = '#888'; sx.fillRect(4, 4, 30, 30); sx.clearRect(10, 10, 5, 5);
      const bg = document.createElement('canvas'); bg.width = bg.height = 300; bg.getContext('2d').fillRect(0, 0, 200, 200);
      for (const paths of [false, true]) {
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, 512, 512);
        for (const img of [sm, bg]) for (const a of [1, 0.5]) for (const smooth of [false, true]) for (const [px, s] of [[10, 1], [10.3, 1], [10.3, 0.5], [10.3, 1.7]]) {
          x.globalAlpha = a; x.imageSmoothingEnabled = smooth;
          x.drawImage(img, px, px + 0.4, img.width * s, img.height * s);
          x.drawImage(img, 0, 0, 20, 20, px, px, 20 * s, 20 * s);
        }
        if (paths) for (const a of [1, 0.5]) {
          x.globalAlpha = a; x.fillStyle = '#456'; x.strokeStyle = '#123'; x.lineWidth = 3.2;
          x.beginPath(); x.arc(100.5, 100.5, 30, 0, 6.28); x.fill(); x.stroke();
          x.beginPath(); x.moveTo(10, 10); x.lineTo(300, 200); x.lineTo(200, 30); x.lineTo(250, 300); x.closePath(); x.fill(); x.stroke();
          x.beginPath(); x.moveTo(10, 10); x.lineTo(30, 200); x.lineTo(100, 30); x.fill();
          x.font = '10px sans-serif'; x.lineWidth = 2; x.strokeText('Ab 12', 50, 50); x.fillText('Ab 12', 50, 50);
          x.fillRect(20.5, 20.5, 33.3, 33.3); x.strokeRect(20.5, 20.5, 33.3, 33.3);
        }
        x.getImageData(0, 0, 1, 1);   // the drawing done now (with the programs), not later in a frame
      }
    } catch (e) { /* no canvas: nothing to make ready */ }
  }
  View.prototype.draw = function (alpha, now) {
    this.sharpTick(now);
    if (this.game) { this.checkAllies(); this.shadeScan(now); }
    const ctx = this.ctx, c = this.cam, dpr = this.dpr, cw = this.cw, ch = this.ch;
    this.glideStep(now);
    if (this.fly) {
      const f = this.fly, k = Math.min(1, (now - f.t0) / 480), e = k * (2 - k);
      c.x = f.fx + (f.x - f.fx) * e; c.y = f.fy + (f.y - f.fy) * e;
      c.z = f.fz * Math.pow(f.z / f.fz, e);
      if (k >= 1) this.fly = null;
      this.clampCam();
    }
    this.zoomLight(now);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const z = c.z, ox = cw / 2 - c.x * z, oy = ch / 2 - c.y * z;
    shipLook(this.game && this.game.lang);   // ?grafik=neu: the new ship pictures only in «Langes Spiel»
    // the pixel page: where its landscape covers the view, the plain map under it is not drawn
    const pwAll = !!(this.game && this.game.lang && G.PixWorld && this.map && G.PixWorld.covers(this, this.game, z, ox, oy));
    // the pixel page on the graphics card (round 11, block 1): its landscape is drawn there when it
    // covers the view, or over the plain map of the graphics card (this canvas, see-through, carries the rest)
    // (round 12: always when there is a game, the tiles live only as textures, PixWorld glKeep; the
    // small plain map then goes there too)
    const pgl = !!(this.pixGL && this.game && this.game.lang && this.map && G.PixWorld.glOn());
    if (!PIPE_WARM && this.game && this.game.lang && G.VARIANT === 'pixel') { PIPE_WARM = true; pipeWarm(); }
    if (this.glm) {
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      if (this.map) { this.glm.hidden = pwAll; if (this.game) this.glm.render(); if (!pwAll) { if (this.glm.pixR && this.game && this.game.lang && G.PixWorld && G.PixWorld.realmLook) this.glm.pixSet(G.PixWorld.palOf(this.game), this.game.human ? this.game.human.id : -1, G.PixWorld.realmLook(this.game, z, dpr)); this.glm.draw(z, ox, oy, dpr, SEA_RGB); } }   // (17.12.2026: the pixel version's far map by the landscape's rule, src/06b_gl.js pixDraw)
    } else if (pgl) ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    else {
      ctx.fillStyle = SEA;
      ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    }
    if (this.pixGL && !pgl) G.PixWorld.glBlank();
    if (!this.map) return;
    const pc = pgl ? G.PixWorld.glFrame(this.cv.width, this.cv.height, pwAll || !this.glm ? SEA_RGB : null) : null;
    if (!this.glm && this.spn) this.softRun(now);   // (17.12.2026: the soft pieces, in runs)
    if (!this.glm && !pwAll) {
      // (17.12.2026: at most every G.PIX_STYLE.ovBeat ms, as the realms on the landscape: the picture is larger
      // now, View.lowSize, and its texture goes to the graphics card again with every change)
      if (this.pendN && this.game && !(now - (this.picAt || 0) < (G.PIX_STYLE ? G.PIX_STYLE.ovBeat : 0) && now >= (this.picAt || 0))) { const bw = ((this.picW || this.game.W) + BLK - 1) >> BSH; this.pendN = 0; this.picAt = now; this.putBlocks(this.pend, 0, (this.pend.length / bw) - 1, bw); }
      const LF = this.lf || 1;
      if (pc) { pc.imageSmoothingEnabled = z < 1.5; pc.drawImage(this.mc, 0, 0, this.mc.width, this.mc.height, ox * dpr, oy * dpr, this.mc.width * LF * z * dpr, this.mc.height * LF * z * dpr); pc.imageSmoothingEnabled = false; }
      else {
        ctx.setTransform(z * dpr * LF, 0, 0, z * dpr * LF, ox * dpr, oy * dpr);
        ctx.imageSmoothingEnabled = z < 1.5;
        if (this.mc.__stale) { this.mctx.putImageData(this.img, 0, 0); this.mc.__stale = 0; }   // (WebGL gone: the canvas now holds the picture, View.picture)
        ctx.drawImage(this.mc, 0, 0);
      }
    }
    // the pixel page: the landscape over it, with the realms tinted and their borders (src/06j_pixworld.js)
    if (!(this.game && this.game.lang && G.PixWorld) && this.fogCv && this.fogCv.parentNode && !this.fogCv.hidden) this.fogCv.hidden = true;   // (no game of «Langes Spiel»: no fog layer)
    if (this.game && this.game.lang && G.PixWorld) { this.fogScan(now); this.fogShow(now); this.pixFog(pc || ctx, z, ox, oy, pwAll); G.PixWorld.draw(this, pc || ctx, this.game, z, ox, oy); if (pc) G.PixWorld.glEnd(); }
    if (G.Ernst && G.Ernst.on && !pc && !this.glm) G.Ernst.paint(ctx, this.cv.width, this.cv.height);   // round 4: the fog known before the first picture
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = this.game;
    if (!g) return;
    if (g.lang) { this.fogScan(now); if (G.PixWorld) this.fogShow(now); else this.drawFog(ctx, g, z, ox, oy); } else { FOG = null; this.fogGrid = null; }
    NOW = now; if (G.Flug) G.Flug.now = now; if (RL && G.Abschuss) G.Abschuss.frame(g, alpha, now);
    // the pixel page: signs from afar, models near, one state for the whole view (G.PIXLOD)
    // with the landscape (src/06j_pixworld.js): one art pixel for map, buildings and ships (z / K
    // CSS pixels), and the models come with the map's stages 0 to 2, the signs with its overview
    const PWK = g.lang && G.PixWorld ? G.PixWorld.K(g) : 0;
    PW_U = PWK ? z / PWK : 0;
    if (PD) { const lv = PWK ? G.PixWorld.artStage(PWK, z, dpr) : 3; PD.fixed = lv <= 2 ? (PD.fixedAt || (PD.fixedAt = { lv: 0, n: 1 })) : null; if (PD.fixed) { const fr = PD.fixed.free = !!this.zFree, nf = z * dpr / PWK * (1 << lv); PD.fixed.lv = lv; PD.fixed.n = Math.max(1, fr ? nf : Math.round(nf)); PD.fixed.ox = fr ? ox * dpr : Math.round(ox * dpr); PD.fixed.oy = fr ? oy * dpr : Math.round(oy * dpr); } }   // (review 6.3: ox, oy: the landscape's grid, PixDraw.blitFit)
    // (17.12.2026, «the towns vibrate when zooming in and out»: while the zoom glides or follows two fingers
    // (zFree) the landscape is drawn larger or smaller, not at a whole magnification; the buildings were still
    // drawn at a whole number of device pixels per art pixel and set on a grid of that size, so each frame
    // they grew or shrank by a step and jumped up to half a step against the ground. Now they follow the
    // landscape's scale and its grid exactly; at rest everything is as before)
    PIXV = !!g.lang && !!PD;   // the pixel version (PIXEL: and its models on, not the signs)
    RL = PIXV && G.Rework && G.Rework.on ? G.Rework : null;   // 25.12.2026: with the switch «Rework» everything seen from above (src/06p_rework.js on 06m_real.js), without it the pixel pictures as before
    if (RL) { RL.frame(); RL.free = !!this.zFree; RL.near = PW_U > 0; }
    if (G.Leben) G.Leben.step(RL && PW_U ? PW_U * dpr / G.Oben.SP : 0);   // what lives on the map (src/06y_leben.js): only near, fading with the zoom
    // (17.12.2026, Lenno: «die Schiffe wechseln zwischen Pixel und normal»: by the zoom, as the near look of the
    // landscape, G.PixWorld.zoomBlend; before, at the near stage's edge, then 250 ms by the time)
    PIXEL = !!g.lang && !!PD && (PWK && RL ? this.lodZoom(RL.model = G.PixWorld.modelBlend(g, z, dpr)) : PWK && G.PixWorld.artBlend ? this.lodZoom(G.PixWorld.artBlend(PWK, z, dpr)) : this.lodStep(PWK ? (G.PixWorld.artStage(PWK, z, dpr) === 0 ? 99 : 0) : z * (g.S || 1), now)) > 0;   // round 10, block 1: the drawn towns only near (stage 0), the signs at the middle and far stage
    // round 10, block 1 (point 3): the small things (cars, bikes, smoke, trains at the platform) only at
    // the game's zoom, 2 device pixels or more per art pixel; before that they are not even made
    PIX_NEAR = PIXEL && !!PD.fixed && PD.fixed.lv === 0 && PD.fixed.n >= 2;
    if (PIXEL) PD.frame();
    ARC = !!g.lang && (!PD || !!RL);   // not on the pixel page at all, so a bomb keeps its path when the zoom level changes
    // the least distance between two buildings, on the screen (src/04_units.js, structDist)
    PU_CAP = PIXEL && !PWK ? Math.max(0.05, g.R.structDist * z * 0.92 / 34) : Infinity;
    this.drawNet(ctx, g, z, ox, oy, now);
    if (g.eco && G.Krieg) { G.Krieg.ground(ctx, g, z, ox, oy, this, now, this.dpr); }   // «Rework»: trenches (src/07g_krieg.js)
    if (RL && G.Krater) G.Krater.ground(ctx, g, z, ox, oy, this.cw, this.ch, now, PW_U > 0 && MODEL > 0);   // craters, poisoned land (src/06t_krater.js)
    this.drawRails(ctx, g, z, ox, oy);
    if (LATE > 0) { ctx.globalAlpha = LATE; this.drawReach(ctx, g, z, ox, oy); ctx.globalAlpha = 1; }
    if (G.Anlagen && PIXV && (g.res || g.markt) && z >= G.RES.ZOOM) G.Anlagen.draw(ctx, g, z, ox, oy, this.cw, this.ch, this.dpr, now);   // 25.12.2026: the plants as pictures (src/06w_anlagen.js)
    this.drawStructures(ctx, g, z, ox, oy);
    SPUR = PIXV && G.Spur ? G.Spur : null;   // round 14: option «Blaue Spur» (src/06k_spur.js)
    if (PIXP && G.PlanView && G.PlanView.show && g.lang) G.PlanView.draw(ctx, this.map, z, ox, oy, this.cw, this.ch);   // 24.12.2026: the plan view (key M)
    if (PIXP && G.PlanView && G.PlanView.show && g.eco) G.PlanView.land(ctx, g, z, ox, oy, now);
    if (SPUR) { SPUR.scan(g); SPUR.routes(this, ctx, g, z, ox, oy, now, PWK); }
    if (RL && G.Kampf && g.eco) G.Kampf.air(ctx, g, z, ox, oy, this.cw, this.ch, now, FOG ? function (u) { return fogHides(g, u); } : null);   // whom the interceptors hunt
    if (RL && G.Flug && g.eco) { G.Flug.aim = aimAt; G.Flug.ways(ctx, g, alpha, z, ox, oy, this.cw, this.ch, now, FOG ? function (u) { return fogHides(g, u); } : null); }   // where the planes go
    if (g.eco && G.Welt) G.Welt.lines(ctx, g, z, ox, oy, this);   // the way of a delivery, under its ship
    this.drawUnits(ctx, g, z, ox, oy, alpha, now);
    if (RL && G.Fahrt) G.Fahrt.after(g, now, (u, k) => { if (FOG && fogHides(g, u)) return; if (u.type === UT.TRANSPORT && u.path && g.human && (u.owner === g.human || u.tid === g.human.id)) this.boatLine(ctx, g, u, z, ox, oy, 0, 0.5 * k); G.Real.dim = k; RL.ship(ctx, g, u, (u.vx + 0.5) * z + ox, (u.vy + 0.5) * z + oy, u.va || 0, z * (g.S || 1), this.dpr, now); G.Real.dim = 1; ctx.globalAlpha = 1; });   // ships seen in to their quay
    if (RL && G.Flug) G.Flug.after(g, alpha, now, (u) => { if (u.type === UT.CARGO) drawCargo(ctx, u, z, ox, oy, alpha, now, this.cw, this.ch, g, this.dpr); else drawPlane(ctx, g, u, z, ox, oy, alpha, this.dpr, [this.cw, this.ch]); });   // planes still coming in to land
    if (RL && G.Abschuss && g.eco) G.Abschuss.dead(now, (u, al) => this.drawMissile(ctx, g, u, z, ox, oy, al, now));   // hit, but the shot is still on its way
    this.drawSamTrails(ctx, z, ox, oy, now);
    this.drawFx(ctx, g, z, ox, oy, now);
    if (g.res && this.resSigns) this.drawRes(ctx, g, z, ox, oy);
    if (g.eco && G.Krieg) { if (G.Pacht) G.Pacht.draw(ctx, g, z, ox, oy); if (G.Enge) { G.Enge.draw(ctx, g, z, ox, oy, this); G.Bitte.draw(ctx, g, z, ox, oy, this); } G.Krieg.above(ctx, g, z, ox, oy, this, now, this.dpr); G.Handel.above(ctx, g, z, ox, oy, this); }
    if (g.eco && G.Welt) G.Welt.draw(ctx, g, z, ox, oy, this);   // «Rework»: the areas (src/07e_welt.js)
    if (LATE > 0) { ctx.globalAlpha = LATE; this.drawNames(ctx, g, z, ox, oy); ctx.globalAlpha = 1; }
    if (PIXP && G.PlanView) G.PlanView.over(ctx, g, z, ox, oy, this.cw, this.ch);
    if (this.payList.length) this.drawPay(ctx, g, z, ox, oy, now);
    if (g.markt && this.resSigns && G.Markt) G.Markt.draw(ctx, g, z, ox, oy, this);   // mode «Markt» (src/07d_markt.js): over the names, so a bar stays seen
    if (RL && G.Kampf) G.Kampf.draw(ctx, g, z, ox, oy, this.cw, this.ch, now, this.dpr); else this.drawRaids(ctx, g, z, ox, oy, now);   // (src/06x_kampf.js)
    this.drawThrusts(ctx, g, z, ox, oy, now);
    if (!RL || !G.Kampf) this.drawFronts(ctx, g, z, ox, oy, now);
    if (RL) greenScan(g, now);
    this.drawIncoming(ctx, g, z, ox, oy, alpha, now);
    if (RL && GREEN.size) this.drawGreen(ctx, g, z, ox, oy, now);
    this.drawMarks(ctx, g, z, ox, oy, now);
    this.drawShipOrders(ctx, g, z, ox, oy, now);
    if (this.aim) this.drawAim(ctx, g, z, ox, oy, now);
    if (this.ghost) this.drawGhost(ctx, g, z, ox, oy, now);
    if (g.lang) this.drawSalvo(ctx, g, z, ox, oy, now);
  };

  // The ground a defence post covers and the sky an air defence guards, drawn around the building at all
  // times so nobody has to tap it to learn how far it reaches. Own and allied ones are drawn clearly,
  // those of others fainter.
  // ---------- the net: how the own troops stand ----------
  // Only the player's own posture is ever drawn; nobody sees anyone else's. Outside the editing
  // mode it is a faint tint (red where troops stand dense, dark where the land is thin); in the
  // mode the grid is drawn over it, finer where the net has been pulled together.
  // The tint lives on a small canvas, one pixel for 4 x 4 tiles, cut to the shape of the realm.
  View.prototype.netWeight = function (c) {
    const e = this.net.edit.get(c.id);
    return e ? e.m : c.m;
  };
  View.prototype.buildNet = function (g, p) {
    const N = this.net, post = p.post, CS = G.POST.cell, Q = 4, W = g.W, own = g.owner, id = p.id;
    const cx0 = Math.floor(p.x0 / CS), cy0 = Math.floor(p.y0 / CS), cx1 = Math.floor(p.x1 / CS), cy1 = Math.floor(p.y1 / CS);
    const w = (cx1 - cx0 + 1) * (CS / Q), h = (cy1 - cy0 + 1) * (CS / Q);
    if (!N.tint) { N.tint = document.createElement('canvas'); N.mask = document.createElement('canvas'); }
    if (N.tint.width !== w || N.tint.height !== h) { N.tint.width = w; N.tint.height = h; N.mask.width = w; N.mask.height = h; }
    N.x0 = cx0 * CS; N.y0 = cy0 * CS; N.w = w; N.h = h;
    const tc = N.tint.getContext('2d'), mc = N.mask.getContext('2d');
    const ti = tc.createImageData(w, h), mi = mc.createImageData(w, h), td = ti.data, md = mi.data;
    const H = post.H, avg = p.tiles > 0 && H > 0 ? H / p.tiles : 0, CW = g.CW, per = CS / Q;
    N.heavy.length = 0;
    for (const c of post.cells.values()) {
      const cx = c.id % CW, cy = (c.id - cx) / CW;
      const d = avg > 0 && c.n > 0 ? (c.u / c.n) / avg : 1;
      let r, gg, b, a;
      if (d >= 1) { r = 255; gg = 52; b = 36; a = 215 * (1 - 1 / Math.pow(d, 0.8)); }
      else { r = 6; gg = 10; b = 20; a = 120 * (1 - d); }
      const m = this.netWeight(c);
      if (m > 1.25 || m < 0.8) N.heavy.push(cx, cy, m);
      const bx = (cx - cx0) * per, by = (cy - cy0) * per;
      for (let j = 0; j < per; j++) {
        const ty = cy * CS + j * Q + 1;
        if (ty >= g.H) break;
        for (let i = 0; i < per; i++) {
          const tx = cx * CS + i * Q + 1;
          if (tx >= W) break;
          const row = ty * W + tx;
          // four of the sixteen tiles of the block decide how much of it is ours
          let k = 0;
          if (own[row] === id) k++;
          if (own[row + 2] === id) k++;
          if (ty + 2 < g.H) { if (own[row + 2 * W] === id) k++; if (own[row + 2 * W + 2] === id) k++; }
          if (!k) continue;
          const o = ((by + j) * w + bx + i) * 4;
          td[o] = r; td[o + 1] = gg; td[o + 2] = b; td[o + 3] = a * k / 4;
          md[o] = 8; md[o + 1] = 13; md[o + 2] = 22; md[o + 3] = 64 * k - 1;
        }
      }
    }
    tc.putImageData(ti, 0, 0); mc.putImageData(mi, 0, 0);
  };
  View.prototype.drawNet = function (ctx, g, z, ox, oy, now) {
    const p = g.human, N = this.net;
    if (!p || !p.post || !p.alive || g.phase !== 'play' || !p.post.cells.size) return;
    // the pixel page (round 11, block 2, point 7): the net's colour only while it is being edited; else
    // the realm shows by its border and the band inside (G.PixMap.overlay), no colour on the land
    if (!N.on && g.lang && G.PixWorld) return;
    if (now - N.at > (N.on ? 300 : 1200) || N.dirty) { N.at = now; N.dirty = false; this.buildNet(g, p); }
    if (!N.w) return;
    for (const e of N.edit) if (now - e[1].at > 2500) N.edit.delete(e[0]);
    const dpr = this.dpr, cw = this.cw, ch = this.ch, CS = G.POST.cell;
    const sx = N.x0 * z + ox, sy = N.y0 * z + oy, sw = N.w * 4 * z, sh = N.h * 4 * z;
    if (sx > cw || sy > ch || sx + sw < 0 || sy + sh < 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (N.on) { ctx.globalAlpha = 0.42; ctx.drawImage(N.mask, sx, sy, sw, sh); }    // a veil over the own colour, so the net reads the same on every colour
    ctx.globalAlpha = N.on ? 1 : 0.4;
    ctx.drawImage(N.tint, sx, sy, sw, sh);
    ctx.globalAlpha = 1;
    if (N.on) {
      // the grid, on its own layer so it can be cut to the shape of the realm
      let lc = N.lines;
      if (!lc) lc = N.lines = document.createElement('canvas');
      if (lc.width !== this.cv.width || lc.height !== this.cv.height) { lc.width = this.cv.width; lc.height = this.cv.height; }
      const l = lc.getContext('2d');
      l.setTransform(dpr, 0, 0, dpr, 0, 0);
      l.globalCompositeOperation = 'source-over';
      l.clearRect(0, 0, cw, ch);
      let k = 1;
      while (CS * k * z < 9) k *= 2;       // zoomed out: a coarser grid, so it never turns into a grey film
      const step = CS * k * z;
      const x0 = Math.max(sx, 0), x1 = Math.min(sx + sw, cw), y0 = Math.max(sy, 0), y1 = Math.min(sy + sh, ch);
      l.beginPath();
      for (let x = sx + Math.ceil((x0 - sx) / step) * step; x <= x1 + 0.5; x += step) { l.moveTo(x, y0); l.lineTo(x, y1); }
      for (let y = sy + Math.ceil((y0 - sy) / step) * step; y <= y1 + 0.5; y += step) { l.moveTo(x0, y); l.lineTo(x1, y); }
      l.strokeStyle = 'rgba(255,255,255,0.5)'; l.lineWidth = 1; l.stroke();
      // where the net is pulled together its meshes get finer and glow, where it is let go they fade
      const hv = N.heavy, cell = CS * z;
      if (cell >= 5) {
        l.beginPath();
        for (let i = 0; i < hv.length; i += 3) {
          const m = hv[i + 2];
          if (m < 1) continue;
          const x = hv[i] * cell + ox, y = hv[i + 1] * cell + oy;
          if (x > cw || y > ch || x + cell < 0 || y + cell < 0) continue;
          const parts = m > 3.2 ? 4 : m > 1.9 ? 3 : 2;
          for (let q = 1; q < parts; q++) {
            const f = q / parts * cell;
            l.moveTo(x + f, y); l.lineTo(x + f, y + cell); l.moveTo(x, y + f); l.lineTo(x + cell, y + f);
          }
        }
        l.strokeStyle = 'rgba(255,214,190,0.75)'; l.lineWidth = 1; l.stroke();
        l.fillStyle = 'rgba(8,14,24,0.5)';
        for (let i = 0; i < hv.length; i += 3) {
          if (hv[i + 2] >= 1) continue;
          const x = hv[i] * cell + ox, y = hv[i + 1] * cell + oy;
          if (x > cw || y > ch || x + cell < 0 || y + cell < 0) continue;
          l.clearRect(x + 1, y + 1, cell - 2, cell - 2);
          l.globalAlpha = Math.min(1, (1 - hv[i + 2]) * 1.2); l.fillRect(x, y, cell, cell); l.globalAlpha = 1;
        }
      }
      l.globalCompositeOperation = 'destination-in';
      l.imageSmoothingEnabled = true;
      l.drawImage(N.mask, sx, sy, sw, sh);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(lc, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = N.brush;
      if (b) {
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.2832);
        ctx.strokeStyle = b.less ? 'rgba(150,200,255,0.9)' : 'rgba(255,170,140,0.95)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
    ctx.restore();
  };

  // Reach rings, kept few (24.11.2026; before every own defence post and air defence always, and
  // every own port while the build card was open): only the building you have picked (`selUnit`,
  // its card is open), and while placing a building
  // the one of that kind with the widest reach, for comparison. The ring of the building being
  // placed itself is drawn by drawGhost. Foreign defence posts still show while fighting their owner.
  // the kinds whose rings all show together (air defence, factory, and since 25.11.2026 ports: how
  // far their merchants sail), each kind on its own
  G.REACH_ALL = function (t) { return t === UT.SAM || t === UT.FACTORY || t === UT.PORT; };
  const REACH_ALL_ZOOM = 1.4;   // rings of all air defences / factories only from 1.4 times the zoom that shows the whole map
  // 13.12.2026 (pixel version): a ring of reach on the busy pixel land gets a dark rim under its
  // dashes and is a little stronger, so it reads on forest, fields and snow alike
  const EL = function () { return !!G.Linien && G.Linien.on(); };   // «Ernster Look»: the lines on the map from src/06z_linien.js
  const ringStroke = function (ctx, main) {
    if (EL()) { G.Linien.rim(ctx, G.Linien.rgb(ctx.strokeStyle), main ? 0.85 : 0.6, main ? 1.4 : 1.1); return; }
    if (PIXV) {
      const ss = ctx.strokeStyle, lw = ctx.lineWidth, a0 = ctx.globalAlpha;
      ctx.strokeStyle = 'rgba(10,16,24,0.45)'; ctx.lineWidth = lw + 2.4; ctx.stroke();
      ctx.strokeStyle = ss; ctx.lineWidth = lw + (main ? 0.6 : 0.3); ctx.globalAlpha = Math.min(1, a0 * 1.35);
      ctx.stroke(); ctx.globalAlpha = a0; ctx.lineWidth = lw; return;
    }
    ctx.stroke();
  };
  // «Langes Spiel», pixel version (27.12.2026): how far an air defence really reaches: the widest of its circles after the
  // rule of the game (Game.samZones); as long as it can stop nothing its range as such. One ring, no signs on it
  // (Lenno: «the circles looked better before»); only: against these weapons of player p
  function samRing(g, u, p, only) { let Z = g.samZones(u, p); if (only) Z = Z.filter(function (q) { return only.some(function (t) { return q.types.indexOf(t) >= 0; }); }); return Z.length ? Z[0].r : only ? 0 : g.samRange(u); }
  // The path of ring c without the stretches inside the rings `near`, worked out exactly (where two rings cross), so
  // the common outline meets cleanly at the crossings; false when nothing of it is left
  function restArcs(ctx, c, near) {
    const cov = [];
    for (const o of near) {
      const dx = o.x - c.x, dy = o.y - c.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d + c.r <= o.r) return false;                    // this ring lies wholly inside the other
      if (d + o.r <= c.r || d < 1e-6) continue;            // the other lies inside this one
      const a = Math.atan2(dy, dx), w = Math.acos(Math.max(-1, Math.min(1, (c.r * c.r + d * d - o.r * o.r) / (2 * c.r * d))));
      let s0 = a - w; s0 -= Math.floor(s0 / 6.283185) * 6.283185;   // 0 .. 2 pi
      const s1 = s0 + 2 * w;
      if (s1 > 6.283185) { cov.push([s0, 6.283185]); cov.push([0, s1 - 6.283185]); } else cov.push([s0, s1]);
    }
    cov.sort(function (p, q) { return p[0] - q[0]; });
    ctx.beginPath();
    let at = 0, any = false;
    for (const iv of cov) {
      if (iv[0] > at) { any = true; ctx.moveTo(c.x + Math.cos(at) * c.r, c.y + Math.sin(at) * c.r); ctx.arc(c.x, c.y, c.r, at, iv[0]); }
      if (iv[1] > at) at = iv[1];
    }
    if (at < 6.283185) { any = true; ctx.moveTo(c.x + Math.cos(at) * c.r, c.y + Math.sin(at) * c.r); ctx.arc(c.x, c.y, c.r, at, 6.283185); }
    return any;
  }
  View.prototype.drawReach = function (ctx, g, z, ox, oy) {
    const h = g.human, cw = this.cw, ch = this.ch;
    if (!h) return;
    const gh = this.ghost && this.ghost.tile >= 0 && this.ghost.type <= UT.CLOAK ? this.ghost : null;
    const reachOf = function (u) {
      if (u.type === UT.DEFENSE) return g.R.defense;
      if (u.type === UT.SAM) return u.cls === 2 ? g.radarRange(u) : RL ? samRing(g, u) : g.samRange(u);
      if (u.type === UT.SILO && u.cls === 1) return g.eco ? g.jetRange(u) : g.airRange(u);
      if (u.type === UT.FACTORY) return g.R.rail;
      if (u.type === UT.PORT && g.hafen) return g.portRange(u.level, g.shipTop(u.level)) * g.S * (g.reach || 1);
      return 0;
    };
    const show = [];
    const sel = this.selUnit && this.selUnit.active !== false && this.selUnit.owner === h ? this.selUnit : null;
    if (sel && reachOf(sel)) show.push(sel);
    // Air defence, factories and ports (25.11.2026): picking one, choosing it in the build bar or just
    // pointing at one with the mouse rings every own one of that kind, so gaps in the cover show.
    // The kinds are kept apart: pointing at a factory shows the factories only. Not when the
    // map is zoomed out almost completely: there the rings would only be a tangle (a picked one
    // still shows its own). On the Earth that is below about a third of a pixel per tile.
    const hov = this.hoverUnit && this.hoverUnit.active !== false && this.hoverUnit.owner === h ? this.hoverUnit : null;
    // 13.12.2026 (pixel version): pointing at a defence post shows its reach; the own ones all of them
    // (gaps show), a foreign one its own ring in its owner's colour (below)
    const allOf = function (t) { return G.REACH_ALL(t) || (PIXV && t === UT.DEFENSE); };
    const hovF = PIXV && this.hoverUnit && this.hoverUnit.active !== false && this.hoverUnit.built && this.hoverUnit.type === UT.DEFENSE && this.hoverUnit.owner !== h ? this.hoverUnit : null;
    // (the small maps of levels and «Änderungen» are seen whole anyway: there always)
    const zoomOk = !!g.lv || z >= Math.min(cw / this.map.W, ch / this.map.H) * REACH_ALL_ZOOM;
    let all = -1;
    if (sel && G.REACH_ALL(sel.type)) all = sel.type;
    else if (gh && G.REACH_ALL(gh.type)) all = gh.type;
    else if (hov && allOf(hov.type)) all = hov.type;
    else if (this.reachKind >= 0 && G.REACH_ALL(this.reachKind)) all = this.reachKind;   // kept after closing the card
    if (all >= 0 && zoomOk) {
      for (const u of h.units) if (u.built && u.type === all && u !== sel) show.push(u);
    } else if (gh) {
      let best = null, br = 0;
      for (const u of h.units) {
        if (!u.built || u.type !== gh.type || u === sel) continue;
        const r = reachOf(u);
        if (r > br) { br = r; best = u; }
      }
      if (best) show.push(best);
    }
    if (hov && all < 0 && allOf(hov.type) && hov !== sel) show.push(hov);   // (zoomed far out: the pointed one alone)
    ctx.save();
    if (hovF) {
      const x = (hovF.x + 0.5) * z + ox, y = (hovF.y + 0.5) * z + oy, r = g.R.defense * z, p = hovF.owner;
      if (r >= 4 && EL()) G.Linien.ring(ctx, x, y, r, p.r + ',' + p.g + ',' + p.b, { fill: 0.09 });
      else if (r >= 4) {
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
        ctx.fillStyle = 'rgba(' + p.r + ',' + p.g + ',' + p.b + ',0.12)'; ctx.fill();
        ctx.setLineDash([8, 6]); ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(' + p.r + ',' + p.g + ',' + p.b + ',0.95)'; ctx.stroke();
        ctx.setLineDash([]); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(10,16,24,0.6)'; ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, 6.2832); ctx.stroke();
      }
    }
    // 30.11.2026: only the picked (or pointed at) one is filled; the reach of all of them is one
    // outline: where rings overlap they join, the arcs inside another ring are left out
    const cs = [];
    for (const u of show) {
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy, r = reachOf(u) * z;
      if (r < 4 || x < -r || y < -r || x > cw + r || y > ch + r) continue;
      const col = u.type === UT.SAM ? '197,139,255' : u.type === UT.PORT ? '140,200,255' : u.type === UT.FACTORY ? '255,214,120' : u.type === UT.DEFENSE && PIXV ? '140,235,170' : '255,255,255';
      cs.push({ x: x, y: y, r: r, col: col, main: u === sel || (!sel && u === hov) });
    }
    for (const c of cs) if (c.main) {
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.2832);
      ctx.fillStyle = 'rgba(' + c.col + ',' + (PIXV ? 0.1 : 0.06) + ')'; ctx.fill();   // calm (30.11.2026, was 0.12; pixel version 0.1)
    }
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i], near = [];
      for (let j = 0; j < cs.length; j++) {
        if (j === i) continue;
        const o = cs[j], dx = o.x - c.x, dy = o.y - c.y, d2 = dx * dx + dy * dy;
        if (d2 < (o.r + c.r) * (o.r + c.r)) near.push(o);
      }
      ctx.setLineDash(c.main ? [8, 6] : [6, 5]); ctx.lineWidth = c.main ? 1.9 : 1.9;   // the others a hair thicker (30.11.2026, was 1.6)
      ctx.strokeStyle = 'rgba(' + c.col + ',' + (c.main ? 0.7 : 0.55) + ')';
      // the picked one keeps its whole ring (30.11.2026), only the others are joined
      if (c.main || !near.length) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.2832); ringStroke(ctx, c.main); if (c.main && EL()) G.Linien.scale(ctx, c.x, c.y, c.r, c.col, 0.85, 0); continue; }
      if (!restArcs(ctx, c, near)) continue;
      ringStroke(ctx, false);
    }
    // «Rework»: how far an airfield's freighters fly, and with that who can be traded with (27.12.2026)
    { const f = !g.eco ? null : sel && sel.type === UT.SILO && sel.cls === 1 ? sel : gh && gh.type === 3.5 ? { x: gh.tile % g.W, y: (gh.tile / g.W) | 0 } : null; if (f) {
      const x = (f.x + 0.5) * z + ox, y = (f.y + 0.5) * z + oy, r = G.LANG.cargoR * g.S * (g.reach || 1) * z; ctx.setLineDash([12, 7]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(140,200,255,0.75)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ringStroke(ctx, true);
      const a = r > ch / 2 ? Math.asin(within((ch * 0.5 - y) / r, -1, 1)) : -1.57, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r; ctx.setLineDash([]); if (EL()) G.Linien.tag(ctx, 'Fracht bis hier', tx, ty, 'own', { mid: true }); else { ctx.font = '600 12px ' + FONT; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,18,30,.75)'; ctx.strokeText('Fracht bis hier', tx, ty - 6); ctx.fillStyle = '#bfe0ff'; ctx.fillText('Fracht bis hier', tx, ty - 6); }
    } }
    // an airfield's fighters: how near a bomber has to pass for them to catch it
    { const f = sel && sel.type === UT.SILO && sel.cls === 1 ? sel : null; if (f && g.rework && (g.eco ? f.air && f.air[UT.FIGHTER] > 0 : f.level >= G.LANG.jagdFrom)) { ctx.setLineDash([2, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,196,92,0.85)'; ctx.beginPath(); ctx.arc((f.x + 0.5) * z + ox, (f.y + 0.5) * z + oy, (g.eco ? g.jetRange(f) * G.WELT.hunt : g.airRange(f) * G.LANG.fighterR) * z, 0, 6.2832); ringStroke(ctx, true); } }
    ctx.setLineDash([]);
    // a foreign defence post only shows its reach while there is fighting with its owner
    const war = new Set();   // (25.12.2026: whom you fight, once; before every building went through all attacks)
    for (const a of h.out) if (a.active && a.tid) war.add(a.tid);
    for (const a of h.inc) if (a.active) war.add(a.a.id);
    if (war.size) for (const u of g.structAt.values()) {
      if (u.type !== UT.DEFENSE || !u.built || !war.has(u.owner.id) || u.owner === h || h.allies.has(u.owner.id) || hid(g, u)) continue;
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy, r = g.R.defense * z;
      if (r < 6 || x < -r || y < -r || x > cw + r || y > ch + r) continue;
      const p = u.owner;
      if (EL()) { G.Linien.ring(ctx, x, y, r, p.r + ',' + p.g + ',' + p.b, { fill: 0.05, soft: true, a: 0.9 }); continue; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(' + p.r + ',' + p.g + ',' + p.b + ',0.05)'; ctx.fill();
      ctx.setLineDash([7, 6]); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  };

  // What a build key is about to place, shown under the mouse pointer: in the player's colour when it
  // can be built there, red when it cannot (too little gold, wrong spot ...). Bombs show their blast.
  // Placing a station (city, port, factory), as OpenFront shows it: the railway network it would join
  // lights up green, and the new tracks to it are drawn faintly. A city or port joins the network
  // of the nearest factory in reach, at its station nearest to the spot (as rebuildRails does); a
  // factory ties in the stations around it. Worked out once per spot (railPath is heavy).
  View.prototype.railPreview = function (ctx, g, z, ox, oy, gh) {
    const W = g.W, h = g.human, key = gh.tile + ':' + gh.type + ':' + g.rails.length;
    let pv = this.railPv;
    if (RL && PW_U) {   // 26.12.2026: the same line as it will be built and drawn (src/06s_schiene.js)
      const k2 = 'r' + key;
      if (!pv || pv.key !== k2) { pv = this.railPv = G.Schiene.plan(g, h, gh.type, gh.tile); pv.key = k2; }
      const w = Math.max(2, 2.6 * z / G.PixWorld.K(g)); ctx.lineJoin = ctx.lineCap = 'round';
      ctx.lineWidth = w; ctx.strokeStyle = 'rgba(51,217,77,0.75)'; for (const e of pv.net) G.Schiene.trace(ctx, g, e.path, z, ox, oy);
      ctx.lineWidth = w + 2; ctx.strokeStyle = 'rgba(12,18,24,0.45)'; for (const p of pv.paths) G.Schiene.trace(ctx, g, p, z, ox, oy);
      ctx.lineWidth = w; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; for (const p of pv.paths) G.Schiene.trace(ctx, g, p, z, ox, oy);
      return;
    }
    if (!pv || pv.key !== key) {
      pv = this.railPv = { key: key, paths: [], net: new Set() };
      const gx = gh.tile % W, gy = (gh.tile / W) | 0, r2 = g.R.rail * g.R.rail;
      const near = [];
      for (const u of g.structAt.values()) {
        if (!u.built || !G.railStop(g, u) || hid(g, u) || (u.owner !== h && !h.allies.has(u.owner.id))) continue;   // as rebuildRails: own and allied stations
        const d = (u.x - gx) * (u.x - gx) + (u.y - gy) * (u.y - gy);
        if (d <= r2) near.push({ u: u, d: d });
      }
      near.sort(function (a, b) { return a.d - b.d || a.u.id - b.u.id; });
      const to = [];
      if (gh.type === UT.FACTORY) { for (let i = 0; i < near.length && to.length < 6; i++) to.push(near[i].u); }
      else {
        // the nearest factory in reach and, of its network, the station nearest to the spot
        const f = near.find(function (e) { return e.u.type === UT.FACTORY; });
        if (f) {
          const seen = new Set([f.u.id]), queue = [f.u];
          for (let i = 0; i < queue.length; i++) for (const e of g.railAdj.get(queue[i].id) || []) {
            pv.net.add(e);
            const o = e.a === queue[i] ? e.b : e.a;
            if (!seen.has(o.id)) { seen.add(o.id); queue.push(o); }
          }
          let best = f.u, bd = f.d;
          for (const e of near) if (seen.has(e.u.id) && e.d < bd) { bd = e.d; best = e.u; }
          to.push(best);
        }
      }
      for (const u of to) { const path = g.railPath(gh.tile, u.tile); if (path) pv.paths.push(path); }
    }
    const zz = z * (g.S || 1), lw = Math.max(2, zz);
    ctx.lineJoin = 'miter'; ctx.lineCap = 'square';
    const line = function (c) {
      ctx.beginPath();
      for (let i = 0; i < c.length; i++) { const x = (c[i] % W + 0.5) * z + ox, y = (((c[i] / W) | 0) + 0.5) * z + oy; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    };
    ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(51,217,77,0.9)';
    for (const e of pv.net) line(e.path.pts || e.path);
    ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (const p of pv.paths) line(p);
  };
  // «Langes Spiel»: the strikes planned with Shift + click (numbered crosshairs, a line from their
  // silo), the silo picked by a tap (a white ring), and while aiming a weapon the reach of every
  // own silo for it (src/07_ui.js, salvoList; src/04c_lang.js, weaponReach)
  View.prototype.drawSalvo = function (ctx, g, z, ox, oy, now) {
    const W = g.W, h = g.human;
    if (!h) return;
    // the planned list, or once fired the strikes still waiting for their start (g.salvoQ)
    let list = this.salvo;
    if ((!list || !list.length) && g.salvoQ && g.salvoQ.length) { list = this.salvoWait || (this.salvoWait = []); list.length = 0; for (const e of g.salvoQ) if (e.p === h.id) list.push(e); }
    const gh = this.ghost, ty = gh && gh.type >= UT.ATOM ? gh.type : this.reachType || -1;   // reachType: a scene shows the circles without a weapon in hand
    if (ty >= 0) {
      const reach = g.weaponReach(ty, g.eco ? h : undefined);
      if (reach < Infinity) {
        ctx.setLineDash([6, 6]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        // every own launcher that can fire it: silos, and submarines with the research for it
        const sub = g.subCan(h, ty);
        for (const u of h.units) if ((u.type === UT.SILO && u.built && !u.cls) || (sub && u.type === UT.WARSHIP && u.cls === 2 && u.ready)) { ctx.beginPath(); ctx.arc((u.x + 0.5) * z + ox, (u.y + 0.5) * z + oy, (g.eco ? g.siloReach(u, ty, h) : reach) * z, 0, 6.2832); if (EL()) { G.Linien.rim(ctx, 'plain', 0.6, 1.1); ctx.setLineDash([6, 6]); } else ctx.stroke(); }
        ctx.setLineDash([]);
      }
    }
    // an atom or hydrogen bomb under a bomber: how far each field's bomber carries it (src/04m_luft.js)
    if (g.eco && gh && (gh.type === UT.ATOM || gh.type === UT.HYDRO)) for (const u of h.units) if (G.isField(u) && u.air) {
      let r = 0; for (const k of [UT.BOMBER, UT.STEALTH]) if (u.air[k] > 0) { const l = g.planesAt(u, k); for (let m = l.length - 1; m > 0; m--) if (l[m] > 0 && G.carries(k, m, gh.type)) r = Math.max(r, g.modelReach(u, k, m)); }
      if (r && EL()) G.Linien.ring(ctx, (u.x + 0.5) * z + ox, (u.y + 0.5) * z + oy, r * z, 'gold', { name: 'Bomber', at: -1.2 });
      else if (r) { ctx.setLineDash([9, 6]); ctx.beginPath(); ctx.arc((u.x + 0.5) * z + ox, (u.y + 0.5) * z + oy, r * z, 0, 6.2832); ctx.strokeStyle = 'rgba(10,16,24,.5)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,196,92,.9)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); }
    }
    // «Rework», the hangar: how far the chosen plane flies, and where planes can go
    const isPl = g.eco && gh && G.isPlane(gh.type), mv = isPl && this.airMove;   // (mv: a plane taken on a field, src/07p_einsatz.js: every other field says whether it has room)
    if (isPl) {
      const ty2 = gh.type, ring = (u, m, col) => {
        const r = g.modelReach(u, ty2, m), one = (v, k) => { if (EL()) { G.Linien.ring(ctx, (v.x + 0.5) * z + ox, (v.y + 0.5) * z + oy, k * z, 'plain', { a: 0.75, soft: v !== u }); return; } ctx.beginPath(); ctx.arc((v.x + 0.5) * z + ox, (v.y + 0.5) * z + oy, k * z, 0, 6.2832); ctx.strokeStyle = 'rgba(10,16,24,.5)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); };
        one(u, r); if (gh.silo === u) for (const v of g.tankers(u, r)) one(v, r * G.WEITE.tank);   // round another own field a tanker lets it fly on (src/04s_weite.js)
      };
      ctx.setLineDash([9, 6]);
      for (const u of h.units) if (G.isField(u)) {
        const here = u.air && u.air[ty2] > 0;
        if (mv && u.id !== mv.s) {
          let n = u.airOut | 0; if (u.air) for (const k of G.AIR_KINDS) n += u.air[k] | 0; const from = h.units.find((v) => v.id === mv.s), away = from ? g.deckWhy(u, ty2) || g.moveWhy(from, u, ty2, mv.m) : '', room = away ? 0 : g.airSlots(u) - n, col = room > 0 ? '#7ee787' : '#9aa4b2', x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy, r = Math.max(16, z * 3.4);
          if (EL()) { const c = room > 0 ? 'ok' : 'dim'; G.Linien.box(ctx, x, y, r, c); G.Linien.tag(ctx, away ? g.deckWhy(u, ty2) ? 'geht nicht' : 'zu weit' : room > 0 ? room + ' frei' : 'voll', x, y - r - 12, c, { mid: true }); continue; }
          ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.strokeStyle = 'rgba(10,16,24,.6)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
          ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const s = away ? g.deckWhy(u, ty2) ? 'geht nicht' : 'zu weit' : room > 0 ? room + ' frei' : 'voll'; ctx.lineWidth = 4; ctx.strokeStyle = '#0b1016'; ctx.strokeText(s, x, y - r - 11); ctx.fillStyle = col; ctx.fillText(s, x, y - r - 11);
          ctx.setLineDash([9, 6]);
        } else if (this.siloSel ? u.id === this.siloSel : here) ring(u, this.siloSel && this.siloMk || g.fieldMk(u, ty2), 'rgba(255,255,255,.75)');
      }
      ctx.setLineDash([]);
    }
    if (this.siloSel) {
      const s = h.units.find((u) => u.id === this.siloSel);
      if (s && EL()) G.Linien.box(ctx, (s.x + 0.5) * z + ox, (s.y + 0.5) * z + oy, Math.max(12, z * 3), 'plain');
      else if (s) { ctx.beginPath(); ctx.arc((s.x + 0.5) * z + ox, (s.y + 0.5) * z + oy, Math.max(12, z * 3), 0, 6.2832); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); }
    }
    // «Rework»: a bomber over several goals: its way, and a number at each (src/04t_bomber.js)
    const go = g.eco ? this.goals : null, gf = go && g.fieldBy(h, go.from);
    if (gf) {
      const way = g.goalWay(gf, go.list).list, X = (t) => (t % W + 0.5) * z + ox, Y = (t) => (((t / W) | 0) + 0.5) * z + oy;
      if (EL()) { G.Linien.way(ctx, [[(gf.x + 0.5) * z + ox, (gf.y + 0.5) * z + oy]].concat(way.map((t) => [X(t), Y(t)])), 'gold', 0.95, { now: now }); way.forEach((t, i) => { G.Linien.aim(ctx, X(t), Y(t), 11, 'gold'); G.Linien.num(ctx, i + 1, X(t) + 21, Y(t) - 13, 'gold'); }); }
      else { ctx.beginPath(); ctx.moveTo((gf.x + 0.5) * z + ox, (gf.y + 0.5) * z + oy); for (const t of way) ctx.lineTo(X(t), Y(t));
      ctx.setLineDash([]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,16,24,.5)'; ctx.stroke(); ctx.setLineDash([9, 7]); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd36e'; ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      way.forEach((t, i) => { ctx.beginPath(); ctx.arc(X(t), Y(t), 11, 0, 6.2832); ctx.fillStyle = '#ffd36e'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1405'; ctx.stroke(); ctx.fillStyle = '#1b1405'; ctx.fillText(String(i + 1), X(t), Y(t) + 0.5); }); }
    }
    if (!list || !list.length) return;
    ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < list.length; i++) {
      const e = list[i], x = (e.t % W + 0.5) * z + ox, y = (((e.t / W) | 0) + 0.5) * z + oy, r = 10;
      const s = h.units.find((u) => u.id === e.s);
      if (EL()) {
        const c = e.late > 0 ? 'fire' : 'gold', at = [[x, y]]; if (e.l) for (const t of e.l) at.push([(t % W + 0.5) * z + ox, (((t / W) | 0) + 0.5) * z + oy]);
        if (s) G.Linien.way(ctx, [[(s.x + 0.5) * z + ox, (s.y + 0.5) * z + oy], at[0]], c, 0.7, { cut: 13 }); G.Linien.way(ctx, at, c, 0.7, { cut: 13 }); for (const q of at) G.Linien.aim(ctx, q[0], q[1], q === at[0] ? r : 7, c);
        G.Linien.tag(ctx, String(i + 1), x + r, y - r - 8, c, { sub: e.late > 0 ? '+' + Math.ceil(e.late / 10) + ' s' : '' }); continue;
      }
      if (s) { ctx.beginPath(); ctx.moveTo((s.x + 0.5) * z + ox, (s.y + 0.5) * z + oy); ctx.lineTo(x, y); ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(255,220,120,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]); }
      if (e.l) { let a = x, b = y; for (const t of e.l) { const X = (t % W + 0.5) * z + ox, Y = (((t / W) | 0) + 0.5) * z + oy; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(X, Y); ctx.moveTo(X + 7, Y); ctx.arc(X, Y, 7, 0, 6.2832); ctx.strokeStyle = 'rgba(255,220,120,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); a = X; b = Y; } }   // the further goals of a bomber
      // a target that lands later (its launcher has to reload first) is orange and says by how much
      const late = e.late > 0, col = late ? '#ff9a4a' : '#ffd36e', lab = String(i + 1) + (late ? ' +' + Math.ceil(e.late / 10) + ' s' : '');
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.moveTo(x - r - 4, y); ctx.lineTo(x + r + 4, y); ctx.moveTo(x, y - r - 4); ctx.lineTo(x, y + r + 4);
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'left';
      ctx.lineWidth = 3; ctx.strokeStyle = '#0b1016'; ctx.strokeText(lab, x + r + 3, y - r - 6); ctx.fillStyle = col; ctx.fillText(lab, x + r + 3, y - r - 6);
      ctx.textAlign = 'center';
    }
  };
  View.prototype.drawGhost = function (ctx, g, z, ox, oy, now) {
    const gh = this.ghost, W = g.W, R = g.R, h = g.human;
    if (gh.tile < 0 || !h) return;
    const x = (gh.tile % W + 0.5) * z + ox, y = (((gh.tile / W) | 0) + 0.5) * z + oy;
    const s = within(9 + z * 3.4, 20, 32) * 1.25, t = gh.type, bad = !gh.ok;
    const brr = t >= UT.ATOM && t !== UT.MIRV && t !== UT.WARHEAD ? G.blastR(R, t) : [0, 0], rout = brr[1], rin = brr[0];
    if (t >= UT.ATOM) {
      // a bomb from a silo: the full picture while you are still choosing the target. The flight path
      // from the silo (red where hostile air defence reaches it), the blast, and every air defence in
      // sight with its reach: the enemy's in violet, your own and your allies' in green.
      const keep = this.aim;
      this.aim = { tile: gh.tile, type: t, ok: gh.ok, silo: gh.silo || null };
      this.drawAim(ctx, g, z, ox, oy, now);
      this.aim = keep;
    } else if (rout) {
      telegraph(ctx, x, y, rin * z, rout * z, bad ? '200,208,216' : REL.aim, now);
    } else if (t <= UT.CLOAK) {
      if (!bad && g.bahn !== undefined && (G.isStation(t) || (g.eco && t === UT.SILO && gh.cls === 1))) this.railPreview(ctx, g, z, ox, oy, gh);
      // what the building would cover: a defence post its stretch of border, an air defence its sky
      const reach = t === UT.DEFENSE ? R.defense : RL && (t === UT.SAM || t === 4.5 || t === 4.3) ? samRing(g, { level: 1, cls: t === 4.5 ? 1 : t === 4.3 ? 3 : 0, owner: h, tile: gh.tile }) : RL && t === 4.7 ? g.radarRange({ level: 1, owner: h, tile: gh.tile }) : t === UT.SAM ? g.samRange({ level: 1 }) : t === UT.PORT && g.hafen ? G.HAFEN.ships[0].range * g.S * (g.reach || 1) : 0;
      if (reach && !bad && EL()) G.Linien.ring(ctx, x, y, reach * z, t === UT.DEFENSE ? 'ok' : 'own', { fill: 0.07 });
      else if (reach && !bad) {
        ctx.beginPath(); ctx.arc(x, y, reach * z, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
      }
      // Railways: a factory ties in every station (city, port, factory) within its reach, and a
      // new city or port is tied to a factory in reach. Shown before the building is placed.
      if (t === UT.FACTORY || t === UT.CITY || t === UT.PORT) {
        const gx = gh.tile % W, gy = (gh.tile / W) | 0, rr = R.rail * R.rail;
        if (t === UT.FACTORY && EL()) G.Linien.ring(ctx, x, y, R.rail * z, 'gold', { fill: 0.05 });
        else if (t === UT.FACTORY) {
          ctx.beginPath(); ctx.arc(x, y, R.rail * z, 0, 6.2832);
          ctx.fillStyle = 'rgba(255,214,120,.06)'; ctx.fill();
          ctx.setLineDash([8, 6]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,214,120,.85)'; ctx.stroke(); ctx.setLineDash([]);
        }
        // a city or port: only the nearest factory in reach it would join is marked (24.11.2026;
        // before every factory in reach with a line). A factory: its stations only when the rail
        // preview above does not already draw the tracks to them.
        ctx.lineWidth = 2; ctx.strokeStyle = g.bahn && t !== UT.FACTORY ? 'rgba(99,211,145,.95)' : 'rgba(255,214,120,.9)';
        const link = function (u) {
          const ux = (u.x + 0.5) * z + ox, uy = (u.y + 0.5) * z + oy;
          if (EL()) { G.Linien.way(ctx, [[x, y], [ux, uy]], 'ok', 0.9, { soft: true }); G.Linien.box(ctx, ux, uy, s / 2 + 2, 'ok'); return; }
          ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ux, uy); ctx.stroke(); ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(ux, uy, s / 2 + 2, 0, 6.2832); ctx.stroke();
        };
        if (!bad && t !== UT.FACTORY) {
          let best = null, bd = rr + 1;
          for (const u of h.units) {
            if (!u.built || u.type !== UT.FACTORY) continue;
            const dx = u.x - gx, dy = u.y - gy, d = dx * dx + dy * dy;
            if (d <= rr && d < bd) { bd = d; best = u; }
          }
          if (best) link(best);
        } else if (!bad && g.bahn === undefined) for (const u of h.units) {
          if (!u.built || !G.railStop(g, u)) continue;
          const dx = u.x - gx, dy = u.y - gy;
          if (dx * dx + dy * dy <= rr) link(u);
        }
      }
      // the room this building keeps free around itself
      ctx.beginPath(); ctx.arc(x, y, R.structDist * (g.eco && (t === UT.DEFENSE || (t > 3 && t < 5) || t === UT.SILO || t === UT.SAM) ? G.WEITE.room[2] : 1) * z, 0, 6.2832);
      if (EL()) G.Linien.rim(ctx, bad ? 'foe' : 'plain', 0.5, 1); else { ctx.setLineDash([4, 5]); ctx.lineWidth = 1.2; ctx.strokeStyle = bad ? 'rgba(255,120,110,.7)' : 'rgba(255,255,255,.55)'; ctx.stroke(); ctx.setLineDash([]); }
    }
    // a dark rim first, so the marker stands out on any colour of land
    ctx.beginPath(); ctx.arc(x, y, s / 2 + 3, 0, 6.2832);
    ctx.fillStyle = 'rgba(13,20,27,.85)'; ctx.fill();
    shape(ctx, t <= UT.CLOAK ? t : UT.CITY, x, y, s / 2);
    ctx.fillStyle = EL() ? bad ? '#8c2f25' : '#22292c' : bad ? '#e02a20' : h.cssD; ctx.fill();
    ctx.lineWidth = EL() ? 1.4 : 2; ctx.strokeStyle = bad ? '#ffd0cb' : '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff';
    glyph(ctx, gh.icon, x, y, s * 0.62);
    if (EL()) { const b = G.Linien.tag(ctx, gh.text, x, y + s / 2 + 18, bad ? 'foe' : 'plain', { mid: true, big: true, bad: bad }); if (gh.earn) G.Linien.tag(ctx, gh.earn, x, b[1] + b[3] + 14, 'gold', { mid: true, big: true }); return; }
    // the label on a pill: name and price, or the reason it cannot be built
    ctx.font = '700 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(gh.text).width + 16, ty = y + s / 2 + 18;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - tw / 2, ty - 11, tw, 22, 11); else ctx.rect(x - tw / 2, ty - 11, tw, 22);
    ctx.fillStyle = bad ? 'rgba(150,24,18,.95)' : 'rgba(13,20,27,.9)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(gh.text, x, ty + 0.5);
    if (gh.earn) {   // what it will bring a second (26.12.2026), on a pill of its own, larger
      ctx.font = '700 16px ' + FONT;
      const ew = ctx.measureText(gh.earn).width + 22, ey = ty + 27;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - ew / 2, ey - 14, ew, 28, 14); else ctx.rect(x - ew / 2, ey - 14, ew, 28);
      ctx.fillStyle = 'rgba(13,20,27,.92)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
      ctx.fillStyle = '#ffd95a'; ctx.fillText(gh.earn, x, ey + 0.5);
    }
  };

  // Railways: a gravel bed, sleepers and two rails once you are close enough; a plain line from far away.
  // The line a track is drawn along and a train rides on: the straight stretches of the route
  // with every bend rounded off into a curve, as a chain of points in tile coordinates. Each
  // point also knows which step of the route (`ps`) it stands for, so a train at step 17.4 of
  // its route can be put exactly on the drawn rail instead of beside it.
  function railGeo(e, W) {
    const path = e.path;
    if (e.geo && e.geo.of === path) return e.geo;
    const c = path.pts || path, n = c.length, px = [], py = [], idx = [0];
    for (let i = 0; i < n; i++) { px.push(c[i] % W); py.push((c[i] / W) | 0); }
    for (let i = 1; i < n; i++) idx.push(idx[i - 1] + Math.max(Math.abs(px[i] - px[i - 1]), Math.abs(py[i] - py[i - 1])));
    const xs = [px[0]], ys = [py[0]], ps = [0];
    for (let i = 1; i < n - 1; i++) {
      const ax = px[i] - px[i - 1], ay = py[i] - py[i - 1], bx = px[i + 1] - px[i], by = py[i + 1] - py[i];
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
      const r = Math.min(2.2, la * 0.45, lb * 0.45);                  // corners are right angles, eased only a touch
      const x0 = px[i] - ax / la * r, y0 = py[i] - ay / la * r, x1 = px[i] + bx / lb * r, y1 = py[i] + by / lb * r;
      const p0 = idx[i] - r * (idx[i] - idx[i - 1]) / la, p1 = idx[i] + r * (idx[i + 1] - idx[i]) / lb;
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, u = 1 - t;
        xs.push(u * u * x0 + 2 * u * t * px[i] + t * t * x1); ys.push(u * u * y0 + 2 * u * t * py[i] + t * t * y1);
        ps.push(p0 + (p1 - p0) * t);
      }
    }
    xs.push(px[n - 1]); ys.push(py[n - 1]); ps.push(idx[n - 1]);
    e.geo = { of: path, xs: xs, ys: ys, ps: ps, scale: idx[n - 1] > 0 ? (path.length - 1) / idx[n - 1] : 1 };
    return e.geo;
  }
  // Where on the drawn rail is step `f` of the route?  Returns x, y and the direction of the rail there.
  function railAt(geo, f, out) {
    const ps = geo.ps, xs = geo.xs, ys = geo.ys, q = f / geo.scale;
    let lo = 0, hi = ps.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ps[m] <= q) lo = m; else hi = m; }
    const d = ps[hi] - ps[lo], t = d > 0 ? within((q - ps[lo]) / d, 0, 1) : 0;
    out.x = xs[lo] + (xs[hi] - xs[lo]) * t; out.y = ys[lo] + (ys[hi] - ys[lo]) * t;
    out.a = Math.atan2(ys[hi] - ys[lo], xs[hi] - xs[lo]);
    return out;
  }

  // Railways are part of the close view only. From afar the map shows land, borders and names;
  // tracks fade in as one zooms into a region (OpenFront does the same). The player's own network
  // and that of allies is drawn clearly, with a light core; everybody else's stays a thin grey line.
  // Railways as OpenFront draws them (its source, 23.11.2026): fading in from zoom 1, full at 3;
  // a line one tile wide through the middles of the tiles, square at the corners; from zoom 6 a
  // track: two rails of a third of a tile on the edges and a sleeper in the middle of every tile.
  // Colour: other people's in a dark shade of their colour, your own grey.
  const RAIL_MIN = 1, RAIL_FULL = 3, RAIL_DETAIL = 6;
  View.prototype.drawRails = function (ctx, g, z, ox, oy) {
    const rails = g.rails, zz = z * (g.S || 1);               // zoom in OpenFront's tiles (drawStructures)
    if (!rails.length || zz <= RAIL_MIN) return;
    const fade = within((zz - RAIL_MIN) / (RAIL_FULL - RAIL_MIN), 0, 1), h = g.human;
    const W = g.W, x0 = -ox / z - 2, y0 = -oy / z - 2, x1 = (this.cw - ox) / z + 2, y1 = (this.ch - oy) / z + 2;
    const detail = zz >= RAIL_DETAIL, q = zz / 3, hw = zz / 2;   // one of their tiles wide: zz pixels
    // round 7: the pixel landscape fades nothing in (no half tones): its tracks and roads whole from
    // zoom 2 on, none further out
    if (PIXEL && PW_U && zz < 2) return;
    ctx.globalAlpha = PIXEL && PW_U ? 1 : fade;
    TRK.length = 0; trkMs = 0;
    for (const e of rails) {
      if (e.x1 < x0 || e.x0 > x1 || e.y1 < y0 || e.y0 > y1) continue;
      if (hid(g, e.a) || hid(g, e.b)) continue;   // a track would give a hidden station away
      const o = e.a.owner, c = e.path.pts || e.path, n = c.length;
      const col = o === h ? '#bfbfbf' : o.cssR2 || (o.cssR2 = 'rgb(' + Math.round(o.r * 0.55) + ',' + Math.round(o.g * 0.55) + ',' + Math.round(o.b * 0.55) + ')');
      ctx.fillStyle = col; ctx.strokeStyle = col;
      // round 7: the pixel landscape draws its own track (with curves) at the middle and far stage too,
      // not OpenFront's line with square corners
      if (PIXEL && PW_U) {
        // round 11, block 4 (point 18): at the middle stage no road and no dark bed, only the track's fine line (trackPix)
        // (feedback on the new block 3: no stubs of road ending in nothing: in the modern town a road beside
        // the track only where the route really joins two towns, not to a factory or a port)
        // (13.12.2026, Blackout: «only one track, not one there and one back»: the road beside the track
        // had nearly the grey of the rails and read as a second track; today's towns get none)
        if (G.PIX_STYLE.era === 'mittelalter') roadPix(ctx, e, c, n, W, z, Math.round(ox * this.dpr) / this.dpr, Math.round(oy * this.dpr) / this.dpr, g, this.dpr);
        TRK.push(e); continue;
      }
      if (!detail) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = (c[i] % W + 0.5) * z + ox, y = (((c[i] / W) | 0) + 0.5) * z + oy;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.lineWidth = zz; ctx.lineJoin = 'miter'; ctx.lineCap = 'square'; ctx.stroke();
        continue;
      }
      // the track, straight run by straight run: two rails along it and a sleeper on every tile
      if (PIXEL && PW_U && RL) { TRK.push(e); continue; }   // («Rework»: the rails alone, no road beside them)
      if (PIXEL && PW_U) { roadPix(ctx, e, c, n, W, z, Math.round(ox * this.dpr) / this.dpr, Math.round(oy * this.dpr) / this.dpr, g, this.dpr); TRK.push(e); continue; }   // the pixel landscape: a road beside the rails, the track after all roads (round 5)
      if (PIXEL) { railPix(ctx, c, n, W, z, ox, oy, zz); continue; }
      for (let i = 1; i < n; i++) {
        const ax = c[i - 1] % W, ay = (c[i - 1] / W) | 0, bx = c[i] % W, by = (c[i] / W) | 0;
        const mx = (Math.min(ax, bx) + 0.5) * z + ox, my = (Math.min(ay, by) + 0.5) * z + oy;
        if (ay === by) {
          const len = Math.abs(bx - ax) * z;
          ctx.fillRect(mx - hw, my - hw, len + zz, q); ctx.fillRect(mx - hw, my + hw - q, len + zz, q);
          for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) ctx.fillRect((x + 0.5) * z + ox - q / 2, my - q / 2, q, q);
        } else {
          const len = Math.abs(by - ay) * z;
          ctx.fillRect(mx - hw, my - hw, q, len + zz); ctx.fillRect(mx + hw - q, my - hw, q, len + zz);
          for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) ctx.fillRect(mx - q / 2, (y + 0.5) * z + oy - q / 2, q, q);
        }
      }
    }
    // round 8, Phase 4 (review 7: «the streets partly mauve, partly grey»): the realms' overlay (tint,
    // borders, fog) once more over the page's roads, which came after it: one colour on a road's whole
    // length, in a town (the plan's asphalt, under the overlay) and between towns
    if (ROADCLIP.p) { const t = ROADCLIP.tf; ctx.save(); ctx.setTransform(t[0], 0, 0, t[0], t[1], t[2]); ctx.clip(ROADCLIP.p); G.PixWorld.reOverlay(ctx); ctx.restore(); ROADCLIP.p = null; }
    if (RL && TRK.length && G.PIX_STYLE.era !== 'mittelalter') {
      const K = G.PixWorld.K(g), lv = G.PixWorld.artStage(K, z, this.dpr), k0 = z * this.dpr / K, X = Math.round(ox * this.dpr), Y = Math.round(oy * this.dpr);
      ctx.save(); ctx.setTransform(k0, 0, 0, k0, X, Y);
      if (!lv) for (const e of TRK) eachEnd(pixRailGeo(e, g), e, K, z, ox, oy, function (E, u, kd) { G.Schiene.station(ctx, E, kd, u.owner); });
      G.Schiene.tracks(ctx, g, TRK, lv, 1 / k0, NOW);
      ctx.restore(); TRK.length = 0;
    }
    for (const e of TRK) { trackPix(ctx, e, g, z, Math.round(ox * this.dpr) / this.dpr, Math.round(oy * this.dpr) / this.dpr, this.dpr); }
    TRK.length = 0;
    ctx.globalAlpha = 1;
  };
  const TRK = [], ROADCLIP = { p: null, tf: null };

  // Pixel style (doku/stil.md): the track seen from above in the palette's colours, at the map's
  // scale: grey ballast, a brown sleeper across every tile, two dark rails.
  // A dirt road on the art pixel grid (plan «Songs of Conquest», doku/stil.md): 5 art pixels wide, a
  // darker rim, two lighter ruts; the colours of the buildings' trodden earth (G.PIXMAP.dirtC).
  // The pixel landscape (round 2, plan «Songs of Conquest»): where the rails run, a narrow dirt road
  // (3 art pixels) beside them, gently curved (the corners rounded, a slow wave fixed by the place,
  // never chance), its rim a band of mixed pixels into the grass; between towns from picture C on a
  // wider road of light stone. The rails stay their own thin line (sleepers and a rail) on the tile
  // centres, where the trains run. The shapes are worked out once per path and stage and kept.
  const ROADS = new WeakMap(), ROADV = new Set(), RSIDE = new WeakMap();   // RSIDE (round 8): a route's road side along its line, for the routes sharing it   // ROADV: the shapes now in use (round 5: the track looks for its level crossings)
  // ---------------------------------------------------------------- round 5: the track of the pixel landscape
  // The rail of the game (railGeo) runs through the middles of the tiles, in a town along its avenue
  // and under its blocks. The pixel page draws it on a bed of its own beside the roads: outside on
  // the game's line (the road runs beside it, roadShape), in a town along the town's rail strip
  // (G.PixMap.plan: y −3..1 across, x −3..1 down, from the middle of its tile) to its station at the
  // edge of the centre; at a yard (factory, port ...) the track ends at the yard's edge. Between the
  // town's edge and the game's line a short link runs round the outside of the town. Each point of
  // the drawn line knows the step of the route it stands for (ps), so the trains ride on it
  // (drawTrainPix). Only the picture changes, never the route.
  const TGEO = new WeakMap();
  function planOf(u) {
    const kd = u && PD.kindOf(u);
    if (!kd || !G.PixMap || !G.PixMap.plan) return null;
    const st = G.pixStage(u), KD = G.PixWorld.KIND[kd] || 0;   // (round 10: a modern town by its stage alone)
    return { pl: G.PixMap.plan(KD, kd === 'city' ? (G.PIX_STYLE.era === 'mittelalter' ? st + 8 * railDirs(u) : st + 8 * G.pixCityVar(u)) : st), city: kd === 'city', off: G.PixWorld.placeOf ? G.PixWorld.placeOf(u) : null, fac: kd === 'factory' && st >= 2 ? st : -1 };
  }
  G.pixPlanOf = planOf;   // (for the tests: the plan of a building as the page draws it)
  // round 8 (test/pixfehler.js): the shapes of a route's track and road at the near stage, as drawn
  // (the sets of art pixels kept while G.pixTest is set; the roads first, the tracks cross them)
  G.pixDbg = {
    road: function (e, g) { const c = e.path.pts || e.path, big = e.a.type === UT.CITY && e.b.type === UT.CITY && e.a.level >= 5 && e.b.level >= 5; return roadShape(e, c, g.W, G.PixWorld.K(g), 0, big, g.map.feat); },
    track: function (e, g) { return trackShape(e, g, 0); },
    geo: function (e, g) { return pixRailGeo(e, g); },
    tsets: function (e) { return TSETS.get(e); },
    rsets: function (e) { return RSETS.get(e); }
  };
  // the directions in which rails leave a town (1 east, 2 west, 4 south, 8 north), from the game's routes
  const RDIRS = new WeakMap();
  function railDirs(u) {
    const g = G.debug && G.debug.game;
    if (!g || !g.rails) return 0;
    let c = RDIRS.get(g);
    const stg = G.pixStage(u);   // (round 6: the side depends on the town's size; again when a town grows)
    // (review 6.3: a route removed and another built kept the count, the town's side stayed unknown and its
    // station got a buffer stop on the line) also when the last route is another one
    if (!c || c.n !== g.rails.length || c.last !== g.rails[g.rails.length - 1] || (c.st.has(u.y * g.W + u.x) && c.st.get(u.y * g.W + u.x) !== stg)) {
      c = { n: g.rails.length, last: g.rails[g.rails.length - 1], m: new Map(), st: new Map() };
      const W = g.W;
      for (const e of g.rails) {
        const p = e.path.pts || e.path;
        if (p.length < 2) continue;
        // round 6: the side by which the route leaves the town's square (the drawing eases it out there, easePath)
        const K = G.PixWorld.K(g);
        for (const [s, rev] of [[e.a, false], [e.b, true]]) { const sk = s.y * W + s.x; c.m.set(sk, (c.m.get(sk) || 0) | exitDir(p, W, s, K, rev)); c.st.set(sk, G.pixStage(s)); }
      }
      RDIRS.set(g, c);
    }
    // (round 8, review grob 1: by the town's field, not its id: a town that grows to the next stage is
    // a new unit for a tick while the route still names the old one; by id it had no direction for that
    // tick, its tile was made with the station on the other side and stayed so)
    // and, from bit 4, a variant by the place (villages and towns differ; round 6: their form, G.PixMap.plan)
    let v = (Math.imul(u.x, 0x27d4eb2d) ^ Math.imul(u.y, 0x165667b1)) >>> 0;   // (review 6: neighbours had the same form; a mixed hash of the place)
    v ^= v >>> 15; v = Math.imul(v, 0x2c1b3c6d) >>> 0; v ^= v >>> 12;
    return (c.m.get(u.y * g.W + u.x) || 0) | ((v & 7) << 4) | townForm(g, u, v);   // (round 6: 8 variants; round 7: the form)
  }
  // Round 7: the form of a town from its place (G.PixMap.plan, doku/stil.md «Runde 7»), as bits from 7 on
  // (st + 8 · this): 3 bits the form (1 main street, 2 grid, 3 ring, 4 T, 5 along the water), 1 bit its
  // axis (down), 1 bit its side (the water south or east). Water (sea, lake, river) within three tiles
  // makes a town along it, else the place picks one of the four. G.PIX_FORMS (a Map 'x,y' → [form,
  // axis, side]) can set it, for a scene that shows them side by side. Only the picture.
  const FORMC = new WeakMap();
  function townForm(g, u, v) {
    const ov = G.PIX_FORMS && G.PIX_FORMS.g === g && G.PIX_FORMS.get(u.x + ',' + u.y);
    if (ov) return (ov[0] << 7) | ((ov[1] || 0) << 10) | ((ov[2] || 0) << 11);
    const f = FORMC.get(u);
    if (f && f.x === u.x && f.y === u.y) return f.v;
    const map = g.map, W = g.W, H = g.H, land = map.land, feat = map.feat;
    let n = 0, so = 0, e = 0, w = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const x = u.x + dx, y = u.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H || (!dx && !dy)) continue;
      const t = y * W + x;
      if (land[t] && !(feat && (feat[t] & 3))) continue;
      if (dy < 0) n++; if (dy > 0) so++; if (dx < 0) w++; if (dx > 0) e++;
    }
    let r;
    if (n + so + e + w >= 6) { const ax = n + so >= e + w ? 0 : 1; r = (5 << 7) | (ax << 10) | ((ax ? e > w : so > n) ? 1 << 11 : 0); }
    // (round 8, Phase 5: a main street runs across, along the station: down, the station stood out three
    // cells across it, the town could not be twice as long as wide within the gap to the next town)
    else { const fm = 1 + ((v >>> 3) & 3); r = (fm << 7) | ((fm === 1 ? 0 : (v >>> 5) & 1) << 10); }
    FORMC.set(u, { x: u.x, y: u.y, v: r });
    return r;
  }
  G.pixRailDirs = railDirs;
  // round a polyline's corners as railGeo does (quadratic, radius at most 2.2 tiles)
  // the angle a polyline turns by at its point i (radians)
  function turn(px, py, i) {
    const a = Math.atan2(py[i] - py[i - 1], px[i] - px[i - 1]), b = Math.atan2(py[i + 1] - py[i], px[i + 1] - px[i]);
    let d = Math.abs(b - a);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return d;
  }
  function roundLine(px, py, idx, rmax) {
    const n = px.length, xs = [px[0]], ys = [py[0]], ps = [idx[0]];
    for (let i = 1; i < n - 1; i++) {
      const ax = px[i] - px[i - 1], ay = py[i] - py[i - 1], bx = px[i + 1] - px[i], by = py[i + 1] - py[i];
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      if (la < 1e-6 || lb < 1e-6) continue;
      if (turn(px, py, i) < 0.06) { xs.push(px[i]); ys.push(py[i]); ps.push(idx[i]); continue; }   // (round 8: a point on a straight: no curve, its neighbours' curves may use its legs)
      // (round 7: a gentle bend next door takes little of the leg between: the curve may use more of it)
      // (review 7.2: a reversal where both curves took 0.75 and 0.45 of one leg) the two corners of a leg
      // share it: a sharp one next to a gentle one takes 0.75, the gentle one 0.25, else each 0.45
      const me = turn(px, py, i) < 0.5, share = function (j) { if (j < 1 || j > n - 2) return 0.8; if (turn(px, py, j) < 0.06) return 0.95; const o = turn(px, py, j) < 0.5;   // (round 8: a point on a straight next door needs none of the leg: a knick at a junction)
      return o && !me ? 0.75 : me && !o ? 0.25 : 0.45; };
      const fa = share(i - 1), fb = share(i + 1);
      const rm = rmax && rmax[i] !== undefined ? rmax[i] : 3.2, qa = Math.min(rm, la * fa), qb = Math.min(rm, lb * fb);   // (round 6: wider curves, no hard 45° piece)
      // round 8 (a short leg at a yard: the first step off the straight only 3 long): at a route's end the
      // long leg's side may begin the curve further out (up to 1.6 times), so it leaves the straight gently
      const end = i === 1 || i === n - 2, ra = Math.min(qa, (end ? 1.6 : 1) * qb), rb = Math.min(qb, (end ? 1.6 : 1) * qa);
      // round 9, Phase 1 (doku/stil.md «Bogenradius»): a circular arc tangent to both legs (equal tangents,
      // the shorter one), no quadratic curve: its radius was 0.7 of the tangent in the middle
      const tq = Math.min(ra, rb), ux = ax / la, uy = ay / la, vx = bx / lb, vy = by / lb, th = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy)));
      const x0 = px[i] - ux * tq, y0 = py[i] - uy * tq, rad = tq / Math.tan(th / 2), sd = ux * vy - uy * vx > 0 ? 1 : -1;
      const cxa = x0 - uy * sd * rad, cya = y0 + ux * sd * rad, a0 = Math.atan2(y0 - cya, x0 - cxa);
      const p0 = idx[i] - tq * (idx[i] - idx[i - 1]) / la, p1 = idx[i] + tq * (idx[i + 1] - idx[i]) / lb, nk = Math.max(4, Math.ceil(th / 0.06));
      for (let k = 0; k <= nk; k++) { const t = k / nk, a = a0 + sd * th * t; xs.push(cxa + rad * Math.cos(a)); ys.push(cya + rad * Math.sin(a)); ps.push(p0 + (p1 - p0) * t); }
    }
    xs.push(px[n - 1]); ys.push(py[n - 1]); ps.push(idx[n - 1]);
    return { xs: xs, ys: ys, ps: ps };
  }
  // the end of a route at a building with a plan: the drawn points from the building outward, and
  // the index of the first point of the route outside its square (px, py, idx from that end)
  function endFix(px, py, idx, u, K, eased) {
    const P = planOf(u);
    if (!P || !P.pl) return null;
    const ox = P.off ? P.off[0] / K : 0, oy = P.off ? P.off[1] / K : 0, ux = u.x + ox, uy = u.y + oy, Rt = P.pl.R / K;
    // a yard moved off its tile (a river, G.PixWorld.placeOf): the track runs on from the tile to the
    // nearest point of the yard's edge, and ends there
    if (!P.city && P.fac < 0 && (Math.abs(px[0] - ux) > Rt + 1e-6 || Math.abs(py[0] - uy) > Rt + 1e-6)) {   // (review 7.3: a factory moved off the river: into its siding all the same, below)   // (review 6.3: the edge point easePath put there counted as outside by a rounding)
      const bx = Math.max(ux - Rt, Math.min(ux + Rt, px[0])), by = Math.max(uy - Rt, Math.min(uy + Rt, py[0]));
      const pts = Math.abs(bx - px[0]) > 1e-6 && Math.abs(by - py[0]) > 1e-6 ? [[bx, by], [bx, py[0]]] : [[bx, by]];
      return { pts: pts, ps: pts.map(function () { return 0; }), i: 0, tight: pts.length + 1 };
    }
    let i = 1;
    while (i < px.length && Math.abs(px[i] - ux) <= Rt && Math.abs(py[i] - uy) <= Rt) i++;
    if (i >= px.length) return null;
    const ax = px[i - 1], ay = py[i - 1], bx = px[i], by = py[i];
    let ex, ey, side;
    if (ax !== bx && (Math.abs(bx - ux) > Rt)) { ex = ux + Math.sign(bx - ux) * Rt; ey = ay + (by - ay) * (ex - ax) / (bx - ax); side = bx > ux ? 'e' : 'w'; }
    else { ey = uy + Math.sign(by - uy) * Rt; ex = ax + (bx - ax) * (ey - ay) / ((by - ay) || 1); side = by > uy ? 's' : 'n'; }
    const iE = idx[i - 1] + Math.max(Math.abs(ex - ax), Math.abs(ey - ay));
    const out = eased ? 0 : 4 / K, nx = side === 'e' ? 1 : side === 'w' ? -1 : 0, ny = side === 's' ? 1 : side === 'n' ? -1 : 0;
    let pts, zr = 0;
    if (P.city) {
      // the middle of the rail strip (−4..1), on the same row of art pixels as the station's track of the
      // plan (round 6: G.PixMap.plan rounds its rows from the tile's middle); the train stops at the platform
      const T = P.pl.trk, yc = (Math.round((uy + 0.5) * K - 2) + 0.5) / K - 0.5, xc = (Math.round((ux + 0.5) * K - 2) + 0.5) / K - 0.5, S = [ux + (T ? T.sx : 17) / K, yc];
      const B = side === 'e' || side === 'w' ? [ux + nx * Rt, yc] : [xc, uy + ny * Rt];
      pts = side === 'e' || side === 'w' ? [S, B] : [S, [xc, yc], B];   // (round 7: the corner of a route out north or south as a curve, pixRailGeo)
      if (T && T.out) {
        // round 9, Phase 1 (D, E: the station a zone of its own, src/06h_pixmap.js stationPlan): the plan's own
        // line of the route (middle coordinates in its art pixels) from the stop in the hall: at the near end
        // its S down to the rail strip or its turn into the rail column, the page goes on from there to the
        // edge; at the far end on the hall's row to the town's edge, then an S down to the route's row outside
        // the town (radius 12 at least), the route's points before its end left out
        const cxr = Math.round((ux + 0.5) * K), cyr = Math.round((uy + 0.5) * K), tl = function (q) { return [(cxr + q[0]) / K - 0.5, (cyr + q[1]) / K - 0.5]; };
        const fl = T.out.far, isFar = fl && nx && Math.sign(fl[fl.length - 1][0]) === nx;
        const L0 = isFar ? fl : nx ? T.out.near : T.out[ny < 0 ? 'n' : 's'];
        if (L0) {
          pts = L0.map(tl);
          if (isFar) {
            // (round 9: the route turns north or south within 4 tiles of the town's edge: the hall's row runs
            // on to that corner and turns there, no S down to the rail strip first)
            let kc = i; while (kc < px.length - 1 && Math.abs(py[kc + 1] - py[kc]) < 1e-6) kc++;
            if (kc < px.length - 1 && kc > 0 && Math.abs(px[kc + 1] - px[kc]) < 0.5 * Math.abs(py[kc + 1] - py[kc]) && (px[kc] - ux) * nx > Rt && (px[kc] - ux) * nx < Rt + 4) {
              pts.push([px[kc], pts[pts.length - 1][1]]);
              let L3 = 0; const len3 = [0];
              for (let k = 1; k < pts.length; k++) { L3 += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); len3.push(L3); }
              const iC = idx[kc];
              return { pts: pts, ps: len3.map(function (l) { return L3 > 0 ? iC * l / L3 : iC; }), i: kc + 1, tight: pts.length - 1, rm: pts.map(function (q, k) { return k === pts.length - 1 ? 3.2 : 0; }) };
            }
            const base = pts.length, e0 = fl[fl.length - 1], ycA = (yc + 0.5) * K - cyr, H = Math.abs(ycA - e0[1]), Ls = 36, rr = (Ls * Ls + H * H) / (4 * Math.max(H, 1e-6)), ph = Math.asin(Math.min(1, Ls / 2 / rr)), sg = Math.sign(ycA - e0[1]);
            if (H > 1e-6) {
              for (let k = 1; k <= 16; k++) { const t = ph * k / 16; pts.push(tl([e0[0] + nx * rr * Math.sin(t), e0[1] + sg * rr * (1 - Math.cos(t))])); }
              for (let k = 15; k >= 0; k--) { const t = ph * k / 16; pts.push(tl([e0[0] + nx * (Ls - rr * Math.sin(t)), ycA - sg * rr * (1 - Math.cos(t))])); }
            }
            while (i < px.length - 1 && (px[i] - ux) * nx < Rt + Ls / K) i++;
            let L2 = 0; const len2 = [0];
            for (let k = 1; k < pts.length; k++) { L2 += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); len2.push(L2); }
            const iF = idx[i];
            return { pts: pts, ps: len2.map(function (l) { return L2 > 0 ? iF * l / L2 : iF; }), i: i, tight: pts.length, rm: pts.map(function () { return 0; }), far: base };
          }
          pts.push(B);
          zr = -1;
        }
      }
      if (!eased) pts.push([B[0] + nx * out, B[1] + ny * out], [ex + nx * out, ey + ny * out]);   // (round 6: eased, the S begins at the edge, easePath)
    } else if (P.fac >= 0) {
      // (review 6.3: the route ended at a buffer stop in front of the factory, its siding apart) into the
      // factory's siding (src/06d_pixart.js factory: along the plate's front, 0.4 from its ends, 2 art
      // pixels up): in at the near end, under the siding's picture along it, out at the far end onto the
      // yard's rim, where it ends at a buffer stop (trackShape)
      // round 7 (no right-angled track corner): a route from the north or south no longer runs under the
      // hall to the siding and turns square into it: out of the siding past the yard's side, a curve, along
      // the side outside the yard and an S over to the route's line; from the east or west along the
      // siding's row out of the yard and an S over to the route's row
      const PS = (G.PIX_VIEW && G.PIX_VIEW.s) || 3, n = [8, 11, 14, 18, 24][P.fac];
      let sy = uy + (PS * (n / 2 - 1) - 1.5) / K;
      // round 9, Phase 1 (test/pixfehler.js: a step of one or two art pixels reads as a curve of radius 6):
      // a route out east or west within 3 art pixels of the siding's row: the siding on the route's row
      if (nx && Math.abs(ey - sy) * K < 3) sy = ey;
      let sg = side === 'w' ? -1 : side === 'e' ? 1 : (ex >= ux ? 1 : -1), xs = 0;
      if (!nx) {
        // round 8 (review 7, grob 4/5: a factory moved off a river ran its siding up the river's bed, on a
        // bridge 40 pixels long): where the river runs beside the yard, the column runs on the yard's rim,
        // just past the hall's plate; is that wet too, on the yard's other side
        const gm = G.debug && G.debug.game, wet = function (x) {
          if (!gm || !G.PixWorld.riverPx) return false;
          for (let t = -Rt; t <= Rt + 1.5; t += 0.25) for (let o = -4; o <= 4; o += 2) if (G.PixWorld.riverPx(gm, (x + 0.5) * K + o, (uy + ny * t + 0.5) * K, true)) return true;   // (round 8: the river before a track's leg moved it: no loop)
          return false;
        };
        xs = ux + sg * (Rt + 4 / K);
        if (wet(xs)) {
          const xr = ux + sg * (PS * n / 2 + 5) / K;
          if (!wet(xr)) xs = xr;
          else if (!wet(ux - sg * (Rt + 4 / K))) { sg = -sg; xs = ux + sg * (Rt + 4 / K); }
        }
      }
      const xf = ux - sg * (PS * n / 2 + 2.5) / K;
      let al, d;
      if (nx) { pts = [[xf, sy], [ux + nx * (Rt + 0.3), sy]]; d = Math.abs(ey - sy); al = Rt + 0.3; }
      else {
        pts = [[xf, sy], [xs, sy], [xs, uy + ny * (Rt + 0.3)]]; d = Math.abs(xs - ex); al = Rt + 0.3;
      }
      const end = al + Math.max(1.2, 2.5 * d);
      // round 8 (a knick before the next town: the route turned east or west just past the yard, within
      // the S): the column runs on up to the row the route turns into, and the route goes on from there
      if (!nx) for (let k = i; k < px.length - 1 && (py[k] - uy) * ny < end; k++) {
        if ((py[k] - uy) * ny >= al - 1 && Math.abs(py[k + 1] - py[k]) < 1e-6 && Math.abs(px[k + 1] - px[k]) > 1e-6) {
          if ((py[k] - uy) * ny < al) pts[pts.length - 1] = [xs, py[k]]; else pts.push([xs, py[k]]);   // (the row within the yard's side: the column ends there)
          return { pts: pts, ps: pts.map(function () { return iE; }), i: k + 1, tight: 0, rm: [0, 16 / K, 3.2, 3.2].slice(0, pts.length) };
        }
      }
      while (i < px.length - 1 && (nx ? (px[i] - ux) * nx : (py[i] - uy) * ny) < end) i++;
      return { pts: pts, ps: pts.map(function () { return iE; }), i: i, tight: 0, rm: nx ? [0, 3.2] : [0, 16 / K, 3.2] };   // (review 7.2: the siding's corner as a wide curve, over the yard's paved rim)
    } else pts = [[ex - nx * 3 / K, ey - ny * 3 / K]];   // a yard: the track runs 3 art pixels into it and ends at a buffer stop (round 6: no blind end out in front, trackShape)
    // steps: the drawn points inside share the route's steps up to the edge, by length
    let L = 0;
    const len = [0];
    for (let k = 1; k < pts.length; k++) { L += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); len.push(L); }
    const ps = len.map(function (l) { return L > 0 ? iE * l / L : iE; });
    if (!P.city) for (let k = 0; k < ps.length; k++) ps[k] = iE;   // (trains stop at the yard's edge)
    // drop the route's points that the link already passed (still inside or behind the pushed edge)
    while (i < px.length && (nx ? (px[i] - (ex + nx * out)) * nx <= 0 : (py[i] - (ey + ny * out)) * ny <= 0)) i++;
    const TZ = P.city && P.pl.trk && P.pl.trk.zone;   // (round 8: D, E: the S out of the hall, as wide as its legs allow)
    return { pts: pts, ps: ps, i: i, tight: pts.length,   /* round 8: the edge point kept too, so a curve after it does not begin inside the town */ rm: zr < 0 ? pts.map(function (q, k) { return k === pts.length - 1 ? 3.2 : 0; }) : TZ ? null : P.city && !nx ? [2 / K, 13 / K] : null };   // (round 9: the corner of a route north or south a circle of radius 13, the plan lays the same, src/06h_pixmap.js)   // its points turn tightly (inside the town's strip)
  }
  function pixRailGeoOld(e, g) {   // (before round 10; no longer used)
    const path = e.path, K = G.PixWorld.K(g), sa = e.a && e.a.level, sb = e.b && e.b.level, key = (path.pts || path).length + ':' + sa + ':' + sb + ':' + K + ':' + g.rails.length + ':' + G.PixWorld.riverKey(g, e);   // (only when a near tile over this rail came)
    let geo = TGEO.get(e);
    if (geo && geo.key === key) return geo;
    const W = g.W, c = path.pts || path, EP = easePath(e, c, W, K), idx = EP.i, n = EP.x.length;   // (round 6: eased out of the towns)
    // round 7 (no 1-px step where the line meets a station): the line on the art-pixel row (column) of the
    // towns' station tracks (endFix: 2 art pixels before the tile's middle, rounded), not on the middle
    const o = (Math.round(K / 2 - 2) + 0.5 - K / 2) / K, px = EP.x.map(function (v) { return v + o; }), py = EP.y.map(function (v) { return v + o; });
    const total = EP.total;
    let X = px, Y = py, I = idx;
    const A = n > 1 ? endFix(X, Y, I, e.a, K, EP.ea) : null;
    if (A) { X = A.pts.map(function (p) { return p[0]; }).concat(X.slice(A.i)); Y = A.pts.map(function (p) { return p[1]; }).concat(Y.slice(A.i)); I = A.ps.concat(I.slice(A.i)); }
    const nA = A ? A.tight : 0;
    // the other end: the same from its side, on the reversed line (steps counted back)
    const rx = X.slice().reverse(), ry = Y.slice().reverse(), ri = I.map(function (v) { return total - v; }).reverse();
    let Bf = rx.length > 1 ? endFix(rx, ry, ri, e.b, K, EP.eb) : null;
    // round 9, Phase 1: two big stations whose far ends face each other on the same row (the halls' rows):
    // the line runs straight from the one hall to the other, no S down and up between
    const A0 = A && A.far ? A : null;
    if (A0 && A0.far && Bf && Bf.far && Math.abs(A0.pts[0][1] - Bf.pts[0][1]) < 0.5 / K && Math.sign(Bf.pts[0][0] - A0.pts[0][0]) === Math.sign(A0.pts[A0.far - 1][0] - A0.pts[0][0])) {
      const pa = A0.pts.slice(0, A0.far), pb = Bf.pts.slice(0, Bf.far).reverse(), ia = A0.ps.slice(0, A0.far), ib = Bf.ps.slice(0, Bf.far).reverse().map(function (v) { return total - v; });
      X = pa.map(function (q) { return q[0]; }).concat(pb.map(function (q) { return q[0]; })); Y = pa.map(function (q) { return q[1]; }).concat(pb.map(function (q) { return q[1]; })); I = ia.concat(ib);
      for (let k = 1; k < I.length; k++) if (I[k] < I[k - 1]) I[k] = I[k - 1];
      const r2 = roundLine(X, Y, I, X.map(function () { return 0; }));
      geo = { key: key, xs: r2.xs, ys: r2.ys, ps: r2.ps, scale: total > 0 ? (path.length - 1) / total : 1 };
      if (G.pixTest) geo.keep = { x: X, y: Y, r: X.map(function () { return 0; }), nA: pa.length, nB: pb.length, ex: EP.x, ey: EP.y };
      return covGeo(geo, e, K);
    }
    if (Bf && nA && Bf.i > rx.length - nA) {
      // round 8 (two towns so near that their squares overlap: the other end dropped the first town's
      // own points, the S out of its station hall began under the roof): those points stay; this end's
      // points that would lie past them (the line running back) go
      Bf.i = rx.length - nA;
      const qx = rx[Bf.i], qy = ry[Bf.i];
      while (Bf.pts.length > 1) {
        const p = Bf.pts[Bf.pts.length - 1], b = Bf.pts[Bf.pts.length - 2];
        if ((qx - p[0]) * (p[0] - b[0]) + (qy - p[1]) * (p[1] - b[1]) >= 0) break;
        Bf.pts.pop(); Bf.ps.pop();
      }
      // the two towns' columns (rows) side by side: this end's corner turns into its column, the other's
      // edge point lies in the other column; between the two corners an S at 1 : 3 (as easeEnd)
      const n2 = Bf.pts.length, p = Bf.pts[n2 - 1], b = n2 > 1 ? Bf.pts[n2 - 2] : null, j2 = Bf.i + 1;
      // (the other town's edge point on the line between this end's corner and the other's: left out, so the corner keeps its curve)
      if (j2 < rx.length && Math.abs((qx - p[0]) * (ry[j2] - p[1]) - (qy - p[1]) * (rx[j2] - p[0])) < 1e-6 && (qx - p[0]) * (rx[j2] - qx) + (qy - p[1]) * (ry[j2] - qy) > 0) Bf.i = j2;
      if (b && j2 < rx.length && Math.abs(p[1] - b[1]) < 1e-6 && Math.abs(rx[j2] - qx) < 1e-6 && Math.abs(qx - p[0]) > 1e-6) {
        const d = Math.abs(qx - p[0]), m = (p[1] + ry[j2]) / 2, sg = Math.sign(ry[j2] - p[1]);
        if (Math.abs(ry[j2] - p[1]) > 3 * d + 2 * 14 / K) {
          Bf.pts.push([p[0], m - sg * 1.5 * d], [qx, m + sg * 1.5 * d]); Bf.ps.push(Bf.ps[n2 - 1], Bf.ps[n2 - 1]);
          Bf.i = j2;
          if (Bf.rm) Bf.rm = Bf.rm.slice(0, n2).concat([3.2, 3.2]);
        }
      }
      Bf.tight = Bf.pts.length;
      if (Bf.rm) Bf.rm = Bf.rm.slice(0, Bf.pts.length);
    }
    let X2 = rx, Y2 = ry, I2 = ri;
    if (Bf) { X2 = Bf.pts.map(function (p) { return p[0]; }).concat(rx.slice(Bf.i)); Y2 = Bf.pts.map(function (p) { return p[1]; }).concat(ry.slice(Bf.i)); I2 = Bf.ps.concat(ri.slice(Bf.i)); }
    X2.reverse(); Y2.reverse(); I2 = I2.map(function (v) { return total - v; }).reverse();
    // corners inside a town turn within its strip (2 art pixels), elsewhere eased as the game's line
    const nB = Bf ? Bf.tight : 0, RM = [];
    // (round 8: a knick where a route left a town and turned at once: a point of the link outside the
    // town's square turns as wide as the line elsewhere)
    const sq = [e.a, e.b].map(function (u) { const P = planOf(u); return P && P.pl ? [u.x + (P.off ? P.off[0] / K : 0), u.y + (P.off ? P.off[1] / K : 0), P.pl.R / K + 0.2] : null; });
    const inSq = function (k, q) { return q && Math.abs(X2[k] - q[0]) <= q[2] && Math.abs(Y2[k] - q[1]) <= q[2]; };
    for (let k = 0; k < X2.length; k++) RM.push((k < nA && inSq(k, sq[0])) || (k >= X2.length - nB && inSq(k, sq[1])) ? 2 / K : 3.2);
    // round 7: a factory's own radii (its siding's curve, endFix)
    if (A && A.rm) for (let k = 0; k < A.rm.length; k++) RM[k] = A.rm[k];
    if (Bf && Bf.rm) for (let k = 0; k < Bf.rm.length; k++) RM[X2.length - 1 - k] = Bf.rm[k];
    // steps must not go back (a link drawn round the outside): keep them rising
    for (let k = 1; k < I2.length; k++) if (I2[k] < I2[k - 1]) I2[k] = I2[k - 1];
    // round 7 (review 6: a junction as a T with a tight curve): between the towns' own points, points
    // that bend the line only a little (within 0.12 tiles of a straight line, Douglas–Peucker) are left out,
    // so the legs are long and every corner gets a wide curve
    const keep = new Uint8Array(X2.length), lo = Math.max(0, nA - 1), hi = Math.min(X2.length - 1, X2.length - nB);
    for (let k = 0; k < X2.length; k++) if (k <= lo || k >= hi || RM[k] !== 3.2) keep[k] = 1;
    const dp = function (a, b) {
      let best = -1, bd = 0.12;
      const dx = X2[b] - X2[a], dy = Y2[b] - Y2[a], L = Math.hypot(dx, dy) || 1;
      for (let k = a + 1; k < b; k++) { const d = Math.abs((X2[k] - X2[a]) * dy - (Y2[k] - Y2[a]) * dx) / L; if (d > bd) { bd = d; best = k; } }
      if (best >= 0) { keep[best] = 1; dp(a, best); dp(best, b); }
    };
    for (let a = 0, b = 1; b < X2.length; b++) if (keep[b]) { if (b - a > 1) dp(a, b); a = b; }
    const KX = [], KY = [], KI = [], KR = [];
    for (let k = 0; k < X2.length; k++) if (keep[k]) {
      const l = KX.length - 1;
      if (l >= 0 && Math.abs(KX[l] - X2[k]) < 1e-6 && Math.abs(KY[l] - Y2[k]) < 1e-6) { KR[l] = Math.min(KR[l], RM[k]); KI[l] = I2[k]; continue; }   // (round 8: a point twice made its corner's curve tight)
      KX.push(X2[k]); KY.push(Y2[k]); KI.push(I2[k]); KR.push(RM[k]);
    }
    axisLine(KX, KY, KI, KR, K, g);
    const r = roundLine(KX, KY, KI, KR);   // (round 6: straight, no swerve round a river: it crosses on a bridge)
    geo = { key: key, xs: r.xs, ys: r.ys, ps: r.ps, scale: total > 0 ? (path.length - 1) / total : 1 };
    if (G.pixTest) geo.keep = { x: KX, y: KY, r: KR, nA: nA, nB: nB, ex: EP.x, ey: EP.y, fa: A && A.far, fb: Bf && Bf.far, ra: A && A.pts[0], rb: Bf && Bf.pts[0] };
    // round 7 (review 7.2: the track between the station and the main street): where a route from the
    // west runs under a big station's forecourt and building (stationPlan cov), the train is not drawn
    return covGeo(geo, e, K);
  }
  // Round 10, block 3 (points 12 to 14): the drawn line of a route, simple. From an end at each
  // building (a town: a small station at its edge, on the side facing the other end; a yard: its edge)
  // a line of straight runs in 8 directions: along the main axis, at 45° across, along again; each run
  // 20 art pixels or more where the distance allows. A town's station may slide along its edge so the
  // two ends lie on one row (then one straight run). Over rivers and roads alike, no bridges, no detours.
  // Points in tile coordinates (as before: (x + 0.5) · K art pixels), ps the route's steps by length:
  // the trains run on it as before (railAt); only the picture changes, never the route.
  const SEG = 20;
  function railEnd(u, K, ox, oy) {   // the building's middle in art pixels, its reach, whether a town
    const P = planOf(u), R = P && P.pl ? P.pl.R : 8;
    return { x: Math.floor((u.x + 0.5) * K + (P && P.off ? P.off[0] : 0)) - ox, y: Math.floor((u.y + 0.5) * K + (P && P.off ? P.off[1] : 0)) - oy, R: R, city: !!(P && P.city), pl: P && P.city && P.pl && P.pl.organic ? (G.Rework && G.Rework.on ? G.Rework.townRim(u) : P.pl) : null };
  }
  // round 11, new block 3: a town as a heap (src/06h_pixmap.js cityPlan12) has no streets and is smaller
  // than its square: how far out its buildings, paving, gardens and trees reach on one side (s along
  // the main axis), within the band c0..c1 across where the station stands (its house on the north or west)
  function heapReach(pl, hor, s, c0, c1) {
    if (pl.rim) return pl.rim[hor ? (s > 0 ? 0 : 2) : s > 0 ? 1 : 3];   // («Rework»: the new towns know their rims)
    let r = 0;
    const one = function (x0, y0, x1, y1) {
      const a0 = hor ? y0 : x0, a1 = hor ? y1 : x1;
      if (a1 < c0 || a0 > c1) return;
      const v = s > 0 ? (hor ? x1 : y1) : -(hor ? x0 : y0);
      if (v > r) r = v;
    };
    for (const q of pl.b) one(q[1], q[2], q[3], q[4]);
    for (const q of pl.ground) one(q[0], q[1], q[2], q[3]);
    for (const t of pl.trees) one(t[0] - t[2], t[1] - t[2], t[0] + t[2], t[1] + t[2]);
    return Math.ceil(r);
  }
  // 13.12.2026 (Blackout: «the stations look bad»; as OpenTTD, Transport Fever or Anno: one station a
  // town, its tracks come together there): the side of a town (0 east, 1 south, 2 west, 3 north) a
  // route leaves it by, and the side most of its routes leave by (ties: the side of the oldest route).
  // The routes on that side end at one point, its middle, and share one station; a route on another
  // side runs on into the town under its buildings, without a station of its own
  function sideOf(u, o, K) {
    const A = railEnd(u, K, 0, 0), B = railEnd(o, K, 0, 0), dx = B.x - A.x, dy = B.y - A.y;
    return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 0 : 2) : (dy >= 0 ? 1 : 3);
  }
  const MAINS = { arr: null, n: -1, last: null, K: 0, m: new Map(), c: new Map() };
  function mainSide(u, g, K) {
    const R = g.rails;
    if (MAINS.arr !== R || MAINS.n !== R.length || MAINS.last !== R[R.length - 1] || MAINS.K !== K) {
      MAINS.arr = R; MAINS.n = R.length; MAINS.last = R[R.length - 1]; MAINS.K = K; MAINS.m.clear(); MAINS.c.clear();
      const cnt = new Map();
      for (const e of R) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) {
        if (!a || !b) continue;
        let c = cnt.get(a.id);
        if (!c) { c = { n: [0, 0, 0, 0], first: -1 }; cnt.set(a.id, c); }
        const sd = sideOf(a, b, K);
        c.n[sd]++; if (c.first < 0) c.first = sd;
      }
      for (const [id, c] of cnt) { let best = c.first; for (let sd = 0; sd < 4; sd++) if (c.n[sd] > c.n[best]) best = sd; MAINS.m.set(id, best); MAINS.c.set(id, c.n[best]); }
    }
    const v = MAINS.m.get(u.id);
    return v === undefined ? -1 : v;
  }
  function mainCount(u, g, K) {   // how many routes leave the town by its main side
    return mainSide(u, g, K) < 0 ? 0 : MAINS.c.get(u.id) || 0;   // (counted once for all with the sides)
  }
  function pixRailGeo(e, g) {
    if (G.Rework && G.Rework.on && e.a && e.b && G.PIX_STYLE.era !== 'mittelalter') return G.Schiene.geo(e, g, NOW);   // 26.12.2026: the game's own route (src/06s_schiene.js)
    const path = e.path, n = path.length, K = G.PixWorld.K(g);   // (the route's steps, as the trains count them)
    let geo = TGEO.get(e);
    // 25.12.2026: whether the line is still right is looked at four times a second per route, not several times
    // a frame (each time the plans, places and sides of both ends: 14 % of the page's time late in a round)
    if (geo && NOW < geo.until && geo.n0 === n && !G.pixTest) return geo;
    const mA = e.a && e.b ? mainSide(e.a, g, K) === sideOf(e.a, e.b, K) : true, mB = e.a && e.b ? mainSide(e.b, g, K) === sideOf(e.b, e.a, K) : true;
    const key = n + ':' + (e.a && e.a.level) + ':' + (e.b && e.b.level) + ':' + K + ':' + (e.a && G.pixStage(e.a)) + ':' + (e.b && G.pixStage(e.b)) + (G.Rework && G.Rework.on ? 'r' + (e.a && G.PixDraw.kindOf(e.a) === 'city' ? G.Rework.townRim(e.a).key : 0) + '.' + (e.b && G.PixDraw.kindOf(e.b) === 'city' ? G.Rework.townRim(e.b).key : 0) : '') + ':' + (mA ? 1 : 0) + (mB ? 1 : 0) +
      // the towns' stations and how many routes share them. (24.12.2026: not the number of all rails: every new rail
      // anywhere made every drawn line of the world anew, up to 180 ms at a time from minute 30 on)
      ':' + (e.a && e.b ? mainSide(e.a, g, K) + '.' + mainCount(e.a, g, K) + '.' + mainSide(e.b, g, K) + '.' + mainCount(e.b, g, K) : 0);
    const until = NOW + 200 + (n * 37) % 100;
    if (geo && geo.key === key) { geo.until = until; geo.n0 = n; return geo; }
    const A = railEnd(e.a, K, 0, 0), B = railEnd(e.b, K, 0, 0);
    A.main = mA; B.main = mB;
    const hor = Math.abs(B.x - A.x) >= Math.abs(B.y - A.y), sg = hor ? Math.sign(B.x - A.x) || 1 : Math.sign(B.y - A.y) || 1;
    // the ends on the main axis (a town: just outside its ground; a yard: at its edge), and the range
    // across in which each may lie (a town's station anywhere along its edge but its corners)
    // 14.12.2026 (Blackout: «only one station now, how do we solve that», way 1): a route that reaches
    // a town by another side than its station's does not end at the rim any more. It runs round the
    // town, out of reach of its buildings, and comes into the one station like the routes of that side:
    // out of the station along its side (34 art pixels past the buffer, the platform's length), then
    // along the town's flank (and, if the station is on the far side, across behind it) to where the
    // route starts towards the other end. Only the picture: the game's route is unchanged.
    const around = (E, u, s, O) => {
      if (!E.city || E.main || !u) return null;
      const sd = mainSide(u, g, K);
      if (sd < 0) return null;
      const mh = sd === 0 || sd === 2, ms = sd === 0 || sd === 1 ? 1 : -1;
      const reach = (h2, s2) => (E.pl ? heapReach(E.pl, h2, s2, -40, 40) : E.R);
      const r = E.pl ? heapReach(E.pl, mh, ms, -16, 7) - 1 : E.R + 3, out = r + 34;
      const a0 = hor ? E.x : E.y, c0 = hor ? E.y : E.x, mA2 = mh === hor ? ms : 0, mC2 = mh === hor ? 0 : ms;
      if (mA2 === s) return null;
      const S = [a0 + mA2 * r, c0 + mC2 * r], S2 = [a0 + mA2 * out, c0 + mC2 * out], side = reach(hor, s) + 8;
      if (!mA2) return { pre: [S, S2], start: [a0 + s * Math.max(side, 10), S2[1]] };
      const oc = hor ? O.y : O.x, pc = Math.sign(oc - c0) || 1, rp = reach(!hor, pc) + 8;
      return { pre: [S, S2, [S2[0], c0 + pc * rp]], start: [a0 + s * Math.max(side, 10), c0 + pc * rp] };
    };
    A.det = around(A, e.a, sg, B); B.det = around(B, e.b, -sg, A);
    const end = (E, s, in2) => {
      if (E.det) return { a: E.det.start[0], c: E.det.start[1], lo: 0, hi: 0 };
      // (round 11, new block 3: the station at the heap's rim where the track arrives, its buffer stop 2
      // art pixels before the outermost building in its band; the station slides less along the edge)
      // (13.12.2026: a town's main side: at its middle, every route on it the same point, one station;
      // another side: into the town, under its buildings, no station)
      if (E.city && !E.main) { const r = (E.pl ? heapReach(E.pl, hor, s, -6, 6) : E.R) + 3; return { a: (hor ? E.x : E.y) + s * r, c: hor ? E.y : E.x, lo: 0, hi: 0 }; }   // (at the rim, on a patch of the town's ground, trackShape)
      if (E.pl) { const r = heapReach(E.pl, hor, s, -16, 7) - 1; return { a: (hor ? E.x : E.y) + s * r, c: hor ? E.y : E.x, lo: 0, hi: 0 }; }
      const reach = E.city ? E.R + 3 : Math.max(4, E.R - 2) - in2, lo = E.city ? 0 : -Math.max(0, E.R - 8); return { a: (hor ? E.x : E.y) + s * reach, c: hor ? E.y : E.x, lo: lo, hi: -lo };
    };
    // across: the offset d = cb − ca may be anything the two ranges allow. Taken: none (one straight
    // run) if it can be, else the one nearest the middles' own for which every run is 0 or SEG long or
    // more (a slope of SEG or more, and the rest along 0 or SEG or more). A yard's end may also lie
    // further in (up to its middle) where that makes the runs work; else the middles' own offset.
    const ok = (d, M) => { const m = Math.abs(d); return m <= M && (m === 0 || (m >= SEG && (M - m === 0 || M - m >= SEG))); };
    const solve = (ia, ib) => {
      const ea = end(A, sg, ia), eb = end(B, -sg, ib), a0 = ea.c + ea.lo, a1 = ea.c + ea.hi, b0 = eb.c + eb.lo, b1 = eb.c + eb.hi, M = Math.abs(eb.a - ea.a);
      const dLo = b0 - a1, dHi = b1 - a0, d0 = eb.c - ea.c;
      let d = null;
      if (dLo <= 0 && dHi >= 0) d = 0;
      else for (let r = 0; r <= dHi - dLo && d === null; r++) for (const c of [d0 - r, d0 + r]) if (c >= dLo && c <= dHi && ok(c, M)) { d = c; break; }
      return { ea: ea, eb: eb, M: M, d: d, a0: a0, a1: a1, b0: b0, b1: b1, dLo: dLo, dHi: dHi, d0: d0 };
    };
    const inA = A.city ? 0 : Math.max(0, Math.max(4, A.R - 2) - 2), inB = B.city ? 0 : Math.max(0, Math.max(4, B.R - 2) - 2);
    let best = solve(0, 0);
    for (let t = 1; best.d === null && t <= inA + inB; t++) for (let ia = Math.max(0, t - inB); ia <= Math.min(inA, t); ia++) { const r = solve(ia, t - ia); if (r.d !== null) { best = r; break; } }
    if (best.d === null) { best = solve(0, 0); best.d = Math.max(best.dLo, Math.min(best.dHi, Math.max(-best.M, Math.min(best.M, best.d0)))); }
    const ea = best.ea, eb = best.eb, M = best.M, d = best.d;
    const caLo = Math.max(best.a0, best.b0 - d), caHi = Math.min(best.a1, best.b1 - d), ca = Math.round((caLo + caHi) / 2), cb = ca + d;
    const m = Math.min(M, Math.abs(d)), sc = Math.sign(d), S = M - m;
    // the straight runs at the two ends round the slope: halves when both reach SEG, else all at one end (a town's)
    let s1, s2;
    // 13.12.2026 («only one track»): where several routes leave a town's station, each runs straight
    // out of it as long as it can and turns only near its other end: the routes share one track out of
    // the station and part where they go apart (a points), instead of two tracks side by side. The
    // other end keeps a straight as long as a station (36 art pixels)
    const nA = A.city && mA ? mainCount(e.a, g, K) : 0, nB = B.city && mB ? mainCount(e.b, g, K) : 0;
    if ((nA > 1 || nB > 1) && S >= SEG) {
      const keep = Math.min(S, 36);
      if (nA >= nB) { s1 = S - keep; s2 = keep; } else { s1 = keep; s2 = S - keep; }
    } else if (S >= 2 * SEG) { s1 = Math.floor(S / 2); s2 = S - s1; }
    else if (A.city || !B.city) { s1 = S; s2 = 0; } else { s1 = 0; s2 = S; }
    const P = [[ea.a, ca], [ea.a + sg * s1, ca], [ea.a + sg * (s1 + m), ca + sc * m], [eb.a, cb]];
    // 25.12.2026, «Rework»: the stations are drawn as long halls, so both ends get a straight of a hall's length
    // where there is room; what the slope then lacks runs straight across between two short slopes
    if (G.Rework && G.Rework.on && d) {
      const st = Math.min(26, Math.floor((M - 8) / 2)), m2 = Math.min(Math.abs(d), M - 2 * st), ex = Math.abs(d) - m2;
      if (st >= 10 && Math.min(s1, s2) < st && m2 >= 8) {
        const h1 = Math.floor(m2 / 2), r1 = st + Math.max(0, Math.floor((M - m2 - 2 * st) / 2)), k = ea.a + sg * r1;
        P.length = 0; P.push([ea.a, ca], [k, ca], [k + sg * h1, ca + sc * h1]);
        if (ex > 0) P.push([k + sg * h1, ca + sc * (h1 + ex)]);
        P.push([k + sg * m2, cb], [eb.a, cb]);
      }
    }
    if (A.det) P.unshift(...A.det.pre);
    if (B.det) P.push(...B.det.pre.slice().reverse());
    // (the last point: where the slope ends plus s2 along; it is eb.a when m reached; else the rest across)
    const xs = [], ys = [], L = [0];
    for (let i = 0; i < P.length; i++) {
      const q = P[i], x = hor ? q[0] : q[1], y = hor ? q[1] : q[0];
      if (xs.length && Math.abs(x + 0.5 - (xs[xs.length - 1] + 0.5) * K) < 1e-6 && Math.abs(y + 0.5 - (ys[ys.length - 1] + 0.5) * K) < 1e-6) continue;
      if (xs.length) { const px = (xs[xs.length - 1] + 0.5) * K - 0.5, py = (ys[ys.length - 1] + 0.5) * K - 0.5; L.push(L[L.length - 1] + Math.hypot(x - px, y - py)); }
      xs.push((x + 0.5) / K - 0.5); ys.push((y + 0.5) / K - 0.5);
    }
    if (xs.length < 2) { xs.push(xs[0]); ys.push(ys[0]); L.push(0); }
    for (let i = xs.length - 2; i >= 1; i--) { const ux = xs[i] - xs[i - 1], uy = ys[i] - ys[i - 1], vx = xs[i + 1] - xs[i], vy = ys[i + 1] - ys[i]; if (Math.abs(ux * vy - uy * vx) < 1e-9 && ux * vx + uy * vy >= 0) { xs.splice(i, 1); ys.splice(i, 1); L.splice(i, 1); } }   // (one run, not two in a line)
    const T = L[L.length - 1] || 1, ps = L.map(function (v) { return v / T * (n - 1); });
    geo = { key: key, xs: xs, ys: ys, ps: ps, scale: 1, simple: true, legs: [], ends: [[A.city && (mA || !!A.det), 0, e.a ? e.a.level : 1, A.city && !mA && !A.det], [B.city && (mB || !!B.det), xs.length - 1, e.b ? e.b.level : 1, B.city && !mB && !B.det]], T: T };   // (a town's end without its station: not a town end)
    geo.until = until; geo.n0 = n;
    TGEO.set(e, geo);
    return geo;
  }
  function covGeo(geo, e, K) {
    for (const u of [e.a, e.b]) {
      const P = planOf(u), cv = P && P.city && P.pl && P.pl.trk && P.pl.trk.cov;
      if (!cv) continue;
      const ux = u.x + (P.off ? P.off[0] / K : 0), uy = u.y + (P.off ? P.off[1] / K : 0);
      (geo.cov || (geo.cov = [])).push(ux + cv[0] / K, uy + cv[1] / K, ux + cv[2] / K, uy + cv[3] / K);   // (round 8: the hall of D, E; trains in it are under its roof)
    }
    TGEO.set(e, geo);
    return geo;
  }
  G.pixRailGeo = pixRailGeo;
  // Round 9, Phase 1 (doku/stil.md «Bogenradius»; test/pixfehler.js: a straight slope reads as a stair of
  // equal steps, a jog of one tile as a curve of radius 6): between the towns, the route's line only runs
  // along the axes. A slanted leg becomes a Z (along, a corner, across, a corner, along) when its offset
  // across is wide enough for two curves of 14 art pixels, else an S of two circular arcs of radius 20; a
  // short leg across between two legs the same way (a jog) becomes such an S too. The S's points are dense
  // and not rounded again (radius 0). Points of the towns' own geometry (radius under 3.2) stay as they are.
  // In place on the kept points (tile coordinates), KI (steps) interpolated by length.
  function axisLine(KX, KY, KI, KR, K, g) {
    const FREE = 3.2 - 1e-6, RS = 20 / K, ZW = 32 / K, ft = g && g.map && g.map.feat;
    // (a leg over a river stays: riverDetour made it the short crossing, the bridge is on it)
    // (a river's tile within a tile of the leg; the landscape moves a river square under a track's leg)
    const wet = function (a, b) {
      if (!ft) return false;
      const n = Math.max(1, Math.ceil(Math.hypot(KX[b] - KX[a], KY[b] - KY[a]) * 4));
      for (let k = 0; k <= n; k++) {
        const x = Math.round(KX[a] + (KX[b] - KX[a]) * k / n), y = Math.round(KY[a] + (KY[b] - KY[a]) * k / n);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < g.W && Y < g.H && (ft[Y * g.W + X] & 3)) return true; }
      }
      return false;
    };
    const sPts = function (ax, ay, ux, uy, nx2, ny2, L, H) {   // an S from (ax, ay) heading (ux, uy), over L along, H across (to the side nx2, ny2)
      const rr = (L * L + H * H) / (4 * H), ph = Math.asin(Math.min(1, L / 2 / rr)), m = Math.max(4, Math.ceil(rr * ph * K / 1.5)), o = [];
      for (let k = 0; k <= m; k++) { const t = ph * k / m, a = rr * Math.sin(t), b = rr * (1 - Math.cos(t)); o.push([ax + ux * a + nx2 * b, ay + uy * a + ny2 * b]); }
      const ex = ax + ux * L + nx2 * H, ey = ay + uy * L + ny2 * H;
      for (let k = m - 1; k >= 0; k--) { const t = ph * k / m, a = rr * Math.sin(t), b = rr * (1 - Math.cos(t)); o.push([ex - ux * a - nx2 * b, ey - uy * a - ny2 * b]); }
      return o;
    };
    const put = function (k, pts, i0, i1) {   // replace the points k+1 .. (k + drop) by pts, steps from i0 to i1 by length
      let L = 0; const len = [0];
      for (let q = 1; q < pts.length; q++) { L += Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]); len.push(L); }
      return pts.map(function (q, j) { return [q[0], q[1], L > 0 ? i0 + (i1 - i0) * len[j] / L : i0]; });
    };
    // slanted legs
    for (let k = 0; k + 1 < KX.length; k++) {
      const dx = KX[k + 1] - KX[k], dy = KY[k + 1] - KY[k];
      if (Math.abs(dx) < 1e-6 || Math.abs(dy) < 1e-6 || KR[k] < FREE || KR[k + 1] < FREE || wet(k, k + 1)) continue;
      const vert = Math.abs(dy) >= Math.abs(dx), M = vert ? Math.abs(dy) : Math.abs(dx), H = vert ? Math.abs(dx) : Math.abs(dy);
      const ux = vert ? 0 : Math.sign(dx), uy = vert ? Math.sign(dy) : 0, nx2 = vert ? Math.sign(dx) : 0, ny2 = vert ? 0 : Math.sign(dy);
      let pts;
      if (H * K < 0.75) continue;
      if (H >= ZW) { const m = M / 2; pts = [[KX[k] + ux * m, KY[k] + uy * m], [KX[k + 1] - ux * m, KY[k + 1] - uy * m]]; }
      else {
        const L = Math.min(M - 0.1, Math.sqrt(Math.max(0, 4 * RS * H - H * H)));
        if (L <= H) continue;
        // (the S at a place of its own, 16 art pixels from the leg's south or east end, so two routes on
        // one path from there draw one S, not two side by side)
        const fromEnd = vert ? dy > 0 : dx > 0, off = Math.min(M - L, 16 / K), a0 = fromEnd ? M - L - off : off, sx = KX[k] + ux * a0, sy = KY[k] + uy * a0;
        pts = sPts(sx, sy, ux, uy, nx2, ny2, L, H);
      }
      const q = put(k, [[KX[k], KY[k]]].concat(pts, [[KX[k + 1], KY[k + 1]]]), KI[k], KI[k + 1]).slice(1, -1);
      KX.splice(k + 1, 0, ...q.map(function (v) { return v[0]; })); KY.splice(k + 1, 0, ...q.map(function (v) { return v[1]; }));
      KI.splice(k + 1, 0, ...q.map(function (v) { return v[2]; })); KR.splice(k + 1, 0, ...q.map(function () { return H >= ZW ? 3.2 : 0; }));
      k += q.length;
    }
    // jogs: a short leg across between two legs the same way
    for (let k = 1; k + 2 < KX.length; k++) {
      if (KR[k - 1] < FREE || KR[k] < FREE || KR[k + 1] < FREE || KR[k + 2] < FREE) continue;
      const ax = KX[k] - KX[k - 1], ay = KY[k] - KY[k - 1], bx = KX[k + 1] - KX[k], by = KY[k + 1] - KY[k], cx = KX[k + 2] - KX[k + 1], cy = KY[k + 2] - KY[k + 1];
      const hor = Math.abs(ay) < 1e-6 && Math.abs(cy) < 1e-6 && Math.abs(bx) < 1e-6 && Math.sign(ax) === Math.sign(cx) && ax !== 0;
      const ver = Math.abs(ax) < 1e-6 && Math.abs(cx) < 1e-6 && Math.abs(by) < 1e-6 && Math.sign(ay) === Math.sign(cy) && ay !== 0;
      if (!hor && !ver) continue;
      if (wet(k - 1, k) || wet(k, k + 1) || wet(k + 1, k + 2)) continue;
      const H = hor ? Math.abs(by) : Math.abs(bx);
      if (H >= ZW || H * K < 0.75) continue;
      const L = Math.sqrt(Math.max(0, 4 * RS * H - H * H)), la = hor ? Math.abs(ax) : Math.abs(ay), lc = hor ? Math.abs(cx) : Math.abs(cy);
      if (la < L / 2 + 0.2 || lc < L / 2 + 0.2) continue;
      const ux = hor ? Math.sign(ax) : 0, uy = hor ? 0 : Math.sign(ay), nx2 = hor ? 0 : Math.sign(bx), ny2 = hor ? Math.sign(by) : 0;
      const sx = KX[k] - ux * L / 2, sy = KY[k] - uy * L / 2;
      const i0 = KI[k - 1] + (KI[k] - KI[k - 1]) * (1 - L / 2 / la), i1 = KI[k + 1] + (KI[k + 2] - KI[k + 1]) * (L / 2 / lc);
      const q = put(k, sPts(sx, sy, ux, uy, nx2, ny2, L, H), i0, i1);
      KX.splice(k, 2, ...q.map(function (v) { return v[0]; })); KY.splice(k, 2, ...q.map(function (v) { return v[1]; }));
      KI.splice(k, 2, ...q.map(function (v) { return v[2]; })); KR.splice(k, 2, ...q.map(function (v, j) { return j === 0 || j === q.length - 1 ? 3.2 : 0; }));
      k += q.length - 1;
    }
  }
  // Round 6 (review 5: the main street offset, the rail changing sides): a route that leaves a town on
  // another row (or column) than the town's own (the game's path turns inside the town) is drawn out of
  // the town on the town's row, past its edge, and eases over to the route's row in a long S (at least
  // 2.5 tiles along per tile across), track and road alike. Only the drawing: the route stays.
  // The town's half size in tiles, the same for every direction (the plan without the rail's directions).
  function townRt(u, K) {
    const kd = u && PD.kindOf(u);
    if (kd !== 'city' || !G.PixMap || !G.PixMap.plan) return 0;
    const st = G.pixStage(u);
    return G.PixMap.cityR(st) / K;   // (round 7: as far as its largest form)
  }
  // which side a path leaves a town by (1 east, 2 west, 4 south, 8 north): the step at which it first
  // leaves the town's square (p from the town outward, tile indices)
  function exitDir(p, W, u, K, rev) {
    const n = p.length, at = function (i) { return p[rev ? n - 1 - i : i]; }, Rt = townRt(u, K) || 1, x0 = at(0) % W, y0 = (at(0) / W) | 0;
    let j = 1;
    while (j < n && Math.abs(at(j) % W - x0) <= Rt && Math.abs(((at(j) / W) | 0) - y0) <= Rt) j++;
    if (j >= n) j = n - 1;
    const dx = at(j) % W - at(j - 1) % W, dy = ((at(j) / W) | 0) - ((at(j - 1) / W) | 0);
    return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 2) : (dy > 0 ? 4 : 8);
  }
  // one end (X, Y, I from the town outward): the town's row out to its edge (p1), then the S over to the
  // route's row (p2) within the room before the next corner or the town at the other end (lim, along);
  // m: the first of the route's points kept after it. null when the route leaves on the town's row.
  function easeEnd(X, Y, I, u, K, lim) {
    const P = planOf(u), n = X.length;
    if (!P || !P.city || !P.pl || n < 2) return null;
    const Rt = P.pl.R / K, x0 = X[0] + (P.off ? P.off[0] / K : 0), y0 = Y[0] + (P.off ? P.off[1] / K : 0);   // (the same square as endFix; a town's picture moved over to its neighbour's row, G.PixWorld.placeOf)
    let j = 1;
    while (j < n && Math.abs(X[j] - x0) <= Rt && Math.abs(Y[j] - y0) <= Rt) j++;
    if (j >= n) return null;
    const hor = Math.abs(X[j] - X[j - 1]) >= Math.abs(Y[j] - Y[j - 1]), d = hor ? Y[j] - y0 : X[j] - x0;
    if (Math.abs(d) < 0.01) return null;
    const sg = hor ? Math.sign(X[j] - X[j - 1]) : Math.sign(Y[j] - Y[j - 1]), along = function (i) { return (hor ? X[i] - x0 : Y[i] - y0) * sg; };
    let L = j;   // how far the route runs on in the row (column) it left by
    while (L + 1 < n && (hor ? Y[L + 1] === Y[j] : X[L + 1] === X[j])) L++;
    // round 9, Phase 1 (test/pixfehler.js: a step of one art pixel reads as a curve of radius 6): a town
    // moved by less than 1.6 art pixels off the route's row: the route's straight runs on the town's row
    // (easePath moves its points), no S
    if (Math.abs(d) * K < 1.6) return { snap: true, j: j, L: L, v: hor ? y0 : x0, hor: hor };
    // round 7 (review 6: hard 45° stairs, uneven steps): the S's middle runs straight at 1 : 3 (else 1 : 2)
    // across, so every step of the stair is equally long, with short curves at its two corners
    const out = Rt + 1, ad = Math.abs(d),   // (round 8: the S, its curve 0.6 before, begins past the avenue's end, not over its last pixels)
      room = Math.min(along(L) - (L < n - 1 ? 1.5 : 0), lim - 0.05) - out;
    const span = room >= 3 * ad + 0.6 ? 3 * ad : room >= 2 * ad + 0.4 ? 2 * ad : Math.max(0.6, Math.min(Math.max(3, 2.5 * ad), room));
    const endAt = out + span, rr = Math.min(0.6, span * 0.2);
    let m = j;
    while (m < n && along(m) <= endAt + rr + 1e-6 && (hor ? Y[m] === Y[j] : X[m] === X[j])) m++;
    const step = function (at) { return Math.min(I[Math.min(m, n - 1)], I[j] + Math.max(0, at - along(j))); };
    const p1 = hor ? [x0 + sg * out, y0] : [x0, y0 + sg * out], p2 = hor ? [x0 + sg * endAt, Y[j]] : [X[j], y0 + sg * endAt], p3 = hor ? [p2[0] + sg, p2[1]] : [p2[0], p2[1] + sg];
    const S = roundLine([x0, p1[0], p2[0], p3[0]], [y0, p1[1], p2[1], p3[1]], [I[0], Math.min(I[j], step(out)), step(endAt), step(endAt + 1)], [0, rr, rr, 0]);
    S.xs.pop(); S.ys.pop(); S.ps.pop();
    return { x: S.xs, y: S.ys, i: S.ps, m: m, near: endAt > lim - 1.5 };   // near: the S ends at the other town
  }
  // how far along from the town (X[0], Y[0]) the other end's town begins, on the row the route leaves by
  function limOf(X, Y, far, K) {
    const P = planOf(far);
    if (!P || !P.city || !P.pl) return Infinity;
    const Rt = P.pl.R / K, n = X.length, fx = X[n - 1], fy = Y[n - 1];
    return Math.max(Math.abs(fx - X[0]), Math.abs(fy - Y[0])) - Rt;
  }
  // the route as drawn (tile coordinates and steps), both ends eased; once per route and town levels
  const EASE = new WeakMap();
  function easePath(e, c, W, K) {
    const key = c.length + ':' + c[0] + ':' + c[c.length - 1] + ':' + K + ':' + (e.a && e.a.level) + ':' + (e.b && e.b.level) + ':' + (e.a && e.a.built) + ':' + (e.b && e.b.built);
    let r = EASE.get(e);
    if (r && r.key === key) return r;
    const n = c.length;
    let X = [], Y = [], I = [0];
    for (let i = 0; i < n; i++) { X.push(c[i] % W); Y.push((c[i] / W) | 0); }
    for (let i = 1; i < n; i++) I.push(I[i - 1] + Math.max(Math.abs(X[i] - X[i - 1]), Math.abs(Y[i] - Y[i - 1])));
    const total = I[n - 1], RX = X.slice().reverse(), RY = Y.slice().reverse(), RI = I.map(function (v) { return total - v; }).reverse();
    let A = n > 1 ? easeEnd(X, Y, I, e.a, K, limOf(X, Y, e.b, K)) : null, B = n > 1 ? easeEnd(RX, RY, RI, e.b, K, limOf(RX, RY, e.a, K)) : null;
    // (round 9: a small offset: the run moved onto the town's row; the other end's S from there)
    if (A && A.snap) { for (let k = 1; k <= A.L; k++) { if (A.hor) Y[k] = A.v; else X[k] = A.v; } A = null; }
    if (B && B.snap) { for (let k = 1; k <= B.L; k++) { const m = n - 1 - k; if (B.hor) Y[m] = B.v; else X[m] = B.v; } B = null; }
    if (B === null && n > 1 && Y !== RY) { const RX2 = X.slice().reverse(), RY2 = Y.slice().reverse(); B = easeEnd(RX2, RY2, RI, e.b, K, limOf(RX2, RY2, e.a, K)); if (B && B.snap) B = null; }
    const ea = !!A || !!(B && B.near), eb = !!B || !!(A && A.near);
    if (A || B) {
      const bx = B ? B.x.slice().reverse() : [], by = B ? B.y.slice().reverse() : [], bi = B ? B.i.map(function (v) { return total - v; }).reverse() : [];
      const k0 = A ? A.m : 0, k1 = B ? n - 1 - B.m : n - 1;
      if (A && B && k0 > k1) {   // no room for both: one S from the one town's row to the other's
        X = [A.x[0], A.x[1], B.x[1], B.x[0]]; Y = [A.y[0], A.y[1], B.y[1], B.y[0]]; I = [A.i[0], A.i[1], total - B.i[1], total - B.i[0]];   // (round 7: the S's are dense, their first point out)
        // round 8 (two towns so near that their first points out passed each other: the line ran back): straight
        const ddx = B.x[0] - A.x[0], ddy = B.y[0] - A.y[0];
        if ((B.x[1] - A.x[1]) * ddx + (B.y[1] - A.y[1]) * ddy <= 0) { X = [A.x[0], B.x[0]]; Y = [A.y[0], B.y[0]]; I = [A.i[0], total - B.i[0]]; }
      } else {
        X = (A ? A.x : []).concat(X.slice(k0, k1 + 1), bx); Y = (A ? A.y : []).concat(Y.slice(k0, k1 + 1), by); I = (A ? A.i : []).concat(I.slice(k0, k1 + 1), bi);
      }
      for (let k = 1; k < I.length; k++) if (I[k] < I[k - 1]) I[k] = I[k - 1];
    }
    // round 6 (review: a river lengthwise under track and road): cross it short, on one bridge
    const gm = G.debug && G.debug.game;
    if (gm && gm.map && gm.map.feat && gm.W === W && X.length > 1) {
      // a yard moved off its tile (a river): the line from the nearest point of its edge, as endFix links it
      for (const [u, first] of [[e.a, true], [e.b, false]]) {
        const P = planOf(u);
        if (!P || P.city || !P.pl || !P.off) continue;
        const ux = u.x + P.off[0] / K, uy = u.y + P.off[1] / K, Rt = P.pl.R / K, k0 = first ? 0 : X.length - 1, x0 = X[k0], y0 = Y[k0];
        if (Math.abs(x0 - ux) <= Rt && Math.abs(y0 - uy) <= Rt) continue;
        const bx = Math.max(ux - Rt, Math.min(ux + Rt, x0)), by = Math.max(uy - Rt, Math.min(uy + Rt, y0));
        const lx = Math.abs(bx - x0) > 1e-6 && Math.abs(by - y0) > 1e-6 ? [bx, bx] : [bx], ly = lx.length === 2 ? [by, y0] : [by];
        if (first) { X = lx.concat(X); Y = ly.concat(Y); I = lx.map(function () { return I[0]; }).concat(I); }
        else { X = X.concat(lx.slice().reverse()); Y = Y.concat(ly.slice().reverse()); I = I.concat(lx.map(function () { return I[I.length - 1]; })); }
      }
      const lo = townRt(e.a, K), hi = townRt(e.b, K), D = riverDetour(X, Y, I, gm.map.feat, W, gm.H, lo ? lo + 0.4 : 0, hi ? hi + 0.4 : 0);
      if (D) { X = D.x; Y = D.y; I = D.i; }
    }
    r = { key: key, x: X, y: Y, i: I, total: total, ea: ea, eb: eb };   // ea, eb: an S at that end (endFix: no straight piece out of the town)
    EASE.set(e, r);
    return r;
  }
  // Round 6 (review 6: the river runs lengthwise under the track and the road beside it for tiles): where
  // the drawn line runs along a river (more than 1.5 tiles of it over the river's line: a crossing flatter than about 42°), it is drawn
  // round it: along the one bank, across the river short and as square as it can (one bridge), along
  // the other bank back to the route. Only the drawing (track, road, trains on it); the game's route
  // stays. The river's line from the game's river tiles (the same on every device, at once).
  // The river near (x, y) (tile coordinates, tile centres at whole numbers): the middle and the direction
  // of its tiles within r (principal axis), or null
  function riverNear(feat, W, H, x, y, r) {
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let ty = Math.ceil(y - r); ty <= Math.floor(y + r); ty++) for (let tx = Math.ceil(x - r); tx <= Math.floor(x + r); tx++) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H || !(feat[ty * W + tx] & 3) || (tx - x) * (tx - x) + (ty - y) * (ty - y) > r * r) continue;
      n++; sx += tx; sy += ty; sxx += tx * tx; syy += ty * ty; sxy += tx * ty;
    }
    if (!n) return null;
    const mx = sx / n, my = sy / n, th = 0.5 * Math.atan2(2 * (sxy / n - mx * my), (sxx / n - mx * mx) - (syy / n - my * my));
    return { n: n, mx: mx, my: my, dx: Math.cos(th), dy: Math.sin(th) };
  }
  // is (x, y) on the river's line (within half a tile of the axis of its tiles near)
  function riverOn(feat, W, H, x, y) {
    const r = riverNear(feat, W, H, x, y, 1.5);
    if (!r) return false;
    return (r.n === 1 ? Math.hypot(x - r.mx, y - r.my) : Math.abs((x - r.mx) * r.dy - (y - r.my) * r.dx)) < 0.5;
  }
  // how much of the polyline (xs, ys) lies on a river (tiles)
  function wetLen(feat, W, H, xs, ys) {
    let w = 0;
    for (let k = 0; k + 1 < xs.length; k++) {
      const dx = xs[k + 1] - xs[k], dy = ys[k + 1] - ys[k], len = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(len / 0.1));
      for (let t = 0; t < n; t++) if (riverOn(feat, W, H, xs[k] + dx * (t + 0.5) / n, ys[k] + dy * (t + 0.5) / n)) w += len / n;
    }
    return w;
  }
  // the drawn line (X, Y, steps I) with each long run along a river replaced by a short crossing; lo, hi:
  // how far from either end it may not change (a town's square). null when nothing changes.
  function riverDetour(X, Y, I, feat, W, H, lo, hi) {
    const S = [0];
    for (let k = 1; k < X.length; k++) S.push(S[k - 1] + Math.hypot(X[k] - X[k - 1], Y[k] - Y[k - 1]));
    const L = S[S.length - 1];
    if (L < 2) return null;
    const at = function (s) {   // the point and step at arc s
      let k = 1;
      while (k < S.length - 1 && S[k] < s) k++;
      const f = S[k] > S[k - 1] ? Math.max(0, Math.min(1, (s - S[k - 1]) / (S[k] - S[k - 1]))) : 0;
      return [X[k - 1] + (X[k] - X[k - 1]) * f, Y[k - 1] + (Y[k] - Y[k - 1]) * f, I[k - 1] + (I[k] - I[k - 1]) * f];
    };
    // the runs over the river (gaps under 0.6 tiles closed)
    const runs = [];
    let r0 = -1, last = -9;
    for (let s = 0.05; s < L; s += 0.1) {
      const p = at(s);
      if (!riverOn(feat, W, H, p[0], p[1])) continue;
      if (s - last > 0.6) { if (r0 >= 0) runs.push([r0, last]); r0 = s; }
      last = s;
    }
    if (r0 >= 0) runs.push([r0, last]);
    let out = null, from = 0;
    const nx = [], ny = [], ni = [];
    for (const [a0, a1] of runs) {
      if (a1 - a0 < 1.5 || a0 < lo || a1 > L - hi) continue;   // (review 6.4: 1.5, a straight line across a river at 45° (1.41) stays: its bridge is straight)
      const before = a0 - 2.5, after = a1 + 2.5;
      const sA0 = Math.max(lo, from, before), sD0 = Math.min(L - hi, after);
      const pA = at(Math.max(lo, a0 - 0.5)), pD = at(Math.min(L - hi, a1 + 0.5)), tl = Math.hypot(pD[0] - pA[0], pD[1] - pA[1]) || 1, tx = (pD[0] - pA[0]) / tl, ty = (pD[1] - pA[1]) / tl;
      const orig = wetLen(feat, W, H, [at(sA0)[0], at(sD0)[0]], [at(sA0)[1], at(sD0)[1]]);
      let best = null;
      for (let m = a0; m <= a1 + 1e-6; m += 0.25) {
        const M = at(m), rv = riverNear(feat, W, H, M[0], M[1], 2);
        if (!rv) continue;
        // (review 6.3: a slant bridge drawn in pixels is a stair nobody reads as a bridge) also the four
        // straight crossings, across or down, preferred: a straight deck between two straight girders
        for (let c = 0; c < 10; c++) {
          let qx, qy, ax = c >= 6;
          if (!ax) { const sg = c < 3 ? 1 : -1, tilt = [0, 0.4, -0.4][c % 3]; qx = -rv.dy * sg + tx * tilt; qy = rv.dx * sg + ty * tilt; }
          else { qx = [1, -1, 0, 0][c - 6]; qy = [0, 0, 1, -1][c - 6]; }
          const ql = Math.hypot(qx, qy) || 1;
          qx /= ql; qy /= ql;
          if (qx * tx + qy * ty < -0.1) continue;   // (review 6.4: a straight crossing sideways to the run, too)
          for (const h of [0.7, 1, 1.4]) for (const aa of [1, 2]) for (const dd of [1, 2]) {
            const sA = Math.max(lo, from, a0 - aa), sD = Math.min(L - hi, a1 + dd), A = at(sA), D = at(sD);
            const xs = [A[0], M[0] - qx * h, M[0] + qx * h, D[0]], ys = [A[1], M[1] - qy * h, M[1] + qy * h, D[1]];
            const w = wetLen(feat, W, H, xs, ys);
            let len = 0;
            for (let k = 0; k + 1 < xs.length; k++) len += Math.hypot(xs[k + 1] - xs[k], ys[k + 1] - ys[k]);
            const sc = w * 4 + (len - (sD - sA)) - (ax ? 2 : 0);
            if (!best || sc < best.sc) best = { sc: sc, w: w, xs: xs, ys: ys, sA: sA, sD: sD, iA: A[2], iD: D[2], len: len };
          }
        }
      }
      if (!best || best.w > 1.7 || best.w > orig - 0.2) continue;
      // the line up to the detour, the detour (its steps spread by length), on from its end
      for (let k = 0; k < X.length; k++) if (S[k] >= from - 1e-9 && S[k] < best.sA - 1e-9) { nx.push(X[k]); ny.push(Y[k]); ni.push(I[k]); }
      let l = 0;
      for (let k = 0; k < best.xs.length; k++) {
        if (k) l += Math.hypot(best.xs[k] - best.xs[k - 1], best.ys[k] - best.ys[k - 1]);
        nx.push(best.xs[k]); ny.push(best.ys[k]); ni.push(best.iA + (best.iD - best.iA) * l / best.len);
      }
      from = best.sD + 1e-6;
      out = true;
    }
    if (!out) return null;
    for (let k = 0; k < X.length; k++) if (S[k] >= from) { nx.push(X[k]); ny.push(Y[k]); ni.push(I[k]); }
    return { x: nx, y: ny, i: ni };
  }
  // The drawn track of one route at a stage: a bed of grey ballast with a rim of gravel, a sleeper every
  // other art pixel, two rails; where it crosses a road a level crossing (white bars across the road
  // on both sides, red and white barrier posts at its edges). Pixel sets, once per route and stage.
  const TSHAPE = new WeakMap(), TSETS = new WeakMap(), RSETS = new WeakMap();   // (round 8: the sets for the tests, only with G.pixTest)
  function trackShapeOld(e, g, lv) {   // (before round 10; no longer used)
    const geo = pixRailGeo(e, g), K = G.PixWorld.K(g), k = K / (1 << lv), sc = 1 / (1 << lv), key = geo.key + ':' + lv;   // (the roads known when it is made; again when a near tile comes, geo.key)
    let m = TSHAPE.get(e);
    if (m && m.key === key) return m;
    const bed = new Set(), rim = new Set(), sleep = new Set(), rail = new Set(), bars = new Set(), posts = new Set(), deck = new Set(), gird = new Set(), shadow = new Set(), pier = new Set(), abut = new Set();
    const gg = G.debug && G.debug.game, overRiver = function (x, y) { return gg && G.PixWorld.riverPx ? G.PixWorld.riverPx(gg, x / sc, y / sc) : false; };
    // the roads to cross: every road's body at this stage, and the avenues of the towns at both ends
    const bodies = [];
    for (const r of ROADV) if (r.bodySet && r.lv === lv) bodies.push(r.bodySet);
    const aves = [], stz = [];
    for (const u of [e.a, e.b]) {
      const P = planOf(u);
      if (P && P.city) {
        const ox = P.off ? P.off[0] : 0, oy = P.off ? P.off[1] : 0, cx = (u.x + 0.5) * k + ox * sc, cy = (u.y + 0.5) * k + oy * sc;
        aves.push(cx, cy, P.pl.R * sc, P.pl.ground);
        // round 6: the station's own track (the plan draws it): the route's is not drawn there
        if (P.pl.trk) { const z = P.pl.trk.zone; if (z) for (const z2 of P.pl.trk.zones || [z]) stz.push(cx + z2[0] * sc - 0.5, cy + z2[1] * sc, cx + z2[2] * sc + 0.5, cy + z2[3] * sc); else stz.push(cx + P.pl.trk.x0 * sc - 0.5, cy - 6 * sc, cx + P.pl.trk.x1 * sc + 0.5, cy + 2 * sc); }   // (round 8: D, E: the hall only; the page draws the S out of it)
      }
    }
    const inStation = function (x, y) { for (let q = 0; q < stz.length; q += 4) if (x >= stz[q] && x <= stz[q + 2] && y >= stz[q + 1] && y <= stz[q + 3]) return true; return false; };
    const onRoad = function (x, y) {
      const key2 = Math.floor(y) * 65536 + Math.floor(x);
      for (const b of bodies) if (b.has(key2)) return true;
      // round 8 (review 7.4: barriers with no road, a box of them over a junction): a town's road where its
      // plan lays one (asphalt, lane line, drive; the last rect at a point decides), not a band assumed
      for (let q = 0; q < aves.length; q += 4) {
        const dx = (Math.floor(x) - Math.round(aves[q])) / sc, dy = (Math.floor(y) - Math.round(aves[q + 1])) / sc;   // (the plan's pixel p holds its x p − round(cx), G.PixMap.render)
        if (Math.abs(dx) > aves[q + 2] / sc || Math.abs(dy) > aves[q + 2] / sc) continue;
        // (round 8, Phase 5: two towns close by: the ground there is the nearer one's, G.PixMap render)
        let other = false;
        const dm = Math.max(Math.abs(x - aves[q]), Math.abs(y - aves[q + 1]));
        for (let q2 = 0; q2 < aves.length && !other; q2 += 4) if (q2 !== q && Math.max(Math.abs(x - aves[q2]), Math.abs(y - aves[q2 + 1])) < dm) other = true;
        if (other) continue;
        const gr = aves[q + 3];
        for (let k = gr.length - 1; k >= 0; k--) { const r = gr[k]; if (dx >= r[0] && dx < r[2] && dy >= r[1] && dy < r[3]) { const m = r[4]; if (m === 1 || m === 17 || m === 12) return true; break; } }
      }
      return false;
    };
    const xs = geo.xs, ys = geo.ys, wB = lv ? 1 : 2;
    // the samples along the line (every half art pixel), and where the drawn river is under any part
    // of the bed (review 5.1); round 6: gaps shorter than 6 art pixels are closed, so one crossing is
    // one bridge, also over a river that runs along the track for a while
    const SX = [], SY = [], SNX = [], SNY = [], SDX = [], SDY = [], SW = [];
    for (let i = 0; i + 1 < xs.length; i++) {
      const ax = (xs[i] + 0.5) * k, ay = (ys[i] + 0.5) * k, bx = (xs[i + 1] + 0.5) * k, by = (ys[i + 1] + 0.5) * k;
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      for (let t = 0; t <= len; t += 0.5) {
        const x = ax + dx * t / len, y = ay + dy * t / len, nx = -dy / len, ny = dx / len;
        let wet = 0;
        for (let o = -wB - 1; o <= wB + 1 && !wet; o++) for (const a2 of [-2, 0, 2]) if (overRiver(x + nx * o + dx / len * a2, y + ny * o + dy / len * a2)) { wet = 1; break; }
        SX.push(x); SY.push(y); SNX.push(nx); SNY.push(ny); SDX.push(dx / len); SDY.push(dy / len); SW.push(wet);
      }
    }
    for (let q = 0; q < SW.length;) {
      if (SW[q]) { q++; continue; }
      let j = q; while (j < SW.length && !SW[j]) j++;
      if (q > 0 && j < SW.length && j - q < 12) for (let r2 = q; r2 < j; r2++) SW[r2] = 1;
      q = j;
    }
    let inX = false, lastSl = -1;
    const xBars = [], halfBars = function () {
      const n = xBars.length / 2;
      for (let j = 0; j < n; j++) { const o = xBars[2 * j + 1]; if (o < 0 ? j < n / 2 : j >= n / 2) bars.add(xBars[2 * j]); }
      xBars.length = 0;
    };
    const slope = new Set();   // the sleepers off the axes (over the rails where a rail steps across the middle)
    const SC = G.pixTest ? [] : null;   // round 8: per sample 2 in a station (not drawn), 1 a level crossing (test/pixfehler.js)
    const slX = function (qx) { return (qx & 1) === 0; }, slY = function (qx, qy) { return (qy & 1) === 0; };
    for (let q = 0, s = 0; q < SX.length; q++, s += 0.5) {
      const x = SX[q], y = SY[q], nx = SNX[q], ny = SNY[q], X = Math.floor(x), Y = Math.floor(y), dx = SDX[q], dy = SDY[q], len = 1;
      if (inStation(x, y)) { inX = false; if (SC) SC[q] = 2; continue; }
      const cross = lv === 0 && onRoad(x, y) && (onRoad(x + nx * 4, y + ny * 4) || onRoad(x - nx * 4, y - ny * 4));   // a road across, not one beside (round 7: also a flat crossing, the road on one side; one beside never touches the middle)
      if (SC) SC[q] = cross ? 1 : 0;
      // (review 7.1: a band of sleepers here, single ones there, a double one at the seam) a sleeper on every
      // other art pixel along the line, counted on the map (as the station's track: even columns), not by samples
      const sl0 = Math.abs(dx) >= Math.abs(dy) ? slX : slY;
      // round 8 (review 7.4: on a slope single sleepers and pairs) off the axes a sleeper every 2 art pixels
      // along the line (by length), on the axes on the even columns (rows) as the station's track
      // round 8 (test/pixfehler.js: sleepers of two sizes on a slope): off the axes one sleeper pixel on the
      // line's middle in every other column (row), so they are all alike and equally far apart along it
      const axis = Math.abs(dx) < 0.02 || Math.abs(dy) < 0.02, sl = axis ? sl0 : function () { return false; };
      if (!axis && lv === 0 && !cross) { const col = Math.abs(dx) >= Math.abs(dy) ? X : Y; if ((col & 1) === 0 && col !== lastSl) { slope.add(Y * 65536 + X); lastSl = col; } }
      const wet = SW[q] === 1;
      if (wet) {
        // round 6: a steel bridge: a deck with the sleepers on it, a light girder at each side, its
        // shadow on the water (2 art pixels down and right), at each bank a stone abutment across the
        // whole width, and a pier under it every 6 art pixels, its head showing on the shadow side
        const end = q === 0 || q === SX.length - 1 || !SW[q - 1] || !SW[q + 1];
        for (let o = -wB - 1; o <= wB + 1; o++) {
          const qx = Math.floor(x + nx * o), qy = Math.floor(y + ny * o), v = qy * 65536 + qx;
          if (end && lv === 0) abut.add(v); else (Math.abs(o) === wB + 1 ? gird : deck).add(v);
          for (let d = 1; d <= (lv ? 1 : 2); d++) if (overRiver(qx + d + 0.5, qy + d + 0.5)) shadow.add((qy + d) * 65536 + qx + d);   // only on the water
        }
        if (lv === 0 && !end && (Math.floor(s) % 6) === 0 && (s % 1) === 0) { const side = nx + ny >= 0 ? 1 : -1; for (const o of [wB + 2, wB + 3]) pier.add(Math.floor(y + ny * side * o) * 65536 + Math.floor(x + nx * side * o)); }
      }
      for (let o = -wB - 1; o <= wB + 1; o++) {
        const qx = Math.floor(x + nx * o), qy = Math.floor(y + ny * o), v = qy * 65536 + qx;
        if (wet) { if (lv === 0 && Math.abs(o) === 1) rail.add(v); if (lv === 0 && Math.abs(o) <= 1 && sl(qx, qy)) sleep.add(v); continue; }
        if (Math.abs(o) <= wB) { if (!cross) bed.add(v); } else if (!cross) rim.add(v);
        if (lv === 0 && Math.abs(o) === 1) rail.add(v);
        if (lv === 0 && Math.abs(o) <= 1 && sl(qx, qy) && !cross) sleep.add(v);
      }
      if (lv > 0) rail.add(Y * 65536 + X);
      // round 8, Phase 1 (review: «every crossing a box of two bars and four posts»): half barriers, one
      // on each side of the track over the half of the road where the traffic comes in, crosswise
      // (the bar on the one side over the first half of the crossing, on the other over the second),
      // a post at the root of each
      if (cross) {
        for (const o of [-3, 3]) { const bx2 = Math.floor(x + nx * o), by2 = Math.floor(y + ny * o); if (onRoad(bx2 + 0.5, by2 + 0.5)) xBars.push(by2 * 65536 + bx2, o); }   // (round 8: only on the road, review 7.4 26)
        if (!inX) posts.add(Math.floor(y + ny * -3 - dy / len) * 65536 + Math.floor(x + nx * -3 - dx / len));
      } else if (inX) { posts.add(Math.floor(y + ny * 3) * 65536 + Math.floor(x + nx * 3)); halfBars(); }
      inX = cross;
    }
    halfBars();
    // round 6: a buffer stop where the track ends in a yard (factory, port ...): a bar across the
    // track, red and white, the last 2 art pixels of the line
    const bufR = new Set(), bufW = new Set();
    if (lv === 0 && SX.length > 4) for (const [u, q0, sg] of [[e.a, 0, 1], [e.b, SX.length - 1, -1]]) {
      const P = planOf(u);
      if (!P || P.city || !P.pl) continue;
      for (let t = 0; t < 4; t++) {
        const q = q0 + sg * t, x = SX[q], y = SY[q], nx = SNX[q], ny = SNY[q];
        for (let o = -wB - 1; o <= wB + 1; o++) { const v = Math.floor(y + ny * o) * 65536 + Math.floor(x + nx * o); (((o + wB + 1) >> 1) & 1 ? bufW : bufR).add(v); }
      }
    }
    for (const q of [...bufR, ...bufW]) { rail.delete(q); sleep.delete(q); }
    for (const q of rail) { sleep.delete(q); }
    for (const q of slope) if (!bufR.has(q) && !bufW.has(q)) { sleep.add(q); rail.delete(q); }
    for (const q of bed) rim.delete(q);
    for (const q of abut) { deck.delete(q); gird.delete(q); }
    for (const q of [...deck, ...gird, ...abut]) { bed.delete(q); rim.delete(q); shadow.delete(q); }
    for (const q of abut) { sleep.delete(q); }
    const toPath = function (set) { const p = new Path2D(); for (const v of set) { const y = Math.floor(v / 65536), x = v - y * 65536; p.rect(x, y, 1, 1); } return p; };
    for (const q of [...deck, ...gird, ...abut]) pier.delete(q);
    for (const q of pier) shadow.delete(q);
    for (const b of bodies) { for (const q of shadow) if (b.has(q)) shadow.delete(q); for (const q of pier) if (b.has(q)) pier.delete(q); }   // not on a road beside
    if (G.pixTest && lv === 0) TSETS.set(e, { bed: bed, rim: rim, sleep: sleep, rail: rail, bars: bars, posts: posts, deck: deck, gird: gird, abut: abut, bufR: bufR, bufW: bufW, SX: SX, SY: SY, SW: SW, SC: SC });   // round 8: for test/pixfehler.js
    m = { key: key, abut: toPath(abut), bed: toPath(bed), rim: toPath(rim), sleep: toPath(sleep), rail: toPath(rail), bars: toPath(bars), posts: toPath(posts), deck: toPath(deck), gird: toPath(gird), shadow: toPath(shadow), pier: toPath(pier), bufR: toPath(bufR), bufW: toPath(bufW) };
    TSHAPE.set(e, m);
    return m;
  }
  // Round 10, block 3 (point 11): a narrow track, 3 art pixels wide at the near stage (before 7): two
  // rails in a light steel grey, between them the ballast with a sleeper on every other step, in the
  // palette's calm tones; further out one line. Over everything, rivers included (no bridge). At a
  // town's end (point 14) a small station, one picture for all: a platform beside the last 10 art
  // pixels, a house with a red roof behind it, a buffer stop across the end.
  // Round 14 (doku/recherche-runde14.md): a terminus at every town end of a route (the station grows
  // with its town), the train held on the track and standing at the platform a moment (parkedTrains).
  // Only the picture, never the game. (Six other ways were compared and removed after round 14.)
  // the two ends of a drawn route at the near stage, in art pixels: where it ends (x, y), the way into the
  // line (ux, uy), the station's side (nx, ny: north of a row, west of a column), the straight run at the
  // end (st) and the platform's length L (the straight, 20 to 38; the train is 37 long)
  function endsOf(geo, K) {
    if (geo.eK === K) return geo.eI;
    const xs = geo.xs, ys = geo.ys, N = xs.length, out = [];
    const ax = function (v) { return Math.round((v + 0.5) * K - 0.5); };
    for (const en of geo.ends) {
      const i = en[1], j = i === 0 ? Math.min(1, N - 1) : Math.max(0, N - 2), x = ax(xs[i]), y = ax(ys[i]), jx = ax(xs[j]), jy = ax(ys[j]);
      let ux = Math.sign(jx - x), uy = Math.sign(jy - y);
      const st = ux && uy ? 0 : Math.max(Math.abs(jx - x), Math.abs(jy - y));
      if (ux && uy) uy = 0;
      // (13.12.2026: as long as a train, by the town's level, not the whole straight: a halt 14, a station 22, a hall 30)
      const lvl = en[2] || 1, Lw = lvl >= 13 ? 30 : lvl >= 5 ? 22 : 14;
      out.push({ city: !!en[0], x: x, y: y, ux: ux, uy: uy, nx: Math.abs(uy), ny: Math.abs(ux), st: st, L: Math.min(Lw, Math.max(12, st)), lvl: lvl });
    }
    geo.eK = K; geo.eI = out;
    return out;
  }
  function trackShape(e, g, lv) {
    const MOD = G.PIX_STYLE.era !== 'mittelalter';
    const geo = pixRailGeo(e, g), K = G.PixWorld.K(g), k = K / (1 << lv), key = geo.key + ':' + lv + ':' + (e.a && e.a.owner ? e.a.owner.id : 0);
    let m = TSHAPE.get(e);
    if (m && m.key === key) return m;
    const rail = new Set(), bed = new Set(), sleep = new Set(), plat = new Set(), platE = new Set(), roof = new Set(), roofD = new Set(), wall = new Set(), buf = new Set(), canL = new Set(), canD = new Set(), pad = new Set();
    const truckC = new Set(), truckB = new Set(), sid = new Set(), sidS = new Set(), wtO = new Set(), wtF = new Set();   // (round 14: the station grows with its town)
    const MOD11 = MOD;
    const xs = geo.xs, ys = geo.ys, N = xs.length, put = function (set, x, y) { set.add(y * 65536 + x); };
    const PX = [], PY = [];
    for (let i = 0; i < N; i++) { PX.push(Math.round((xs[i] + 0.5) * k - 0.5)); PY.push(Math.round((ys[i] + 0.5) * k - 0.5)); }
    let step = 0;
    const DIAG = [];
    for (let i = 0; i + 1 < N; i++) {
      const dx = PX[i + 1] - PX[i], dy = PY[i + 1] - PY[i], n = Math.max(Math.abs(dx), Math.abs(dy));
      if (!n) continue;
      const ux = dx / n, uy = dy / n, diag = Math.abs(ux) > 0.01 && Math.abs(uy) > 0.01;
      // round 12, block 3: a slope near is its own picture (below), not stamped row by row
      if (diag && !lv && MOD) { DIAG.push(i); step += n + 1; continue; }
      for (let t = 0; t <= n; t++, step++) {
        const x = Math.round(PX[i] + ux * t), y = Math.round(PY[i] + uy * t);
        if (lv) { put(rail, x, y); continue; }
        // the sides: across an axis, beside a slope in its row (a clean band of 3 per row)
        const sx = diag ? 1 : Math.round(-uy), sy = diag ? 0 : Math.round(ux);
        put(rail, x + sx, y + sy); put(rail, x - sx, y - sy);
        put((step & 1) ? bed : sleep, x, y);
        // round 11, block 4 (point 15): a dark bed one art pixel wider on both sides, so the light
        // rails stand out against the green
        if (MOD11) { put(bed, x + 2 * sx, y + 2 * sy); put(bed, x - 2 * sx, y - 2 * sy); }
      }
    }
    for (const q of rail) { bed.delete(q); sleep.delete(q); }
    for (const q of sleep) bed.delete(q);
    // Round 12, block 3 (doku/recherche-runde12.md: a 45° line in pixel art is a clean staircase of one,
    // without smoothing): a slope near is laid by its distance from the track's line, the same rule as
    // the straight track: under 0.85 art pixels the middle (ballast), from 0.85 to 1.77 a rail, to 2.5
    // the dark bed. On a straight that is the middle, a rail at 1, the bed at 2, as stamped; under 45°
    // the rails lie 2 pixels each side in a row, 3 of ballast between them, the bed 3 out (4.9 pixels
    // across, as the straight's 5): two light staircases on a dark band, no pixel of a rail touching
    // the other. At its ends the distance counts from the corner too (round), and a pixel belongs to
    // the slope only where it is nearer to it than to the straight beside: the rails go on from the
    // straight's into the slope's without a step or gap
    if (DIAG.length) {
      const segD = function (j, x, y) {   // distance from segment j, or Infinity outside its strip
        const ax = PX[j], ay = PY[j], dx = PX[j + 1] - ax, dy = PY[j + 1] - ay, L = Math.hypot(dx, dy);
        if (!L) return Infinity;
        const p = ((x - ax) * dx + (y - ay) * dy) / L;
        return p < -1e-9 || p > L + 1e-9 ? Infinity : Math.abs((x - ax) * dy - (y - ay) * dx) / L;
      };
      const isDiag = function (j) { return j >= 0 && j + 1 < N && PX[j + 1] !== PX[j] && PY[j + 1] !== PY[j]; };
      const own = new Map();   // pixel → [its distance from a slope, kind]
      for (const i of DIAG) {
        const x0 = Math.min(PX[i], PX[i + 1]) - 4, x1 = Math.max(PX[i], PX[i + 1]) + 4, y0 = Math.min(PY[i], PY[i + 1]) - 4, y1 = Math.max(PY[i], PY[i + 1]) + 4;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          let d = segD(i, x, y);
          // the round join at an inner corner (not at the line's ends: those stay square, as the straight's)
          if (i > 0) d = Math.min(d, Math.hypot(x - PX[i], y - PY[i]));
          if (i + 2 < N) d = Math.min(d, Math.hypot(x - PX[i + 1], y - PY[i + 1]));
          if (d > 2.5) continue;
          // a straight beside, nearer or as near: its own stamp stays
          let nb = Infinity;
          for (let j = Math.max(0, i - 3); j <= Math.min(N - 2, i + 3); j++) if (j !== i && !isDiag(j)) nb = Math.min(nb, segD(j, x, y));
          if (nb <= d) continue;
          const q = y * 65536 + x, o = own.get(q);
          if (!o || d < o) own.set(q, d);
        }
      }
      for (const [q, d] of own) {
        rail.delete(q); bed.delete(q); sleep.delete(q);
        put(d >= 0.85 && d <= 1.77 ? rail : bed, q % 65536, Math.floor(q / 65536));
      }
    }
    if (!lv && N >= 2) for (const [city, i, , join] of geo.ends) {
      if (join && MOD11) {   // (13.12.2026: a route on a town's other side: no station, the track on a patch of town ground at its rim)
        const j = i === 0 ? 1 : N - 2;
        let ux = Math.sign(PX[j] - PX[i]), uy = Math.sign(PY[j] - PY[i]);
        if (ux && uy) uy = 0;
        const nx = Math.abs(uy), ny = Math.abs(ux);
        for (let t = -8; t <= 3; t++) for (let d = -4; d <= 4; d++) if (!((t === -8 || t === 3) && Math.abs(d) === 4)) put(pad, PX[i] + ux * t + nx * d, PY[i] + uy * t + ny * d);
        continue;
      }
      if (!city) continue;
      const j = i === 0 ? 1 : N - 2, x = PX[i], y = PY[i];
      let ux = Math.sign(PX[j] - x), uy = Math.sign(PY[j] - y);
      if (ux && uy) uy = 0;   // (a slope at the end: the station along its row)
      if (!ux && !uy) continue;
      const nx = Math.abs(uy), ny = Math.abs(ux);   // the side of the station: north of a row, west of a column
      // round 14: a terminus at every town end (stationOf); medieval: the small station of round 6
      if (MOD11) { stationOf(endsOf(geo, K)[i === 0 ? 0 : 1], { pad: pad, plat: plat, platE: platE, canL: canL, canD: canD, wall: wall, roof: roof, roofD: roofD, buf: buf, truckC: truckC, truckB: truckB, sid: sid, sidS: sidS, wtO: wtO, wtF: wtF }, put, ((i === 0 ? e.a : e.b) || {}).level || 1); continue; }
      for (let t = 0; t < 12; t++) {
        const ax = x + ux * t, ay = y + uy * t;
        put(t === 0 || t === 11 ? platE : plat, ax - nx * 2, ay - ny * 2);
        put(platE, ax - nx * 3, ay - ny * 3);
        if (t >= 2 && t <= 9) for (let d = 4; d <= 7; d++) put(d === 4 ? wall : d === 5 || d === 7 ? roofD : roof, ax - nx * d, ay - ny * d);
      }
      for (let o = -1; o <= 1; o++) put(buf, x + nx * o, y + ny * o);
    }
    for (const q of buf) { rail.delete(q); bed.delete(q); sleep.delete(q); }
    if (MOD11) for (const S of [plat, platE, canL, canD, wall, roof, roofD]) for (const q of S) { rail.delete(q); bed.delete(q); sleep.delete(q); }
    const toPath = function (set) { const p = new Path2D(); for (const v of set) { const y = Math.floor(v / 65536), x = v - y * 65536; p.rect(x, y, 1, 1); } return p; };
    if (G.pixTest && lv === 0) TSETS.set(e, { rail: rail, bed: bed, sleep: sleep, plat: plat, roof: roof, PX: PX, PY: PY });
    for (const S of [sid, sidS, wtO, wtF, truckC, truckB]) for (const q of S) pad.add(q);
    m = { key: key, simple: true, grow: sid.size + truckC.size + wtO.size ? { truckC: toPath(truckC), truckB: toPath(truckB), sid: toPath(sid), sidS: toPath(sidS), wtO: toPath(wtO), wtF: toPath(wtF) } : null, pad: toPath(pad), rail: toPath(rail), bed: toPath(bed), sleep: toPath(sleep), plat: toPath(plat), platE: toPath(platE), roof: toPath(roof), roofD: toPath(roofD), wall: toPath(wall), buf: toPath(buf), canL: toPath(canL), canD: toPath(canD), mod: MOD11 };
    TSHAPE.set(e, m);
    return m;
  }
  // Round 14: a town's end of a route, into the sets of trackShape (art pixels at the near stage). t runs
  // from the end into the line, d across it (plus: the station's side, north or west). A terminus at
  // every track: as round 11 (platform with a white edge, a canopy, the house beside), L long.
  // (doku/recherche-runde14.md, tycoon): the station grows with its town: from level 3 two lorries on
  // its forecourt, (14.12.2026: no siding with a waiting train any more)
  function stationOf(E, o, put, lvl) {
    const x = E.x, y = E.y, ux = E.ux, uy = E.uy, nx = E.nx, ny = E.ny, L = E.L;
    if (!ux && !uy) return;
    const P = function (set, t, d) { put(set, x + ux * t - nx * d, y + uy * t - ny * d); };
    // (13.12.2026: the pad reaches back to the town, no grass between; a halt below level 5 has no house)
    const big = lvl >= 5, D1 = big ? 12 : 6;
    // (14.12.2026, Blackout: «station and town more connected»: the pad reaches 18 back, under the
    // town's rim, so no grass lies between them)
    const B0 = -18;
    for (let t = B0; t <= L + 1; t++) for (let d = -4; d <= D1; d++) if (!((t === B0 || t === L + 1) && (d === -4 || d === D1))) P(o.pad, t, d);
    const hs = (L - 10) >> 1;
    for (let t = 0; t < L; t++) {
      P(o.platE, t, 2);
      for (let d = 3; d <= 5; d++) P(t >= 3 && t <= L - 4 && d <= 4 ? (d === 3 ? o.canL : o.canD) : o.plat, t, d);
    }
    if (big) {
      for (let t = hs; t <= hs + 9; t++) for (let d = 6; d <= 11; d++) P(d === 6 ? o.wall : d <= 8 ? o.roof : o.roofD, t, d);
      // (14.12.2026: a dark outline round the house, as the town's buildings have)
      for (let t = hs - 1; t <= hs + 10; t++) { P(o.wtO, t, 12); if (t === hs - 1 || t === hs + 10) for (let d = 6; d <= 11; d++) P(o.wtO, t, d); }
    }
    for (let d = -2; d <= 2; d++) P(o.buf, 0, d);
    if (lvl >= 5) {
      const lorry = function (t0) { for (let t = t0; t < t0 + 5; t++) for (let d = 7; d <= 9; d++) P(t < t0 + 2 ? o.truckC : o.truckB, t, d); };
      for (const t0 of [(L - 10 >> 1) + 11, (L - 10 >> 1) - 7]) if (t0 >= 0 && t0 + 5 <= L) lorry(t0);
    }
    // (14.12.2026, wish of Blackout: the siding with its waiting train beside a big town's station is
    // gone; it looked like a second, broken train)
  }
  const TRK_MS = 4;
  let trkMs = 0;
  // the ends of a route with a station of their own that are in view
  function eachEnd(geo, e, K, z, ox, oy, fn) {
    const E2 = endsOf(geo, K), V = G.debug.view;
    for (let i = 0; i < 2; i++) {
      const u = i ? e.b : e.a, E = E2[i], kd = u && PD.kindOf(u);
      if (!E || !kd || (kd === 'city' && !geo.ends[i][0])) continue;
      const x = E.x / K * z + ox, y = E.y / K * z + oy, m = 40 / K * z;
      if (x > -m && y > -m && x < V.cw + m && y < V.ch + m) fn(E, u, kd);
    }
  }
  function trackPix(ctx, e, g, z, ox, oy, dpr) {
    const K = G.PixWorld.K(g), lv = G.PixWorld.artStage(K, z, dpr), u = z / (K / (1 << lv));
    // 24.12.2026: at most TRK_MS milliseconds a picture for lines that have to be made (many at once in a new
    // view late in a round: 180 ms in one go); the others show their last shape, or come a picture later
    if (RL && G.PIX_STYLE.era !== 'mittelalter') {   // 25.12.2026: strokes along the line and drawn stations (src/06m_real.js), nothing to make before
      const geo = pixRailGeo(e, g);
      if (geo && geo.simple) {
        const k0 = z * dpr / K;   // device pixels per art pixel of the near stage
        ctx.save(); ctx.setTransform(k0, 0, 0, k0, ox * dpr, oy * dpr);
        if (!lv) eachEnd(geo, e, K, z, ox, oy, function (E, u, kd) { RL.station(ctx, E, kd, u.owner, NOW, u.id); });
        RL.track(ctx, geo, K, e.a.owner, lv, dpr / k0);
        ctx.restore();
        return;
      }
    }
    let m = TSHAPE.get(e);
    if (trkMs >= TRK_MS) { if (!m || m.lv !== lv) return; }
    else { const t0 = performance.now(), o = m; m = trackShape(e, g, lv); if (m !== o) { m.lv = lv; trkMs += performance.now() - t0; } }
    ctx.save();
    ctx.setTransform(u * dpr, 0, 0, u * dpr, ox * dpr, oy * dpr);
    if (m.simple && m.mod) {   // round 11, block 4: a dark bed and light rails near; middle a fine line in the owner's colour
      if (lv) {
        const o = e.a.owner;
        ctx.fillStyle = o.css || 'rgb(' + o.r + ',' + o.g + ',' + o.b + ')'; ctx.fill(m.rail);
        ctx.restore();
        return;
      }
      ctx.fillStyle = '#a49d99'; ctx.fill(m.pad);   // the station's pad of town ground (MAT[8][1] of src/06h_pixmap.js)
      if (m.grow) {   // round 14: lorries and a siding with a waiting train
        const o = e.a.owner, G2 = m.grow;
        ctx.fillStyle = '#2c303d'; ctx.fill(G2.sidS);
        ctx.fillStyle = '#cbd0d3'; ctx.fill(G2.sid);
        ctx.fillStyle = '#16273b'; ctx.fill(G2.wtO);   // (14.12.2026: the house's outline, as the town's)
        ctx.fillStyle = '#3b4656'; ctx.fill(G2.truckC);
        ctx.fillStyle = '#d9d5c9'; ctx.fill(G2.truckB);
      }
      // round 14, part A point 5 (tracks calmer than the towns): the rails a mid grey on a bed only a
      // little darker, instead of near white on near black (the contrast of the towns' light roofs);
      // the stations keep their light colours, so they stand out on the calm line
      ctx.fillStyle = '#464b52'; ctx.fill(m.bed);
      ctx.fillStyle = '#3e434a'; ctx.fill(m.sleep);
      ctx.fillStyle = '#8b9296'; ctx.fill(m.rail);
      ctx.fillStyle = '#a4acb1'; ctx.fill(m.plat);
      ctx.fillStyle = '#edeef4'; ctx.fill(m.platE);
      ctx.fillStyle = '#747c89'; ctx.fill(m.canL);
      ctx.fillStyle = '#4f515e'; ctx.fill(m.canD);
      ctx.fillStyle = '#d2d3c9'; ctx.fill(m.wall);
      {   // (14.12.2026: the house's roof in the owner's colour, as the town's roofs)
        const ow = e.a.owner;
        ctx.fillStyle = 'rgb(' + ow.r + ',' + ow.g + ',' + ow.b + ')'; ctx.fill(m.roof);
        ctx.fillStyle = 'rgb(' + (ow.r * 0.72 | 0) + ',' + (ow.g * 0.72 | 0) + ',' + (ow.b * 0.72 | 0) + ')'; ctx.fill(m.roofD);
      }
      ctx.fillStyle = '#9d303c'; ctx.fill(m.buf);
      ctx.restore();
      return;
    }
    if (m.simple) {   // round 10: the narrow track and the small station
      ctx.fillStyle = '#5b626e'; ctx.fill(m.bed);
      ctx.fillStyle = '#4f444d'; ctx.fill(m.sleep);
      ctx.fillStyle = '#898d95'; ctx.fill(m.rail);
      ctx.fillStyle = '#a4acb1'; ctx.fill(m.plat);
      ctx.fillStyle = '#5b626e'; ctx.fill(m.platE);
      ctx.fillStyle = '#d2d3c9'; ctx.fill(m.wall);
      ctx.fillStyle = '#934d39'; ctx.fill(m.roof);
      ctx.fillStyle = '#7c342e'; ctx.fill(m.roofD);
      ctx.fillStyle = '#9d303c'; ctx.fill(m.buf);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#2c303d'; ctx.fill(m.shadow);   // the bridge's shadow on the water (one flat tone, no soft blend)
    ctx.fillStyle = '#747c89'; ctx.fill(m.pier);     // its piers (concrete heads)
    ctx.fillStyle = '#3d4552'; ctx.fill(m.deck);     // the bridge: a steel deck
    ctx.fillStyle = '#a4acb1'; ctx.fill(m.gird);     // and its light girders at the sides
    ctx.fillStyle = '#898d95'; ctx.fill(m.abut);     // stone abutments at the banks (review 6.4: grey stone, the olive read as grass)
    ctx.fillStyle = '#8e9071'; ctx.fill(m.rim);      // gravel at the edge
    ctx.fillStyle = '#5b626e'; ctx.fill(m.bed);      // the ballast
    ctx.fillStyle = '#59342f'; ctx.fill(m.sleep);    // sleepers
    ctx.fillStyle = '#a4acb1'; ctx.fill(m.rail);     // rails
    ctx.fillStyle = '#edeef4'; ctx.fill(m.bars);     // level crossing: white bars on the road
    ctx.fillStyle = '#9d303c'; ctx.fill(m.posts);    // and the barrier posts
    ctx.fillStyle = '#66282e'; ctx.fill(m.bufR);     // round 6: the buffer stop in a yard, red
    ctx.fillStyle = '#edeef4'; ctx.fill(m.bufW);     // and white
    const rm = ROADS.get(e);
    if (rm && rm.lv === lv) for (const b of rm.bridges) bridgeRail(ctx, b, lv);   // round 7: the road bridge's railings over the rail bed's rim
    ctx.restore();
  }
  // a route's tiles' box (min x, min y, max x, max y), once per path
  const RBOX = new WeakMap();
  function railBox(o, W) {
    const c = o.path.pts || o.path;
    let b = RBOX.get(o);
    if (b && b[4] === c.length) return b;
    b = [1e9, 1e9, -1e9, -1e9, c.length];
    for (const t of c) { const x = t % W, y = (t / W) | 0; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
    RBOX.set(o, b);
    return b;
  }
  function roadShape(e, c, W, K, lv, big, feat) {
    let m = ROADS.get(e);
    const key = c.length + ':' + c[0] + ':' + c[c.length - 1] + ':' + K + ':' + lv + ':' + big + ':' + (e.a && e.a.level) + ':' + (e.b && e.b.level) + ':' + (G.PixWorld && G.debug && G.debug.game ? G.PixWorld.riverKey(G.debug.game, e) : 0);
    if (m && m.key === key) return m;
    const k = K / (1 << lv), sc = 1 / (1 << lv);
    // the corners of the path (tile centres, art pixels of this stage)
    // (round 6: the route as drawn, eased out of the towns on their rows, easePath)
    const pts = [], EP = easePath(e, c, W, K), EX = EP.x, EY = EP.y, EN = EX.length;
    for (let i = 0; i < EN; i++) {
      if (i && i < EN - 1 && Math.abs((EX[i] - EX[i - 1]) * (EY[i + 1] - EY[i]) - (EY[i] - EY[i - 1]) * (EX[i + 1] - EX[i])) < 1e-9) continue;
      pts.push([(EX[i] + 0.5) * k, (EY[i] + 0.5) * k]);
    }
    // round the corners (Chaikin, twice), then sample every half art pixel
    let P = pts;
    for (let r = 0; r < 2 && P.length > 2; r++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
    // round 8 (review 7.4: the road under the track's bed in an S, a slant crossing at every bend): the road
    // follows the track as drawn (pixRailGeo, its line moved back onto the tiles' middle), so the verge
    // between the bed and the road is the same on straights and in curves
    // (on the track's own line; the avenue's side lies 6 art pixels from the tiles' middle, the track
    // −oT·K before it: so 6 − oT·K from the track, on either side)
    const gT = G.debug && G.debug.game;
    let oPx = 0;
    if (gT && gT.W === W && e.path) {
      const geo = pixRailGeo(e, gT), oT = (Math.round(K / 2 - 2) + 0.5 - K / 2) / K, Q = [];
      for (let i = 0; i < geo.xs.length; i++) { const x = (geo.xs[i] + 0.5) * k, y = (geo.ys[i] + 0.5) * k, l = Q[Q.length - 1]; if (!l || Math.hypot(x - l[0], y - l[1]) > 0.3) Q.push([x, y]); }
      if (Q.length > 1) { P = Q; oPx = -oT * k; }
    }
    // the side per sample: below a line across, right of one down (as the towns' avenues), relative to the
    // line's left normal; near 45° the side kept (no flip back and forth); where it changes, the road crosses
    // the track in a short S (6 art pixels on either side), square enough for a level crossing
    const SGN = [];
    {
      // round 8 (review 7.4: the road crossing the track at every bend and junction): the side is the
      // town's (its avenue) at an end in a town and kept along the whole route, relative to its direction
      // (round a bend the road stays inside or outside); only where the two towns want different sides it
      // crosses, once, in the middle of the longest straight
      const segs = [];
      for (let i = 0; i + 1 < P.length; i++) {
        const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], len = Math.hypot(dx, dy) || 1, lx = -dy / len, ly = dx / len;
        segs.push([len, Math.abs(dx) >= Math.abs(dy) ? (ly >= 0 ? 1 : -1) : (lx >= 0 ? 1 : -1)]);
      }
      const PA = planOf(e.a), PB = planOf(e.b), cA = !!(PA && PA.city), cB = !!(PB && PB.city);
      const f0 = segs.find(function (q) { return q[0] >= 2; }) || segs[0], f1 = segs.slice().reverse().find(function (q) { return q[0] >= 2; }) || segs[segs.length - 1];
      let sA = f0 ? f0[1] : 1, sB = f1 ? f1[1] : 1;
      if (!cA && cB) sA = sB; else if (!cB) sB = sA;
      let fl = -1;
      if (sA !== sB) { let best = -1; for (let i = 0; i < segs.length; i++) if (segs[i][0] > best) { best = segs[i][0]; fl = i; } }
      for (let i = 0; i < segs.length; i++) { const len = segs[i][0]; for (let t = 0; t <= len; t += 0.5) SGN.push(fl < 0 || i < fl ? sA : i > fl ? sB : (t < len / 2 ? sA : sB)); }
    }
    // round 8 (review 7.4: two roads beside one track to a factory, one crossing it): where a route earlier in
    // the game's list from the same building runs on the same line, the road keeps that route's side, so
    // the two roads are one; where the lines part, it crosses over to its own side in a short S
    {
      const gq = G.debug && G.debug.game, idx = gq && gq.W === W ? gq.rails.indexOf(e) : -1, others = [];
      for (let j = 0; j < idx; j++) {
        const o = gq.rails[j];
        if (o === e || !o.path || !(o.a === e.a || o.a === e.b || o.b === e.a || o.b === e.b)) continue;
        if (!RSIDE.get(o)) roadShape(o, o.path.pts || o.path, W, K, lv, o.a.type === UT.CITY && o.b.type === UT.CITY && o.a.level >= 5 && o.b.level >= 5, feat);
        if (RSIDE.get(o)) others.push(RSIDE.get(o));
      }
      const own = new Map();
      let q = 0;
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        for (let t = 0; t <= len; t += 0.5, q++) {
          const tx = (a[0] + dx * t / len) / k, ty = (a[1] + dy * t / len) / k;
          let hit = 0;
          for (const side of others) {
            const cx = Math.floor(tx * 4), cy = Math.floor(ty * 4);
            for (let gy = cy - 1; gy <= cy + 1 && !hit; gy++) for (let gx = cx - 1; gx <= cx + 1 && !hit; gx++) {
              const L = side.get(gy * 65536 + gx);
              if (L) for (let r = 0; r < L.length && !hit; r += 6) if (Math.abs(L[r] - tx) < 0.07 && Math.abs(L[r + 1] - ty) < 0.07 && Math.abs(L[r + 2] * ux + L[r + 3] * uy) > 0.95) hit = (-uy * L[r + 4] + ux * L[r + 5]) >= 0 ? 1 : -1;
            }
            if (hit) break;
          }
          if (hit) SGN[q] = hit;
          const key = Math.floor(ty * 4) * 65536 + Math.floor(tx * 4);
          let L = own.get(key); if (!L) own.set(key, L = []);
          L.push(tx, ty, ux, uy, -uy * SGN[q], ux * SGN[q]);
        }
      }
      if (!RSIDE.get(e)) RSIDE.set(e, own);
    }
    const SEF = new Float32Array(SGN.length);
    for (let q = 0; q < SGN.length; q++) SEF[q] = SGN[q];
    // (round 13, block 3: over 20 art pixels, not 6: a slant crossing in even steps, not a hard jog across the track)
    for (let q = 1; q < SGN.length; q++) if (SGN[q] !== SGN[q - 1]) for (let r = -20; r < 20; r++) { const j = q + r; if (j < 0 || j >= SGN.length) continue; const u = (r + 20) / 40, f = u * u * (3 - 2 * u); SEF[j] = SGN[q - 1] + (SGN[q] - SGN[q - 1]) * f; }
    // (round 7, review: steps beside the track) no wave any more: a road beside a straight rail runs straight
    const seed = (c[0] * 7 + c[c.length - 1] * 13) | 0, off = 6 * sc + oPx,   // (round 8: 6, two art pixels of verge beside the track's bed, as the town's avenue)
      amp = 0, rad = big ? 2 * sc + 0.5 : 1 * sc + 0.5;
    const body = new Set(), rim = new Set(), mid = new Set(), line = new Set(), bridges = [], gg = G.debug && G.debug.game;
    const RIV = function (ax, ay) { return gg && G.PixWorld.riverPx ? G.PixWorld.riverPx(gg, ax, ay) : true; };
    let br = null, brLast = -99;   // round 4: the bridge being followed: [x0, y0, x1, y1, across?]
    // round 4: the road on a fixed side of the rail, below one across and right of one down (the
    // suburbs' houses face it, G.PixMap.townHouses), turning over smoothly at a corner; inside the
    // plan of the building at either end (a town's avenue goes on there) it is not drawn
    const PL = G.PixMap && G.PixMap.plan, clip = [], town = [];
    for (const [u, t0] of [[e.a, c[0]], [e.b, c[c.length - 1]]]) {
      const kd = u && PL && PD.kindOf(u), pl = kd && PL(G.PixWorld.KIND[kd] || 0, G.pixStage(u));
      const off2 = pl && G.PixWorld.placeOf ? G.PixWorld.placeOf(u) : null;   // round 5: a yard moved off a river
      if (pl) town.push(kd === 'city');   // (round 8: the avenue's taper only at a town, not at a yard: no nub at the yard's corner)
      if (pl) clip.push((t0 % W + 0.5) * k + (off2 ? off2[0] * sc : 0), (((t0 / W) | 0) + 0.5) * k + (off2 ? off2[1] * sc : 0), kd === 'city' && pl.organic ? 0 : (pl.R - 2) * sc);   // (round 11, new block 3: a heap is smaller than its plan's square: the road runs on beside the track to the heap's rim, where the track ends, pixRailGeo)
    }
    // round 5: first where the road crosses a river (on its line without the wave), then the wave is
    // let out round each crossing (14 art pixels before and after): the road runs straight onto the bridge
    const WET = [];
    {
      let q2 = 0;
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        for (let t = 0; t <= len; t += 0.5, q2++) {
          const f = SEF[q2], x = a[0] + dx * t / len - dy / len * off * f, y = a[1] + dy * t / len + dx / len * off * f;
          WET.push(feat && RIV(x / sc, y / sc) ? 1 : 0);   // (round 6: where the landscape draws the river, also beyond the game's river tiles)
        }
      }
    }
    const DAMP = new Float32Array(WET.length).fill(1), reach = Math.round(28 * Math.max(sc, 0.25));
    for (let q = 0; q < WET.length; q++) if (WET[q]) for (let r = -reach - 8; r <= reach + 8; r++) { const j = q + r; if (j >= 0 && j < WET.length) DAMP[j] = Math.min(DAMP[j], Math.max(0, (Math.abs(r) - reach) / 8)); }
    // the other routes' tracks near (their middle lines, every art pixel, in cells of 8)
    const OT = new Map();
    let px0 = 1e9, py0 = 1e9, px1 = -1e9, py1 = -1e9;
    for (const p of P) { px0 = Math.min(px0, p[0]); py0 = Math.min(py0, p[1]); px1 = Math.max(px1, p[0]); py1 = Math.max(py1, p[1]); }
    if (gT && gT.W === W) for (const o of gT.rails) {
      if (o === e || !o.path) continue;
      const bb = railBox(o, W);   // (only the routes whose tiles come near: no cost growing with every route of the map)
      if (bb[0] * k > px1 + 16 || bb[2] * k + k < px0 - 16 || bb[1] * k > py1 + 16 || bb[3] * k + k < py0 - 16) continue;
      const og = pixRailGeo(o, gT), oid = gT.rails.indexOf(o);
      for (let i = 0; i + 1 < og.xs.length; i++) {
        const ax = (og.xs[i] + 0.5) * k, ay = (og.ys[i] + 0.5) * k, bx = (og.xs[i + 1] + 0.5) * k, by = (og.ys[i + 1] + 0.5) * k, l = Math.hypot(bx - ax, by - ay);
        if (l < 1e-6) continue;
        for (let t = 0; t <= l; t += 1) { const x = ax + (bx - ax) * t / l, y = ay + (by - ay) * t / l, key = Math.floor(y / 8) * 65536 + Math.floor(x / 8); let L = OT.get(key); if (!L) OT.set(key, L = []); L.push(x, y, (bx - ax) / l, (by - ay) / l, oid); }
      }
    }
    // round 8: which samples the road leaves out by another route's track: along it (nearly parallel and
    // nearer than its verge allows), and on from there as long as that track is still near at any angle
    // (else the road stopped right at the track's rim where the other track curved away from it)
    let SKIP = null;
    if (OT.size || clip.length) {   // (round 8: with a square too, for the stubs below)
      const CL = [], NR = [], PXY = [];
      for (let i = 0, q = 0; i + 1 < P.length; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        for (let t = 0; t <= len; t += 0.5, q++) {
          const fs = SEF[q], sg = fs >= 0 ? 1 : -1, bx0 = a[0] + ux * t, by0 = a[1] + uy * t, x = bx0 - uy * sg * off * Math.abs(fs), y = by0 + ux * sg * off * Math.abs(fs);
          const gx0 = Math.floor(x / 8), gy0 = Math.floor(y / 8);
          let cl = 0, nr = 0;
          for (let gy = gy0 - 1; gy <= gy0 + 1 && !cl; gy++) for (let gx = gx0 - 1; gx <= gx0 + 1 && !cl; gx++) {
            const L = OT.get(gy * 65536 + gx);
            if (L) for (let r = 0; r < L.length && !cl; r += 5) {
              // (a track on the road's own line here is its own, shared with another route: not a clash;
              // where that route curves away from the shared line, its curve counts)
              if (Math.abs((L[r] - bx0) * uy - (L[r + 1] - by0) * ux) < 1.5 || Math.hypot(L[r] - x, L[r + 1] - y) >= off + 2) continue;
              nr = 1;
              if (Math.abs(L[r + 2] * ux + L[r + 3] * uy) > 0.5) cl = 1;   // (a crossing steeper than 60° stays)
            }
          }
          CL.push(cl); NR.push(nr); PXY.push(x, y, -uy * sg, ux * sg);
        }
      }
      SKIP = new Uint8Array(CL.length);
      for (let q = 0; q < CL.length;) {
        if (!NR[q]) { q++; continue; }
        let e2 = q, any = 0;
        while (e2 < CL.length && NR[e2]) { any |= CL[e2]; e2++; }
        if (any) SKIP.fill(1, q, e2);
        q = e2;
      }
      // (round 8: a piece of road left between two such stretches, shorter than 16 art pixels, goes too:
      // no loose stub with a turning circle in a track's loop)
      // (also one between such a stretch and a town's or a yard's square where the route ends: a stub out of the yard)
      const inSq = function (q, tol) { const x = PXY[q * 4], y = PXY[q * 4 + 1]; for (let c2 = 0; c2 < clip.length; c2 += 3) if (Math.abs(x - clip[c2]) < clip[c2 + 2] + tol && Math.abs(y - clip[c2 + 1]) < clip[c2 + 2] + tol) return true; return false; };
      for (let q = 0; q < SKIP.length;) {
        if (SKIP[q]) { q++; continue; }
        let e2 = q, vis = 0;
        while (e2 < SKIP.length && !SKIP[e2]) { if (!inSq(e2, 0)) vis++; e2++; }
        const sq0 = q === 0 && inSq(0, 3 * sc), sq1 = e2 === SKIP.length && inSq(SKIP.length - 1, 3 * sc);
        // (round 8: a piece cut off by tracks at both ends, a road from turning circle to turning circle
        // that leads nowhere, also when longer, up to 128 art pixels: 256 samples)
        if ((q > 0 || sq0) && (e2 < SKIP.length || sq1) && (vis < 32 * sc || (q > 0 && e2 < SKIP.length && vis < 256 * sc))) SKIP.fill(1, q, e2);
        q = e2;
      }
      // (a few samples just outside a square's edge, between it and the route's end or the square again: no nub)
      for (let q = 0; q < SKIP.length;) {
        if (SKIP[q] || inSq(q, 0)) { q++; continue; }
        let e2 = q;
        while (e2 < SKIP.length && !SKIP[e2] && !inSq(e2, 0)) e2++;
        if (e2 - q < 8 * sc && (q === 0 || inSq(q - 1, 0)) && (e2 === SKIP.length || inSq(e2, 0))) SKIP.fill(1, q, e2);
        q = e2;
      }
      // (and where the road meets such a stretch with no room for its turning circle (below), it ends
      // further back, where there is room, within 40 art pixels; else that piece goes)
      const rb0 = Math.max(4, Math.round(5 * sc)), sh0 = Math.max(0, rb0 - rad - 1), room = function (q) {
        if (q < 0 || q >= SKIP.length || SKIP[q]) return false;
        const cx = PXY[q * 4] + PXY[q * 4 + 2] * sh0, cy = PXY[q * 4 + 1] + PXY[q * 4 + 3] * sh0;
        for (let gy = Math.floor(cy / 8) - 1; gy <= Math.floor(cy / 8) + 1; gy++) for (let gx = Math.floor(cx / 8) - 1; gx <= Math.floor(cx / 8) + 1; gx++) {
          const L = OT.get(gy * 65536 + gx);
          if (L) for (let r2 = 0; r2 < L.length; r2 += 5) if (Math.hypot(L[r2] - cx, L[r2 + 1] - cy) < rb0 + 5 * sc + 1) return false;
        }
        return true;
      };
      const B2 = Math.round(rb0 * 2);
      for (let q = 1; q < SKIP.length; q++) {
        if (SKIP[q] === SKIP[q - 1]) continue;
        const dir = SKIP[q] ? -1 : 1, e0 = SKIP[q] ? q - 1 : q;   // e0: the drawn end, dir: back along the road
        let k = 0;
        while (k < 80 * Math.max(sc, 0.5) && !room(e0 + dir * (k + B2))) k++;
        if (!room(e0 + dir * (k + B2))) continue;
        for (let t = 0; t < k; t++) SKIP[e0 + dir * t] = 1;
        if (dir === 1) q = e0 + k;
      }
    }
    let s = 0, si = 0;
    const SMP = [];   // round 8: each sample's middle, its side away from the rail and whether drawn (1), in a plan (0), left out by a track (2)
    // round 13, block 3 (point 11: «the road beside the slanted track lumpy in its curve»): the extra
    // verge on a slant (sl) follows a smoothed slant over 8 art pixels, so the road does not step in and
    // out where the track turns; the road is no chain of discs any more but one clean line of middle
    // pixels (each step one pixel, no L corners: steps 1-1-1 on a slant) widened by a square of the
    // road's width: as many pixels across a row on a slant as on a straight, edges in even steps, and
    // the middle line drawn whole on that line
    const SLR = [], CP = [];
    for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], len = Math.hypot(dx, dy) || 1, v = Math.min(1, 4 * Math.abs(dx * dy) / (len * len)); for (let t = 0; t <= len; t += 0.5) SLR.push(v); }
    const SLA = new Float32Array(SLR.length);
    { let acc = 0; const HW = 16; for (let q = -HW; q < SLR.length + HW; q++) { if (q + HW < SLR.length) acc += SLR[Math.min(SLR.length - 1, q + HW)]; if (q - HW - 1 >= 0) acc -= SLR[q - HW - 1]; if (q >= 0 && q < SLR.length) SLA[q] = acc / (Math.min(SLR.length - 1, q + HW) - Math.max(0, q - HW) + 1); } }
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      for (let t = 0; t <= len; t += 0.5, s += 0.5, si++) {
        const fs = SEF[si], sg = fs >= 0 ? 1 : -1, nx = -dy / len * sg, ny = dx / len * sg, fa = Math.abs(fs);
        // (review 7.1: the road met the town's avenue with a wave and 1 pixel off) straight and on the
        // avenue's middle (5 art pixels from the rail's line, wide and narrow alike) within 24 art pixels of a town
        const bx0 = a[0] + dx * t / len, by0 = a[1] + dy * t / len;
        let near = 1, nearT = 1;
        for (let q = 0; q < clip.length; q += 3) { const v = Math.max(0, Math.max(Math.abs(bx0 - clip[q]), Math.abs(by0 - clip[q + 1])) - clip[q + 2]) / (24 * sc); near = Math.min(near, v); if (town[q / 3]) nearT = Math.min(nearT, v); }
        // round 7 (review: «an offset where the wide and the narrow road meet»): the avenue's asphalt is 6
        // art pixels (y 2..7 of the plan), the road 5; near a town it grows by one on the side away from the
        // rail (the big road moves by half), one step 7 art pixels out: the narrow road tapers into the avenue
        const tw = nearT < 0.3 ? 0.5 * sc : 0, sl = (si < SLA.length ? SLA[si] : 0) * sc, w = (off + sl + tw) * fa + amp * Math.min(near, si < DAMP.length ? DAMP[si] : 1) * Math.sin(s / (14 * Math.max(sc, 0.25)) + seed), x = bx0 + nx * w, y = by0 + ny * w;
        // (and over the end of the avenue, 2 art pixels past where the road starts, no rim: no light bar across the asphalt)
        let inside = false;
        for (let q = 0; q < clip.length; q += 3) if (Math.abs(x - clip[q]) < clip[q + 2] && Math.abs(y - clip[q + 1]) < clip[q + 2]) { inside = true; break; }
        SMP.push(x, y, nx, ny, inside ? 0 : SKIP && SKIP[si] ? 2 : 1);
        if (inside) { CP.push(-1e9); continue; }
        // round 8 (review 7.4: a road running into another route's track at a slant, no verge): SKIP above
        if (SKIP && SKIP[si]) { CP.push(-1e9); continue; }
        // over a river: a bridge (drawn by roadPix over the road), from the river's tiles and 2 art pixels on
        // (second review: only near the middle of the river's tile, where the river runs, not over the whole tile)
        // (round 5: where the landscape draws the river, G.PixWorld.riverPx, so the bridge is as long as the river is wide)
        const wet = si < WET.length && WET[si] && RIV(x / sc, y / sc);
        if (wet) { if (!br) { br = [x, y, x, y, Math.abs(dx) >= Math.abs(dy)]; bridges.push(br); } br[0] = Math.min(br[0], x); br[1] = Math.min(br[1], y); br[2] = Math.max(br[2], x); br[3] = Math.max(br[3], y); brLast = si; }
        else if (si - brLast > 12) br = null;   // (round 6: a gap under 6 art pixels stays one bridge)
        // the middle pixel (back by the taper: the taper widens the road outward by one, below), whether the
        // middle line runs here (round 5: on the country road too, it reads as a road; round 13: whole,
        // not in dashes) and whether it has a rim
        CP.push(Math.floor(x - nx * tw), Math.floor(y - ny * tw), big || lv === 0 ? 1 : 0,   // (review of block 3: the line whole near rivers too; the bridge is drawn over it)
           near >= 0.1 ? 1 : 0, tw > 0 && !big ? 1 : 0, Math.round(nx), Math.round(ny));
      }
    }
    {
      // runs of middle pixels between breaks: joined where a step jumps, then thinned (no L corners)
      const W0 = Math.max(1, Math.round(2 * rad)), a0 = Math.floor((W0 - 1) / 2), a1 = W0 - 1 - a0, med = G.PIX_STYLE.era === 'mittelalter';
      const run = [];
      const flush = function () {
        if (!run.length) return;
        const L = [];   // x, y, line, rim, taper, nx, ny
        // (review of block 3: «a Y in the curve»: on a curve's inner side the shifted line runs past the
        // corner and comes back; a point that meets the line again within 48 steps cuts that loop off)
        const add = function (x, y, q) {
          const n = L.length / 7;
          if (n >= 2 && L[(n - 2) * 7] === x && L[(n - 2) * 7 + 1] === y) { L.length -= 7; return; }   // a step back
          for (let m = n - 6; m >= Math.max(0, n - 48); m--) if (Math.abs(L[m * 7] - x) <= 1 && Math.abs(L[m * 7 + 1] - y) <= 1) { L.length = (m + 1) * 7; break; }
          const k = L.length / 7;
          if (k && L[(k - 1) * 7] === x && L[(k - 1) * 7 + 1] === y) return;
          L.push(x, y, run[q + 2], run[q + 3], run[q + 4], run[q + 5], run[q + 6]);
        };
        for (let q = 0; q < run.length; q += 7) {
          const x = run[q], y = run[q + 1], n = L.length;
          if (n) {
            const px = L[n - 7], py = L[n - 6];
            if (px === x && py === y) continue;
            const m2 = Math.max(Math.abs(x - px), Math.abs(y - py));
            for (let j = 1; j < m2; j++) add(Math.round(px + (x - px) * j / m2), Math.round(py + (y - py) * j / m2), q);
          }
          add(x, y, q);
        }
        const keep = new Uint8Array(L.length / 7).fill(1);
        for (let j = 1, pj = 0; j + 1 < keep.length; j++) {
          const a = pj * 7, b = j * 7, c2 = (j + 1) * 7;
          if (Math.abs(L[a] - L[c2]) === 1 && Math.abs(L[a + 1] - L[c2 + 1]) === 1 && Math.abs(L[a] - L[b]) + Math.abs(L[a + 1] - L[b + 1]) === 1 && Math.abs(L[c2] - L[b]) + Math.abs(L[c2 + 1] - L[b + 1]) === 1) keep[j] = 0;
          else pj = j;
        }
        // (review of block 3: «on the slant 13 pixels a row, straight 7»): each middle pixel gives one strip
        // across the road's main direction (a row where it runs more down than across, else a column),
        // W0 / |cos| long, so the road is as wide across on a slant as straight (7 straight, 10 a row at 45°)
        const nk = keep.length, span = function (x, y, hz, lo, hi, set, chk) {
          for (let d = -lo; d <= hi; d++) { const xx = hz ? x + d : x, yy = hz ? y : y + d; if (!chk || !med || ((xx + yy) & 1)) set.add(yy * 65536 + xx); }
        };
        // the strip's way (row or column) keeps to itself until the other way clearly rules (a mix at 45°
        // left gaps); where it changes, the pixels near the change take both ways
        const HZ = new Int8Array(nk), WS = new Uint8Array(nk), RW = 5;
        let hzp = -1, wsp = -1;
        for (let j = 0; j < nk; j++) {
          const ja = Math.max(0, j - 6) * 7, jb = Math.min(nk - 1, j + 6) * 7, ddx = Math.abs(L[jb] - L[ja]), ddy = Math.abs(L[jb + 1] - L[ja + 1]), dh = Math.hypot(ddx, ddy) || 1;
          hzp = hzp < 0 ? (ddy >= ddx ? 1 : 0) : hzp ? (ddx > ddy * 1.25 ? 0 : 1) : (ddy > ddx * 1.25 ? 1 : 0);
          // (second review: the whole width with its rim grows on a slant, not the asphalt alone: 7 → 10, 5 → 7)
          // the width over a stretch (±RW) and held until it differs clearly, so the edges do not wobble
          // (round 14: ±12 → ±5, the final review of round 13: over ±12 the width lagged the turn, a slant 5 to 6
          // wide a row over 6 to 11 rows before and after a curve)
          const jc = Math.max(0, j - RW) * 7, jd = Math.min(nk - 1, j + RW) * 7, ex = Math.abs(L[jd] - L[jc]), ey = Math.abs(L[jd + 1] - L[jc + 1]);
          const raw = Math.min((W0 + 2) * 1.42, (W0 + 2) * (Math.hypot(ex, ey) || 1) / Math.max(1, hzp ? ey : ex));
          wsp = wsp < 0 || Math.abs(raw - wsp) > 0.75 ? Math.round(raw) : wsp;
          HZ[j] = hzp; WS[j] = Math.max(1, wsp - 2);
        }
        for (let j = 0; j < nk; j++) {
          if (!keep[j]) continue;
          const b = j * 7, x = L[b], y = L[b + 1];
          let both = false;
          for (let r = Math.max(0, j - 3); r <= Math.min(nk - 1, j + 3); r++) if (HZ[r] !== HZ[j]) both = true;
          for (let w = 0; w < (both ? 2 : 1); w++) {
            const hz = w ? !HZ[j] : !!HZ[j], Ws = WS[j], lo = Math.floor((Ws - 1) / 2), hi = Ws - 1 - lo;
            span(x, y, hz, lo, hi, body, false);
            if (L[b + 4]) span(x + L[b + 5], y + L[b + 6], hz, lo, hi, body, false);
            if (big && W0 >= 3) span(x, y, hz, lo - 1, hi - 1, mid, false);
            if (L[b + 3]) span(x, y, hz, lo + 1, hi + 1, rim, true);   // round 5: the modern road's rim solid (review: zigzag)
          }
          if (L[b + 2]) line.add(y * 65536 + x);
        }
        run.length = 0;
      };
      for (let q = 0; q < CP.length;) {
        if (CP[q] === -1e9) { flush(); q++; continue; }
        for (let j = 0; j < 7; j++) run.push(CP[q + j]);
        q += 7;
      }
      flush();
    }
    // round 8 (phase 4: a road stopped in the grass where another route's track came near): where the road
    // is left out by a track (or its route ends with no plan), it ends in a turning circle, on its side away
    // from the rail, clear of the tracks
    {
      const NS = SMP.length / 5, rb = Math.max(4, Math.round(5 * sc)), ends = [];
      for (let q = 0; q < NS; q++) {
        if (SMP[q * 5 + 4] !== 1) continue;
        const pv = q > 0 ? SMP[(q - 1) * 5 + 4] : -1, nv = q + 1 < NS ? SMP[(q + 1) * 5 + 4] : -1;
        if (pv === 2 || (pv === -1 && NS > 1)) ends.push(q, 1);
        if (nv === 2 || (nv === -1 && NS > 1)) ends.push(q, -1);
      }
      for (let k = 0; k < ends.length; k += 2) {
        const q = ends[k], dir = ends[k + 1];   // dir: the way back along the drawn road
        // (a route's end beside a plan is joined there: only where the route itself ends with no plan near)
        if (SMP[q * 5 + 4] === 1 && (q === 0 || q === NS - 1)) { let pl = false; for (let c2 = 0; c2 < clip.length; c2 += 3) if (Math.max(Math.abs(SMP[q * 5] - clip[c2]), Math.abs(SMP[q * 5 + 1] - clip[c2 + 1])) < clip[c2 + 2] + 6 * sc) pl = true; if (pl) continue; }
        // the middle: back along the road by rb, out to its
        // far side by rb − rad − 1; none where another route's track leaves no room
        const sh = Math.max(0, rb - rad - 1);
        let cx = 0, cy = 0, ok = false;
        for (let back = 1; back <= 1 && !ok; back++) {
          const qb = q + dir * Math.round(rb * 2 * back);
          if (qb < 0 || qb >= NS || SMP[qb * 5 + 4] !== 1) break;
          cx = SMP[qb * 5] + SMP[qb * 5 + 2] * sh; cy = SMP[qb * 5 + 1] + SMP[qb * 5 + 3] * sh; ok = true;
          for (let gy = Math.floor(cy / 8) - 1; gy <= Math.floor(cy / 8) + 1 && ok; gy++) for (let gx = Math.floor(cx / 8) - 1; gx <= Math.floor(cx / 8) + 1 && ok; gx++) {
            const L = OT.get(gy * 65536 + gx);
            if (L) for (let r2 = 0; r2 < L.length && ok; r2 += 5) if (Math.hypot(L[r2] - cx, L[r2 + 1] - cy) < rb + 5 * sc + 1) ok = false;
          }
        }
        if (!ok) continue;
        for (let yy = Math.floor(cy - rb - 1); yy <= Math.ceil(cy + rb + 1); yy++) for (let xx = Math.floor(cx - rb - 1); xx <= Math.ceil(cx + rb + 1); xx++) {
          const d = Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy), key2 = yy * 65536 + xx;
          if (d <= rb) body.add(key2); else if (d <= rb + 1) rim.add(key2);
        }
      }
    }
    const toPath = function (set) { const p = new Path2D(); for (const v of set) { const y = Math.floor(v / 65536), x = v - y * 65536; p.rect(x, y, 1, 1); } return p; };
    // round 14 (open point 11 of round 13: a notch of one pixel on the curve's outer side, where strips in
    // rows meet strips in columns): a pixel with the road on both opposite sides is road; first the
    // asphalt, then the rim around it (modern only: the medieval rim is a checker on purpose)
    if (G.PIX_STYLE.era !== 'mittelalter') {
      const D = [1, -1, 65536, -65536], fill = function (from, on, into) {
        const add = [];
        for (const v of from) for (const d of D) {
          const u = v + d;
          if (!on(u) && ((on(u - 1) && on(u + 1)) || (on(u - 65536) && on(u + 65536)))) add.push(u);
        }
        for (const u of add) into.add(u);
      };
      fill(body, function (u) { return body.has(u); }, body);
      fill(rim, function (u) { return body.has(u) || rim.has(u); }, rim);
    }
    for (const v of body) rim.delete(v);
    const bw2 = rad + 1.5, ext = 1 + Math.max(sc, 0.5);   // round 5: one art pixel of bank on each side
    for (let q = 0; q < bridges.length; q++) { const b = bridges[q], cxm = (b[0] + b[2]) / 2, cym = (b[1] + b[3]) / 2; bridges[q] = b[4] ? [Math.floor(b[0] - ext), Math.floor(cym - bw2), Math.ceil(b[2] + ext), Math.ceil(cym + bw2), 1] : [Math.floor(cxm - bw2), Math.floor(b[1] - ext), Math.ceil(cxm + bw2), Math.ceil(b[3] + ext), 0]; }
    // round 7 (review: steps, «a hump», before and after the bridge): the deck exactly as wide as the
    // road with its rim where it meets the bridge, so the road runs flat and straight onto it
    for (const b of bridges) {
      let lo = 1e9, hi = -1e9;
      for (const set of [body, rim]) for (const v of set) {
        const y = Math.floor(v / 65536), x = v - y * 65536;
        if (b[4] ? (x === b[0] || x === b[2] - 1) : (y === b[1] || y === b[3] - 1)) { const c2 = b[4] ? y : x; if (c2 < lo) lo = c2; if (c2 > hi) hi = c2; }
      }
      if (hi >= lo) { if (b[4]) { b[1] = lo; b[3] = hi + 1; } else { b[0] = lo; b[2] = hi + 1; } }
    }
    if (G.pixTest && lv === 0) RSETS.set(e, { body: body, rim: rim, line: line, P: P, clip: clip, bridges: bridges });   // round 8: for test/pixfehler.js
    m = { key: key, lv: lv, bodySet: body, rim: toPath(rim), body: toPath(body), mid: big ? toPath(mid) : null, line: line.size ? toPath(line) : null, bridges: bridges };
    const old = ROADS.get(e); if (old) ROADV.delete(old);
    ROADS.set(e, m); ROADV.add(m);
    if (ROADV.size > 4000) ROADV.clear();   // a long game: forget, the shapes come back as they are drawn
    return m;
  }
  function roadPix(ctx, e, c, n, W, z, ox, oy, g, dpr) {
    const K = G.PixWorld.K(g), lv = G.PixWorld.artStage(K, z, dpr), u = z / (K / (1 << lv)), D = G.PIXMAP.dirtC;
    const big = e.a.type === UT.CITY && e.b.type === UT.CITY && e.a.level >= 5 && e.b.level >= 5;
    const m = roadShape(e, c, W, K, lv, big, g.map.feat);
    ctx.save();
    ctx.setTransform(u * dpr, 0, 0, u * dpr, ox * dpr, oy * dpr);
    if (G.PIX_STYLE.era !== 'mittelalter') {
      // round 3, today: asphalt; between towns from C on wide, with a dashed light centre line (only near); else a narrow country road
      ctx.fillStyle = '#6c707e'; ctx.fill(m.rim);
      ctx.fillStyle = '#4f515e'; ctx.fill(m.body);   // (review 7.1: the town's asphalt, no change of grey where a road leaves a town)
      if (m.line && lv === 0) { ctx.fillStyle = big ? '#a4acb1' : '#898d95'; ctx.fill(m.line); }
    } else {
      ctx.fillStyle = D[1]; ctx.fill(m.rim);
      ctx.fillStyle = big ? '#a49d99' : D[1]; ctx.fill(m.body);
      if (m.mid) { ctx.fillStyle = '#b4ada6'; ctx.fill(m.mid); }
    }
    // round 4: bridges over the rivers: a shadow on the water, pillar heads, the deck, a railing with posts
    for (const b of m.bridges) bridgePix(ctx, b, lv, G.PIX_STYLE.era !== 'mittelalter' ? '#4f515e' : '#a49d99');
    // round 8, Phase 4: the road under the realm's tint as the town's streets (after all roads, ROADCLIP)
    if (!ROADCLIP.p) ROADCLIP.p = new Path2D();
    ROADCLIP.p.addPath(m.rim); ROADCLIP.p.addPath(m.body); ROADCLIP.tf = [u * dpr, ox * dpr, oy * dpr];
    for (const b of m.bridges) ROADCLIP.p.rect(b[0] - 1, b[1] - 1, b[2] - b[0] + 2, b[3] - b[1] + 2);
    // (round 5) the rails are drawn after all roads, on a bed of their own (trackPix)
    ctx.restore();
  }
  // a road bridge (round 4): b = [x0, y0, x1, y1, across?] in art pixels of the stage
  function bridgePix(ctx, b, lv, deck) {
    const x0 = b[0], y0 = b[1], w = b[2] - b[0], h = b[3] - b[1], across = b[4];
    ctx.fillStyle = '#2c303d';   // (round 7: the shadow in one flat tone, as under the rail bridge)
    if (across) ctx.fillRect(x0 + 1, y0 + h, w, lv ? 1 : 2); else ctx.fillRect(x0 + w, y0 + 1, lv ? 1 : 2, h);
    ctx.fillStyle = '#3d4552';
    if (lv === 0) for (let q = 2; q < (across ? w : h) - 1; q += 6) { if (across) ctx.fillRect(x0 + q, y0 + h, 1, 1); else ctx.fillRect(x0 + w, y0 + q, 1, 1); }
    ctx.fillStyle = deck; ctx.fillRect(x0, y0, w, h);
    // (review 6: a road over a river read as road, no bridge) stone abutments at both banks, 2 art pixels
    // across the whole width, and a white railing on both sides
    const mod = G.PIX_STYLE.era !== 'mittelalter';   // (the medieval towns, laid aside, keep theirs)
    if (lv === 0 && mod) { ctx.fillStyle = '#898d95'; if (across) { ctx.fillRect(x0 - 2, y0, 2, h); ctx.fillRect(x0 + w, y0, 2, h); } else { ctx.fillRect(x0, y0 - 2, w, 2); ctx.fillRect(x0, y0 + h, w, 2); } }
    bridgeRail(ctx, b, lv);
  }
  // its railing on both sides (round 7: drawn again after the rails, so the side next to the track,
  // under the rail bed's rim, shows too)
  function bridgeRail(ctx, b, lv) {
    const x0 = b[0], y0 = b[1], w = b[2] - b[0], h = b[3] - b[1], across = b[4], mod = G.PIX_STYLE.era !== 'mittelalter';
    ctx.fillStyle = lv === 0 && mod ? '#edeef4' : '#a4acb1';
    if (across) { ctx.fillRect(x0, y0, w, 1); ctx.fillRect(x0, y0 + h - 1, w, 1); } else { ctx.fillRect(x0, y0, 1, h); ctx.fillRect(x0 + w - 1, y0, 1, h); }
    if (lv === 0) {
      ctx.fillStyle = '#6c707e';
      // (round 6: a post every 6 art pixels, the railing reads as a line, not dotted)
      for (let q = 2; q < (across ? w : h) - 1; q += 6) { if (across) { ctx.fillRect(x0 + q, y0, 1, 1); ctx.fillRect(x0 + q, y0 + h - 1, 1, 1); } else { ctx.fillRect(x0, y0 + q, 1, 1); ctx.fillRect(x0 + w - 1, y0 + q, 1, 1); } }
    }
  }
  function railPix(ctx, c, n, W, z, ox, oy, zz) {
    const hw = zz * 0.45, rw = Math.max(1, Math.round(zz / 8)), sw = Math.max(1, zz * 0.22);
    for (let i = 1; i < n; i++) {
      const ax = c[i - 1] % W, ay = (c[i - 1] / W) | 0, bx = c[i] % W, by = (c[i] / W) | 0;
      const mx = (Math.min(ax, bx) + 0.5) * z + ox, my = (Math.min(ay, by) + 0.5) * z + oy, hz = ay === by;
      const len = (hz ? Math.abs(bx - ax) : Math.abs(by - ay)) * z;
      ctx.fillStyle = '#919994';
      if (hz) ctx.fillRect(mx - hw, my - hw, len + 2 * hw, 2 * hw); else ctx.fillRect(mx - hw, my - hw, 2 * hw, len + 2 * hw);
      ctx.fillStyle = '#774f31';
      for (let t = 0; t <= len / z; t++) {
        if (hz) ctx.fillRect(mx + t * z - sw / 2, my - hw * 0.9, sw, hw * 1.8); else ctx.fillRect(mx - hw * 0.9, my + t * z - sw / 2, hw * 1.8, sw);
      }
      ctx.fillStyle = '#3d4552';
      if (hz) { ctx.fillRect(mx - hw, my - hw * 0.55, len + 2 * hw, rw); ctx.fillRect(mx - hw, my + hw * 0.55 - rw, len + 2 * hw, rw); }
      else { ctx.fillRect(mx - hw * 0.55, my - hw, rw, len + 2 * hw); ctx.fillRect(mx + hw * 0.55 - rw, my - hw, rw, len + 2 * hw); }
    }
  }
  // Buildings follow OpenFront's rules (read in its source on 23.11.2026; the signs inside are our
  // own): every kind has its outline (city a circle, port a pentagon, factory a hexagon, defence
  // post an octagon, air defence a square, silo a triangle, cloaking tower a diamond), filled with
  // the owner's colour at 65 % brightness, with a near black rim inside the edge and a white sign.
  // Size on the screen: `ICON` pixels times iconScale (iconScaleAt) times the kind's scale.
  // (The day before they were all discs: wrong, OpenFront has the outlines.)
  const ICON_PX = 60;
  const SHAPE_SCALE = [1, 1, 1.08, 1.55, 1.4, 1.08, 1];   // by UT: city, defence, port, silo, air defence, factory, cloaking tower
  const ICON_FILL = [0.85, 0.8, 0.85, 0.85, 1, 0.85, 0.85];
  // dots up to zoom 1.2 (30 %), then growing to full size at zoom 3, the same size on the screen up
  // to zoom 7, and from there growing slower than the map (28.11.2026: a bit smaller, 0.88, and
  // zoomed in only ^0.6 of the map's growth, they were too big)
  // «Rework», 2.1.2027 (Lenno: «far out everything is too large»): a sign is a little larger than the thing itself on the map, never less than can be read
  function iconScaleAt(z) { const k = iconScale0(z); return RL ? Math.min(k, Math.max(0.28, 0.17 * z)) : k; }
  function iconScale0(z) { return z <= 1.2 ? 0.3 : 0.88 * (z >= 7 ? Math.pow(z / 7, 0.6) : Math.min(1, z / 3)); }
  // Pixel style: screen pixels per art pixel. Building picture A (34 art pixels wide) is as wide as
  // the building sign times 1.6 (iconScaleAt, so it shrinks with the signs); ships and everything else at the same scale (plan «Pixel-Stil» 5.4).
  // Never larger than the map allows (28.11.2026: pictures covered the land and each other): at most
  // so large that picture A fits into the least distance between two buildings (PU_CAP, per frame).
  let PU_CAP = Infinity;
  let PW_U = 0;   // the pixel page with its landscape: CSS pixels per art pixel, the same for everything
  function pixU(zz) { return PW_U || Math.min(ICON_PX * iconScaleAt(zz) * 1.6 / 34, PU_CAP); }
  G.pixU = pixU;
  function poly(ctx, x, y, r, n, rot) {
    for (let i = 0; i < n; i++) {
      const a = rot + i * 6.2832 / n, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }
  function shape(ctx, type, x, y, r) {
    ctx.beginPath();
    if (type === UT.CITY) ctx.arc(x, y, r, 0, 6.2832);
    else if (type === UT.PORT) poly(ctx, x, y, r, 5, -1.5708);
    else if (type === UT.FACTORY) poly(ctx, x, y, r, 6, 0);
    else if (type === UT.DEFENSE) poly(ctx, x, y, r, 8, 0.3927);
    else if (type === UT.SAM) poly(ctx, x, y, r, 4, 0.7854);
    else if (type === 4.5 && NEWLOOK) { poly(ctx, x, y, r * 1.05, 4, 0.7854); }   // ?grafik=neu: the air defence's diamond, larger, with a second rim (structIcon)
    else if (type === 3.5 && NEWLOOK) { const w = r * 1.15, hh = r * 0.78, rr = r * 0.3; ctx.moveTo(x - w + rr, y - hh); ctx.arcTo(x + w, y - hh, x + w, y + hh, rr); ctx.arcTo(x + w, y + hh, x - w, y + hh, rr); ctx.arcTo(x - w, y + hh, x - w, y - hh, rr); ctx.arcTo(x - w, y - hh, x + w, y - hh, rr); ctx.closePath(); }   // a runway
    else if (type === 4.5) poly(ctx, x, y, r, 6, 0.5236);   // «Langes Spiel»: missile defence
    else if (type === 4.7) poly(ctx, x, y, r, 10, 0);       // «Langes Spiel»: radar
    else if (type === 3.5) poly(ctx, x, y, r, 4, 0);        // «Langes Spiel»: airfield
    else if (type === UT.CLOAK) poly(ctx, x, y, r, 4, 0);
    else poly(ctx, x, y + r * 0.15, r, 3, -1.5708);
  }
  // k: iconScaleAt(zoom). `sign` false draws the bare outline (far out).
  // `grey`: the sign in grey tones (a city just taken). 30.11.2026: before, ctx.filter = 'grayscale(1)'
  // did this, but a filter makes the browser paint a layer of its own for every such sign; zoomed out
  // in a long game, with a dozen of them in view, one picture took 150 to 250 ms instead of 1.
  // Now the colours are made grey once per player (same weights as the filter).
  function greyOf(css) {
    const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(css), l = Math.round(0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]);
    return 'rgb(' + l + ',' + l + ',' + l + ')';
  }
  function placeIcon(ctx, u, x, y, k, sign, grey) { return structIcon(ctx, u.type === UT.SAM && u.cls ? (u.cls === 2 ? 4.7 : u.cls === 3 ? 4.3 : 4.5) : u.type === UT.SILO && u.cls ? 3.5 : u.type, x, y, k, u.owner, u.built, sign, grey); }
  function structIcon(ctx, type, x, y, k, p, built, sign, grey) {
    const ss = SHAPE_SCALE[type] || 1, side = ICON_PX * k * ss, r = 0.45 * side, rim = 3.6 * k;
    if (grey && built && p.cssIg === undefined) { p.cssIg = greyOf(p.cssI); p.cssRg = greyOf(p.cssR); }
    if (G.Ernst && G.Ernst.on) {   // «Ernster Look»: dark, with a thin rim in the owner's colour
      if (p.r !== undefined) G.Ernst.sign(p); const rm = Math.max(1.2, 2.4 * k);
      shape(ctx, type, x, y, r); ctx.fillStyle = built && !grey ? p.erI : '#3a4043'; ctx.fill(); ctx.lineWidth = 1.5 * k; ctx.strokeStyle = 'rgba(10,13,15,.8)'; ctx.stroke();
      shape(ctx, type, x, y, r - rm); ctx.lineWidth = rm; ctx.strokeStyle = built && !grey ? p.erR : '#8b9292'; ctx.stroke();
      if (sign) { ctx.fillStyle = '#e6e9e6'; glyph(ctx, signOf(type, 1), x, y + (type === UT.SILO ? r * 0.18 : 0), ICON_PX * k * (ICON_FILL[type] || 0.85) * 0.54); }
      return side;
    }
    shape(ctx, type, x, y, r);
    ctx.fillStyle = built ? (grey ? p.cssIg : p.cssI) : '#c6c6c6'; ctx.fill();
    shape(ctx, type, x, y, r - rim / 2);
    ctx.lineWidth = rim; ctx.strokeStyle = built ? (grey ? p.cssRg : p.cssR) : '#7f7f7f'; ctx.stroke();
    if (NEWLOOK && type === 4.5) { ctx.beginPath(); poly(ctx, x, y, r * 0.72, 4, 0.7854); ctx.lineWidth = rim * 0.55; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); }
    if (!sign) return side;
    ctx.fillStyle = '#fff';
    glyph(ctx, signOf(type, 1), x, y + (type === UT.SILO ? r * 0.18 : 0), ICON_PX * k * (ICON_FILL[type] || 0.85) * 0.6);
    return side;
  }
  // The level in large white digits with a dark edge, sitting on top of the sign.
  // From which zoom (OpenFront's tiles, zz) the level of a building shows: 1.2 for level 2 as in
  // OpenFront (the full signs start there), then earlier with the square root of the level.
  // 28.11.2026: low levels showed too much from afar. Zoomed out only from level 5 and later:
  // level 5 from 1.2 (with the full signs), level 10 from 0.85, level 30 from 0.49, level 100 from 0.27.
  function levelSeenAt(n) { return 1.2 * Math.sqrt(5 / n); }
  G.levelSeenAt = levelSeenAt;
  function levelTag(ctx, n, x, y, s, fsMin) {
    if (LATE <= 0) return;   // the light picture while the zoom moves (View.zoomLight)
    const a0 = ctx.globalAlpha;
    if (LATE < 1) ctx.globalAlpha = a0 * LATE;
    levelTag0(ctx, n, x, y, s, fsMin);
    ctx.globalAlpha = a0;
  }
  function levelTag0(ctx, n, x, y, s, fsMin) {
    const fs = Math.round(Math.max(fsMin || 9, s * 0.3)), ty = y - s * 0.45 - fs * 0.35, E = EL();
    ctx.font = (E ? '600 ' : '800 ') + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = E ? Math.max(2, fs * 0.2) : Math.max(3, fs * 0.32); ctx.strokeStyle = E ? 'rgba(14,18,20,.9)' : '#0b1016'; ctx.strokeText(String(n), x, ty);
    ctx.fillStyle = E ? '#e6e9e4' : '#fff'; ctx.fillText(String(n), x, ty);
  }
  // the level on the pixel landscape: small and quiet, a dark tag above the picture (plan «Songs of Conquest»)
  // a station on the pixel landscape: a small platform roof by the rails (art pixels), only near
  function stationPix(ctx, x, y, dpr) {
    const u = PW_U, X = Math.round((x + 9 * u) * dpr) / dpr, Y = Math.round((y + 5 * u) * dpr) / dpr;
    ctx.fillStyle = '#5b626e'; ctx.fillRect(X, Y, 7 * u, u);
    ctx.fillStyle = '#747c89'; ctx.fillRect(X, Y + u, 7 * u, u);
    ctx.fillStyle = '#3d4552'; ctx.fillRect(X + u, Y + 2 * u, u, u); ctx.fillRect(X + 5 * u, Y + 2 * u, u, u);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(X + u, Y + 3 * u, 7 * u, u);
  }
  function pixTag(ctx, n, x, top) {
    if (LATE < 1) return;
    const t = String(n);
    ctx.font = '10px GrenzlandPixelAll, ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = Math.round(ctx.measureText(t).width) + 6, X = Math.round(x - w / 2), Y = Math.round(top - 9);
    ctx.fillStyle = 'rgba(22,39,59,0.72)'; ctx.fillRect(X, Y, w, 11);
    ctx.fillStyle = '#dde5ee'; ctx.fillText(t, Math.round(x), Y + 6);
  }
  G.structIcon = structIcon;
  // Buildings: up to zoom 1.2 the bare outline small, without its sign; nearer the full sign, the
  // level above it from level 2 (as OpenFront).
  // `zz`: the zoom in OpenFront's tiles. A tile of ours is 1 / S of theirs (S = 0.59 on the world
  // map), so the same view is zz = z x S there; without it signs and rails were nearly twice as
  // large as in OpenFront and buildings at the least distance covered each other.
  // Zoom levels of the pixel page (G.PIXLOD in src/06f_pixdraw.js). Returns MODEL, the share of
  // the models in the picture: 0 = only the signs of the plain game (the pixel code is not called,
  // no picture is built), 1 = only the models, between them a short crossfade. Only the zoom
  // decides, with a gap between the way in and the way out; a turn back during a fade goes on
  // from where the fade is, so nothing jumps.
  // 16.12.2026 («villages, factories and boats flicker when I zoom», test/flackern.js): with the two shares
  // adding up to 1 a building was a quarter see-through in the middle of the fade. Now one of the two always
  // covers: the new one comes in over the old one, which stays full until then and only goes after that
  // (signs 1 and models 0 to 1, then models 1 and signs 1 to 0; going out the other way round).
  let MODEL = 0, SYMA = 1, MODA = 1, SIGNA = 0;   // MODA, SIGNA: alpha of the models and of the signs
  View.prototype.lodStep = function (zz, now) {
    const L = G.PIXLOD;
    if (this.lodOn === undefined) { this.lodOn = zz >= L.modelIn; this.lodT = -1e9; }
    const on = this.lodOn ? zz > L.modelOut : zz >= L.modelIn;
    if (on !== this.lodOn) {
      const t = within((now - this.lodT) / L.fadeMs, 0, 1);
      this.lodOn = on; this.lodT = now - (1 - t) * L.fadeMs;
    }
    const t = within((now - this.lodT) / L.fadeMs, 0, 1), e = t * t * (3 - 2 * t);
    MODEL = this.lodOn ? e : 1 - e;
    MODA = Math.min(1, 2 * MODEL); SIGNA = Math.min(1, 2 * (1 - MODEL));
    return MODEL;
  };
  // the share of the models set by the zoom (the pixel page with its landscape): no time, no hysteresis
  View.prototype.lodZoom = function (m) {
    MODEL = m; this.lodOn = m >= 0.5; this.lodT = -1e9;
    MODA = Math.min(1, 2 * MODEL); SIGNA = Math.min(1, 2 * (1 - MODEL));
    return MODEL;
  };
  View.prototype.drawStructures = function (ctx, g, z, ox, oy) {
    if (G.UnitSign) G.UnitSign.far = RL ? within(0.62 + 0.05 * z * (g.S || 1), 0.72, 0.9) : 1;   // (ships, planes and rockets as well)
    if (PIXEL) {
      // during a fade both: the signs fading out, the models fading in
      if (MODEL < 1) { SYMA = SIGNA; ctx.globalAlpha = SYMA; this.drawStructuresSym(ctx, g, z, ox, oy); }
      SYMA = MODA; ctx.globalAlpha = SYMA;
      this.drawStructuresPix(ctx, g, z, ox, oy);
      SYMA = 1; ctx.globalAlpha = 1;
      return;
    }
    // «Rework»: one stop before the pictures come the ones near the middle are painted ahead, so they are there at once
    if (RL && PW_U && !this.zFree) {
      const at = G.PixWorld.modelStop(g, this.dpr);
      if (z > at * 0.45 && (this.aheadN = (this.aheadN | 0) + 1) % 6 === 0) {
        const L = PIXLIST; L.length = 0; const w = this.cw * z / at * 0.6, h = this.ch * z / at * 0.6;
        for (const u of g.structAt.values()) if (Math.abs((u.x + 0.5) * z + ox - this.cw / 2) < w && Math.abs((u.y + 0.5) * z + oy - this.ch / 2) < h && !hid(g, u)) L.push(u);
        RL.ahead(g, L, at / G.PixWorld.K(g), this.dpr);
      }
    }
    this.drawStructuresSym(ctx, g, z, ox, oy);
  };
  View.prototype.drawStructuresSym = function (ctx, g, z, ox, oy) {
    const cw = this.cw, ch = this.ch, T = g.ticks, h = g.human, zz = z * (g.S || 1);
    const far = zz <= 1.2, k = iconScaleAt(zz), m = ICON_PX * k;
    ctx.lineJoin = 'miter'; ctx.miterLimit = 4;
    // round 14, part A point 3 (the far view thinner): on the pixel page from afar only the towns of
    // others, their ports, factories and defences only from zz 2 on; your own and your allies' all
    const thin = PIXV && zz < 2 && h;
    for (const u of g.structAt.values()) {
      if (thin && u.type !== UT.CITY && u.owner !== h && !h.allies.has(u.owner.id) && !(g.eco && (u.type === UT.SAM || u.type === UT.SILO) && g.atWar(h, u.owner))) continue;   // (2.1.2027: what the radar finds of an enemy's arms is seen from afar too)
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy;
      if (x < -m || y < -m || x > cw + m || y > ch + m || hid(g, u)) continue;
      const occ = u.taken !== undefined && u.type === UT.CITY && T - u.taken < G.LANG.occTicks;   // «Langes Spiel»: a city just taken, greyed until its bar is full
      if (occ) ctx.globalAlpha = SYMA * 0.6;
      const side = placeIcon(ctx, u, x, y, k, !far, occ);
      if (occ) ctx.globalAlpha = SYMA;
      if (occ) occRing(ctx, u, x, y, side, T);
      if (u.uni && u.built && LATE > 0) {   // «Langes Spiel»: a city with a university wears a blue flask, also from afar
        const br = Math.max(6, side * 0.24), bx = x - side * 0.5 - br * 0.3, by = y - side * 0.5 - br * 0.3;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.2832); ctx.fillStyle = '#2f7fd1'; ctx.fill();
        ctx.lineWidth = 1.4; ctx.strokeStyle = '#0b1016'; ctx.stroke();
        ctx.fillStyle = '#fff'; glyph(ctx, 'flask', bx, by, br * 1.5);
      }
      if (far) {
        // zoomed out (25.11.2026): the level of a building shows the sooner the higher it is, so
        // the strong places stand out from afar (level 30 from about a quarter of this zoom)
        if (u.built && u.level > 5 && zz >= levelSeenAt(u.level)) levelTag(ctx, u.level, x, y, side, 11);
        continue;
      }
      // with deliveries (`bahn`): an own station on the railway network wears a small green dot
      if (g.bahn && zz >= 3 && u.built && u.owner === h && G.railStop(g, u) && g.railAdj.has(u.id)) {
        const dx = x + side * 0.36, dy = y + side * 0.34, dr = Math.max(2.5, side * 0.09);
        ctx.beginPath(); ctx.arc(dx, dy, dr, 0, 6.2832);
        ctx.fillStyle = '#63d391'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#0b1016'; ctx.stroke();
      }
      if (!u.built && !ruined(g, u)) {
        const q = within((T - u.buildStart) / Math.max(1, u.buildEnd - u.buildStart), 0, 1);
        ctx.beginPath(); ctx.arc(x, y, side * 0.5 + 2, -1.5708, -1.5708 + 6.2832 * q);
        ctx.strokeStyle = '#f4b740'; ctx.lineWidth = 2; ctx.stroke();
      } else if (u.level > 1) levelTag(ctx, u.level, x, y, side);
      if (u.built && u.type === UT.SILO && u.owner === h && u.ready && !u.cls) reloadRing(ctx, u, x, y, side, T);
      if (g.eco && u.type === UT.SAM && u.built) ammoBar(ctx, this, g, u, x, y + side * 0.5 + 5);
      if (u.repLv && !ruined(g, u)) repairBar(ctx, u, x, y - side * 0.5 - 6);
      if (u.arm) { if (u.arm.fab && u.arm.fab.active && !hid(g, u.arm.fab)) armHaul(ctx, u, x, y, z, T); armRing(ctx, u, x, y, side, T); }   // «Langes Spiel»: a nuclear weapon being armed, seen by all
    }
  };
  // The same in the pixel style: the pictures, from the top of the screen down (lower ones stand in
  // front), the middle of the base plate on the building's tile. Every picture (A to E) is at most
  // as wide as the least distance between two buildings, so none covers another (28.11.2026); when
  // even the quarter size is too wide, picture A, and when that too, a small square in the owner's colour.
  const PIXLIST = [];
  View.prototype.drawStructuresPix = function (ctx, g, z, ox, oy) {
    const cw = this.cw, ch = this.ch, T = g.ticks, h = g.human, zz = z * (g.S || 1), dpr = this.dpr;
    const far = zz <= 1.2, k = iconScaleAt(zz), side = ICON_PX * k, u0 = pixU(zz), m = 110 * u0 + 20;
    const frame = (Math.floor(NOW / 250) & 3) | ((Math.floor(NOW / 2000) & 1) << 2);
    ctx.lineJoin = 'miter'; ctx.miterLimit = 4;
    const L = PIXLIST; L.length = 0;
    for (const u of g.structAt.values()) {
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy;
      if (x < -m || y < -30 || x > cw + m || y > ch + m || hid(g, u)) continue;
      L.push(u);
    }
    L.sort(byY);
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    if (PW_U && PD.fixed && PD.fixed.lv === 0 && !RL) this.drawCottages(ctx, g, L, z, ox, oy);
    for (let i = 0; i < L.length; i++) {
      const u = L[i], kind = PD.kindOf(u), off = PW_U && G.PixWorld && G.PixWorld.placeOf ? G.PixWorld.placeOf(u) : null;
      const x = (u.x + 0.5) * z + ox + (off ? off[0] * PW_U : 0), y = (u.y + 0.5) * z + oy + (off ? off[1] * PW_U : 0);   // round 5: off a river (placeOf)
      let top = y - side * 0.45, lx = x, ly = y;
      if (kind) {
        const town = kind === 'city' && PW_U && G.PIX_STYLE.era !== 'mittelalter', ty = town || (RL && PW_U) ? G.pixCityType(u) : 0, wet = (town || (RL && PW_U && kind === 'port')) && ty >= 0 ? G.PixWorld.cityWet(u) : null;   // round «Stadt-Typen»
        const real = !!RL && PW_U > 0 && RL.has(kind);   // 25.12.2026: «Rework», every building from above (src/06p_rework.js)
        const pic = real ? null : PD.building(kind, G.PixWorld.lvlOf(u, kind), u.built, frame, true, kind === 'city' && PW_U ? (G.PIX_STYLE.era === 'mittelalter' ? railDirs(u) : G.pixCityVar(u)) : 0, off && off[2], PIX_NEAR, ty, wet), own = u.built ? u.owner : null, wMax = g.R.structDist * z * 0.92;
        let w = real ? 0 : PD.blitFit(ctx, pic, own, x, y, wMax, u0, dpr, false, 'plate');
        if (real && (ty >= 0 || !town)) { const t1 = RL.building(ctx, g, u, kind, G.pixStage(u), x, y, PW_U, dpr, NOW, ty, wet); ctx.imageSmoothingEnabled = false; if (t1 !== null) { w = 1; PD.lastTop = t1; PD.lastH = RL.h; } }
        const own0 = w > 0 && !real;   // its own picture, not picture A instead
        // (16.12.2026, the flicker) not built yet (a budget per frame): the same town with or without its cars
        // if that one is there, else the sign it had from afar, never for a moment a hamlet or a dot
        if (!w && u.built && kind === 'city' && PW_U && !real) w = PD.blitFit(ctx, PD.building(kind, G.PixWorld.lvlOf(u, kind), true, frame, true, G.PIX_STYLE.era === 'mittelalter' ? railDirs(u) : G.pixCityVar(u), off && off[2], !PIX_NEAR, ty, wet), own, x, y, wMax, u0, dpr, false, 'plate');
        if (!w && u.built && !PW_U) w = PD.blitFit(ctx, PD.building(kind, 1, true, frame, true, 0, null, false, ty, wet), own, x, y, wMax, u0, dpr, false, 'plate');
        if (w) {
          top = PD.lastTop; ly = top + PD.lastH * 0.5;
          if (own0 && !far && u.built && pic.smoke && PIX_NEAR && LATE > 0) smoke(ctx, pic, u.id);   // only at the game's zoom (round 10; smaller, a puff would be a block)
        } else {
          ctx.globalAlpha = 1;
          placeIcon(ctx, u, x, y, k, !far);
          ctx.globalAlpha = SYMA;
        }
      } else placeIcon(ctx, u, x, y, k, !far);
      // the level stays as it is, just above the picture
      const tagY = kind ? top + side * 0.45 + 2 : y;
      if (far) {
        if (u.built && u.level > 2 && zz >= levelSeenAt(u.level)) levelTag(ctx, u.level, lx, tagY, side, 12);
        continue;
      }
      if (PW_U && g.bahn && u.built && u.owner === h && G.railStop(g, u) && g.railAdj.has(u.id)) { if (!(RL && RL.has(kind)) && PD.fixed && PD.fixed.lv === 0 && !planOf(u)) stationPix(ctx, x, y, this.dpr); }   // a building with a plan has its station or siding (round 5)
      else if (g.bahn && zz >= 3 && u.built && u.owner === h && G.railStop(g, u) && g.railAdj.has(u.id)) {
        const dx = x + side * 0.36, dy = y - side * 0.05, dr = Math.max(2.5, side * 0.09);
        ctx.beginPath(); ctx.arc(dx, dy, dr, 0, 6.2832);
        ctx.fillStyle = '#63d391'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#0b1016'; ctx.stroke();
      }
      if (!u.built && !ruined(g, u)) {
        const q = within((T - u.buildStart) / Math.max(1, u.buildEnd - u.buildStart), 0, 1);
        ctx.beginPath(); ctx.arc(lx, ly, side * 0.5 + 2, -1.5708, -1.5708 + 6.2832 * q);
        ctx.strokeStyle = '#f4b740'; ctx.lineWidth = 2; ctx.stroke();
      } else if (u.level > 1) { if (PW_U) { if (u === this.hoverUnit || u === this.selUnit) pixTag(ctx, u.level, lx, top); } else levelTag(ctx, u.level, lx, tagY, side); }
      if (u.built && u.type === UT.SILO && u.owner === h && u.ready && !u.cls) { if (RL && PW_U) reloadRing(ctx, u, x + 40, top - 20, 20, T); else reloadRing(ctx, u, x, y, side, T); }
      if (g.eco && u.type === UT.SAM && u.built) ammoBar(ctx, this, g, u, lx, ly + side * 0.5 + 5);
      if (u.repLv && !ruined(g, u)) repairBar(ctx, u, lx, top - 6);
      if (u.arm) { if (u.arm.fab && u.arm.fab.active && !hid(g, u.arm.fab)) armHaul(ctx, u, x, y, z, T); if (RL && PW_U) armRing(ctx, u, x, top - 20, 20, T); else armRing(ctx, u, x, y, side, T); }   // (near: a small dial above it, so the lid and the rocket are seen)
    }
    ctx.imageSmoothingEnabled = smooth;
  };
  // A bombed city under repair («Langes Spiel», langRepair): slow smoke and a bar that fills.
  // just bombed («Rework»): its ruin is shown first, the repairs and the building site after it (src/06p_rework.js)
  const ruined = function (g, u) { return u.hitT !== undefined && !!RL && !!RL.ruin && RL.ruin(g, u) > 0; };
  function repairBar(ctx, u, x, y) {
    for (let i = 0; i < 4; i++) {
      const ph = (NOW / 2600 + i * 0.25 + u.id * 0.37) % 1, r = 4 + Math.round(ph * 6);
      ctx.fillStyle = 'rgba(58,60,68,' + (0.6 * (1 - ph)).toFixed(3) + ')';
      ctx.fillRect(Math.round(x + (i % 2 ? 9 : -9) + ph * 8 - r / 2), Math.round(y + 14 - ph * 34 - r / 2), r, r);
    }
    if (u.repWait) {                                         // «Rework»: it waits for the click (src/04h_handel.js)
      const a = Math.round(x + 17), b = Math.round(y + 2);
      ctx.beginPath(); ctx.arc(a, b, 10, 0, 7); ctx.fillStyle = '#f4b740'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1405'; ctx.stroke();
      ctx.save(); ctx.translate(a, b); ctx.rotate(0.7); ctx.fillStyle = '#1b1405'; ctx.fillRect(-1.3, -2.5, 2.6, 9); ctx.fillRect(-5, -6, 10, 4.2); ctx.restore();
      return;
    }
    const w = 34, q = within(1 - u.repT / Math.max(1, u.repA), 0, 1), x0 = Math.round(x - w / 2), y0 = Math.round(y);
    ctx.fillStyle = '#0b1016'; ctx.fillRect(x0 - 2, y0 - 2, w + 4, 8);
    ctx.fillStyle = '#5a2f2a'; ctx.fillRect(x0, y0, w, 4);
    ctx.fillStyle = '#f4b740'; ctx.fillRect(x0, y0, Math.round(w * q), 4);
  }
  function byY(a, b) { return a.y - b.y || a.x - b.x; }
  // The cottages round the towns (round 2, plan «Songs of Conquest»): where G.PixMap.townHouses puts
  // them (the landscape has their gardens), pictures in the style of the towns; near and middle only.
  const COTTAGES = new WeakMap(), RAILT = new WeakMap();
  // (round 8: the places of one town's cottages, for the drawing and for test/pixfehler.js: art pixels of
  // the full size, 4 numbers per house as G.PixMap.townHouses gives them)
  function cottagesOf(g, u) {
    const PW = G.PixWorld, K = PW.K(g), src = { map: g.map, W: g.W, H: g.H, ox: 0, oy: 0 };   // what townHouses reads (no Source on the page)
    // round 3: the tiles of the rails and one round them (no house on a track or the road beside it)
    let rt = RAILT.get(g);
    if (!rt || rt.n !== g.rails.length || rt.at !== g.ticks >> 6) {
      rt = { n: g.rails.length, at: g.ticks >> 6, set: new Set() };
      for (const e of g.rails) { const c = PW.railTiles(g, e); for (let i = 0; i < c.length; i++) { const t = c[i], x = t % g.W; rt.set.add(((t - x) / g.W) * 65536 + x); } }   // as the worker sees them
      RAILT.set(g, rt);
    }
    {
      const st = G.pixStage(u), key = K + ':' + st + ':' + u.x + ':' + u.y + ':' + g.structAt.size + ':' + rt.set.size;
      let c = COTTAGES.get(u);   // kept by the view, never on the unit (the game stays untouched)
      if (!c || c.key !== key) {
        const f = PW.foot('city', u.level), R = Math.max(f[2], G.PIXMAP.groundR[1][st] * 0.7), oth = [], r = g.R.structDist * 2;
        for (const o of g.structAt.values()) {
          if (o === u || Math.abs(o.x - u.x) > r || Math.abs(o.y - u.y) > r) continue;
          const kd = G.PixDraw.kindOf(o);
          if (!kd) continue;
          const fo = PW.foot(kd, o.built ? o.level : 1), so = G.pixStage(o);
          oth.push((o.x + 0.5) * K + fo[0], (o.y + 0.5) * K + fo[1], Math.max(fo[2], G.PIXMAP.groundR[PW.KIND[kd] || 1][so] * 0.7));
        }
        c = { key: key, hs: G.PixMap.townHouses(src, u.x, u.y, st, f[0], f[1], R, K, oth, rt.set) }; COTTAGES.set(u, c);
      }
      return c.hs;
    }
  }
  G.pixCottages = function (u) { const g = G.debug && G.debug.game; return g && u.type === UT.CITY && u.built ? cottagesOf(g, u) : []; };
  View.prototype.drawCottages = function (ctx, g, L, z, ox, oy) {
    const K = G.PixWorld.K(g), dpr = this.dpr;
    for (const u of L) {
      if (u.type !== UT.CITY || !u.built) continue;
      const hs = cottagesOf(g, u);
      for (let m = 0; m < hs.length; m += 4) {
        const v = hs[m + 2] >= 0.9 ? 4 + (Math.floor(hs[m + 2] * 1000) & 1) : Math.floor(hs[m + 2] * 97) & 3, pic = PD.pix('cottage' + (G.PIX_STYLE.era || '') + v, function () { return G.PixArt.cottage(v); });
        PD.blitFit(ctx, pic, null, hs[m] / K * z + ox, hs[m + 1] / K * z + oy, 1e9, 1e9, dpr, false, 'plate');
      }
    }
  };

  // Smoke from the chimneys of a factory: 4 puffs each, rising and fading, on the art pixel grid.
  function smoke(ctx, pic, id) {
    const n = PD.lastN, x0 = PD.lastX, y0 = PD.lastTop;
    ctx.fillStyle = '#898d95';
    for (let c = 0; c < pic.smoke.length; c++) {
      const sx = pic.smoke[c][0], sy = pic.smoke[c][1];
      for (let i = 0; i < 4; i++) {
        const ph = ((NOW / 1000 + i * 0.7 + id * 0.37 + c * 0.5) % 2.8) / 2.8, r = 1 + Math.round(ph * 2.5);
        const px = x0 + (sx + Math.round(ph * 5) - r / 2) * n, py = y0 + (sy - 2 - Math.round(ph * 16) - r / 2) * n;
        ctx.globalAlpha = SYMA * 0.55 * (1 - ph);
        ctx.fillRect(Math.round(px), Math.round(py), r * n, r * n);
      }
    }
    ctx.globalAlpha = SYMA;
  }
  // A silo arming a nuclear weapon: a pulsing red ring that closes as the launch comes nearer, and
  // the seconds above the sign (src/04c_lang.js, armSilo).
  // Paket 7: the weapon comes from its factory: a dashed track from there to the silo and a red
  // dot on it, as far along as the work is.
  function armHaul(ctx, u, x, y, z, T) {
    const a = u.arm, f = a.fab, q = within((T - a.from) / Math.max(1, a.at - a.from), 0, 1);
    const fx = x + (f.x - u.x) * z, fy = y + (f.y - u.y) * z;
    if (EL()) { G.Linien.way(ctx, [[fx, fy], [x, y]], 'fire', 0.7, { soft: true }); G.Linien.point(ctx, fx + (x - fx) * q, fy + (y - fy) * q, 'fire', 1); return; }
    ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x, y);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(fx + (x - fx) * q, fy + (y - fy) * q, 4, 0, 6.2832);
    ctx.fillStyle = '#ff3c28'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#0b1016'; ctx.stroke();
  }
  // A city just taken (Paket 9): a grey track and a white arc that closes as it is taken over.
  function occRing(ctx, u, x, y, side, T) {
    const q = within((T - u.taken) / G.LANG.occTicks, 0, 1), r = side * 0.5 + 5;
    if (EL()) { G.Linien.dial(ctx, x, y, r, 'plain', [q]); return; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    ctx.strokeStyle = 'rgba(160,170,180,.45)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * q);
    ctx.strokeStyle = '#e8edf2'; ctx.lineWidth = 3; ctx.stroke();
  }
  function armRing(ctx, u, x, y, side, T) {
    const a = u.arm, all = Math.max(1, a.at - a.from), q = within((T - a.from) / all, 0, 1);
    const r = side * 0.5 + 9, pulse = 0.55 + 0.45 * Math.sin(T * 0.6);
    if (EL()) { G.Linien.dial(ctx, x, y, r, 'foe', [q]); G.Linien.tag(ctx, 'Scharf in ' + Math.max(0, Math.ceil((a.at - T) / 10)) + ' s', x, y - r - 13, 'foe', { mid: true }); return; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    ctx.strokeStyle = 'rgba(255,60,40,' + (0.25 * pulse).toFixed(3) + ')'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * q);
    ctx.strokeStyle = '#ff3c28'; ctx.lineWidth = 3; ctx.stroke();
    const fs = Math.round(Math.max(10, side * 0.32)), ty = y - r - fs * 0.7, txt = '☢ ' + Math.max(0, Math.ceil((a.at - T) / 10)) + ' s';
    ctx.font = '800 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, fs * 0.32); ctx.strokeStyle = '#0b1016'; ctx.strokeText(txt, x, ty);
    ctx.fillStyle = '#ff6a50'; ctx.fillText(txt, x, ty);
  }
  // An own missile silo that has fired (25.11.2026): how long until it can fire again. Unlike the
  // amber arc of a building under way, this is a dark track with one segment per slot (a silo of
  // level 3 has three); a slot that is reloading fills in coral, clockwise, a loaded one is white;
  // under the sign the seconds until the next slot is loaded. Nothing shows while all are loaded.
  // «Rework»: the magazine of an air defence (src/04m_luft.js): a small bar while it is not full, while a weapon or plane is
  // being aimed, or while it is picked; empty: the seconds until it fires again
  function ammoBar(ctx, V, g, u, x, y) {
    if (u.cls === 2) return;
    const m = g.magMax(u), a = g.ammo(u), dry = g.isDry(u), aim = V.aim || (V.ghost && V.ghost.type >= UT.ATOM); if (a >= m - 0.5 && !aim && V.selUnit !== u && V.hoverUnit !== u) return;
    const w = 30, h = 5; x = Math.round(x - w / 2); y = Math.round(y);
    ctx.fillStyle = 'rgba(10,15,22,.85)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = dry ? '#ff6b5e' : a < m * 0.4 ? '#f4b740' : '#7fd0ff'; ctx.fillRect(x, y, Math.round(w * within(a / Math.max(1, m), 0, 1)), h);
    const s = dry ? 'leer, ' + Math.ceil((u.dryT - g.ticks) / 10) + ' s' : aim || V.selUnit === u || V.hoverUnit === u ? String(Math.floor(a)) : ''; if (!s) return;
    ctx.font = '700 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 3; ctx.strokeStyle = '#0b1016'; ctx.strokeText(s, x + w / 2, y + 16); ctx.fillStyle = dry ? '#ff9a90' : '#e8f4ff'; ctx.fillText(s, x + w / 2, y + 16);
  }
  function reloadRing(ctx, u, x, y, side, T) {
    const rd = u.ready, n = rd.length;
    let wait = Infinity;
    for (let i = 0; i < n; i++) if (rd[i] > T && rd[i] - T < wait) wait = rd[i] - T;
    if (wait === Infinity) return;
    const r = side * 0.5 + 4, gap = n > 1 ? 0.22 : 0, seg = 6.2832 / n, w = Math.max(3, side * 0.1);
    if (EL()) { const q = []; for (let i = 0; i < n; i++) q.push(rd[i] > T ? 1 - (rd[i] - T) / G.SILO_RELOAD : 1); G.Linien.dial(ctx, x, y, r, 'fire', q, 'plain'); G.Linien.tag(ctx, Math.ceil(wait / 10) + ' s', x, y + r + 13, 'fire', { mid: true }); return; }
    ctx.lineCap = 'butt';
    for (let i = 0; i < n; i++) {
      const a0 = -1.5708 + i * seg + gap / 2, a1 = a0 + seg - gap;
      ctx.beginPath(); ctx.arc(x, y, r, a0, a1);
      ctx.strokeStyle = 'rgba(11,16,22,0.8)'; ctx.lineWidth = w + 2; ctx.stroke();
      const left = rd[i] - T, q = left > 0 ? within(1 - left / G.SILO_RELOAD, 0, 1) : 1;
      if (q <= 0) continue;
      ctx.beginPath(); ctx.arc(x, y, r, a0, a0 + (a1 - a0) * q);
      ctx.strokeStyle = left > 0 ? '#ff7a5c' : '#f2f5f8'; ctx.lineWidth = w; ctx.stroke();
    }
    const fs = Math.round(Math.max(10, side * 0.3)), ty = y + r + fs * 0.75;
    const txt = Math.ceil(wait / 10) + ' s';
    ctx.font = '800 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, fs * 0.32); ctx.strokeStyle = '#0b1016'; ctx.strokeText(txt, x, ty);
    ctx.fillStyle = '#ff9a80'; ctx.fillText(txt, x, ty);
  }

  // The water a ship has crossed. A troop boat keeps its whole course in its owner's colour until it
  // lands (as in OpenFront); warships and merchants leave nothing behind.
  // A troop boat leaves a clear line along the whole way it has come (a dark edge, its owner's
  // colour inside), and where it will land a crosshair shows: for your own boats and for those
  // bound for you. (On 23.11.2026 for a few hours only a short fading trail and a plain ring.)
  // «Rework»: a troop boat's calm line along its evened way, k: how clear
  View.prototype.boatLine = function (ctx, g, u, z, ox, oy, from, k) {
    const o = u.owner; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgb(' + o.r + ',' + o.g + ',' + o.b + ')'; ctx.globalAlpha = k; ctx.lineWidth = within(z * (g.S || 1) * 0.45, 1.6, 7); ctx.beginPath();
    G.Fahrt.wake(g, u, from, function (x, y) { ctx.lineTo((x + 0.5) * z + ox, (y + 0.5) * z + oy); }); ctx.stroke(); ctx.globalAlpha = 1;
  };
  View.prototype.drawWakes = function (ctx, g, z, ox, oy, alpha) {
    const us = movers(g), W = g.W, zz = z * (g.S || 1), h = g.human, cw = this.cw, ch = this.ch;
    // other people's boats only leave their last 20 steps: a boat further off the screen than
    // that cannot show any of its trail (24.11.2026)
    const m = 24 * z + 8;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let i = 0; i < us.length; i++) {
      const u = us[i];
      if (!u.active || !u.path || u.type !== UT.TRANSPORT) continue;
      const p = u.path, end = Math.min(u.pi, p.length - 1);
      const hx = (u.vx + 0.5) * z + ox, hy = (u.vy + 0.5) * z + oy;
      const mine = u.owner === h, atMe = !!h && u.tid === h.id;
      if (!mine && !atMe && (hx < -m || hy < -m || hx > cw + m || hy > ch + m)) continue;
      // the whole way for boats that concern you; other people's leave a short trail only, so the
      // oceans are not crossed by lines
      const from = mine || atMe ? 0 : Math.max(0, end - 20);
      if (end - from >= 1) {
        // the way the boat has come, painted cell by cell in the owner's pale territory colour,
        // as OpenFront paints its boat trails (alpha 150 of 255). The cells are a little coarser
        // than a tile (about an OpenFront cell on screen, at least 2 px), so the line is calm and
        // of a piece with the ship pictures, not a fine staircase.
        if (RL && G.Fahrt) {   // «Rework»: a calm line along its evened way
          this.boatLine(ctx, g, u, z, ox, oy, from, mine || atMe ? 0.5 : 0.28);
        } else {
        const n = Math.max(1, Math.round(Math.max(2, zz * 1.3) / z)), cs = n * z, o = u.owner;   // n tiles a cell, on the map's grid
        ctx.fillStyle = 'rgb(' + (o.rs !== undefined ? o.rs + ',' + o.gs + ',' + o.bs : o.r + ',' + o.g + ',' + o.b) + ')';
        ctx.globalAlpha = mine || atMe ? 0.6 : 0.35;
        let lx = -9, ly = -9;
        const Q = PIXV && G.Fahrt ? G.Fahrt.wayOf(g, u) : null;   // (its trail where it was shown)
        // all cells of one trail in one path and one fill (24.11.2026; before one fillRect each)
        const cell = function (cx, cy) { ctx.rect(Math.floor(cx * cs + ox), Math.floor(cy * cs + oy), Math.ceil(cs), Math.ceil(cs)); };
        ctx.beginPath();
        for (let k = from; k < end; k++) {
          const cx = Math.floor((Q ? Math.round(Q[2 * k]) : p[k] % W) / n), cy = Math.floor((Q ? Math.round(Q[2 * k + 1]) : (p[k] / W) | 0) / n);
          if (cx === lx && cy === ly) continue;
          // a diagonal step: one cell more, so the line runs in closed steps as in OpenFront,
          // whose boats only move in four directions
          if (lx > -9 && cx !== lx && cy !== ly) cell(cx, ly);
          cell(cx, cy); lx = cx; ly = cy;
        }
        ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if ((mine || atMe) && !u.retreat) {
        const lt = p[p.length - 1], lx = (lt % W + 0.5) * z + ox, ly = (((lt / W) | 0) + 0.5) * z + oy, r = Math.max(6, zz * 3);
        const col = atMe ? '#ff5a4e' : '#ffffff';
        ctx.lineCap = 'butt';
        for (const [w, c] of [[3.4, 'rgba(8,14,22,.75)'], [1.6, col]]) {
          ctx.lineWidth = w; ctx.strokeStyle = c;
          ctx.beginPath(); ctx.arc(lx, ly, r, 0, 6.2832); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(lx - r * 1.5, ly); ctx.lineTo(lx - r * 0.45, ly); ctx.moveTo(lx + r * 0.45, ly); ctx.lineTo(lx + r * 1.5, ly);
          ctx.moveTo(lx, ly - r * 1.5); ctx.lineTo(lx, ly - r * 0.45); ctx.moveTo(lx, ly + r * 0.45); ctx.lineTo(lx, ly + r * 1.5);
          ctx.stroke();
        }
        ctx.lineCap = 'round';
      }
    }
  };

  // Where along a route (tile list) is step f, between two tiles.
  function routeAt(path, W, f, out) {
    const n = path.length - 1;
    if (f <= 0) { out.x = path[0] % W; out.y = (path[0] / W) | 0; return out; }
    if (f >= n) { out.x = path[n] % W; out.y = (path[n] / W) | 0; return out; }
    const i = f | 0, fr = f - i, a = path[i], b = path[i + 1];
    const ax = a % W, ay = (a / W) | 0;
    out.x = ax + (b % W - ax) * fr; out.y = ay + (((b / W) | 0) - ay) * fr;
    return out;
  }
  const RA = { x: 0, y: 0 }, RB = { x: 0, y: 0 };
  View.prototype.pose = function (g, u, alpha) {
    if (RL && G.Fahrt) { G.Fahrt.pose(g, u, alpha, NOW); u.vf = this.frame; return; }   // «Rework»: its way evened out, turning by time (src/06r_fahrt.js)
    const path = u.path, W = g.W;
    let x, y, ang = u.va;
    if (path && path.length > 1 && path[u.pi] === u.tile) {
      const n = path.length - 1, dir = u.retreat ? -1 : 1;
      // `mv` is the part of the next tile already covered; while the ship is under way the
      // frame adds what the running tick will bring, at the rate the simulation used (`sr`).
      // Until 24.11.2026 the picture guessed it without the class speed and the patrol share, so
      // a battleship (0.6, on patrol 0.36 of the pace) ran ahead each tick and jumped back.
      const rate = u.sr || g.pace, going = u.st === g.ticks;
      const f = within(u.pi + dir * ((u.mv || 0) + (going ? alpha * rate : 0)), 0, n);
      const w = Math.min(3.5, f, n - f);                 // the stretch shrinks to nothing at both ends
      let sx = 0, sy = 0;
      for (let k = -2; k <= 2; k++) { routeAt(path, W, f + k * w * 0.5, RA); sx += RA.x; sy += RA.y; }
      x = sx / 5; y = sy / 5;
      const l = Math.max(1.2, w);
      routeAt(path, W, f - l, RA); routeAt(path, W, f + l, RB);
      if (PIXV && G.Fahrt && u.type !== UT.WARSHIP) {   // (25.12.2026: transport and merchant ships on their calmer way, F.CALM)
        const q = G.Fahrt.wayOf(g, u);
        G.Fahrt.at(q, f, RA); x = RA.x; y = RA.y;
        G.Fahrt.at(q, Math.max(0, f - 3), RA); G.Fahrt.at(q, Math.min(n, f + 3), RB);
      }
      if (RB.x !== RA.x || RB.y !== RA.y) ang = Math.atan2((RB.y - RA.y) * dir, (RB.x - RA.x) * dir);
    } else {
      x = u.px + (u.x - u.px) * alpha; y = u.py + (u.y - u.py) * alpha;
      if (u.x !== u.px || u.y !== u.py) ang = Math.atan2(u.y - u.py, u.x - u.px);
    }
    if (ang === undefined) ang = 0;
    if (u.va === undefined || u.vf !== this.frame - 1) u.va = ang;        // first sight: no easing in from nowhere
    else {
      let d = ang - u.va;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      // turning eases in: warships slowly (a battleship slowest), merchants a little quicker
      u.va += d * (u.type === UT.WARSHIP ? (u.cls ? 0.035 : 0.07) : u.type === UT.TRADE ? 0.09 : 0.14);
    }
    u.vf = this.frame; u.vx = x; u.vy = y;
  };

  // Ships are small pixel pictures on the grid of the map, one pixel of the picture a tile of
  // OpenFront's, filled with the owner's colour (23.11.2026; before, fine vector drawings with
  // thin dark edges, which looked busy on the pixel map). Each picture is made once per owner and
  // kind (shipSprite) and then only copied, scaled and turned.
  // The pictures, bow to the right. o hull (owner colour), d hull shade, k rim (deep shade), w white,
  // g light grey, G dark grey, F flame, r red, 0-4 container colours, . nothing
  const ART = {
    rkt: ['Fwwr'],
    boat: ['.dddd.', 'dwoood', 'dwoood', '.dddd.'],
    trade0: ['.kkkkkkkk..', 'kwwogggook.', 'kwwogggoook', 'kwwogggook.', '.kkkkkkkk..'],
    trade1: ['.kkkkkkkkk..', 'kwwoddoddok.', 'kwwoddoddook', 'kwwoddoddok.', '.kkkkkkkkk..'],
    trade2: ['.kkkkkkkkkkkkk..', 'kww0011223344ok.', 'kww3344001122ook', 'kww1122334400ok.', '.kkkkkkkkkkkkk..'],
    war0: ['.kkkkkkkkkk...', 'koooowwoooook.', 'kogGowwoGggook', 'koooowwoooook.', '.kkkkkkkkkk...'],
    war1: ['.kkkkkkkkkkkkkkk....', 'koooooowwwoooooook..', 'kogGGowwwwwoGGgoook.', 'kggGGowwwwwoGGggoook', 'kogGGowwwwwoGGgoook.', 'koooooowwwoooooook..', '.kkkkkkkkkkkkkkk....'],
    // «Langes Spiel»: submarine (low, a dark tower), carrier (a long grey flight deck, the island to starboard)
    war2: ['..kkkkkkkk...', '.kddddGGdddk.', 'kddddGGGddddk', '.kddddddddk..', '..kkkkkkkk...'],
    war4: ['.kkkkkkkkkkkk...', 'kooooGowwoGoook.', 'kogrrGowwoGrrook', 'kooooGowwoGoook.', '.kkkkkkkkkkkk...'],
    war5: ['.kkkkkkkkkkk...', 'kooooowwoooook.', 'kogoowwwwGgoook', 'kooooowwoooook.', '.kkkkkkkkkkk...'],
    war3: ['.kkkkkkkkkkkkkkkkkkk...', 'kooooooooooooooGGoook..', 'kogggggggggggggggggggok', 'kgwgggwgggwgggwggggggok', 'kogggggggggggggggggggok', 'kooooooooooooooooooook..', '.kkkkkkkkkkkkkkkkkkk...']
  };
  const HULLS = {};
  // how large each picture is drawn, against one picture pixel per OpenFront tile. Every ship the
  // same pixel size (24.11.2026; before 0.5 to 0.85 per kind, so the battleship came out smaller
  // than the destroyer, its pixels finer, and the large merchant the largest ship of all). The
  // order by length now: troop boat 6, merchants 11 / 12, destroyer 14, container ship 16 (long, but as slim
  // as the others), battleship 20.
  const SCALE = { rkt: 1, boat: 0.8, trade0: 0.8, trade1: 0.8, trade2: 0.8, war0: 0.8, war1: 0.8, war2: 0.8, war3: 0.8, war4: 0.8, war5: 0.8 };
  // ?grafik=neu: every ship in one style, seven picture pixels high: a dark rim all round, the hull
  // in the owner's colour, a pointed bow, and on deck one sign per kind in white, grey or red
  // (destroyer one gun and a bridge, battleship three turrets, submarine a low dark hull with its
  // tower, carrier a grey flight deck with its markings, defence ship red launch cells, radar ship a
  // white dish). Rows are given from the top to the middle and mirrored.
  const LOOK_ART = {}, LOOK_SCALE = {};
  if (NEWLOOK) {
    const half = function (rows) { const all = rows.concat(rows.slice(0, -1).reverse()), n = Math.max.apply(null, all.map(function (r) { return r.length; })); return all.map(function (r) { while (r.length < n) r += '.'; return r; }); };
    const NEWART = {
      boat: half(['.kkkkk..', 'kwwoook.', 'kwwooook']),
      trade0: half(['..kkkkkkkkk...', '.kwwogggggook..', 'kwwwogggggooook']),
      trade1: half(['..kkkkkkkkkk...', '.kwwoddoddook..', 'kwwwoddoddooook']),
      trade2: half(['..kkkkkkkkkkkkkk...', '.kww00112233ook..', 'kwww3344001122ooook']),
      war0: half(['..kkkkkkkkkkkk', '.koooooooooooookk', 'kooGGoowwoGGoooook', 'kodGGowwwwoGGdooookk']),
      war1: half(['..kkkkkkkkkkkkkkkkkkk', '.koooooooooooooooooookk', 'kooGGGooGGGowwwoGGGooooook', 'kodGGGddGGGwwwwwGGGddooooookk']),
      war2: half(['....kkkkkkkkkkk', '..kkdddddddddddkk', '.kdddddddGGGdddddddk', 'kddoooooooGGGoooooodddk']),
      war3: half(['..kkkkkkkkkkkkkkkkkkkkkkkk', '.koooooooooooooooGGGoooooook', 'kogggggggggggggggggggggggggok', 'kogwwgggwwgggwwgggwwgggwwggook']),
      war4: half(['..kkkkkkkkkkkkkk', '.koooooooooooooookk', 'koorrorrorrGGoooooook', 'kodrrorrorrGGwwdddooookk']),
      war5: half(['..kkkkkkkkkkkkkk', '.kooooooowwoooookk', 'koooooowwwwGGoooooook', 'koddddowwwwwGGdddooookk'])
    };
    for (const k in NEWART) { LOOK_ART[k] = NEWART[k]; LOOK_SCALE[k] = 0.6; }
  }
  for (const k in ART) HULLS[k] = [ART[k][0].length * SCALE[k], ART[k].length * SCALE[k]];
  // The new pictures only in «Langes Spiel»: the tables are swapped when a game of the other kind
  // is drawn (between games, so the pictures drawn so far are thrown away then).
  const OLD_ART = Object.assign({}, ART), OLD_SCALE = Object.assign({}, SCALE);
  let lookNow = false;
  function shipLook(lang) {
    const want = NEWLOOK && !!lang;
    if (want === lookNow) return;
    lookNow = want;
    Object.assign(ART, want ? LOOK_ART : OLD_ART); Object.assign(SCALE, want ? LOOK_SCALE : OLD_SCALE);
    for (const k in ART) HULLS[k] = [ART[k][0].length * SCALE[k], ART[k].length * SCALE[k]];
    SPRITES.clear();
  }
  const BOXCOL = ['#e0793a', '#3d7fc4', '#c94a3f', '#4f9a5a', '#d8b23a'];
  function hullGrid(kind) { return ART[kind]; }
  const SPRITES = new Map();
  function shipSprite(kind, p) {
    const key = kind + ':' + p.id + ':' + p.r + ',' + p.g + ',' + p.b;
    let cv = SPRITES.get(key);
    if (cv) return cv;
    const g = hullGrid(kind), L = g[0].length, Wd = g.length;
    cv = document.createElement('canvas'); cv.width = L; cv.height = Wd;
    const c = cv.getContext('2d'), col = {
      o: 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')', d: 'rgb(' + Math.round(p.r * 0.6) + ',' + Math.round(p.g * 0.6) + ',' + Math.round(p.b * 0.6) + ')',
      k: 'rgb(' + Math.round(p.r * 0.28) + ',' + Math.round(p.g * 0.28) + ',' + Math.round(p.b * 0.28) + ')',
      w: '#f2f4f6', g: '#a7afb6', G: '#4b545c', F: '#ffb04a', r: '#e04a3a'
    };
    for (let y = 0; y < Wd; y++) for (let x = 0; x < L; x++) {
      const ch = g[y][x] || '.';
      if (ch === '.') continue;
      c.fillStyle = col[ch] || BOXCOL[+ch] || col.o; c.fillRect(x, y, 1, 1);
    }
    SPRITES.set(key, cv);
    if (SPRITES.size > 4000) SPRITES.clear();
    return cv;
  }
  // Draw a ship picture centred at (x, y), its bow along `ang`, `px` screen pixels per picture pixel.
  // While drawUnits runs, SHIP_DPR holds the screen's pixel ratio: the picture is then placed with
  // one setTransform and the plain transform put back after, instead of save/translate/rotate/
  // restore (24.11.2026: about a fifth less time a ship; test/stress_view.js). Elsewhere (tests)
  // the slow, general way.
  let SHIP_DPR = 0;
  // true while drawUnitList runs after the hulls went on the graphics card (View.hullsGL)
  let SHIP_GL = false;
  function drawShip(ctx, kind, x, y, ang, px, p) {
    const cv = shipSprite(kind, p), L = cv.width * SCALE[kind], Wd = cv.height * SCALE[kind];
    if (SHIP_DPR) {
      const d = SHIP_DPR, c = Math.cos(ang) * d, s = Math.sin(ang) * d;
      ctx.setTransform(c, s, -s, c, x * d, y * d);
      ctx.drawImage(cv, -L * px / 2, -Wd * px / 2, L * px, Wd * px);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, -L * px / 2, -Wd * px / 2, L * px, Wd * px);
    ctx.restore();
  }
  // How many screen pixels a picture pixel is at OpenFront zoom zz: one tile, never so small that
  // the ship is lost, and never so large that a destroyer outgrows a building sign (24.11.2026:
  // zoomed in, ships grew with the map while the signs stay put, a large merchant twice a city)
  // In the first ten levels of the campaign every ship is drawn 1.6 times as large, so a beginner
  // finds the boats easily (25.11.2026). Only the picture changes, the simulation does not.
  let SHIP_BOOST = 1;
  function shipPx(zz) { return Math.max(1.4, Math.min(zz, ICON_PX * 0.9 * iconScaleAt(zz) / 11)) * SHIP_BOOST; }
  // where the forward gun sits, as a share of the length from the middle (war0, war1)
  const GUN_FORE = 0.26;
  function warship(ctx, x, y, ang, s, p, aim, cls) { const k = 'war' + (cls || 0); drawShip(ctx, k, x, y, ang, s * 2 / HULLS[k][0], p); }
  function merchant(ctx, x, y, ang, s, p, captured, kind) {
    const k = 'trade' + (kind || 0);
    drawShip(ctx, k, x, y, ang, s * 2 / HULLS.trade0[0], p);
    if (captured) { ctx.fillStyle = '#f4b740'; ctx.fillRect(x - 2, y - 2, 4, 4); }
  }
  // How large ships are drawn (half-lengths in pixels): with the map, never smaller than a few
  // pixels. A warship about twice a merchant, a troop boat a little smaller than a merchant.
  // `zz` is the zoom in OpenFront's tiles: there a troop boat and a merchant are 5 tiles long, a
  // warship 11 (half-lengths here)
  // (the picture is HULLS[...][0] pixels long at shipPx(zz) pixels each)
  function warSize(zz, cls) { return RL ? RL.len('war' + (cls || 0), zz) / 2 : HULLS['war' + (cls || 0)][0] * shipPx(zz) / 2; }
  // «Langes Spiel»: is this submarine (or sea mine) seen at this screen? Kept for the tick (sonarNear runs over units).
  function subShown(g, u) {
    if (u.subT !== g.ticks) { u.subT = g.ticks; u.subV = u.type === UT.MINE ? g.mineSeen(u, g.human) : g.subSeen(u, g.human); }
    return u.subV;
  }
  // A sea mine: a dark ball with spikes, the owner's colour in the middle.
  function drawMine(ctx, x, y, z, p) {
    const r = Math.max(2.5, Math.min(7, z * 1.6));
    ctx.strokeStyle = '#0c1218'; ctx.lineWidth = Math.max(1, r * 0.35);
    ctx.beginPath();
    for (let k = 0; k < 4; k++) { const a = k * 0.7854; ctx.moveTo(x - Math.cos(a) * r * 1.6, y - Math.sin(a) * r * 1.6); ctx.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6); }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = '#1a232c'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 6.2832); ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.fill();
  }
  function tradeSize(zz) { return RL ? RL.len('trade0', zz) / 2 : HULLS.trade0[0] * shipPx(zz) / 2; }
  function boatSize(zz) { return RL ? RL.len('boat', zz) / 2 : HULLS.boat[0] * shipPx(zz) / 2; }
  // Where the muzzle of the gun that fires is on the screen, aiming at world point (tx, ty): the
  // forward turret for a target ahead, the after one for a target astern, so no shot crosses the
  // ship's own deck. The barrel points at the target.
  function gunTip(g, u, z, ox, oy, tx, ty, out) {
    const s = warSize(z * (g.S || 1), u.cls), a = u.va || 0;
    const cx = ((u.vx !== undefined ? u.vx : u.x) + 0.5) * z + ox, cy = ((u.vy !== undefined ? u.vy : u.y) + 0.5) * z + oy;
    const wx = (tx + 0.5) * z + ox, wy = (ty + 0.5) * z + oy;
    if (RL && RL.gunAt) { RL.gunAt(u, 2 * s, Math.atan2(wy - cy, wx - cx), out); out.x += cx; out.y += cy; out.a = Math.atan2(wy - out.y, wx - out.x); return out; }
    out.x = cx + Math.cos(a) * GUN_FORE * 2 * s; out.y = cy + Math.sin(a) * GUN_FORE * 2 * s;
    out.a = Math.atan2(wy - out.y, wx - out.x);
    return out;
  }
  const TIP = { x: 0, y: 0, a: 0 };

  // How high a bomb's arc rises at its top, in tiles, and how high it is at a point of its flight.
  // Only the picture flies in an arc; the simulation moves the bomb along the ground line.
  function liftTop(n) { return Math.min(n.dist * 0.28, 70) * (G.lowFly(n.type) ? 0.12 : 1); }
  // The shape of the arc, 0 at the start and the end. «Langes Spiel» without pixel style (29.11.2026):
  // sin(pi p^0.7), so a rocket goes up almost straight from the silo first and then over, as at a
  // real launch, and comes down over a longer way; else the plain half sine.
  const ARC_A = 0.7;
  // `low`: a weapon that flies low (cruise missile): it climbs in the first 15 % of the way to its
  // height, flies flat and dives in the last 15 %, as a real cruise missile does.
  function arcShape(p, low) {
    p = within(p, 0, 1);
    if (ARC && low) return p < 0.15 ? Math.sin(1.5708 * p / 0.15) : p > 0.85 ? (1 - p) / 0.15 : 1;
    return Math.sin(Math.PI * (ARC ? Math.pow(p, ARC_A) : p));
  }
  // its slope (d arcShape / d p), for the way the nose points
  function arcSlope(p, low) {
    p = within(p, 0.015, 1);
    if (ARC && low) return p < 0.15 ? Math.cos(1.5708 * p / 0.15) * 1.5708 / 0.15 : p > 0.85 ? -1 / 0.15 : 0;
    return ARC ? Math.cos(Math.PI * Math.pow(p, ARC_A)) * Math.PI * ARC_A * Math.pow(p, ARC_A - 1) : Math.cos(Math.PI * p) * Math.PI;
  }
  // where a weapon in flight is shown, in fields (for the fighter behind it, src/06q_flug.js)
  const SEENAT = new Map();   // a bomber: where it was shown last, for when it is shot down
  const SHOT = {}, SHOT2 = {};
  function aimAt(n, alpha, g) { if (G.isPlane(n.type)) return G.Flug.plane(g, n, alpha, NOW); if (n.w && RL) { const o = G.Flug.shot(g, n, alpha, SHOT2); return { x: o.x, y: o.y - o.h }; } const q = Math.min(1, n.prog + (n.delay > 0 ? 0 : alpha * n.speed / n.dist)); return { x: n.sx + (n.dx - n.sx) * q, y: n.sy + (n.dy - n.sy) * q - liftAt(n, q) }; }
  function liftAt(n, prog) { return liftTop(n) * arcShape(prog, G.lowFly(n.type)); }
  View.liftAt = liftAt; if (G.Flug) G.Flug.lift = liftAt;

  // A rocket or bomb in flight, nose along `ang`. `kind`: 0 cruise missile (slim, swept wings),
  // 1 atom bomb, 2 hydrogen bomb (stubby, tail fins).
  // A missile seen from above. No outline and no toy colours: a slim body of dull metal that catches
  // the light along its back, small fins, a narrow band in the colour of the weapon, a glowing
  // exhaust and a position light that blinks. kind 0: cruise missile with wings, 1/2: ballistic.
  // ?grafik=neu: each conventional weapon of «Langes Spiel» has a picture of its own (the cruise
  // missile keeps its winged rocket): the short-range missile a slim rocket with a red nose and four
  // fins; the cluster bomb a fat canister with a ring of bomblets; the bunker buster a long dark
  // dart; the thermobaric bomb a round orange body that glows.
  function weaponHead(ctx, x, y, ang, len, ty, flame, now) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const rim = 'rgba(10,14,18,.85)';
    if (ty === UT.SRBM) {
      rocket(ctx, 0, 0, 0, len, '255,80,60', 1, flame, false);
      ctx.beginPath(); ctx.moveTo(len * 0.5, 0); ctx.lineTo(len * 0.3, -len * 0.09); ctx.lineTo(len * 0.3, len * 0.09); ctx.closePath(); ctx.fillStyle = '#e8453a'; ctx.fill();
    } else if (ty === UT.CLUSTER) {
      const w = len * 0.32;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-len * 0.4, -w / 2, len * 0.8, w, w / 2) : ctx.rect(-len * 0.4, -w / 2, len * 0.8, w);
      ctx.fillStyle = '#6f7a63'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = rim; ctx.stroke();
      ctx.fillStyle = '#f4d25a';
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + now / 400; ctx.beginPath(); ctx.arc(Math.cos(a) * len * 0.55, Math.sin(a) * len * 0.42, Math.max(1.2, len * 0.06), 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = '#20262d'; ctx.fillRect(-len * 0.5, -w * 0.7, len * 0.1, w * 1.4);
    } else if (ty === UT.BUNKER) {
      ctx.beginPath(); ctx.moveTo(len * 0.6, 0); ctx.lineTo(len * 0.2, -len * 0.07); ctx.lineTo(-len * 0.45, -len * 0.07); ctx.lineTo(-len * 0.55, -len * 0.2); ctx.lineTo(-len * 0.55, len * 0.2); ctx.lineTo(-len * 0.45, len * 0.07); ctx.lineTo(len * 0.2, len * 0.07); ctx.closePath();
      ctx.fillStyle = '#3a4048'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#c9d0d8'; ctx.stroke();
      ctx.fillStyle = '#ffb04a'; ctx.fillRect(len * 0.05, -len * 0.07, len * 0.06, len * 0.14);
    } else {
      // thermobaric
      const r = len * 0.3, gl = 0.6 + 0.4 * flame;
      const gr = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
      gr.addColorStop(0, 'rgba(255,170,60,' + (0.55 * gl).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r, 0, 0, 6.2832); ctx.fillStyle = '#e8792e'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = rim; ctx.stroke();
      ctx.fillStyle = '#20262d'; ctx.fillRect(-r * 1.9, -r * 0.8, r * 0.5, r * 1.6);
    }
    ctx.restore();
  }
  function rocket(ctx, x, y, ang, len, col, kind, flame, blink) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    const w = kind ? len * 0.2 : len * 0.12, tail = -len * 0.5;
    if (flame > 0) {
      // exhaust: a soft glow with a white-hot core, flickering in length
      const fl = len * (kind ? 0.9 : 0.6) * (0.7 + 0.3 * flame);
      const gr = ctx.createRadialGradient(tail, 0, 0, tail - fl * 0.35, 0, fl);
      gr.addColorStop(0, 'rgba(255,250,230,.95)'); gr.addColorStop(0.25, 'rgba(255,196,96,.7)'); gr.addColorStop(0.6, 'rgba(' + col + ',.28)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(tail - fl * 0.4, 0, fl, w * 1.5 + fl * 0.16, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tail, -w * 0.3); ctx.lineTo(tail - fl * 0.55, 0); ctx.lineTo(tail, w * 0.3); ctx.closePath();
      ctx.fillStyle = 'rgba(255,252,240,.95)'; ctx.fill();
    }
    // fins or wings, dark, under the body
    ctx.beginPath();
    if (kind === 0) {
      ctx.moveTo(len * 0.06, 0); ctx.lineTo(-len * 0.14, -len * 0.3); ctx.lineTo(-len * 0.22, -len * 0.3); ctx.lineTo(-len * 0.1, 0);
      ctx.lineTo(-len * 0.22, len * 0.3); ctx.lineTo(-len * 0.14, len * 0.3); ctx.closePath();
      ctx.moveTo(-len * 0.38, 0); ctx.lineTo(tail, -len * 0.13); ctx.lineTo(tail, len * 0.13); ctx.closePath();
    } else {
      ctx.moveTo(-len * 0.26, 0); ctx.lineTo(tail, -w * 1.25); ctx.lineTo(tail + len * 0.05, 0); ctx.lineTo(tail, w * 1.25); ctx.closePath();
    }
    ctx.fillStyle = '#20262d'; ctx.fill();
    // the body: a long ogive
    ctx.beginPath();
    ctx.moveTo(tail, -w * 0.5); ctx.lineTo(len * 0.12, -w * 0.5);
    ctx.quadraticCurveTo(len * 0.4, -w * 0.4, len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.4, w * 0.4, len * 0.12, w * 0.5);
    ctx.lineTo(tail, w * 0.5); ctx.closePath();
    const bg = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.5);
    bg.addColorStop(0, '#59626c'); bg.addColorStop(0.35, '#c9d0d8'); bg.addColorStop(0.55, '#8d96a0'); bg.addColorStop(1, '#2c333b');
    ctx.fillStyle = bg; ctx.fill();
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(10,14,18,.75)'; ctx.stroke();
    // a narrow band says which weapon it is
    ctx.fillStyle = 'rgba(' + col + ',.95)';
    ctx.fillRect(-len * 0.05, -w * 0.5, len * 0.06, w);
    if (kind === 2) ctx.fillRect(-len * 0.2, -w * 0.5, len * 0.035, w);
    // position light
    if (blink) {
      const lr = Math.max(1.4, len * 0.07);
      const lg = ctx.createRadialGradient(len * 0.3, 0, 0, len * 0.3, 0, lr * 4);
      lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(0.25, 'rgba(255,90,70,.85)'); lg.addColorStop(1, 'rgba(255,60,40,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(len * 0.3, 0, lr * 4, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  View.prototype.drawUnits = function (ctx, g, z, ox, oy, alpha, now) {
    SHIP_BOOST = g.lv && g.lv.def && g.lv.def.n <= 10 ? 1.6 : 1;
    const cw = this.cw, ch = this.ch, us = movers(g);
    const zz = z * (g.S || 1), ws = warSize(zz), bs = boatSize(zz);
    this.frame = (this.frame || 0) + 1;
    // Only ships on the screen (or near it) get their smooth pose worked out (24.11.2026: with
    // thousands of ships at sea that was a few ms a frame for ships nobody saw). The others sit on
    // their tile; when they come into sight they take their heading at once, without easing in.
    // Troop boats that concern you always get it, their whole course is drawn.
    const h = g.human, m = 30 + 12 * shipPx(zz) + 4 * z;
    if (RL && G.Fahrt) G.Fahrt.frame(g);
    for (let i = 0; i < us.length; i++) {
      const u = us[i], ty = u.type;
      if (!u.active || (ty !== UT.WARSHIP && ty !== UT.TRANSPORT && ty !== UT.TRADE)) continue;
      const sx = (u.x + 0.5) * z + ox, sy = (u.y + 0.5) * z + oy;
      if ((sx < -m || sy < -m || sx > cw + m || sy > ch + m) && !(ty === UT.TRANSPORT && h && (u.owner === h || u.tid === h.id))) {
        u.vx = u.x; u.vy = u.y;
        continue;
      }
      this.pose(g, u, alpha); if (RL && !(ty === UT.WARSHIP && u.cls === 2 && !subShown(g, u))) SPREAD.push(u);
    }
    if (RL && G.Fahrt && SPREAD.length > 1) G.Fahrt.spread(g, SPREAD, function (u) { return RL.len(RL.kind(u), zz); }, z, now);   // no hull in another (src/06r_fahrt.js)
    SPREAD.length = 0;
    this.drawWakes(ctx, g, z, ox, oy, alpha);
    ctx.lineJoin = 'round';
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false; SHIP_DPR = this.dpr;
    SHIP_GL = !PIXEL && !!this.glm && !this.sglOff && this.hullsGL(ctx, g, z, ox, oy, zz);   // not with the pixel style
    try {
      this.drawUnitList(ctx, g, z, ox, oy, alpha, now, zz);
      if (PIXEL && PW_U) this.parkedTrains(ctx, g, z, ox, oy, now);   // round 14: trains standing at the platform
      if (RL && PIXEL && PW_U && !G.PixWorld.artStage(G.PixWorld.K(g), z, this.dpr)) {   // roofs and cranes over the trains
        const K = G.PixWorld.K(g), k0 = z * this.dpr / K; ctx.save(); ctx.setTransform(k0, 0, 0, k0, ox * this.dpr, oy * this.dpr);
        for (const e of g.rails) { if (hid(g, e.a) || hid(g, e.b)) continue; const geo = pixRailGeo(e, g); if (geo && geo.simple) eachEnd(geo, e, K, z, ox, oy, function (E, u, kd) { G.Schiene.stationTop(ctx, E, kd, u.owner); }); }
        ctx.restore();
      }
    } finally { SHIP_DPR = 0; SHIP_GL = false; ctx.imageSmoothingEnabled = smooth; }
  };
  // Round 6 (only the picture): a train that reached the end of its route (the game takes it off
  // there) stands on at the platform of the station for a few seconds before it goes. The page
  // remembers the trains it drew (tSeen); one gone at the end of its route is parked (tPark) and
  // drawn at the stop of the station's track (endFix) for PARK_MS of page time. The game never knows.
  // Round 14: 4 s at every end.
  const PARK_MS = 4000;
  View.prototype.parkedTrains = function (ctx, g, z, ox, oy, now) {
    const seen = this.tSeen, park = this.tPark || (this.tPark = []);
    if (seen) for (const [id, t] of seen) {
      if (t.f === this.frame) continue;
      seen.delete(id);   // (at the end of its route the game no longer draws it, and soon takes it off)
      if (!(t.dir > 0 ? t.head >= t.n - 3.5 : t.head <= 2.5)) continue;
      const p = { u: { id: id, owner: t.u.owner, edge: t.e }, head: t.dir > 0 ? t.n - 1 : 0, dir: t.dir, n: t.n, t1: now, until: now + PARK_MS, fs: t.fE === t.e ? t.fs : null, v: t.v || TS_V };
      park.push(p);
    }
    for (let i = park.length - 1; i >= 0; i--) {
      const p = park[i];
      if (now > p.until || g.rails.indexOf(p.u.edge) < 0 || (seen && seen.has(p.u.id))) { park.splice(i, 1); continue; }   // (drawn again: it runs on)
      if (hid(g, p.u.edge.a) || hid(g, p.u.edge.b)) continue;
      const geo = pixRailGeo(p.u.edge, g);
      // (Zug-Zoom: further out there is no station; the train ran on into the town, trainFar)
      if (geo && geo.simple && (RL || G.PixWorld.artStage(G.PixWorld.K(g), z, this.dpr))) {
        const K = G.PixWorld.K(g);
        if (p.fs === null || !farCars(ctx, geo, p.n, p.dir, p.fs + p.v * (now - p.t1), K, p.u.owner, 3, z / K, this.dpr, ox, oy)) p.fs = null;
        continue;
      }
      // (round 14: unloading: the containers go off one by one in the first three quarters of its stop)
      const left = Math.max(0, Math.ceil(3 * (1 - (now - p.t1) / (0.75 * (p.until - p.t1)))));
      this.drawTrainPix(ctx, g, p.u, z, ox, oy, geo, p.head, p.dir, p.n, true, left);
    }
  };
  // With the map on the graphics card, the hulls of all ships go there too, in one draw
  // (G.ShipGL, 27.11.2026), and land in the picture here as one image, where drawUnitList would
  // draw them: over the wakes, under everything drawUnitList draws (bars, rings, shells, bombs).
  // The ships are those drawUnitList would draw, placed as drawShip places them. False when the
  // graphics card cannot: then drawUnitList draws them as before. Off unless ?schiffe=gl (`sglOff`).
  View.prototype.hullsGL = function (ctx, g, z, ox, oy, zz) {
    let sg = this.sgl;
    if (sg && sg.lost) { this.sgl = sg = null; this.sglOff = true; return false; }
    if (!sg) {
      try { sg = this.sgl = new G.ShipGL(ART, { w: '#f2f4f6', g: '#a7afb6', G: '#4b545c', F: '#ffb04a', r: '#e04a3a' }, BOXCOL); }
      catch (e) { this.sglOff = true; return false; }
    }
    const cw = this.cw, ch = this.ch, us = movers(g), px = shipPx(zz);
    sg.begin();
    for (let i = 0; i < us.length; i++) {
      const u = us[i], ty = u.type;
      if (!u.active || (ty !== UT.WARSHIP && ty !== UT.TRANSPORT && ty !== UT.TRADE)) continue;
      if (FOG && fogHides(g, u)) continue;
      if (ty === UT.WARSHIP && u.cls === 2 && !subShown(g, u)) continue;
      const x = (u.vx + 0.5) * z + ox, y = (u.vy + 0.5) * z + oy;
      if (x < -30 || y < -30 || x > cw + 30 || y > ch + 30) continue;
      const k = ty === UT.WARSHIP ? 'war' + (u.cls || 0) : ty === UT.TRADE ? 'trade' + (u.kind || 0) : 'boat', sc = SCALE[k] * px;
      sg.add(k, x, y, u.va, ART[k][0].length * sc, ART[k].length * sc, u.owner);
    }
    if (sg.end(this.cv.width, this.cv.height, this.dpr)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(sg.cv, 0, 0);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    return true;
  };
  View.prototype.drawUnitList = function (ctx, g, z, ox, oy, alpha, now, zz) {
    const cw = this.cw, ch = this.ch, us = movers(g);
    if (RL) this.drawHullsReal(ctx, g, z, ox, oy, zz, now);
    else if (PIXEL) { ctx.globalAlpha = MODA; this.drawHullsPix(ctx, g, z, ox, oy, zz); ctx.globalAlpha = 1; }
    const SYM = !RL && !SHIP_GL && (!PIXEL || MODEL < 1), sa = PIXEL ? SIGNA : 1;   // the plain ships, fading out in a crossfade
    for (let i = 0; i < us.length; i++) {
      const u = us[i], ty = u.type;
      if (!u.active || ty <= UT.CLOAK) continue;
      if (ty === UT.CARGO) { if (!(FOG && fogHides(g, u))) drawCargo(ctx, u, z, ox, oy, alpha, now, cw, ch, g, this.dpr); continue; }   // seen in the fog too: trade, not war (the pixel version: not, fogHides)
      if (ty === UT.MINE) { if (subShown(g, u)) { if (PIXEL) PD.blit(ctx, PD.mine(), u.owner, (u.x + 0.5) * z + ox, (u.y + 0.5) * z + oy, pixU(zz), this.dpr, false, zz <= 1.2); else drawMine(ctx, (u.x + 0.5) * z + ox, (u.y + 0.5) * z + oy, z, u.owner); } continue; }
      if (ty >= UT.ATOM) { if (!fogBomb(g, u)) this.drawMissile(ctx, g, u, z, ox, oy, alpha, now); continue; }
      const sea = ty === UT.WARSHIP || ty === UT.TRANSPORT || ty === UT.TRADE;
      let x = ((sea ? u.vx : u.px + (u.x - u.px) * alpha) + 0.5) * z + ox, y = ((sea ? u.vy : u.py + (u.y - u.py) * alpha) + 0.5) * z + oy;
      // (2.1.2027, Lenno: «the missile defence does not hit exactly»: an interceptor is shown up in the height of its target, up to 20
      // fields and more off where it is reckoned. Zoomed in, that place left the picture, it was not drawn any more and blew up alone)
      const far = RL && ty === UT.SAMM && g.eco && u.target ? 30 + (liftTop(u.target) + 4 * (g.S || 1)) * z : 30;
      if (x < -far || y < -far || x > cw + far || y > ch + far) continue;
      if (FOG && fogHides(g, u)) continue;   // «Langes Spiel»: ships and the like in the fog
      if (ty === UT.WARSHIP && u.cls === 2 && !subShown(g, u)) continue;   // a submarine nobody has found
      const p = u.owner;
      const ang = sea ? u.va : 0;
      if (ty === UT.SHELL) {
        // a shell: a short glowing streak along its flight, not a dot. The simulation fires it
        // from the middle of the ship's tile; the picture lets it leave the muzzle of the forward
        // gun and fold into the true flight over the first half of the way.
        let sx = x, sy = y;
        const sh = u.ship, tg = u.target;
        if (sh && sh.active && tg && u.sx !== undefined) {
          const all = Math.hypot(tg.x - u.sx, tg.y - u.sy), gone = Math.hypot(u.px + (u.x - u.px) * alpha - u.sx, u.py + (u.y - u.py) * alpha - u.sy);
          const w = all > 0 ? within(1 - 2 * gone / all, 0, 1) : 0;
          if (w > 0) {
            gunTip(g, sh, z, ox, oy, tg.x, tg.y, TIP);
            const ax = (u.sx + 0.5) * z + ox, ay = (u.sy + 0.5) * z + oy;
            sx = x + (TIP.x - ax) * w; sy = y + (TIP.y - ay) * w;
          } else if (RL && tg.vx !== undefined && all > 0) { const p1 = shellAt(all, gone, Math.hypot(u.x - u.px, u.y - u.py)), q = within(2 * p1 - 1, 0, 1), on = p1 * all - gone; const hu = hullAt(tg, u.id, zz, z); sx = x + ((hu.x - tg.x) * q + (tg.x - u.sx) / all * on) * z; sy = y + ((hu.y - tg.y) * q + (tg.y - u.sy) / all * on) * z; }   // («Rework»: to the hull as it is shown)
        }
        x = sx; y = sy; if (RL && G.Abschuss && !u.missile) G.Abschuss.show(u, (x - ox) / z - 0.5, (y - oy) / z - 0.5, 0, 0);
        const dx = u.x - u.px, dy = u.y - u.py, d = Math.hypot(dx, dy) || 1;
        const px = shipPx(zz);
        if (RL) {
          const c = dx / d, s = dy / d;
          if (u.missile) { this.drawShipMissile(ctx, g, u, z, ox, oy, alpha, now); ctx.imageSmoothingEnabled = false; }
          else if (sh && sh.cls === 2) {   // a torpedo: a pale track of bubbles under the water, a dark point at its head
            const l = Math.max(9, zz * 1.8); ctx.lineCap = 'round'; ctx.strokeStyle = '#e4f3f8'; ctx.lineWidth = within(zz * 0.1, 1, 3);
            for (let q = 0; q < 6; q++) { ctx.globalAlpha = 0.5 * (1 - q / 6); ctx.beginPath(); ctx.moveTo(x - c * l * (q + 0.15) / 6, y - s * l * (q + 0.15) / 6); ctx.lineTo(x - c * l * (q + 0.7) / 6, y - s * l * (q + 0.7) / 6); ctx.stroke(); }
            ctx.globalAlpha = 0.8; ctx.strokeStyle = '#26323e'; ctx.beginPath(); ctx.moveTo(x - c * l * 0.02, y - s * l * 0.02); ctx.lineTo(x + c * l * 0.14, y + s * l * 0.14); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
          }
          else { const l = within(zz * 0.7, 2.5, 12); ctx.lineCap = 'round'; ctx.lineWidth = within(zz * 0.09, 1, 2.2); ctx.strokeStyle = 'rgba(255,214,140,.45)'; ctx.beginPath(); ctx.moveTo(x - c * l, y - s * l); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = '#fff3d2'; ctx.beginPath(); ctx.moveTo(x - c * l * 0.35, y - s * l * 0.35); ctx.lineTo(x, y); ctx.stroke(); ctx.lineCap = 'butt'; }
          continue;
        }
        if (u.missile) {
          // a battleship's missile: the small pixel picture, a puff trail of grey squares behind
          for (let q = 3; q >= 1; q--) {
            const r = px * (0.6 + 0.25 * q);
            ctx.fillStyle = 'rgba(220,225,230,' + (0.5 - q * 0.13).toFixed(2) + ')';
            ctx.fillRect(x - dx / d * px * 2.2 * q - r / 2, y - dy / d * px * 2.2 * q - r / 2, r, r);
          }
          drawShip(ctx, 'rkt', x, y, Math.atan2(dy, dx), px, p);
        } else {
          // a destroyer's shell: one bright pixel, a tile of the map; in the pixel style the small
          // dark ball with its trail
          if (PIXEL) { PD.blit(ctx, PD.shell(), null, x, y, pixU(zz), this.dpr, dx < 0, zz <= 1.2); continue; }
          const r = Math.max(2, px);
          ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - r / 2, y - r / 2, r, r);
        }
        continue;
      }
      if (ty === UT.WARSHIP) {
        const s = warSize(zz, u.cls), tg = u.target && u.target.active && u.target.type !== UT.TRADE ? u.target : null, full = g.lang ? g.shipFull(u) : G.SHIP_CLASS[u.cls || 0].hp;
        if (SYM || (PIXEL && !RL && !HULL.has(u))) { ctx.globalAlpha = PIXEL && !HULL.has(u) ? 1 : sa; if (PIXV && G.UnitSign) G.UnitSign(ctx, 'war' + (u.cls || 0), p, x, y, ang, this.dpr); else warship(ctx, x, y, ang, s, p, tg ? Math.atan2(tg.y - u.y, tg.x - u.x) - ang : null, u.cls); ctx.globalAlpha = 1; }
        if (PIXEL && !RL && HULL.has(u)) {
          // the target mark on the deck: the ship you picked, or one under fire
          const hb = HB.get(u);
          if (u.id === this.shipSel || this.shipPick.has(u.id) || u.hp < full) PD.blit(ctx, PD.target(), null, hb.cx, hb.cy, pixU(zz), this.dpr, false, false);
        } else if ((u.id === this.shipSel || this.shipPick.has(u.id)) && EL()) G.Linien.box(ctx, x, y, s * 1.15, 'plain');
        else if (u.id === this.shipSel || this.shipPick.has(u.id)) {
          // the ship you picked: a white ring; where it goes, a dashed line
          ctx.beginPath(); ctx.arc(x, y, s * 1.25, 0, 6.2832);
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,14,22,.7)'; ctx.stroke();
          ctx.lineWidth = 1.8; ctx.strokeStyle = '#fff'; ctx.stroke();
        }
        if (u.storing && u.owner === g.human) {
          const sp = u.storing, px = (sp.x + 0.5) * z + ox, py = (sp.y + 0.5) * z + oy;
          if (EL()) G.Linien.way(ctx, [[x, y], [px, py]], 'plain', 0.7, { soft: true }); else { ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(px, py);
          ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); ctx.setLineDash([]); }
        }
        if (u.hp < full) {
          const k = u.hp / full;
          ctx.fillStyle = '#10161d'; ctx.fillRect(x - s / 2 - 1, y + s * 0.7 - 1, s + 2, 5);
          ctx.fillStyle = k < 0.4 ? '#ff6b5e' : k < 0.75 ? '#f4b740' : '#63d391'; ctx.fillRect(x - s / 2, y + s * 0.7, s * k, 3);
        }
        if (u.repair) {
          // heading for the quay or lying there: a small spanner-coloured ring
          ctx.beginPath(); ctx.arc(x, y, s * 1.25, 0, 6.2832);
          ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(244,183,64,.9)'; ctx.stroke(); ctx.setLineDash([]);
        }
      } else if (ty === UT.TRANSPORT) {
        // a troop boat: the landing craft picture (white wheelhouse aft, the well, the ramp)
        // (round 10, block 4: in the pixel version the sign of fixed size, boatBadge)
        if (SYM || (PIXEL && !RL && !HULL.has(u))) { ctx.globalAlpha = PIXEL && !HULL.has(u) ? 1 : sa; if (PIXV) G.UnitSign(ctx, 'boat', p, x, y, ang, this.dpr); else drawShip(ctx, 'boat', x, y, ang, shipPx(zz), p); ctx.globalAlpha = 1; }
      } else if (ty === UT.TRAIN) {
        if (u.edge && (hid(g, u.edge.a) || hid(g, u.edge.b))) continue;
        const zz = z * (g.S || 1);
        if (zz >= RAIL_FULL || (zz >= RAIL_MIN && p === g.human)) this.drawTrain(ctx, g, u, z, ox, oy, alpha);
      } else if (ty === UT.TRADE) {
        // Hull in the owner's colour, cargo in a deep shade of it, dark edge: readable on any water.
        const s = tradeSize(zz);
        if (SYM || (PIXEL && !RL && !HULL.has(u))) { ctx.globalAlpha = PIXEL && !HULL.has(u) ? 1 : sa; if (PIXV && G.UnitSign) { G.UnitSign(ctx, 'trade' + (u.kind || 0), p, x, y, ang, this.dpr); if (u.captured) { ctx.fillStyle = '#f4b740'; ctx.fillRect(x - 2, y - 2, 4, 4); } } else merchant(ctx, x, y, ang, s, p, u.captured, u.kind); ctx.globalAlpha = 1; }
        else if (u.captured) { ctx.fillStyle = '#f4b740'; ctx.fillRect(x - 2, y - 2, 4, 4); }
        // a large ship under fire: what is left of it before it can be taken
        if (u.kind && !u.captured && u.hits < G.HAFEN.ships[u.kind].hits) {
          const full = G.HAFEN.ships[u.kind].hits, bw = s * 2.2;
          ctx.fillStyle = '#10161d'; ctx.fillRect(x - bw / 2 - 1, y + s * 1.4 - 1, bw + 2, 5);
          ctx.fillStyle = '#f4b740'; ctx.fillRect(x - bw / 2, y + s * 1.4, bw * u.hits / full, 3);
        }
        if (z >= 4.5 && p === g.human) {
          ctx.font = '700 ' + within(z * 1.6, 9, 13).toFixed(0) + 'px ' + FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(13,20,27,.8)'; ctx.strokeText(G.fmt(u.gold), x, y - s * 0.8);
          ctx.fillStyle = '#fff'; ctx.fillText(G.fmt(u.gold), x, y - s * 0.8);
        }
      } else if (ty === UT.SAMM) {
        this.drawInterceptor(ctx, g, u, x, y, z, ox, oy, alpha);
      } else {
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.2832);
        ctx.fillStyle = '#fff'; ctx.fill();
      }
    }
  };

  // Pixel style: the hulls of all ships on the screen, from the top down (lower ones in front),
  // the middle of the picture on their position, at most as long as the plain style's hull. A ship is never turned: going left it is drawn mirrored
  // when its bow would point the wrong way (between -0.2 and 0.2 it keeps the last side, no
  // flicker). It rocks a pixel up and down every 0.8 s. Far out (zoom 1.2 and less) the quarter
  // size; shorter than 8 pixels there: a 3 × 2 dot in the owner's colour.
  // HULL: the ships drawn this frame; HB: where each hull ended up (for the target mark, kept per
  // ship so no object is made per frame).
  const SPREAD = [];   // the ships in sight, for G.Fahrt.spread
  const HULL = new Set(), HB = new WeakMap(), SHIPS_ON = [], LOST = [];   // LOST: the ships that just went down, as they were shown (RL.shipBoom)
  // 25.12.2026: the ships of src/06m_real.js, each turned to its course; the southern ones on top
  View.prototype.drawHullsReal = function (ctx, g, z, ox, oy, zz, now) {
    const cw = this.cw, ch = this.ch, us = movers(g), dpr = this.dpr, m = RL.len('war3', zz), L = SHIPS_ON;
    for (let i = 0; i < L.length; i++) if (!L[i].active) { if (LOST.length > 40) LOST.shift(); LOST.push(L[i]); }
    HULL.clear(); L.length = 0;
    for (let i = 0; i < us.length; i++) {
      const u = us[i], ty = u.type;
      if (!u.active || (ty !== UT.WARSHIP && ty !== UT.TRANSPORT && ty !== UT.TRADE)) continue;
      const x = (u.vx + 0.5) * z + ox, y = (u.vy + 0.5) * z + oy;
      if (x < -m || y < -m || x > cw + m || y > ch + m) continue;
      if (FOG && fogHides(g, u)) continue;
      if (ty === UT.WARSHIP && u.cls === 2 && !subShown(g, u)) continue;
      L.push(u);
    }
    L.sort(byVy);
    for (let i = 0; i < L.length; i++) {
      const u = L[i];
      if (G.Fahrt) G.Real.dim = G.Fahrt.fade(u, now);
      RL.ship(ctx, g, u, (u.vx + 0.5) * z + ox, (u.vy + 0.5) * z + oy, u.va || 0, zz, dpr, now);
      G.Real.dim = 1;
      HULL.add(u);
    }
    ctx.imageSmoothingEnabled = false;
  };
  View.prototype.drawHullsPix = function (ctx, g, z, ox, oy, zz) {
    const cw = this.cw, ch = this.ch, us = movers(g), u0 = pixU(zz), far = zz <= 1.2, dpr = this.dpr, m = 120 * u0;
    HULL.clear();
    const L = SHIPS_ON; L.length = 0;
    for (let i = 0; i < us.length; i++) {
      const u = us[i], ty = u.type;
      if (!u.active || (ty !== UT.WARSHIP && ty !== UT.TRANSPORT && ty !== UT.TRADE)) continue;
      if (FOG && fogHides(g, u)) continue;
      if (ty === UT.WARSHIP && u.cls === 2 && !subShown(g, u)) continue;
      const x = (u.vx + 0.5) * z + ox, y = (u.vy + 0.5) * z + oy;
      if (x < -m || y < -30 || x > cw + m || y > ch + m) continue;
      L.push(u);
    }
    L.sort(byVy);
    const bob = Math.floor(NOW / 800);
    for (let i = 0; i < L.length; i++) {
      const u = L[i], ty = u.type, cls = ty === UT.TRADE ? u.kind : u.cls;
      // seen from above, a ship points where it sails: one of 8 drawn directions (src/06i_pixships.js)
      const pic = PD.ship(ty, cls, PD.dir8(u.va || 0), true), mirror = false;
      const x = (u.vx + 0.5) * z + ox, y = (u.vy + 0.5) * z + oy;
      // as long as the ship of the plain style (its hull on the map), the middle on its position:
      // so it covers no land and no other ship more than before (28.11.2026)
      const key = ty === UT.WARSHIP ? 'war' + (cls || 0) : ty === UT.TRADE ? 'trade' + (cls || 0) : 'boat';
      const wMax = (HULLS[key] || HULLS.war0)[0] * shipPx(zz);
      // round 10, block 4 (point 17): a troop boat too small for its model is drawn as its sign
      // (17.12.2026: between 0.8 and 1.25 times that the sign and the model fade into each other by the size)
      const bu = ty === UT.TRANSPORT ? (wMax / BADGE_MIN - 0.8) / 0.45 : 1;
      if (bu <= 0) { boatBadge(ctx, u, x, y, dpr); HULL.add(u); continue; }
      const a0b = ctx.globalAlpha;
      if (bu < 1) { ctx.globalAlpha = a0b * (1 - bu); boatBadge(ctx, u, x, y, dpr); ctx.globalAlpha = a0b * bu; }
      const yy = y + (((bob + u.id) & 1) && wMax > 40 ? 1 : 0);
      const w = PD.blitFit(ctx, pic, u.owner, x, yy, wMax, u0, dpr, mirror, 'mid');
      ctx.globalAlpha = a0b;
      if (!w && bu < 1) { HULL.add(u); continue; }
      if (!w) continue;   // not built yet: drawUnitList draws its sign (16.12.2026, before a dot of 3 × 2 pixels)
      let hb = HB.get(u);
      if (!hb) { hb = { cx: 0, cy: 0, w: 0 }; HB.set(u, hb); }
      hb.cx = PD.lastX + w / 2; hb.cy = PD.lastTop + PD.lastH * 0.55; hb.w = w;
      HULL.add(u);
    }
  };
  function byVy(a, b) { return a.vy - b.vy; }
  // Round 10, block 4 (point 17, doku/recherche-runde10.md): a troop boat far out is a sign of fixed
  // size, 15 × 9 screen pixels at every zoom: a hull with a pointed bow in the owner's colour (lit
  // top row, shaded bottom row), a white wheelhouse aft, a dark outline and a light rim round it, so
  // it stands out on dark and on light water. It shows the side it sails to (mirrored going left,
  // between -0.2 and 0.2 it keeps the last side). Below BADGE_MIN screen pixels for the model's
  // hull (OpenFront zoom under about 5) the sign, above it the model. Only drawing.
  // (16.12.2026: «zoomed out the boats sail at a slant»: the sign showed only left or right, so a boat
  // going north east slid sideways. Now in 8 directions, as the model: the hull turned in steps of
  // 45° (nearest pixel), the lit row on its upper edge and the dark one on its lower edge worked out
  // after the turn, outline and rim round it; the direction kept until the course is 30° off it.)
  const BADGE_MIN = 24, BADGE_S = 17, BADGE = (function () {
    const rows = [8, 10, 11, 10, 8], out = [];
    // the hull along x, its bow to the right, the wheelhouse aft: 'o' hull, 'w' wheelhouse
    const src = [];
    for (let r = 0; r < 5; r++) for (let x = 0; x < rows[r]; x++) src.push([x - 5, r - 2, r >= 1 && r <= 3 && (x === 1 || x === 2) ? 'w' : 'o']);
    const at = new Map();
    for (const q of src) at.set(q[0] + ',' + q[1], q[2]);
    const S = BADGE_S, c = (S - 1) / 2;
    for (let d = 0; d < 8; d++) {
      const a = d * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a), g = [];
      for (let y = 0; y < S; y++) g.push(new Array(S).fill('.'));
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = (x - c) * cs + (y - c) * sn, v = -(x - c) * sn + (y - c) * cs;   // back into the hull's frame
        const k = at.get(Math.round(u) + ',' + Math.round(v));
        if (k) g[y][x] = k;
      }
      // the light from above: a hull pixel with nothing above it lit, with nothing below it shaded
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g[y][x] === 'o') {
        if (y === 0 || g[y - 1][x] === '.') g[y][x] = 'l'; else if (y === S - 1 || g[y + 1][x] === '.') g[y][x] = 'd';
      }
      const near = (y, x, chs, d8) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!d8 && dx && dy) continue; const w = g[y + dy] && g[y + dy][x + dx]; if (w && chs.indexOf(w) >= 0) return true; } return false; };
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g[y][x] === '.' && near(y, x, 'ldow', true)) g[y][x] = 'k';
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g[y][x] === '.' && near(y, x, 'k', false)) g[y][x] = 'h';
      out.push(g.map((r) => r.join('')));
    }
    return out;
  })();
  const BADGES = new Map(), SIDE = new WeakMap();
  function badgeSprite(p, d) {
    const key = p.id * 8 + d + ':' + p.r + ',' + p.g + ',' + p.b;
    let cv = BADGES.get(key);
    if (cv) return cv;
    const B = BADGE[d], S = BADGE_S, sh = (k) => 'rgb(' + Math.round(p.r * k) + ',' + Math.round(p.g * k) + ',' + Math.round(p.b * k) + ')';
    const col = { o: sh(1), l: 'rgb(' + Math.round(p.r + (255 - p.r) * 0.3) + ',' + Math.round(p.g + (255 - p.g) * 0.3) + ',' + Math.round(p.b + (255 - p.b) * 0.3) + ')', d: sh(0.7), w: '#f2f4fe', k: '#16273b', h: '#edeef4' };
    cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    const c = cv.getContext('2d');
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const ch = B[y][x];
      if (ch === '.') continue;
      c.fillStyle = col[ch]; c.fillRect(x, y, 1, 1);
    }
    BADGES.set(key, cv);
    if (BADGES.size > 800) BADGES.clear();
    return cv;
  }
  function boatBadge(ctx, u, x, y, dpr) {
    const a = u.va || 0;
    let d = SIDE.get(u);
    const want = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
    if (d === undefined) d = want;
    else {
      let off = a - d * Math.PI / 4;
      while (off > Math.PI) off -= 2 * Math.PI;
      while (off < -Math.PI) off += 2 * Math.PI;
      if (Math.abs(off) > Math.PI / 6) d = want;   // (30° off: 7.5° past the middle between two steps)
    }
    SIDE.set(u, d);
    const cv = badgeSprite(u.owner, d), n = Math.max(1, Math.round(dpr)), dd = dpr || 1;
    const X0 = Math.round(x * dd - cv.width * n / 2), Y0 = Math.round(y * dd - cv.height * n / 2);
    const sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, X0 / dd, Y0 / dd, cv.width * n / dd, cv.height * n / dd);
    ctx.imageSmoothingEnabled = sm;
  }

  // An interceptor. The simulation flies it along the ground to the point under the bomb; the
  // picture lifts it as it goes, so that it climbs from the launcher to the bomb up in its arc and
  // meets it there instead of chasing its shadow.
  // «Rework»: a battleship's missile (27.12.2026, Lenno: «they come out somewhere, they fire far too many»): one at a
  // time out of the launcher that turns to it, up slowly in its own smoke, over in one calm bend and down on the hull
  // as it is shown. The simulation knows it flying straight.
  // How much of its way of `all` fields a shell or missile has gone, `gone` fields so far, a tick v fields: the simulation
  // takes it away as soon as it is within a tick of its target, so it is there at the end of the tick before (else it
  // vanishes in mid air and the hit comes out of nowhere)
  function shellAt(all, gone, v) { return within(gone / (v > 0 ? Math.max(v, v * (Math.ceil(all / v - 1e-6) - 1)) : all || 1), 0, 1); }
  const PAIR = new WeakMap(), PAIRT = { type: UT.CRUISE, mk: UT.CRUISE };
  View.prototype.drawShipMissile = function (ctx, g, u, z, ox, oy, alpha, now) {
    const sh = u.ship, tg = u.target; if (!tg) return;
    let m = PAIR.get(u);
    if (!m) {
      m = { x: u.sx, y: u.sy, t: now, s: u.id & 1 ? 1 : -1 }; PAIR.set(u, m);
      if (sh && sh.active) { gunTip(g, sh, z, ox, oy, tg.x, tg.y, TIP); m.x = (TIP.x - ox) / z - 0.5; m.y = (TIP.y - oy) / z - 0.5; RL.fired(sh, now); }
    }
    const all = Math.hypot(tg.x - u.sx, tg.y - u.sy) || 1, pr = shellAt(all, Math.hypot(u.px + (u.x - u.px) * alpha - u.sx, u.py + (u.y - u.py) * alpha - u.sy), Math.hypot(u.x - u.px, u.y - u.py)), S = g.S || 1;
    const hu = hullAt(tg, u.id, z * S, z), tx = hu.x, ty = hu.y, dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy) || 1, bow = Math.min(d * 0.05, 3 * S) * m.s, up = Math.min(d * 0.14, 7 * S);
    const e = pr * pr * (1.7 - 0.7 * pr), a = Math.sin(Math.PI * Math.pow(e, 0.7));
    samTrack(u, PAIRT, m, m.x + dx * e - dy / d * bow * a, m.y + dy * e + dx / d * bow * a - a * up);
    const k = (now - m.t) / 1000; if (k < 2.2 && z * S > 3) RL.plume(ctx, (m.x + 0.5) * z + ox, (m.y + 0.5) * z + oy, z * S * 0.3, k * 1.6, 1, false);
  };
  // 25.12.2026 (Lenno: «there where the impact is shown, not on the rocket»): a bomb that one of your own or an ally's
  // interceptors (or fighters) is after: the rings at the place it would have hit turn green, solid, with the sign
  // of the air defence instead of the seconds; shot down, the circle opens once and fades. Nobody else's is shown.
  const GREEN = new Map();
  let greenAt = -1, greenOf = null;
  function greenScan(g, now) {
    if (greenAt === now && greenOf === g) return; greenAt = now; greenOf = g;
    const h = g.human; let any = false; for (const n of g.nukes) if (n.active && n.sam) { any = true; break; }
    if (!any || !h) return;
    for (const u of movers(g)) {
      if (!u.active || !(u.type === UT.SAMM || (u.type === UT.FIGHTER && u.leg === 0 && !u.job)) || !u.target || !u.target.active || (u.owner !== h && !h.allies.has(u.owner.id))) continue;
      const n = u.target, b = G.isPlane(n.type) && n.leg === 1 ? null : blast(g.R, n.type); if (!b || n.owner === h) continue;
      let e = GREEN.get(n); if (!e) { if (GREEN.size > 80) return; e = { x: n.dx, y: n.dy, r: b[1], q: b[0], t: now, seen: now }; GREEN.set(n, e); }
      e.seen = now;
    }
  }
  View.prototype.drawGreen = function (ctx, g, z, ox, oy, now) {
    greenScan(g, now);
    const g0 = ctx.globalAlpha;
    for (const [n, e] of GREEN) {
      const past = (now - e.seen) / 1100; if (past >= 1) { GREEN.delete(n); continue; }
      const R = Math.max(8, e.r * z), x = (e.x + 0.5) * z + ox, y = (e.y + 0.5) * z + oy; if (x < -2 * R || y < -2 * R || x > this.cw + 2 * R || y > this.ch + 2 * R) continue;
      const live = now - e.seen < 60, i = Math.min(1, (now - e.t) / 350), al = live ? i : (1 - past) * (1 - past), k = live ? 0 : 1 - (1 - past) * (1 - past), r = R * (live ? 1.25 - 0.25 * i * (2 - i) : 1 + 0.18 * k);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = 'rgb(70,230,120)'; ctx.globalAlpha = g0 * al * (live ? 0.16 : 0.26); ctx.fill();
      ctx.lineWidth = 4.5; ctx.strokeStyle = '#08140d'; ctx.globalAlpha = g0 * al * 0.4; ctx.stroke();
      ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgb(94,244,140)'; ctx.globalAlpha = g0 * al; ctx.stroke();
      if (e.q * z > 6) { ctx.beginPath(); ctx.arc(x, y, e.q * z, 0, 6.2832); ctx.lineWidth = 1.2; ctx.globalAlpha = g0 * al * 0.55; ctx.stroke(); }
      const s = within(R * 0.8, 11, 22); ctx.globalAlpha = g0 * al; ctx.fillStyle = 'rgba(8,20,13,.75)'; ctx.beginPath(); ctx.arc(x, y, s * 0.78, 0, 6.2832); ctx.fill(); ctx.fillStyle = 'rgb(140,255,175)'; glyph(ctx, 'sam', x, y, s);
    }
    ctx.globalAlpha = g0;
  };
  View.prototype.drawInterceptor = function (ctx, g, u, x, y, z, ox, oy, alpha) {
    const n = u.target, src = u.src;
    if (!n || !src) return;
    const lx = (src.x + 0.5) * z + ox, ly = (src.y + 0.5) * z + oy;
    const gx = u.px + (u.x - u.px) * alpha, gy = u.py + (u.y - u.py) * alpha;
    const left = Math.hypot(n.x - gx, n.y - gy), done = Math.hypot(gx - src.x, gy - src.y);
    const f = done + left > 0 ? done / (done + left) : 1;
    const np = Math.min(1, n.prog + (n.delay > 0 ? 0 : alpha * n.speed / n.dist));
    const h = liftAt(n, np) * z;
    const my = y - h * f * (2 - f);                     // steep at first, then levelling off onto the bomb
    if (g.lang && (!PIXEL || RL)) {   // «Langes Spiel»: drawn in drawSamTrails
      const mo = RL ? RL.samMouth(g, src, u) : src, mx = mo.x - src.x, m2 = mo.y - src.y;   // the launcher of the battery it leaves
      if (u.ax === undefined) { samTrack(u, n, mo, gx + mx * (1 - f), gy + m2 * (1 - f) - h * f * (2 - f) / z); return; }
      // 29.11.2026: straight to where it meets the bomb. Up first, almost straight, then over onto
      // the bomb at the height it will have there (sin(pi/2 sqrt f)); a low target (cruise missile)
      // gets a small loft so the start still goes up
      if (RL && g.eco && G.Abschuss) {
        // up out of its tube, over, towards the point of meeting, and for the second half onto its target as that is SHOWN; one that
        // misses goes past beside it. It is there (K ticks from now) when the simulation has it there, and its target too
        const M = Math.max(1, Math.ceil(Math.hypot(u.ax - src.x, u.ay - src.y) / u.sp)), K = Math.max(1, Math.ceil(Math.hypot(u.ax - u.x, u.ay - u.y) / u.sp)) - alpha, q = within(1 - K / M, 0, 1), pk = within(np + K * n.speed / n.dist, 0, 1), s = G.Abschuss.at(n.id), lift = liftAt(n, u.ap), fl = G.isPlane(n.type) ? 0 : lift, k = s ? within((q - 0.35) / 0.55, 0, 1) : 0, w = k * k * (3 - 2 * k), by = u.hit === 0 ? 1.5 * (g.S || 1) * q * q * (u.id & 1 ? 1 : -1) : 0;
        // (what it is off its line in the picture now it will be off when they meet: so the rocket leads it, and never turns back)
        const X = n.sx + (n.dx - n.sx) * pk + (s ? (s.x - n.sx - (n.dx - n.sx) * np) * w : 0), Y = n.sy + (n.dy - n.sy) * pk - fl + (s ? (s.y - n.sy - (n.dy - n.sy) * np + fl) * w : 0), dx = X - mo.x, dy = Y - mo.y, d = Math.hypot(dx, dy) || 1, up = Math.min(0.16 * d, 9 * (g.S || 1)) * Math.sin(Math.PI * Math.pow(q, 0.62));
        samTrack(u, n, mo, mo.x + dx * q - dy / d * by, mo.y + dy * q + dx / d * by - up); G.Abschuss.lead(u.id, mo.x + dx - dy / d * by, mo.y + dy + dx / d * by); return;
      }
      const D = Math.hypot(u.ax - src.x, u.ay - src.y), ff = D > 0 ? within(done / D, 0, 1) : 1;
      const meet = liftAt(n, u.ap), loft = (G.lowFly(n.type) ? 0.22 : 0.06) * D;
      samTrack(u, n, mo, gx + mx * (1 - ff), gy + m2 * (1 - ff) - meet * Math.sin(1.5708 * Math.sqrt(ff)) - loft * Math.sin(Math.PI * Math.pow(ff, 0.6)));
      return;
    }
    // smoke from the launcher, bending up the same way
    ctx.lineCap = 'round';
    let px = lx, py = ly;
    for (let i = 1; i <= 10; i++) {
      const q = i / 10, ff = f * q;
      const qx = lx + (x - lx) * q, qy = ly + (y - ly) * q - h * ff * (2 - ff);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy);
      ctx.strokeStyle = 'rgba(225,232,240,' + (0.08 + 0.45 * q * q).toFixed(3) + ')';
      ctx.lineWidth = 0.8 + 1.8 * (1 - q); ctx.stroke();
      px = qx; py = qy;
    }
    ctx.lineCap = 'butt';
    if (PIXEL && G.PixArms) {   // pixel style: the interceptor's own picture, pointing along its path
      const zz = z * (g.S || 1);
      PD.blit(ctx, G.PixArms.arm(UT.SAMM, PD.dir8(Math.atan2(my - py, x - px))).pix, u.owner, x, my, pixU(zz), this.dpr, false, zz <= 1.2);
      return;
    }
    ctx.beginPath(); ctx.arc(x, my, 2.4, 0, 6.2832);
    ctx.fillStyle = 'rgba(160,240,255,.45)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, my, 1.4, 0, 6.2832);
    ctx.fillStyle = '#fff'; ctx.fill();
  };

  // «Langes Spiel» (not the pixel style, 29.11.2026): an interceptor is a real rocket start. A
  // flame behind it, and smoke that stays in the sky where it flew, widens, drifts off and fades,
  // also after the rocket is gone. Interceptors against ballistic bombs (atom, hydrogen, warhead)
  // leave more and longer smoke. View only: the trail lives here, keyed by the mirror's unit, and
  // never touches the game. Cost: one trail per interceptor in flight (at most one per bomb, so a
  // few dozen in a big fight), up to TRAIL_MAX points each, pooled; strings are made once.
  const SAM_TRAIL = new Map(), TRAIL_FREE = [], TRAIL_MAX = 40;
  const SMOKE = [], SMOKE_N = 24;
  for (let i = 0; i <= SMOKE_N; i++) SMOKE.push('rgba(214,219,226,' + (0.62 * i / SMOKE_N).toFixed(3) + ')');
  function ballistic(t) { return t === UT.ATOM || t === UT.HYDRO || t === UT.WARHEAD || t === UT.MIRV; }
  View.ballistic = ballistic;
  // a point: x, y, time, weight (thicker and longer-lived smoke near the start, 29.11.2026)
  function trailAdd(t, x, y, now, w) {
    if (t.n >= TRAIL_MAX) {
      // full: close the gap of the points already faded; if there is none, keep every other point
      // (the first, at the launcher, stays), so the whole trail stays and the cost stays bounded
      const p = t.p;
      if (t.s) { p.copyWithin(0, t.s * 4, t.n * 4); t.n -= t.s; t.s = 0; }
      else { let k = 1; for (let i = 2; i < t.n; i += 2) { p.copyWithin(k * 4, i * 4, i * 4 + 4); k++; } t.n = k; }
    }
    const i = t.n * 4;
    t.p[i] = x; t.p[i + 1] = y; t.p[i + 2] = now; t.p[i + 3] = w || (RL ? 1 + 0.9 * Math.max(0, 1 - (now - t.t0) / 900) : now - t.t0 < 350 ? 1.8 : 1); t.n++;   // (seen from above it thins evenly, no step)
  }
  // `wx`, `wy`: where the rocket is, in tiles, already lifted into its arc
  function samTrack(u, n, src, wx, wy) {
    const now = NOW;
    let t = SAM_TRAIL.get(u);
    if (!t) {
      t = TRAIL_FREE.pop() || { p: new Float64Array(TRAIL_MAX * 4), n: 0, s: 0, big: false, k: 0, seen: 0, hx: 0, hy: 0, ha: 0, o: null, ph: 0, t0: 0 };
      t.n = 0; t.s = 0; t.end = 0; t.vx = t.vy = 0; t.seen = 0; t.big = ballistic(n.type); t.k = n.mk || 0; t.o = u.owner; t.ph = (u.id || 0) * 1.7; t.t0 = now;
      t.ha = Math.atan2(wy - src.y, wx - src.x);
      SAM_TRAIL.set(u, t);
      trailAdd(t, src.x, src.y, now, RL ? 1.9 : 2.6);             // the smoke starts at the launcher, thick
    }
    const j = (t.n - 1) * 4;
    if (t.n > t.s) {
      const dx = wx - t.p[j], dy = wy - t.p[j + 1];
      if (dx * dx + dy * dy > 0.0025) t.ha = Math.atan2(dy, dx);
      if (dx * dx + dy * dy > 0.25 || now - t.p[j + 2] > 90) trailAdd(t, wx, wy, now);
    } else trailAdd(t, wx, wy, now);
    if (t.seen && now > t.seen) { const e = Math.min(1, 16 / (now - t.seen)); t.vx = (wx - t.hx) * e; t.vy = (wy - t.hy) * e; }
    t.hx = wx; t.hy = wy; t.seen = now; if (RL && G.Abschuss) G.Abschuss.show(u, wx, wy, t.ha, 0);
  }
  function lasts(w) { return RL ? 1 + 0.6 * Math.min(1, (w - 1) / 0.9) : w > 1 ? 1.6 : 1; }
  // thin (2.1.2027, Lenno: «too thick, they stay too long, they go too far»): with «Rework»
  View.prototype.drawSamTrails = function (ctx, z, ox, oy, now) {
    if (!SAM_TRAIL.size) return;
    ctx.lineCap = RL ? 'butt' : 'round';   // (round ends lay over each other as a row of dots)
    for (const [u, t] of SAM_TRAIL) {
      const life = RL && this.game.eco ? t.big ? 900 : 520 : t.big ? 2800 : 1700, thin = RL && this.game.eco, p = t.p; let alive = t.seen === now;
      if (!alive && RL && G.Abschuss && !t.end) {   // its target is gone before it came: it flies on a little and blows itself up, it does not vanish
        if (G.Abschuss.met(u.id) || now - t.seen > 1000) { t.end = 1; const q = G.Abschuss.metAt(u.id); if (q && t.n) trailAdd(t, q.x, q.y, now); }
        else if (G.Abschuss.g && G.Abschuss.g.fx.some((f) => f.by2 === u.id)) { const q = G.Abschuss.at(u.id); if (q && q.mx !== undefined && t.n) trailAdd(t, q.mx, q.my, now); alive = false; t.end = 1; }   // (it hits in this very picture: its blast is drawn below)
        else if (now - t.seen > 260) { t.end = 1; this.fxList.push({ k: 'pop', x: t.hx, y: t.hy, air: 0, miss: 1, t: 0, t0: now, fog: 0 }); }
        else { t.hx += t.vx || 0; t.hy += t.vy || 0; if (now - p[(t.n - 1) * 4 + 2] > 60) trailAdd(t, t.hx, t.hy, now); alive = true; }
      }
      while (t.s < t.n && now - p[t.s * 4 + 2] > life * lasts(p[t.s * 4 + 3])) t.s++;
      if (!alive && t.s >= t.n) { SAM_TRAIL.delete(u); t.o = null; TRAIL_FREE.push(t); continue; }
      const w0 = within(z * 0.38, 1.2, 3) * (t.big ? 1.5 : 1) * (thin ? 0.55 : 1);
      let px = 0, py = 0;
      for (let i = t.s; i < t.n; i++) {
        const w = p[i * 4 + 3], age = now - p[i * 4 + 2], q = Math.min(1, age / (life * (thin ? 1 : lasts(w))));
        // the smoke drifts off a little with the wind and rises
        const sx = (p[i * 4] + (thin ? 0 : age * 0.00045) + 0.5) * z + ox, sy = (p[i * 4 + 1] - (thin ? 0 : age * 0.00022) + 0.5) * z + oy;   // (thin: it stays on the way the rocket flew)
        if (i > t.s && q < 1) {
          const a = (1 - q) * (1 - q);
          ctx.beginPath(); ctx.moveTo(px, py); if (RL) { const l = Math.hypot(sx - px, sy - py) || 1; ctx.lineTo(sx + (sx - px) / l * 0.6, sy + (sy - py) / l * 0.6); } else ctx.lineTo(sx, sy);
          ctx.strokeStyle = SMOKE[Math.round(a * SMOKE_N)]; ctx.lineWidth = w0 * w * (1 + (thin ? 0.8 : 2.8) * q); ctx.stroke();
        }
        px = sx; py = sy;
      }
      if (!alive) continue;
      const hx = (t.hx + 0.5) * z + ox, hy = (t.hy + 0.5) * z + oy;
      if (t.n > t.s) {                                 // the newest bit, from the last point up to the rocket
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(hx, hy);
        ctx.strokeStyle = SMOKE[SMOKE_N]; ctx.lineWidth = w0; ctx.stroke();
      }
      this.drawSamRocket(ctx, t, hx, hy, z, now);
    }
    ctx.lineCap = 'butt';
  };
  // The rocket itself: a slim light body, the owner's colour on the nose, a flickering flame and
  // its glow behind.
  View.prototype.drawSamRocket = function (ctx, t, hx, hy, z, now) {
    if (RL) { RL.weapon(ctx, t.k || UT.SAMM, t.o, hx, hy, t.ha, z * (this.game.S || 1) * (t.big ? 1.3 : t.k ? 0.75 : 1), 1, this.dpr, now, 1); return; }
    const ca = Math.cos(t.ha), sa = Math.sin(t.ha), L = within(z * 0.9, 4, 9) * (t.big ? 1.3 : 1);
    const fl = 0.8 + 0.2 * Math.sin(now * 0.07 + t.ph) + 0.12 * Math.sin(now * 0.19 + t.ph * 2);
    const bx = hx - ca * L * 0.5, by = hy - sa * L * 0.5, F = L * (1.1 + 0.6 * fl), wb = L * 0.3;
    ctx.beginPath(); ctx.arc(bx, by, L * 0.95 * fl, 0, 6.2832);
    ctx.fillStyle = 'rgba(255,170,80,.22)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - sa * wb, by + ca * wb); ctx.lineTo(bx - ca * F, by - sa * F); ctx.lineTo(bx + sa * wb, by - ca * wb); ctx.closePath();
    ctx.fillStyle = 'rgba(255,128,36,.9)'; ctx.fill();
    const f2 = F * 0.55, w2 = wb * 0.5;
    ctx.beginPath(); ctx.moveTo(bx - sa * w2, by + ca * w2); ctx.lineTo(bx - ca * f2, by - sa * f2); ctx.lineTo(bx + sa * w2, by - ca * w2); ctx.closePath();
    ctx.fillStyle = '#fff2c2'; ctx.fill();
    const nx = hx + ca * L * 0.5, ny = hy + sa * L * 0.5;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(nx, ny);
    ctx.lineWidth = Math.max(1.6, L * 0.32); ctx.strokeStyle = '#e9eef3'; ctx.stroke();
    const o = t.o;
    if (o) {
      ctx.beginPath(); ctx.arc(nx, ny, Math.max(1, L * 0.17), 0, 6.2832);
      ctx.fillStyle = o.css || ('rgb(' + o.r + ',' + o.g + ',' + o.b + ')'); ctx.fill();
    }
  };
  // The start at the launcher (29.11.2026: a column of smoke, no round cloud). Bigger when the
  // interceptor goes up against a ballistic bomb.
  View.prototype.drawSamLaunch = function (ctx, f, x, y, z, k, e) {
    if (RL && RL.samShot && !f.told) { f.told = true; RL.samShot(f.x, f.y, f.tx, f.ty, NOW); }
    if (RL && PW_U) return;   // (the smoke stands at the launcher that fired)
    launchPlume(ctx, x, y, z * 0.8, k * 3, ballistic(f.t) ? 1.3 : 1);   // the same start as from a silo, a bit smaller
  };
  // A bomb shot down: flash, ring, splinters flying off, a puff of smoke. Kept small; an atom or
  // hydrogen bomb or a warhead is much bigger, with a second ring and a dark cloud that lingers.
  View.prototype.drawSamPop = function (ctx, f, x, y, z, k, e) {
    const zr = z;
    const sn = f.pg !== undefined ? Math.sin(Math.PI * within(f.pg, 0, 1)) : 0;
    const air = sn > 0.05 ? f.air / sn * arcShape(f.pg, G.lowFly(f.t)) : f.air;   // the simulation reckons the half sine (src/04_units.js)
    const big = ballistic(f.t), ay = y - air * z, r = within(z * 3.4, 8, 20) * (big ? 1.8 : 1), a1 = 1 - k;
    if (RL) { RL.blast(ctx, x, ay, within(zr * 1.4, 4, 34) * (big ? 1.5 : 1), k, (f.x * 73 + f.y * 151) | 0, big ? 14 : 9, false); return; }
    if (big) {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.4, d = r * 0.45 * e;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, ay + Math.sin(a) * d - r * 0.3 * e, r * (0.35 + 0.4 * e), 0, 6.2832);
        ctx.fillStyle = 'rgba(92,90,96,' + (0.4 * a1).toFixed(3) + ')'; ctx.fill();
      }
    }
    ctx.beginPath(); ctx.arc(x, ay, r * (0.3 + 0.7 * e), 0, 6.2832);
    ctx.fillStyle = 'rgba(255,180,80,' + (0.8 * a1 * a1).toFixed(3) + ')'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, ay, r * 0.35 * a1, 0, 6.2832);
    ctx.fillStyle = 'rgba(255,252,230,' + a1.toFixed(3) + ')'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, ay, r * (0.5 + 1.3 * e), 0, 6.2832);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * a1).toFixed(3) + ')'; ctx.lineWidth = big ? 2.6 : 1.8; ctx.stroke();
    if (big && k > 0.12) {
      const k2 = (k - 0.12) / 0.88, e2 = k2 * (2 - k2);
      ctx.beginPath(); ctx.arc(x, ay, r * (0.4 + 1.9 * e2), 0, 6.2832);
      ctx.strokeStyle = 'rgba(255,236,200,' + (0.5 * (1 - k2)).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    // splinters
    const ns = big ? 10 : 6, sl = r * 0.3 * a1;
    ctx.beginPath();
    for (let i = 0; i < ns; i++) {
      const a = i * 6.2832 / ns + 0.35, d = r * (0.35 + 1.5 * e), ca = Math.cos(a), sa = Math.sin(a);
      ctx.moveTo(x + ca * d, ay + sa * d); ctx.lineTo(x + ca * (d + sl), ay + sa * (d + sl) + 3 * k);
    }
    ctx.strokeStyle = 'rgba(255,226,170,' + (0.9 * a1).toFixed(3) + ')'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, ay - 4 * e, r * (0.4 + 0.5 * e), 0, 6.2832);
    ctx.fillStyle = 'rgba(150,155,165,' + (0.35 * a1).toFixed(3) + ')'; ctx.fill();
  };

  // An engine pulling two wagons along the track.
  const RP = { x: 0, y: 0, a: 0 };
  View.prototype.drawTrain = function (ctx, g, u, z, ox, oy, alpha) {
    const n = u.edge.path.length, dir = u.fwd ? 1 : -1, p = u.owner, geo = railGeo(u.edge, g.W);
    // glide between tiles the way ships do: `mv` is the part of the next tile already covered
    const head = within(u.pi + dir * ((u.mv || 0) + (u.st === g.ticks ? alpha * (u.sr || g.pace) : 0)), 0, n - 1);
    // Big enough to make out even on a map zoomed right out, where a train used to be three
    // specks melting into the track.
    if (PIXEL) { this.drawTrainPix(ctx, g, u, z, ox, oy, PW_U && G.PixWorld ? pixRailGeo(u.edge, g) : geo, head, dir, n); return; }   // round 5: on the drawn track
    const L = Math.max(7, z * 1.3), B = Math.max(3.4, z * 0.72);
    // Keep the carriages a carriage-length apart on the screen, not a fixed number of tiles,
    // so they stay separate instead of piling up when zoomed out.
    const gap = Math.max(1.55, L * 1.3 / z);
    for (let k = 2; k >= 0; k--) {
      railAt(geo, within(head - dir * k * gap, 0, n - 1), RP);
      const x = (RP.x + 0.5) * z + ox, y = (RP.y + 0.5) * z + oy;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(RP.a);
      // dark skirt, so the carriage lifts off the track and the land underneath
      // engine in the deep shade, carriages in the owner's colour, one dark rim: no white boxes
      ctx.fillStyle = k ? p.css : p.cssD;
      ctx.fillRect(-L / 2, -B / 2, L, B);
      ctx.lineWidth = 1; ctx.strokeStyle = p.cssD; ctx.strokeRect(-L / 2, -B / 2, L, B);
      ctx.restore();
    }
  };

  // Pixel style: the engine and two wagons as pictures, seen from above at a slant like everything
  // else, drawn for each of the four directions (never mirrored or turned; src/06e_pixfx.js, car).
  // Anchored on the middle of the track; the cars are drawn from the top of the screen down.
  const TCARS = [{ x: 0, y: 0, a: 0, k: 0, h: false }, { x: 0, y: 0, a: 0, k: 0, h: false }, { x: 0, y: 0, a: 0, k: 0, h: false }];
  // Round 10, block 3 (point 15): the train from above on the simple line: an engine and three wagons,
  // each a box along the track (8 directions, as the line runs) with a dark outline, a gap between
  // them; the wagons in the owner's colour with a lighter roof line, the engine in the owner's dark
  // shade with a light window band at its front. On the landscape's grid of art pixels (as the track).
  const TSPR = new Map(), TLEN = [10, 8, 8, 8], TLEN0 = TLEN, TW = 5;
  // round 14 (tycoon, doku/recherche-runde14.md): a wagon carries 0 to 3 containers in a lighter shade of the
  // owner's colour (cargo), emptied at the platform after it arrived (parkedTrains)
  // 14.12.2026 (wish of Blackout: «more like the ships»): every car is seen from above at a slant
  // as the ships and houses are: a lit roof, below it the wall that faces the viewer (TH art pixels
  // high) with the bogies dark at its foot, one dark outline round the whole car, a light rim where
  // roof meets wall. The engine: a grey hood with two vents and a light ridge, the cab at its front
  // in the owner's colour with a windscreen and a headlight. A wagon: a flat car (dark deck with a
  // rim) carrying 0 to 3 containers in the owner's colour (cargo, ribbed, the lit end lighter).
  // Drawn anew for each of the 8 directions (never turned), on the landscape's grid of art pixels.
  const TH = 2, TS = 15;
  function carFoot(L, d8) {   // the car's footprint on the ground, TS × TS, its middle at the middle
    const h = (TS - 1) / 2, a = d8 * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a), f = new Uint8Array(TS * TS);
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = i - h, y = j - h, al = x * cs + y * sn, ac = -x * sn + y * cs; if (Math.abs(al) <= L / 2 - 0.01 && Math.abs(ac) <= TW / 2 - 0.01) f[j * TS + i] = 1; }
    return f;
  }
  function trainSprite(p, k, d8, cargo) {
    cargo = k ? cargo | 0 : 0;
    const key = p.id + ':' + (k ? 1 : 0) + ':' + d8 + ':' + cargo;
    let c = TSPR.get(key);
    if (c) return c;
    const L = TLEN[k], h = (TS - 1) / 2, a = d8 * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a), foot = carFoot(L, d8);
    const at = function (i, j) { return i >= 0 && i < TS && j >= 0 && j < TS ? foot[j * TS + i] : 0; };
    // roof: the footprint lifted TH pixels; wall: what lies between roof and footprint
    const kind = new Uint8Array(TS * TS);   // 0 empty, 1 roof, 2 wall
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      if (at(i, j + TH)) kind[j * TS + i] = 1;
      else for (let q = 0; q < TH; q++) if (at(i, j + q)) { kind[j * TS + i] = 2; break; }
    }
    const mix = function (c1, c2, t) { return [c1[0] + (c2[0] - c1[0]) * t | 0, c1[1] + (c2[1] - c1[1]) * t | 0, c1[2] + (c2[2] - c1[2]) * t | 0]; };
    const own = [p.r, p.g, p.b], W8 = [255, 255, 255], B8 = [0, 0, 0];
    const OUT = [39, 30, 31], PC1 = mix(own, W8, 0.35), PC2 = own, PC3 = mix(own, B8, 0.3), PC4 = mix(own, B8, 0.5);
    const HOOD = [[164, 172, 177], [137, 141, 149], [108, 112, 126], [79, 81, 94]], DECK = [61, 70, 82], DECK2 = [44, 48, 61], RIM = [203, 208, 211];
    const GL = [205, 229, 253], GL2 = [137, 170, 214], LAMP = [255, 228, 132], WHEEL = [32, 40, 58];
    c = document.createElement('canvas'); c.width = TS; c.height = TS;
    const cx = c.getContext('2d'), im = cx.createImageData(TS, TS), d = im.data;
    const put = function (q, col) { d[q * 4] = col[0]; d[q * 4 + 1] = col[1]; d[q * 4 + 2] = col[2]; d[q * 4 + 3] = 255; };
    // which way the wall faces: lit when the car runs more across the screen with its near side to the lower left
    const wallLit = sn * cs < 0 || Math.abs(cs) < 0.2 ? 0 : 1;
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const q = j * TS + i, kd = kind[q];
      if (!kd) continue;
      const fj = kd === 1 ? j + TH : j;   // the footprint's pixel under it
      const x = i - h, y = fj - h, al = x * cs + y * sn, ac = -x * sn + y * cs, fr = al / (L / 2);   // fr: −1 back … 1 front
      const out = (i === 0 || !kind[q - 1]) || (i === TS - 1 || !kind[q + 1]) || (j === 0 || !kind[q - TS]) || (j === TS - 1 || !kind[q + TS]);
      if (out) { put(q, !k && fr > 0.75 && Math.abs(ac) < 0.8 && kd === 2 ? LAMP : OUT); continue; }
      if (kd === 2) {   // the wall
        const foot2 = j === TS - 1 || kind[q + TS] !== 2;   // its lowest row
        if (foot2) { put(q, Math.abs(Math.abs(al) - (L / 2 - 2)) < 1.1 ? WHEEL : DECK2); continue; }
        if (!k) put(q, fr > 0.4 ? (Math.abs(ac) < 1.2 && Math.abs(cs) < 0.4 ? GL2 : PC3) : wallLit ? HOOD[2] : HOOD[3]);
        else put(q, cargo ? (wallLit ? PC3 : PC4) : DECK2);
        continue;
      }
      // the roof; its edge over the wall a light rim
      const overWall = kind[q + TS] === 2;
      if (!k) {
        let col;
        if (fr > 0.4) col = fr > 0.72 ? GL : Math.abs(ac) < 0.8 ? PC1 : PC2;                    // cab: windscreen at the front, roof in the owner's colour
        else if (Math.abs(ac) < 0.8) col = HOOD[0];                                            // the hood's light ridge
        else col = (Math.abs(al + 1.5) < 0.8 || Math.abs(al + 3.4) < 0.8) ? HOOD[3] : HOOD[1]; // two vents
        put(q, overWall && fr <= 0.4 ? RIM : col);
        continue;
      }
      const b = Math.floor((al + L / 2 - 1) / 2.2);   // container slot along the wagon (0 to 2)
      const inBox = cargo && b >= 0 && b < 3 && b < cargo && Math.abs(ac) <= 1.3 && ((al + L / 2 - 1) % 2.2) < 1.8;
      if (inBox) put(q, overWall ? PC1 : ((al + L / 2 - 1) % 2.2) < 0.9 ? PC1 : PC2);
      else put(q, overWall ? HOOD[2] : Math.abs(ac) > 1.4 ? HOOD[3] : DECK);
    }
    cx.putImageData(im, 0, 0);
    TSPR.set(key, c);
    return c;
  }
  // Round 16 (only the picture): how a train runs through a station. The game moves it at one speed
  // to the end of a track and on the same tick onto the next one (or back on the same, turned
  // round). Drawn as it was, it stood still at the platform while the game ran on and then jumped
  // onto the next track. Now the page keeps a little state per train (in tSeen): it brakes into
  // the stop (TS_STOP art pixels before the end, over TS_BRAKE), stands TS_DWELL ms at the
  // platform, then pulls out and runs a bit faster than the game (TS_CATCH) until it is where the
  // game has it. Pulling out onto another track its wagons still follow on the old one, so the
  // train runs through the station in one piece. All page time: the game never knows.
  const TS_STOP = 5, TS_LEN = 37, TS_BRAKE = 24, TS_DWELL = 1600, TS_ACC = 900, TS_CATCH = 1.7, TS_FREE = -1e9;
  let TS_V = 0.004;   // (art pixels per ms: the last speed seen, for a train not yet measured)
  // where the picture puts the engine: art pixels along the train's track from where it entered it
  function trainS(t, e, geo, dir, n, simS, T, now, K) {
    if (!t.ed) { t.t0 = now; t.pe = null; t.far = false; t.sd = simS < TS_LEN + 4 ? TS_LEN : TS_FREE; }   // (a new train stands a moment first)
    else if (t.ed !== e || t.dr !== dir) {
      const same = t.ed === e, pe = same ? null : { e: t.ed, geo: t.geo, n: t.n0, dir: t.dr, T: t.T0 };
      // does the new track start where the old one ended? (both at one station point; else the train
      // changes track at the platform: it goes and comes back on the other, faded, below)
      let far = false;
      if (pe) {
        railAt(pe.geo, pe.dir > 0 ? pe.n - 1 : 0, RP); const x0 = RP.x, y0 = RP.y;
        railAt(geo, dir > 0 ? 0 : n - 1, RP);
        far = Math.hypot(RP.x - x0, RP.y - y0) * K > 3;
      }
      t.pe = pe; t.far = far; t.t0 = now;
      t.sd = same || far ? TS_LEN : -TS_STOP;
    }
    t.ed = e; t.dr = dir; t.geo = geo; t.n0 = n; t.T0 = T;
    if (t.lt && t.lE === e && simS > t.ls && now > t.lt) { const v = (simS - t.ls) / (now - t.lt); if (v < 1) { t.v = t.v ? t.v * 0.9 + v * 0.1 : v; TS_V = t.v; } }
    t.ls = simS; t.lE = e;
    const dt = t.lt ? Math.min(100, now - t.lt) : 0;
    t.lt = now;
    // the game's place, braking into the stop: d to the end of the track becomes h(d) to the stop,
    // h(0) = 0, h(B) = B - STOP, gentle at both ends (a cubic)
    let sb = simS;
    const d = T - simS, B = TS_BRAKE;
    if (T > B + TS_LEN && d < B) { const c = B - TS_STOP, b3 = (1 - 2 * c / B) / (B * B), a2 = (c - b3 * B * B * B) / (B * B); sb = T - TS_STOP - (a2 * d * d + b3 * d * d * d); }
    else sb = Math.min(sb, T - TS_STOP);
    if (t.sd === TS_FREE) return (t.sd = sb);
    const tau = now - t.t0 - TS_DWELL;
    if (tau <= 0) return t.sd;
    // pulling out: never back, never faster than TS_CATCH times its speed (from nothing over TS_ACC),
    // never past where the game has it
    const vmax = TS_CATCH * (t.v || TS_V) * Math.min(1, 0.15 + tau / TS_ACC);
    return (t.sd = Math.max(t.sd, Math.min(sb, t.sd + vmax * dt)));
  }
  // the train's shadow on the ground, one art pixel down and to the right, as the buildings'
  const TSHD = new Map();
  function trainShadow(k, d8) {
    const key = (k ? 1 : 0) + ':' + d8;
    let c = TSHD.get(key);
    if (c) return c;
    const f = carFoot(TLEN[k], d8);
    c = document.createElement('canvas'); c.width = TS; c.height = TS;
    const cx = c.getContext('2d'), im = cx.createImageData(TS, TS), d = im.data;
    for (let q = 0; q < TS * TS; q++) if (f[q]) { d[q * 4] = 20; d[q * 4 + 1] = 24; d[q * 4 + 2] = 18; d[q * 4 + 3] = 90; }
    cx.putImageData(im, 0, 0);
    TSHD.set(key, c);
    return c;
  }
  const TPOS = [{ x: 0, y: 0, d: 0 }, { x: 0, y: 0, d: 0 }, { x: 0, y: 0, d: 0 }, { x: 0, y: 0, d: 0 }];
  // Zug-Zoom, further out (13.12.2026): the cars of a train at s art pixels along geo (from where it
  // entered it), beyond either end straight on and cut off there (its town or its yard is the edge)
  // (25.12.2026) the cars drawn smooth, each turned between its two neighbours' directions: no snap at a bend
  function realCars(ctx, p, cargo, z, ox, oy, us, dpr) {
    for (let k = 3; k >= 0; k--) {
      const c = TPOS[k]; if (!c.on) continue;
      let a = c.a; const f = k ? TPOS[k - 1] : TPOS[1], dx = k ? f.px - c.px : c.px - f.px, dy = k ? f.py - c.py : c.py - f.py;
      if (dx || dy) { let q = Math.atan2(dy, dx) - a; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) < 1.2) a += q * 0.5; }
      RL.car(ctx, p, k, cargo === undefined ? 3 : cargo, (c.px + 0.5) * z + ox, (c.py + 0.5) * z + oy, Math.max(k ? 3.6 : 4.2, G.Schiene.CARS[k] * us), a, dpr);
    }
  }
  function farCars(ctx, geo, n, dir, s, K, p, cargo, us, dpr, ox, oy) {
    const T = geo.T || 1, per = (n - 1) / T, st = dir > 0 ? 0 : n - 1;
    let at = 0, any = false;
    const TLEN = RL ? G.Schiene.CARS : TLEN0, gap = RL ? G.Schiene.GAP : 1;
    for (let k = 0; k < 4; k++) {
      if (k) at += TLEN[k - 1] / 2 + gap + TLEN[k] / 2;
      const a0 = s - at, f = st + dir * a0 * per, fc = within(f, 0, n - 1);
      railAt(geo, fc, RP);
      if (f !== fc) { const ex = (f - fc) / per / K; RP.x += Math.cos(RP.a) * ex; RP.y += Math.sin(RP.a) * ex; }
      const a = RP.a + (dir < 0 ? Math.PI : 0), c = TPOS[k];
      c.d = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; c.x = Math.round((RP.x + 0.5) * K - 0.5); c.y = Math.round((RP.y + 0.5) * K - 0.5); c.px = RP.x; c.py = RP.y; c.a = a;
      c.on = a0 > -TLEN[k] / 2 && a0 < T + TLEN[k] / 2;   // (wholly beyond an end: in the town, not drawn)
      if (c.on) any = true;
    }
    if (!any) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(us * dpr, 0, 0, us * dpr, Math.round(ox * dpr), Math.round(oy * dpr));
    if (geo.bare) { ctx.restore(); return false; }
    for (const E of endsOf(geo, K)) {   // (the half of the plane on the line's side of each end)
      if (!E.ux && !E.uy) continue;
      const B9 = 1e6;
      ctx.beginPath();
      if (E.ux > 0) ctx.rect(E.x + 1, -B9, B9 * 2, B9 * 2); else if (E.ux < 0) ctx.rect(E.x - B9 * 2, -B9, B9 * 2, B9 * 2);
      else if (E.uy > 0) ctx.rect(-B9, E.y + 1, B9 * 2, B9 * 2); else ctx.rect(-B9, E.y - B9 * 2, B9 * 2, B9 * 2);
      ctx.clip();
    }
    if (RL) { realCars(ctx, p, cargo, us * K, ox, oy, us, dpr); ctx.restore(); return true; }
    for (let k = 0; k < 4; k++) if (TPOS[k].on) ctx.drawImage(trainShadow(k, TPOS[k].d), TPOS[k].x - 6, TPOS[k].y - 6);
    for (let k = 3; k >= 0; k--) if (TPOS[k].on) ctx.drawImage(trainSprite(p, k, TPOS[k].d, cargo === undefined ? 3 : cargo), TPOS[k].x - 7, TPOS[k].y - 7);
    ctx.restore();
    return true;
  }
  // Further out (stage 1 and up): never ahead of the game, at most TS_CATCH times its speed, so a
  // change of zoom does not make it jump. On its next track it waits (behind its start, in the town)
  // until what is left of it on the last one is in the town. Keeps the state of trainS up to date, so
  // zoomed in again it runs on from where it is drawn.
  View.prototype.trainFar = function (ctx, g, t, u, z, ox, oy, geo, dir, n, simS, T, now, K, cargo) {
    const e = u.edge, us = z / K, dpr = this.dpr, p = u.owner;
    if (t.lt && t.lE === e && simS > t.ls && now > t.lt) { const v = (simS - t.ls) / (now - t.lt); if (v < 1) { t.v = t.v ? t.v * 0.9 + v * 0.1 : v; TS_V = t.v; } }
    const dt = t.lt ? Math.min(100, now - t.lt) : 0, v = t.v || TS_V;
    t.ls = simS; t.lE = e; t.lt = now;
    if (t.fE !== e || t.fD !== dir) {
      if (t.fE && t.fGeo && t.fE !== e) {   // (on to its next track: the rest of the last train runs into the town)
        const left = Math.max(0, (t.fGeo.T || 1) + (RL ? G.Schiene.LEN : TS_LEN) - t.fs);
        t.og = { geo: t.fGeo, n: t.fN, dir: t.fD, s: t.fs };
        t.fs = Math.min(simS, -left);
      } else t.fs = t.ed === e && t.dr === dir && t.sd > TS_FREE ? Math.min(t.sd, simS) : simS;   // (from near: where it was drawn)
      t.fE = e; t.fD = dir; t.fGeo = geo; t.fN = n;
    } else t.fs = Math.max(t.fs, Math.min(simS, t.fs + TS_CATCH * v * dt));
    if (t.og) { t.og.s += v * dt; if (!farCars(ctx, t.og.geo, t.og.n, t.og.dir, t.og.s, K, p, cargo, us, dpr, ox, oy)) t.og = null; }
    farCars(ctx, geo, n, dir, t.fs, K, p, cargo, us, dpr, ox, oy);
    // (trainS, if zoomed in again: running free on this track from here)
    t.ed = e; t.dr = dir; t.geo = geo; t.n0 = n; t.T0 = T; t.pe = null; t.far = false;
    t.sd = t.fs; t.t0 = now - TS_DWELL - TS_ACC;
    t.ex = TPOS[0].x; t.ey = TPOS[0].y;
  };
  View.prototype.drawTrainPix = function (ctx, g, u, z, ox, oy, geo, head, dir, n, parked, cargo) {
    if (geo && geo.simple) {
      const K = G.PixWorld.K(g), dpr = this.dpr, per = (n - 1) / (geo.T || 1), us = z / K, p = u.owner, now = performance.now();
      let T = geo.T || 1;
      let t = null;
      if (!parked && PW_U) {   // round 14: remember it here too (parkedTrains)
        const sn = this.tSeen || (this.tSeen = new Map());
        t = sn.get(u.id);
        if (t) { t.f = this.frame; t.head = head; t.dir = dir; t.n = n; t.e = u.edge; t.u = u; }
        else sn.set(u.id, t = { f: this.frame, head: head, dir: dir, n: n, e: u.edge, u: u });
      }
      // the engine's place in art pixels from the start of its run (round 16: trainS); a parked train
      // (parkedTrains) stands with its engine at the stop
      const st = dir > 0 ? 0 : n - 1;
      // Zug-Zoom (13.12.2026, wish of Blackout, PR #43 brought onto round 16): the station is drawn only
      // at the near stage (trackShape, lv 0). Further out the train does not brake and stand at the
      // town's rim, where there is no station: it runs on into the town, cut off at the track's end,
      // and comes out of it on its next track once the last one is in (trainFar).
      if (t && !parked && (RL || G.PixWorld.artStage(K, z, dpr))) {   // («Rework»: at every zoom, it runs into its shed)
        this.trainFar(ctx, g, t, u, z, ox, oy, geo, dir, n, (head - st) * dir / per, T, now, K, cargo); return; }
      if (t) t.fE = null;
      let s = parked ? T - TS_STOP : t ? trainS(t, u.edge, geo, dir, n, (head - st) * dir / per, T, now, K) : Math.max(TS_LEN, Math.min((head - st) * dir / per, T - TS_STOP));
      if (s > T - TS_STOP) s = T - TS_STOP;
      // (changing track at the platform: it fades out where it stopped and in on the new track)
      let alpha = 1, gq = geo, nq = n, dq = dir, Tq = T;
      if (t && t.far && t.pe) {
        const w = now - t.t0;
        if (w < TS_DWELL) { alpha = within((TS_DWELL - w) / 350, 0, 1); gq = t.pe.geo; nq = t.pe.n; dq = t.pe.dir; Tq = t.pe.T; s = Tq - TS_STOP; }
        else { alpha = within((w - TS_DWELL) / 350, 0, 1); if (alpha >= 1) t.far = false; }
      }
      if (gq !== geo) { geo = gq; n = nq; dir = dq; T = Tq; }
      const per2 = (n - 1) / T, st2 = dir > 0 ? 0 : n - 1;
      const pe = t && t.pe && !t.far && s < TS_LEN && g.rails.indexOf(t.pe.e) >= 0 ? t.pe : null;
      if (t && t.pe && !pe && !t.far) t.pe = null;
      if (!pe && s < TS_LEN) s = Math.min(TS_LEN, T - TS_STOP);   // (no track behind it: the whole train on this one)
            let at = 0;
      for (let k = 0; k < 4; k++) {
        if (k) at += TLEN[k - 1] / 2 + 1 + TLEN[k] / 2;
        const a0 = s - at;
        let a;
        if (a0 >= 0 || !pe) { railAt(geo, within(st2 + dir * a0 * per2, 0, n - 1), RP); a = RP.a + (dir < 0 ? Math.PI : 0); }
        else {   // (still on the track it came in on, running out of the station)
          const pn = pe.n, pp = (pn - 1) / (pe.T || 1), pend = pe.dir > 0 ? pn - 1 : 0;
          railAt(pe.geo, within(pend - pe.dir * Math.min(-a0, pe.T) * pp, 0, pn - 1), RP); a = RP.a + (pe.dir < 0 ? Math.PI : 0);
        }
        const c = TPOS[k];
        c.d = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; c.x = Math.round((RP.x + 0.5) * K - 0.5); c.y = Math.round((RP.y + 0.5) * K - 0.5); c.px = RP.x; c.py = RP.y; c.a = a; c.on = true;
      }
      if (t) { t.ex = TPOS[0].x; t.ey = TPOS[0].y; }
      if (alpha <= 0) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (alpha < 1) ctx.globalAlpha *= alpha;
      if (RL) { realCars(ctx, p, cargo, z, ox, oy, us, dpr); ctx.restore(); return; }
      ctx.setTransform(us * dpr, 0, 0, us * dpr, Math.round(ox * dpr), Math.round(oy * dpr));
      for (let k = 0; k < 4; k++) ctx.drawImage(trainShadow(k, TPOS[k].d), TPOS[k].x - 6, TPOS[k].y - 6);   // (round 16: its shadow)
      for (let k = 3; k >= 0; k--) ctx.drawImage(trainSprite(p, k, TPOS[k].d, cargo === undefined ? 3 : cargo), TPOS[k].x - 7, TPOS[k].y - 7);
      ctx.restore();
      return;
    }
    const zz = z * (g.S || 1), u0 = pixU(zz), dpr = this.dpr, far = zz <= 1.2, p = u.owner;
    if (!parked && PW_U) {   // round 6: remember it (parkedTrains)
      const sn = this.tSeen || (this.tSeen = new Map()), t = sn.get(u.id);
      if (t) { t.f = this.frame; t.head = head; t.dir = dir; t.n = n; t.e = u.edge; t.u = u; } else sn.set(u.id, { f: this.frame, head: head, dir: dir, n: n, e: u.edge, u: u });
    }
    railAt(geo, head, RP);
    const horiz = Math.abs(Math.cos(RP.a)) >= Math.abs(Math.sin(RP.a));
    const down = PW_U ? 1 : 0;   // the landscape (round 3): a car half as large, about two or three houses long
    const len = (horiz ? PD.car('loco', 'h').w : PD.car('loco', 'd').h) * u0 * 0.8 / (1 << down);
    const gap = Math.max(1, len / z);
    for (let k = 0; k < 3; k++) {
      railAt(geo, within(head - dir * k * gap, 0, n - 1), RP);
      const c = TCARS[k];
      c.x = (RP.x + 0.5) * z + ox; c.y = (RP.y + 0.5) * z + oy; c.a = RP.a; c.k = k;
      c.h = false;
      if (geo.cov) for (let q = 0; q < geo.cov.length; q += 4) if (RP.x >= geo.cov[q] && RP.x <= geo.cov[q + 2] && RP.y >= geo.cov[q + 1] && RP.y <= geo.cov[q + 3]) c.h = true;   // (under a station's forecourt)
    }
    const order = TCARS[0].y <= TCARS[2].y ? ORDER_DOWN : ORDER_UP;
    for (let i = 0; i < 3; i++) {
      const c = TCARS[order[i]], cs = Math.cos(c.a), sn = Math.sin(c.a);
      if (c.h) continue;
      const d = Math.abs(cs) >= Math.abs(sn) ? (cs < 0 ? 'l' : 'h') : (sn > 0 ? 'd' : 'u');
      PD.blit(ctx, PD.car(c.k ? (u.id + c.k) % 3 : 'loco', d), p, c.x, c.y, u0, dpr, false, far, down);
    }
  };
  const ORDER_DOWN = [0, 1, 2], ORDER_UP = [2, 1, 0];

  // The two blast radii of a bomb, for the mark on the ground.
  const blast = function (R, ty) {
    if (ty === UT.HYDRO) return [R.hydroIn, R.hydroOut];
    if (ty === UT.ATOM) return [R.atomIn, R.atomOut];
    if (ty === UT.CRUISE) return [R.cruiseIn, R.cruiseOut];
    if (ty === UT.WARHEAD) return [R.headIn, R.headOut];
    if (G.LANG_WEAPON(ty)) return G.blastR(R, ty);
    return null;
  };
  // Where your own bomb will land: a thin dashed ring, no fuss.
  View.prototype.drawImpact = function (ctx, g, u, z, ox, oy) {
    const b = blast(g.R, u.type);
    if (!b) return;
    const h = g.human;
    if (h && u.owner !== h && !g.friendly(u.owner, h)) return;   // that one gets the warning instead
    const ty = u.type;
    const col = ty === UT.ATOM ? '255,86,64' : ty === UT.HYDRO ? '255,150,40' : ty === UT.CRUISE || G.LANG_WEAPON(ty) ? '110,215,255' : '206,120,255';
    const x = (u.dx + 0.5) * z + ox, y = (u.dy + 0.5) * z + oy, r = b[1] * z;
    if (x + r < -40 || y + r < -40 || x - r > this.cw + 40 || y - r > this.ch + 40) return;
    if (EL()) { G.Linien.ring(ctx, x, y, r, 'fire', { soft: true, a: 1 }); return; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(' + col + ',0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]);
  };

  // «Rework»: what the own silos are arming shows its goal already, with the seconds until it lands (arming and flight).
  // The others see it from the start on (drawIncoming)
  View.prototype.drawArming = function (ctx, g, z, ox, oy, alpha, now) {
    const h = g.human, T = g.ticks + alpha;
    if (h.units) for (const s of h.units) {
      if (s.type !== UT.SILO || !s.arm) continue;
      for (let i = -1; i < (s.armQ ? s.armQ.length : 0); i++) {
        const a = i < 0 ? s.arm : s.armQ[i], b = a.type === UT.MIRV ? [g.R.headOut, g.R.mirvRange] : blast(g.R, a.type); if (!b) continue;
        const tx = a.tile % g.W, ty = Math.floor(a.tile / g.W), x = (tx + 0.5) * z + ox, y = (ty + 0.5) * z + oy, r = b[1] * z; if (x + r < -40 || y + r < -40 || x - r > this.cw + 40 || y - r > this.ch + 40) continue;
        telegraph(ctx, x, y, b[0] * z, r, REL.self, now);
        G.Krater.aim(ctx, x, y, b[0] * z, REL.self, (Math.max(0, a.at - T) + Math.hypot(tx - s.x, ty - s.y) / g.R.nukeSpeed) / 10, 'Start in ' + Math.max(0, Math.ceil((a.at - T) / 10)) + ' s');
      }
    }
  };
  // Every bomb in the air shows where it will land, as in OpenFront: the two rings of its blast in
  // red (an enemy's), green (your own) or yellow (an ally's). A bomb aimed at you also shows the
  // seconds left, and the reach of your own air defence appears so you can see what is covered.
  View.prototype.drawIncoming = function (ctx, g, z, ox, oy, alpha, now) {
    const h = g.human;
    if (RL && G.Krater && h && g.eco) this.drawArming(ctx, g, z, ox, oy, alpha, now);
    if (!h || !g.nukes.length) return;
    let threat = false; const by = RL ? new Map() : null;   // by: whose weapons are coming, and which
    for (const u of g.nukes) {
      if (!u.active || u.owner === h || g.friendly(u.owner, h)) continue;
      if (u.tid === h.id || g.owner[u.dy * g.W + u.dx] === h.id) { threat = true; if (!by) break; let s = by.get(u.owner); if (!s) by.set(u.owner, s = []); const t = u.type === UT.MIRV ? UT.WARHEAD : u.type; if (s.indexOf(t) < 0) s.push(t); }
    }
    if (threat && !this.aim && !(this.ghost && this.ghost.type >= UT.ATOM)) this.drawSamRings(ctx, g, z, ox, oy, now, 'self', by);
    const fs = within(z * 2.6, 12, 16);
    for (const u of g.nukes) {
      if (!u.active || u.agm !== undefined) continue;   // (one missile at one target: no circle)
      // «Rework» (31.12.2026, «nobody sees where it will land»): the goal of a nuclear weapon is seen by all from the start on, fog or not
      const nuke = RL && G.Krater && g.eco && G.isNuclear(u.type); if (!nuke && fogBomb(g, u)) continue;
      const b = nuke && u.type === UT.MIRV ? [g.R.headOut, g.R.mirvRange] : blast(g.R, u.type);
      if (!b) continue;
      const x = (u.dx + 0.5) * z + ox, y = (u.dy + 0.5) * z + oy, r = b[1] * z;
      if (x + r < -40 || y + r < -40 || x - r > this.cw + 40 || y - r > this.ch + 40) continue;
      if (RL && GREEN.has(u) && GREEN.get(u).seen === now) continue;   // it is being shot down: green (drawGreen)
      const mine = u.owner === h, friend = !mine && g.friendly(u.owner, h);
      telegraph(ctx, x, y, b[0] * z, r, mine ? REL.self : friend ? REL.ally : REL.enemy, now);
      if (nuke) { G.Krater.aim(ctx, x, y, b[0] * z, mine ? REL.self : friend ? REL.ally : REL.enemy, (Math.max(0, (1 - Math.min(1, u.prog + alpha * u.speed / u.dist)) * u.dist / u.speed) + (u.delay || 0)) / 10, G.UNAME[u.type].replace('\u00AD', '')); continue; }
      if (mine || friend) continue;
      // ticks still to run: the wait before it drops, then the rest of the flight
      const left = (u.delay || 0) + Math.max(0, (1 - Math.min(1, u.prog + alpha * u.speed / u.dist)) * u.dist / u.speed);
      const sec = left / 10;                                        // ten ticks to the second
      const label = (sec >= 10 ? Math.round(sec) : sec.toFixed(1)) + ' s';
      if (EL()) { G.Linien.aim(ctx, x, y, 9, 'foe'); G.Linien.tag(ctx, label, x + 10, y, 'foe', { bad: true }); continue; }
      ctx.font = '700 ' + fs.toFixed(1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,18,.85)'; ctx.strokeText(label, x, y);
      ctx.fillStyle = '#fff'; ctx.fillText(label, x, y);
    }
  };

  // ?grafik=neu: planes seen from above, drawn once per owner and kind (planeSprite) and then only
  // copied and turned: the bomber with straight wings and four engines, the stealth bomber a flying
  // wing with a saw-toothed trailing edge, the fighter a small delta, the recon plane long thin
  // wings. The owner's colour, a dark rim, a light canopy.
  const PLANE_PX = 48, PLANE_SPR = new Map();
  function planeSprite(type, p) {
    const key = type + ':' + p.id + ':' + p.r + ',' + p.g + ',' + p.b;
    let cv = PLANE_SPR.get(key);
    if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = cv.height = PLANE_PX;
    const c = cv.getContext('2d'), m = PLANE_PX / 2;
    c.translate(m, m); c.lineJoin = 'round';
    const own = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')', dark = 'rgb(' + Math.round(p.r * 0.3) + ',' + Math.round(p.g * 0.3) + ',' + Math.round(p.b * 0.3) + ')';
    const path = function (pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };
    const mirror = function (pts) { const out = pts.slice(); for (let i = pts.length - 2; i >= 0; i -= 2) out.push(pts[i], -pts[i + 1]); return out; };
    const fill = function (pts, col) { path(pts); c.fillStyle = col; c.fill(); c.lineWidth = 2.2; c.strokeStyle = dark; c.stroke(); };
    if (type === UT.STEALTH) {
      fill(mirror([21, 0, -4, 22, -10, 22, -6, 14, -12, 8, -7, 0]), own);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(9, 0, 4, 2.2, 0, 0, 6.2832); c.fill();
    } else if (type === UT.FIGHTER) {
      fill(mirror([21, 0, 4, 3, -10, 15, -15, 15, -12, 4, -18, 8, -20, 8, -18, 0]), own);
      c.fillStyle = 'rgba(220,240,255,.85)'; c.beginPath(); c.ellipse(9, 0, 4, 1.8, 0, 0, 6.2832); c.fill();
    } else if (type === UT.RECON) {
      fill(mirror([2, 2, 0, 23, -4, 23, -5, 2]), own);
      fill(mirror([-15, 2, -17, 8, -20, 8, -19, 0]), own);
      fill(mirror([20, 0, 16, 2.4, -20, 2, -20, 0]), own);
      c.fillStyle = 'rgba(220,240,255,.85)'; c.beginPath(); c.ellipse(13, 0, 3, 1.4, 0, 0, 6.2832); c.fill();
    } else {
      // the bomber
      fill(mirror([4, 3, -4, 23, -9, 23, -8, 3]), own);
      fill(mirror([-15, 3, -19, 10, -22, 10, -21, 0]), own);
      fill(mirror([21, 0, 17, 3.5, -21, 3, -21, 0]), own);
      c.fillStyle = dark; for (const y of [-15, -8, 8, 15]) c.fillRect(0, y - 1.3, 6, 2.6);
      c.fillStyle = 'rgba(220,240,255,.85)'; c.beginPath(); c.ellipse(15, 0, 3.2, 1.8, 0, 0, 6.2832); c.fill();
    }
    PLANE_SPR.set(key, cv);
    if (PLANE_SPR.size > 2000) PLANE_SPR.clear();
    return cv;
  }
  // Trade by air (30.11.2026): a cargo plane seen from above, nose to the right. Third look
  // («pixelig, aber genauer»): a wide-body freighter painted small, 44 art pixels across, already
  // turned to one of 16 headings, then made into pixel art: hard edges, a small palette, a dark
  // one-pixel outline. Shown at whole multiples without smoothing, so the pixels stay crisp. Only the
  // headings actually flown are made, 8.5 KB each, at most 400 kept (under 3.5 MB); one shadow per heading.
  const CARGO_ART = 44, CARGO_C = CARGO_ART + 2, CARGO_DIRS = 16, CARGO_SPR = new Map(), CARGO_SH = [];
  // The freighter in flat colours (pixel art wants areas, not gradients or hairlines): the side
  // towards the light lighter, the other a shade darker; the owner's colour on the fin, a stripe on
  // the crown, the engine cowls and the winglets. Units: 66 across, nose to the right.
  // A second livery colour for each realm (1.12.2026): picked from eight airline colours by the realm's
  // number, the next one if it is too close to the realm's own colour. Worked out when the picture is
  // made, nothing is stored.
  const LIVERY = [[22, 48, 110], [196, 32, 38], [232, 176, 30], [20, 120, 70], [235, 110, 20], [60, 150, 220], [30, 30, 36], [120, 40, 130]];
  function livery(p) {
    for (let k = 0; k < LIVERY.length; k++) {
      const e = LIVERY[(p.id * 5 + k) % LIVERY.length], dr = e[0] - p.r, dg = e[1] - p.g, db = e[2] - p.b;
      if (dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11 > 2500) return e;
    }
    return LIVERY[0];
  }
  G.livery = livery;
  function cargoPaint(c, p) {
    const own = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')', ownD = 'rgb(' + Math.round(p.r * 0.65) + ',' + Math.round(p.g * 0.65) + ',' + Math.round(p.b * 0.65) + ')';
    const l2 = livery(p), sec = 'rgb(' + l2[0] + ',' + l2[1] + ',' + l2[2] + ')';
    const shape = function (pts, fill) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); };
    const flip = function (pts) { const q = pts.slice(); for (let i = 1; i < q.length; i += 2) q[i] = -q[i]; return q; };
    const wing = [7, -3, -12, -29.5, -16, -30, -11.5, -11, -9, -3];
    shape(wing, '#dee3e8'); shape(flip(wing), '#c4cbd2');
    shape([-12, -29.5, -16, -30, -16.5, -32, -12.6, -31.6], sec); shape(flip([-12, -29.5, -16, -30, -16.5, -32, -12.6, -31.6]), sec);
    const tail = [-22.5, -2.5, -29, -12, -32, -12.2, -29.6, -2.5];
    shape(tail, '#dee3e8'); shape(flip(tail), '#c4cbd2');
    // engines: a grey nacelle, the cowl in the owner's colour at its front
    for (const e of [[1.5, 10.6], [-4.5, 19.4]]) for (const s of [1, -1]) {
      const y = e[1] * s;
      c.fillStyle = s < 0 ? '#6b757f' : '#48515a'; c.fillRect(e[0] - 5, y - 2.1, 10.5, 4.2);
      c.fillStyle = sec; c.fillRect(e[0] + 3.2, y - 2.1, 2.6, 4.2);
    }
    // the fuselage: the upper half light, the lower a shade darker
    c.beginPath(); c.moveTo(32, 0); c.bezierCurveTo(32, -2.6, 29, -4, 24, -4); c.lineTo(-17, -4); c.bezierCurveTo(-24, -4, -29.5, -1.8, -33, -0.6); c.lineTo(-33, 0); c.closePath(); c.fillStyle = '#f6f8fa'; c.fill();
    c.beginPath(); c.moveTo(32, 0); c.bezierCurveTo(32, 2.6, 29, 4, 24, 4); c.lineTo(-17, 4); c.bezierCurveTo(-24, 4, -29.5, 1.8, -33, 0.6); c.lineTo(-33, 0); c.closePath(); c.fillStyle = '#dee3e8'; c.fill();
    // the livery stripe on the crown and the fin
    c.fillStyle = own; c.fillRect(-19, -1.1, 40, 2.2);
    c.fillStyle = sec; c.fillRect(-19, 1.1, 34, 1.4);   // a pinstripe in the second colour
    shape([-17.5, -1.5, -32.5, -0.9, -32.5, 0.9, -17.5, 1.5], ownD);
    shape([-27, -1.1, -32.5, -0.9, -32.5, 0.9, -27, 1.1], sec);   // the top of the fin
    // cockpit
    c.fillStyle = '#26323e'; c.fillRect(26.5, -2.3, 2.2, 4.6);
    // navigation lights
    c.fillStyle = '#ff5a4a'; c.fillRect(-15.5, -32.5, 2, 2);
    c.fillStyle = '#4be07a'; c.fillRect(-15.5, 30.5, 2, 2);
  }
  function cargoSprite(p, dir) {
    const key = p.id + ':' + p.r + ',' + p.g + ',' + p.b + ':' + dir;
    let cv = CARGO_SPR.get(key);
    if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = cv.height = CARGO_C;
    const c = cv.getContext('2d');
    c.save(); c.translate(CARGO_C / 2, CARGO_C / 2); c.rotate(dir * 6.283185 / CARGO_DIRS); c.scale(CARGO_ART / 66, CARGO_ART / 66);
    c.lineJoin = 'round'; c.lineCap = 'round';
    cargoPaint(c, p);
    c.restore();
    // into pixel art: hard alpha, every pixel set to the nearest colour of a small palette (greys of the
    // body, the engines, the cockpit, the owner's colour in three shades), a dark outline round the shape
    const pal = [[246, 248, 250], [222, 227, 232], [196, 203, 210], [163, 173, 183], [107, 117, 127], [72, 81, 90], [38, 50, 62],
      [p.r, p.g, p.b], [Math.round(p.r * 0.65), Math.round(p.g * 0.65), Math.round(p.b * 0.65)],
      [Math.min(255, Math.round(p.r * 0.6 + 102)), Math.min(255, Math.round(p.g * 0.6 + 102)), Math.min(255, Math.round(p.b * 0.6 + 102))],
      [255, 90, 74], [75, 224, 122], livery(p)];
    const im = c.getImageData(0, 0, CARGO_C, CARGO_C), d = im.data, n = CARGO_C, solid = new Uint8Array(n * n);
    for (let k = 0; k < n * n; k++) {
      const a = d[k * 4 + 3];
      if (a < 110) { d[k * 4 + 3] = 0; continue; }
      solid[k] = 1;
      const f = 255 / a, r = d[k * 4] * f, gg = d[k * 4 + 1] * f, bb = d[k * 4 + 2] * f;   // undo the blend with transparency at the edges
      let best = 0, bd = 1e9;
      for (let q = 0; q < pal.length; q++) { const e = pal[q], dr = e[0] - r, dg = e[1] - gg, db = e[2] - bb, dd = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (dd < bd) { bd = dd; best = q; } }
      d[k * 4] = pal[best][0]; d[k * 4 + 1] = pal[best][1]; d[k * 4 + 2] = pal[best][2]; d[k * 4 + 3] = 255;
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = y * n + x;
      if (solid[k]) continue;
      if ((x > 0 && solid[k - 1]) || (x < n - 1 && solid[k + 1]) || (y > 0 && solid[k - n]) || (y < n - 1 && solid[k + n])) {
        d[k * 4] = 24; d[k * 4 + 1] = 31; d[k * 4 + 2] = 40; d[k * 4 + 3] = 235;
      }
    }
    c.putImageData(im, 0, 0);
    CARGO_SPR.set(key, cv);
    if (CARGO_SPR.size > 400) CARGO_SPR.clear();
    return cv;
  }
  // the shadow of a heading: the shape in black, the same for every owner
  function cargoShadow(cv, dir) {
    if (CARGO_SH[dir]) return CARGO_SH[dir];
    const sh = document.createElement('canvas'); sh.width = sh.height = CARGO_C;
    const c = sh.getContext('2d'); c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0a0f14'; c.fillRect(0, 0, CARGO_C, CARGO_C);
    return (CARGO_SH[dir] = sh);
  }
  G.cargoSprite = cargoSprite;   // for a look at it in tests
  function drawCargo(ctx, u, z, ox, oy, alpha, now, cw, ch, g, dpr) {
    const pr = Math.min(1, u.prog + alpha * u.speed / u.dist);
    const px = u.sx + (u.dx - u.sx) * pr, py = u.sy + (u.dy - u.sy) * pr;
    if (RL) {
      const zz = z * (g.S || 1), m = 40 * zz + 30; let x = (px + 0.5) * z + ox, y = (py + 0.5) * z + oy;
      if (x < -m || y < -m || x > cw + m || y > ch + m) return;
      const fl = G.Flug.plane(g, u, alpha, now); x = (fl.x + 0.5) * z + ox; y = (fl.y + 0.5) * z + oy; RL.plane(ctx, g, u, x, y, fl, zz, dpr, now, z);
      return;
    }
    if (PIXV && !PIXEL && G.UnitSign) { G.UnitSign(ctx, 'cargo', u.owner, (px + 0.5) * z + ox, (py + 0.5) * z + oy, Math.atan2(u.dy - u.sy, u.dx - u.sx), dpr); return; }
    // whole multiples of the art when big enough (crisp pixels), smaller ones shrink a little
    let f = within(z * 8 / CARGO_ART, 0.55, 2);
    if (f >= 1) f = Math.round(f);
    const s = CARGO_C * f, x = Math.round((px + 0.5) * z + ox), y = Math.round((py + 0.5) * z + oy);
    if (x < -s || y < -s || x > cw + s || y > ch + s) return;
    const a = Math.atan2(u.dy - u.sy, u.dx - u.sx), ca = Math.cos(a), sa = Math.sin(a);
    const dir = ((Math.round(a / 6.283185 * CARGO_DIRS) % CARGO_DIRS) + CARGO_DIRS) % CARGO_DIRS;
    // two short contrails from the outer engines, in art pixels
    const tl = s * 1.3, w = Math.max(1, Math.round(f));
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (const k of [0.27, -0.27]) for (let t = 0.12; t < 1; t += 0.09) {
      const bx = x - ca * (s * 0.1 + tl * t) - sa * s * 0.85 * k, by = y - sa * (s * 0.1 + tl * t) + ca * s * 0.85 * k;
      ctx.globalAlpha = 1 - t; ctx.fillRect(Math.round(bx), Math.round(by), w, w);
    }
    ctx.globalAlpha = 1;
    const cv = cargoSprite(u.owner, dir), smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.2; ctx.drawImage(cargoShadow(cv, dir), x - s / 2 + Math.round(3 * f), y - s / 2 + Math.round(5 * f), s, s); ctx.globalAlpha = 1;   // its shadow on the ground
    ctx.drawImage(cv, x - s / 2, y - s / 2, s, s);
    ctx.imageSmoothingEnabled = smooth;
    if (((now / 120) | 0) % 10 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x - ca * s * 0.46) - w / 2, Math.round(y - sa * s * 0.46) - w / 2, w, w); }   // a short white flash on the tail now and then
  }
  // «Langes Spiel», Paket 5: a plane, a small dark silhouette in its owner's colour pointing where it flies
  function drawPlane(ctx, g, u, z, ox, oy, alpha, dpr, cwh) {
    if (PIXV && !PIXEL && !RL && G.UnitSign) {   // the pixel version far out: its clean sign (src/06w_einheiten.js)
      const pr = Math.min(1, u.prog + alpha * u.speed / u.dist), hunt = u.type === UT.FIGHTER && u.leg === 0 && !u.job;
      const tx = hunt && u.target ? u.target.x : u.dx, ty = hunt && u.target ? u.target.y : u.dy;
      const px = hunt ? u.x : u.sx + (u.dx - u.sx) * pr, py = hunt ? u.y : u.sy + (u.dy - u.sy) * pr;
      G.UnitSign(ctx, G.UnitSign.kind(u.type), u.owner, (px + 0.5) * z + ox, (py + 0.5) * z + oy, Math.atan2(ty - py, tx - px), dpr);
      return;
    }
    if (NEWLOOK && !PIXEL) {   // the pixel style (doku/stil.md) comes first in «Langes Spiel»
      const pr = Math.min(1, u.prog + alpha * u.speed / u.dist), hunt = u.type === UT.FIGHTER && u.leg === 0 && !u.job;
      const tx = hunt && u.target ? u.target.x : u.dx, ty = hunt && u.target ? u.target.y : u.dy;
      const px = hunt ? u.x : u.sx + (u.dx - u.sx) * pr, py = hunt ? u.y : u.sy + (u.dy - u.sy) * pr;
      const x = (px + 0.5) * z + ox, y = (py + 0.5) * z + oy, a = Math.atan2(ty - py, tx - px);
      const s = within(z * (u.type === UT.FIGHTER ? 5 : u.type === UT.RECON ? 6 : 7.5), 14, u.type === UT.FIGHTER ? 26 : 38);
      ctx.save(); ctx.translate(x, y);
      // its shadow a little below, so it reads as flying
      ctx.globalAlpha = 0.25; ctx.rotate(a); ctx.drawImage(planeSprite(u.type, u.owner), -s / 2 + 2, -s / 2 + 3, s, s); ctx.globalAlpha = 1;
      ctx.drawImage(planeSprite(u.type, u.owner), -s / 2, -s / 2, s, s);
      ctx.restore();
      return;
    }
    const pr = Math.min(1, u.prog + alpha * u.speed / u.dist);
    const tx = u.type === UT.FIGHTER && u.leg === 0 && !u.job && u.target ? u.target.x : u.dx, ty = u.type === UT.FIGHTER && u.leg === 0 && !u.job && u.target ? u.target.y : u.dy;
    const px = u.type === UT.FIGHTER && u.leg === 0 && !u.job ? u.x : u.sx + (u.dx - u.sx) * pr, py = u.type === UT.FIGHTER && u.leg === 0 && !u.job ? u.y : u.sy + (u.dy - u.sy) * pr;
    const x = (px + 0.5) * z + ox, y = (py + 0.5) * z + oy, a = Math.atan2(ty - py, tx - px), s = within(z * (u.type === UT.FIGHTER ? 2.4 : 3.4), 8, 18);
    const p = u.owner;
    if (RL) {
      const zz = z * (g.S || 1), m = 46 * zz + 30;
      if (x < -m || y < -m || x > cwh[0] + m || y > cwh[1] + m) return;
      G.Flug.aim = aimAt; const fl = G.Flug.plane(g, u, alpha, NOW);
      if (u.type === UT.BOMBER || (u.type === UT.STEALTH && u.mk) || u.type === UT.CAS || (u.type === UT.FIGHTER && u.leg === 0)) { if (SEENAT.size > 300) SEENAT.clear(); SEENAT.set(u.id, { x: fl.x, y: fl.y, a: fl.a, v: u.speed * 10, mk: u.mk }); }
      if (G.Abschuss) G.Abschuss.show(u, fl.x, fl.y, fl.a, alpha);
      if (u.job === 'cap' && u.loit > 0 && !u.dogE && G.Krieg) G.Krieg.support(ctx, g, u, fl, z, ox, oy, NOW, dpr);
      if (fl.lap >= 0 && G.Krieg) G.Krieg.strafe(ctx, g, u, fl, z, ox, oy, NOW);
      RL.plane(ctx, g, u, (fl.x + 0.5) * z + ox, (fl.y + 0.5) * z + oy, fl, zz, dpr, NOW, z);   // its way with curves, start and landing (src/06q_flug.js)
      return;
    }
    if (PIXEL) {
      // one of eight drawn directions, never turned; the shadow on the ground 6 art pixels down right
      const zz = z * (g.S || 1), u0 = pixU(zz), pl = PD.plane(u.type, PD.dir8(a)), far = zz <= 1.2;
      PD.blit(ctx, pl.shadow, null, x + 6 * u0, y + 6 * u0, u0, dpr, false, far);
      PD.blit(ctx, pl.pix, p, x, y, u0, dpr, false, far);
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.beginPath();
    if (u.type === UT.STEALTH) { ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, s); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.6, -s); ctx.closePath(); }
    else { ctx.moveTo(s, 0); ctx.lineTo(-s * 0.2, s * 0.15); ctx.lineTo(-s * 0.4, s * 0.85); ctx.lineTo(-s * 0.6, s * 0.85); ctx.lineTo(-s * 0.5, s * 0.15); ctx.lineTo(-s, s * 0.35); ctx.lineTo(-s, -s * 0.35); ctx.lineTo(-s * 0.5, -s * 0.15); ctx.lineTo(-s * 0.6, -s * 0.85); ctx.lineTo(-s * 0.4, -s * 0.85); ctx.lineTo(-s * 0.2, -s * 0.15); ctx.closePath(); }
    ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#0b1016'; ctx.stroke();
    ctx.restore();
  }
  const TRAIL_SMOKE = [], TRAIL_GLOW = {}, RIB = new Float64Array(46);
  for (let i = 0; i <= 22; i++) { const f = i / 22; TRAIL_SMOKE.push('rgba(232,235,240,' + (0.07 + 0.5 * f * f).toFixed(3) + ')'); }
  function trailGlow(col, i) {
    let a = TRAIL_GLOW[col];
    if (!a) { a = TRAIL_GLOW[col] = []; for (let k = 0; k <= 22; k++) a.push('rgba(' + col + ',' + Math.max(0, (k / 22 - 0.8) * 3.6).toFixed(3) + ')'); }
    return a[i];
  }
  // A rocket start (29.11.2026): a short flash, then smoke that rises from the launcher as a
  // column, widens and fades. `t`: seconds since the start (0 to 3), `big`: size.
  const PLUME = []; for (let i = 0; i <= 20; i++) PLUME.push('rgba(238,240,244,' + (0.6 * i / 20).toFixed(3) + ')');
  function launchPlume(ctx, x, y, z, t, big, sea, ty, a) {
    if (RL) { RL.plume(ctx, x, y, z, t, big, sea, ty, a); return; }
    const r = within(z * 1.9, 6, 15) * big, k = t / 3, e = 1 - (1 - k) * (1 - k);
    for (let i = 0; i < 4; i++) {
      const h = r * (0.2 + i * 0.9) * (0.4 + 0.6 * e), pr = r * (0.55 + 0.18 * i) * (0.6 + 0.7 * e);
      const a = (1 - k) * (1 - i * 0.18);
      ctx.beginPath(); ctx.arc(x + (i % 2 ? 1 : -1) * r * 0.15 * e, y - h, pr, 0, 6.2832);
      ctx.fillStyle = PLUME[Math.max(0, Math.round(a * 20))]; ctx.fill();
    }
    if (t < 0.35) {
      const q = 1 - t / 0.35;
      ctx.beginPath(); ctx.arc(x, y, r * (0.9 + 0.6 * (1 - q)), 0, 6.2832);
      ctx.fillStyle = 'rgba(255,214,140,' + (0.8 * q).toFixed(3) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,252,236,' + q.toFixed(3) + ')'; ctx.fill();
    }
  }
  View.launchPlume = launchPlume;
  // What flies low, with the economy of «Rework»: a hyper sonic one pushes a glowing cone of air before it; one that goes for a
  // ship skims the water and throws up spray behind it
  function lowFly(ctx, g, u, x, y, a, gx, gy, zz, now, sec) {   // sec: seconds since the start, the cone needs speed
    const up = Math.min(1, Math.max(0, (sec - 1) / 1.2)), c = Math.cos(a), s = Math.sin(a), L = Math.max(9, 1.35 * zz);
    if (up > 0 && u.agm === undefined && g.has(u.owner, 'hyper')) {
      const f = up * (0.8 + 0.2 * Math.sin(now / 31)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const d of [1, -1]) for (const [w, o] of [[0.16, 0.25], [0.05, 0.8]]) { ctx.strokeStyle = 'rgba(255,170,110,' + (o * f).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, L * w); ctx.beginPath(); ctx.moveTo(x + c * L * 0.62, y + s * L * 0.62); ctx.quadraticCurveTo(x + c * L * 0.2 - s * d * L * 0.3, y + s * L * 0.2 + c * d * L * 0.3, x - c * L * 0.9 - s * d * L * 0.55, y - s * L * 0.9 + c * d * L * 0.55); ctx.stroke(); }
      ctx.restore(); RL.soft(ctx, 'glow', x + c * L * 0.5, y + s * L * 0.5, L * 0.6 * f, 0.8); ctx.globalAlpha = 1;
    }
    if (u.dmg && zz > 4) { for (let i = 0; i < 7; i++) { const q = i / 7, o = ((now / 60 + i * 7) | 0) % 9 / 9 - 0.5; RL.soft(ctx, 'foam', gx - c * L * (0.5 + 2.6 * q) - s * o * L * 0.25, gy - s * L * (0.5 + 2.6 * q) + c * o * L * 0.25, L * (0.13 + 0.22 * q), 0.55 * (1 - q)); } ctx.globalAlpha = 1; }
  }
  // «Rework» (src/04f_waffen.js): what was ordered: the place a field's fighters circle over; how far a picked ship with
  // land missiles reaches and what it fires at
  View.prototype.drawTasks = function (ctx, g, h, sel, pick, z, ox, oy) {
    // a jet is aimed: the circle its radar will cover there, what flies into it is shot at (src/04o_flotte.js)
    const gh = this.ghost, E = EL() ? G.Linien : null; if (gh && gh.watch > 0 && E) E.ring(ctx, (gh.tile % g.W + 0.5) * z + ox, (((gh.tile / g.W) | 0) + 0.5) * z + oy, gh.watch * z, 'own', { fill: 0.08 });
    else if (gh && gh.watch > 0) { ctx.beginPath(); ctx.arc((gh.tile % g.W + 0.5) * z + ox, (((gh.tile / g.W) | 0) + 0.5) * z + oy, gh.watch * z, 0, 6.2832); ctx.setLineDash([]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(150,215,255,0.8)'; ctx.stroke(); ctx.fillStyle = 'rgba(150,215,255,0.1)'; ctx.fill(); }
    // a plane is aimed: what it can be sent at in reach, with corners round it; the one under the pointer in gold (src/07l_hangar.js)
    if (gh && gh.silo && G.Hangar && G.isPlane(gh.type) && gh.type !== UT.CAS && G.isField(gh.silo)) {
      const gx = gh.tile % g.W, gy = (gh.tile / g.W) | 0, s = within(z * 2.4 * (g.S || 1), 15, 26), c = s * 0.5; let on = null; ctx.setLineDash([]); ctx.beginPath();
      const box = function (x, y, a) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + i * a, y + j * (a - c)); ctx.lineTo(x + i * a, y + j * a); ctx.lineTo(x + i * (a - c), y + j * a); } };
      for (const e of G.Hangar.marks(g, h, gh.silo, gh.type, this.siloMk || g.fieldMk(gh.silo, gh.type))) { const x = (e[0] + 0.5) * z + ox, y = (e[1] + 0.5) * z + oy; if (Math.abs(e[3].x - gx) < 1.5 && Math.abs(e[3].y - gy) < 1.5) { on = [x, y]; continue; } if (x > -s && y > -s && x < this.cw + s && y < this.ch + s) box(x, y, s); }
      if (E) { ctx.lineCap = 'butt'; E.rim(ctx, 'foe', 0.95, 1.5); } else { ctx.strokeStyle = 'rgba(20,10,10,0.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#ff9a80'; ctx.lineWidth = 2; ctx.stroke(); }
      if (on && E) { E.box(ctx, on[0], on[1], s * 1.5, 'gold', 1, 1.8); E.aim(ctx, on[0], on[1], s * 0.8, 'gold'); }
      else if (on) { ctx.beginPath(); box(on[0], on[1], s * 1.6); ctx.strokeStyle = 'rgba(20,10,10,0.7)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3; ctx.stroke(); }
    }
    // the foreign plane that is picked, and where the own jet would meet it; the own jets on their way to one (src/04za_abfang.js)
    const pm = this.pinMark, where = G.Flug ? G.Flug.seen : function (u) { return u; };
    const line = function (a, b, tone, css) { const A = [(a.x + 0.5) * z + ox, (a.y + 0.5) * z + oy], B = [(b.x + 0.5) * z + ox, (b.y + 0.5) * z + oy]; if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 30) return B; if (E) E.way(ctx, [A, B], tone, 0.8, { cut: 12 }); else { ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.setLineDash([6, 6]); ctx.lineWidth = 1.6; ctx.strokeStyle = css; ctx.stroke(); ctx.setLineDash([]); } return B; };
    const spot = function (x, y, r, tone, css) { if (E) { E.aim(ctx, x, y, r, tone); return; } ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.strokeStyle = 'rgba(20,10,10,0.6)'; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = css; ctx.lineWidth = 2; ctx.stroke(); };
    if (!g.jagd) for (const u of g.nukes) if (u.duel === 1 && u.active && u.owner === h && !u.leg && u.target && u.target.active && !(G.fogHides && G.fogHides(g, u.target))) { const B = line(where(u), where(u.target), 'own', 'rgba(150,215,255,0.8)'); if (!pm || pm.u !== u.target) spot(B[0], B[1], 13, 'foe', '#ff9a80'); }
    if (pm && pm.a && pm.u.active) {
      const t = where(pm.u); spot((t.x + 0.5) * z + ox, (t.y + 0.5) * z + oy, 17, 'foe', '#ff9a80');
      if (pm.a.ok && !pm.on) { const B = line(pm.a.f, pm.a, 'own', 'rgba(150,215,255,0.8)'); ctx.beginPath(); ctx.arc(B[0], B[1], 5, 0, 6.2832); ctx.fillStyle = pm.a.drop ? '#ffd75e' : '#8fd6ff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(15,20,25,0.8)'; ctx.stroke(); }
    }
    if (!g.jagd) for (const u of g.nukes) if (u.active && u.job === 'cap' && u.owner === h && !u.leg && !(u.delay > 0)) {   // a jet on patrol: how far its radar sees
      const r = g.radarOf(h, u.type, u.mk) * z, x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy; if (x < -r || y < -r || x > this.cw + r || y > this.ch + r) continue;
      if (E) { E.ring(ctx, x, y, r, 'own', { fill: 0.05, soft: true, a: 1 }); continue; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.setLineDash([]); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(150,215,255,0.7)'; ctx.stroke(); ctx.fillStyle = 'rgba(150,215,255,0.07)'; ctx.fill();
    }
    let at = null; if (h.cnt[UT.CAS]) for (const u of g.nukes) if (u.active && u.type === UT.CAS && u.owner === h && !u.leg && !(u.delay > 0)) {   // A-10s: what they cover (a pair: one circle)
      if (at && at.dx === u.dx && at.dy === u.dy && !at.leg) continue; at = u;
      const r = g.casR(u.owner) * z, x = (u.dx + 0.5) * z + ox, y = (u.dy + 0.5) * z + oy; if (x < -r || y < -r || x > this.cw + r || y > this.ch + r) continue;
      if (E) { E.ring(ctx, x, y, r, 'gold', { a: u.loit > 0 ? 0.8 : 0.5 }); continue; }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.setLineDash(u.loit > 0 ? [] : [5, 6]); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,196,92,.75)'; ctx.stroke();
    }
    const dash = function (x0, y0, x1, y1, col) { if (E) { const X = (x1 + 0.5) * z + ox, Y = (y1 + 0.5) * z + oy; E.way(ctx, [[(x0 + 0.5) * z + ox, (y0 + 0.5) * z + oy], [X, Y]], 'foe', 0.9, { cut: 14 }); E.aim(ctx, X, Y, 11, 'foe'); return; } ctx.beginPath(); ctx.moveTo((x0 + 0.5) * z + ox, (y0 + 0.5) * z + oy); ctx.lineTo((x1 + 0.5) * z + ox, (y1 + 0.5) * z + oy); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.6; ctx.strokeStyle = col; ctx.stroke(); };
    for (const u of h.units) {
      if (!u.active) continue;
      if (u.post >= 0 && G.isField(u)) {
        const x = u.post % g.W, y = (u.post / g.W) | 0, r = G.WAFFEN.cap.sup * g.S * g.reach; if (Math.abs((x + 0.5) * z + ox - this.cw / 2) > this.cw || Math.abs((y + 0.5) * z + oy - this.ch / 2) > this.ch) continue;
        if (E) { E.ring(ctx, (x + 0.5) * z + ox, (y + 0.5) * z + oy, r * z, 'own', { a: g.inWar(h) ? 0.8 : 0.4 }); continue; }
        ctx.beginPath(); ctx.arc((x + 0.5) * z + ox, (y + 0.5) * z + oy, r * z, 0, 6.2832); ctx.setLineDash([3, 7]); ctx.lineWidth = 1.6; ctx.strokeStyle = g.inWar(h) ? 'rgba(150,215,255,0.65)' : 'rgba(150,215,255,0.3)'; ctx.stroke();
      } else if (u.type === UT.WARSHIP && (u.id === sel || pick.has(u.id))) {   // its circles: sees, guns, missiles on land, is heard
        const X = (u.x + 0.5) * z + ox, Y = (u.y + 0.5) * z + oy, T = [], ring = function (r, col, d, name) { r *= z; if (r < 8) return; if (E) { E.ring(ctx, X, Y, r, E.rgb(name === 'sieht' ? 'own' : name === 'wird gehört' ? 'gold' : name === 'Landraketen' ? 'fire' : 'foe'), { soft: name === 'sieht', a: name === 'sieht' ? 1 : 0.85, name: name === 'sieht' ? 'Sicht' : name === 'wird gehört' ? 'hörbar' : name, at: -1.1 + 0.42 * T.length }); T.push(null); return; } ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.setLineDash(d); ctx.lineWidth = 1.8; ctx.strokeStyle = col; ctx.stroke(); T.push([r, col, name]); };
        ring(g.shipEye(u), 'rgba(150,215,255,0.65)', [3, 7], 'sieht'); if (G.SHIP_CLASS[u.cls || 0].range) ring(g.gunR(u), 'rgba(255,110,90,0.9)', [], u.cls === 2 ? 'Torpedos' : 'Geschütze');
        if (g.fitHas(u, 'land')) ring(g.landR(u), 'rgba(255,170,96,0.8)', [6, 6], 'Landraketen'); if (u.cls === 2) ring(g.heardR(u), 'rgba(255,226,120,0.9)', [2, 5], 'wird gehört');
        ctx.font = '600 12px "Barlow Condensed", "Arial Narrow", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.setLineDash([]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,15,22,.75)';
        if (!E) T.forEach(function (e, i) { const a = -1.57 + (i - (T.length - 1) / 2) * 0.42, tx = X + Math.cos(a) * e[0], ty = Y + Math.sin(a) * e[0]; ctx.strokeText(e[2], tx, ty); ctx.fillStyle = e[1]; ctx.fillText(e[2], tx, ty); });
        const t = u.aim && g.structAt.get(u.aim); if (t && t.active) dash(u.x, u.y, t.x, t.y, 'rgba(255,120,90,0.9)');
      }
    }
    ctx.setLineDash([]);
  };
  // «Rework»: a rocket on its arc from a hole in the ground. Its nose is on the way (CLB); what is still below the hole's
  // rim is not seen. The smoke is one ribbon along the same way, so it stands as a column and bends over with it
  const CLB = { g: 0, h: 0 }; let OXS = 0, OYS = 0, ALS = 0;   // (the origin and alpha of the missile drawn now, for G.Abschuss)
  View.prototype.drawTall = function (ctx, g, u, sx, sy, ex, ey, z, top, prog, hold, t, now) {
    const F = G.Flug, ty = u.type, zz = z * (g.S || 1), dx = ex - sx, dy = ey - sy,
      // a target straight below: the arc swings out to the side, else it would come down where it went up; back on the simulation's line before any defence meets it
      side = (dx < 0 ? -1 : 1) * Math.max(0, 0.26 * top * z - 0.25 * Math.abs(dx)) * within(dy / (top * z || 1), 0, 1),
      X = function (q) { F.climb(u, q, hold, CLB); const b = q > 0 && q < 0.46 ? Math.sin(Math.PI * Math.pow(q / 0.46, 1.8)) : 0; return sx + dx * CLB.g + side * CLB.h * b * b; }, Y = function (q) { F.climb(u, q, hold, CLB); return sy + dy * CLB.g - arcShape(q, false) * CLB.h * top * z; };
    const x = X(prog), y = Y(prog), up = sy + dy * CLB.g - y, d = 0.006, x1 = X(Math.min(1, prog + d)), y1 = Y(Math.min(1, prog + d)), x0 = X(Math.max(0, prog - d)), y0 = Y(Math.max(0, prog - d)); let a = Math.hypot(x1 - x0, y1 - y0) < 0.02 ? -Math.PI / 2 : Math.atan2(y1 - y0, x1 - x0);
    // its tail runs on the same way as its nose, so that it bends round with its smoke instead of turning on the spot
    const L = RL.rocketLen(ty, zz); if (up > L) { let q0 = Math.max(0, prog - 0.4), q1 = prog; for (let i = 0; i < 10; i++) { const q = (q0 + q1) / 2; if (Math.hypot(X(q) - x, Y(q) - y) > L) q0 = q; else q1 = q; } a = Math.atan2(y - Y(q1), x - X(q1)); }
    F.climb(u, prog, hold, CLB); if (G.Abschuss) G.Abschuss.show(u, (x - OXS) / z - 0.5, (y - OYS) / z - 0.5, a, ALS);
    if (MODEL < 0.5 && G.UnitSign) { G.UnitSign(ctx, G.UnitSign.kind(ty), u.owner, x, y, a, this.dpr); ctx.imageSmoothingEnabled = false; return; }
    const c = Math.cos(a), s = Math.sin(a), out = up > L * 0.8, bx = x - c * L, by = y - s * L, hgt = Math.min(1, up / (top * z || 1)), gx = sx + dx * CLB.g, gy = sy + dy * CLB.g;
    if (out) {   // the smoke, from the engine back; none out of the falling warhead
      const back = Math.min(prog, 0.42), n = 23, w = within(zz / 7, 0.7, 2.4) * (ty === UT.SRBM ? 0.7 : ty === UT.ATOM ? 1 : 1.25), al = 1 - within((prog - 0.5) / 0.25, 0, 1);
      if (al > 0) { for (let i = 0; i < n - 1; i++) { const q = prog - back * Math.pow(1 - i / (n - 1), 1.7); RIB[2 * i] = X(q); RIB[2 * i + 1] = Y(q); } let m = n - 1; while (m > 1 && (RIB[2 * m - 2] - bx) * c + (RIB[2 * m - 1] - by) * s > 0) m--; RIB[2 * m] = bx; RIB[2 * m + 1] = by; m++; RL.ribbon(ctx, RIB, m, 8 * w, 2.2 * w, 0.4 * al); RL.ribbon(ctx, RIB, m, 4 * w, 1.4 * w, 0.55 * al); }
      const r = L * 0.13 * (1 + hgt); ctx.beginPath(); ctx.ellipse(gx, gy, r * 1.9, r * 0.7, a, 0, 6.2832); ctx.fillStyle = 'rgba(0,0,0,' + (0.15 * within(up / L / 3 - 0.6, 0, 1) * Math.max(0, 1 - 2.5 * hgt)).toFixed(3) + ')'; ctx.fill();
      if (ty !== UT.SRBM) this.pillar(ctx, u, X, Y, prog, t, L, zz);
    }
    const burn = t < RL.COLD ? 0 : (prog < 0.42 ? 1 : Math.max(0, 1 - (prog - 0.42) / 0.12)) * Math.min(1, (t - RL.COLD) / 0.4);
    ctx.save(); if (up < L * 1.7) { const hr = L * 0.13; ctx.beginPath(); ctx.moveTo(sx - L * 4, sy - L * 6); ctx.lineTo(sx + L * 4, sy - L * 6); ctx.lineTo(sx + L * 4, sy); ctx.lineTo(sx + hr, sy); ctx.ellipse(sx, sy, hr, hr * 0.6, 0, 0, Math.PI); ctx.lineTo(sx - L * 4, sy); ctx.closePath(); ctx.clip(); }   // behind the round front edge of the hole
    RL.weapon(ctx, ty, u.owner, x - c * L * 0.5, y - s * L * 0.5, a, zz, 1, this.dpr, now, burn); ctx.restore(); ctx.imageSmoothingEnabled = false;
  };
  // the smoke of its first seconds: round billows left where its engine was, each swelling and drifting off on its own
  View.prototype.pillar = function (ctx, u, X, Y, prog, t, L, zz) {
    const sec = u.dist / u.speed / 10, c0 = RL.COLD; let px = 0, py = 0, n = 0;
    for (let te = c0 + 0.02; te < Math.min(t, 4.2) && n < 46; te += 0.03) {
      const age = t - te; if (age >= 5) { continue; }
      const q = prog - age / sec; if (q <= 0) continue; const x = X(q), y = Y(q), q1 = Math.min(1, q + 0.004); if (n && Math.abs(x - px) + Math.abs(y - py) < L * (0.1 + 0.011 * n)) continue;
      const a = Math.atan2(Y(q1) - y, X(q1) - x), bx = x - Math.cos(a) * L, by = y - Math.sin(a) * L; if (by > Y(0) - L * 0.06) continue; px = x; py = y; n++;   // (not while its tail is still down in the hole)
     
      const w = Math.sin(n * 12.99), v = Math.sin(n * 78.2), f = Math.min(1, age * 6) * Math.pow(1 - age / 5, 1.4) * Math.min(1, (4.2 - te) * 2);
      if (f > 0.01) RL.soft(ctx, 'white' + n % 3, bx + w * L * 0.05 * (1 + age) + L * 0.05 * age, by + v * L * 0.05, L * (0.12 + 0.17 * Math.sqrt(age)) * (1 + 0.2 * w), 0.62 * f);
    }
    ctx.globalAlpha = 1;
  };
  // «Rework»: a missile at one target (u.w: how it flies, G.Flug.shotAt; its picture R.shot, its hit R.strike)
  View.prototype.drawShot = function (ctx, g, u, z, ox, oy, alpha, now) {
    const F = G.Flug, S = g.S || 1, zz = z * S, p = F.shotK(g, u, alpha), o = F.shotAt(g, u, p, SHOT), X = function (q) { return (q.x + 0.5) * z + ox; }, Y = function (q) { return (q.y - q.h + 0.5) * z + oy; };
    const x = X(o), y = Y(o), gy = (o.y + 0.5) * z + oy, h = o.h * z, burn = o.burn, x0 = x, y0 = y;
    if (x < -120 || y < -160 || x > this.cw + 120 || y > this.ch + 160) return;
    const sec = p * u.dist / u.speed / 10; F.shotAt(g, u, Math.max(0, p - 0.012), o); const bx = X(o), by = Y(o); F.shotAt(g, u, Math.min(1, p + 0.012), o); const a = Math.atan2(Y(o) - by, X(o) - bx); if (G.Abschuss) G.Abschuss.show(u, (x0 - ox) / z - 0.5, (y0 - oy) / z - 0.5, a, alpha);
    if (MODEL < 0.5 && G.UnitSign) { G.UnitSign(ctx, G.UnitSign.kind(u.type), u.owner, x0, y0, a, this.dpr); ctx.imageSmoothingEnabled = false; return; }
    if (u.w === 4 && sec < 4) { F.shotAt(g, u, 0, o); launchPlume(ctx, X(o), Y(o), z, sec, 0.55, true, undefined, undefined); }
    if (u.w !== 2) {   // its smoke: thick from a booster, thin from a small engine, close over the water hardly any
      const back = Math.min(p, u.w === 4 ? 0.3 : u.w === 3 ? 0.22 : 0.12, (u.w === 4 ? 9 : 5) * S / u.dist), n = 23, w = within(zz / 7, 0.7, 2.4) * (u.w === 4 ? 0.6 : 0.36);
      for (let i = 0; i < n; i++) { F.shotAt(g, u, p - back * (1 - i / (n - 1)), o); RIB[2 * i] = X(o); RIB[2 * i + 1] = Y(o); }
      RL.ribbon(ctx, RIB, n, 5 * w, 1.4 * w, u.w === 1 ? 0.22 : 0.42);
    }
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(x0 + h * 0.5, gy + h * 0.25, Math.max(2, zz * 0.34), Math.max(1, zz * 0.12), a, 0, 6.2832); ctx.fillStyle = 'rgba(10,16,30,' + (0.34 / (1 + o.h / S)).toFixed(3) + ')'; ctx.fill();
    if (u.w === 1 && p > 0.12 && p < 0.88) lowFly(ctx, g, u, x0, y0, a, x0, gy, zz, now, 0);
    RL.shot(ctx, u.w, u.owner, x0, y0, a, zz, 1 + 0.05 * o.h / S, this.dpr, now, burn);
    ctx.imageSmoothingEnabled = false;
  };
  const NOOFF = [0, 0];
  View.prototype.drawMissile = function (ctx, g, u, z, ox, oy, alpha, now) {
    if (G.isPlane(u.type)) { drawPlane(ctx, g, u, z, ox, oy, alpha, this.dpr, [this.cw, this.ch]); return; }
    if (u.agm === undefined) this.drawImpact(ctx, g, u, z, ox, oy);   // (one missile at one target: no circle)
    if (u.delay > 0) return;
    if (u.w && RL) { this.drawShot(ctx, g, u, z, ox, oy, alpha, now); return; }
    const ty = u.type, away = (u.prog * u.dist / u.speed + alpha) / 10, sl = RL && ty !== UT.WARHEAD ? G.Flug.rocket(g, u, (u.prog * u.dist / u.speed + alpha) / 10) : null, hold = sl ? sl.hold || 0 : 0;   // seconds since the start; the silo's hole it leaves
    const tall = sl && (ty === UT.ATOM || ty === UT.HYDRO || ty === UT.MIRV || ty === UT.SRBM);   // stands up straight out of its hole (G.Flug.climb)
    let prog = Math.min(1, u.prog + alpha * u.speed / u.dist); if (sl && !tall) prog = Math.max(0, G.Flug.rise(u, prog, hold));
    if (hold && away < hold) return;   // (the submarine comes up first)
    const liftMax = liftTop(u), low = G.lowFly(ty);
    const col = ty === UT.ATOM ? '255,86,64' : ty === UT.HYDRO ? '255,150,40' : ty === UT.CRUISE || G.LANG_WEAPON(ty) ? '110,215,255' : '206,120,255';
    const sx = (u.sx + (sl ? sl.x : 0) + 0.5) * z + ox, sy = (u.sy + (sl ? sl.y : 0) + 0.5) * z + oy;
    const eo = RL && G.Abschuss && ty !== UT.WARHEAD ? G.Abschuss.off(g, u.dx, u.dy) : NOOFF, ex = (u.dx + eo[0] + 0.5) * z + ox, ey = (u.dy + eo[1] + 0.5) * z + oy; OXS = ox; OYS = oy; ALS = alpha;
    if (Math.max(sx, ex) < -80 || Math.min(sx, ex) > this.cw + 80 || Math.max(sy, ey) < -200 || Math.min(sy, ey) > this.ch + 80) return;
    const steps = ty === UT.WARHEAD ? 6 : 22;
    let x = sx, y = sy;
    // «Langes Spiel» (29.11.2026): the start at the silo, a flash and a column of smoke that stays a
    // few seconds; worked out from how long it has flown, nothing kept
    if (ARC && ty !== UT.WARHEAD) { const tl = away - hold; if (tl < (RL ? 7 : 3)) launchPlume(ctx, sx, sy, z, tl, ty === UT.HYDRO || ty === UT.MIRV ? 1.5 : ty === UT.ATOM ? 1.25 : u.agm !== undefined ? 0.45 : 1, u.agm === undefined && g.map.land && !g.map.land[Math.round(u.sy) * g.W + Math.round(u.sx)], g.eco ? ty : undefined, g.eco ? Math.atan2(ey - sy, ex - sx) : undefined); }
    if (tall) { this.drawTall(ctx, g, u, sx, sy, ex, ey, z, liftMax, prog, hold, away - hold, now); return; }
    if (ty === UT.WARHEAD) {
      ctx.beginPath(); ctx.moveTo(sx, sy);
      for (let i = 1; i <= steps; i++) {
        const q = prog * i / steps;
        x = sx + (ex - sx) * q; y = sy + (ey - sy) * q - arcShape(q, low) * liftMax * z;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(' + col + ',0.5)'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      if (RL) {   // one clean ribbon of smoke over the last part of its way, widening and gone at its end
        const eco = g.eco && ty === UT.CRUISE, q0 = Math.max(0, prog - (eco ? Math.min(0.4, 9 * (g.S || 1) / u.dist) : low ? 0.4 : 0.5)), n = 23, w = (eco ? 0.5 : 1) * within(z * (g.S || 1) / 7, 0.7, 2.6) * (ty === UT.HYDRO || ty === UT.MIRV ? 1.4 : ty === UT.ATOM ? 1.2 : 1);
        for (let i = 0; i < n; i++) { const q = q0 + (prog - q0) * i / (n - 1); RIB[2 * i] = x = sx + (ex - sx) * q; RIB[2 * i + 1] = y = sy + (ey - sy) * q - arcShape(q, low) * liftMax * z; }
        RL.ribbon(ctx, RIB, n, 7 * w, 1.6 * w, 0.42); RL.ribbon(ctx, RIB, n, 3 * w, 1.1 * w, 0.6);
      }
      // The trail is smoke, not a drawn line: it thins out and fades the older it is, and only
      // the last stretch behind the engine still glows in the colour of the weapon.
      ctx.lineCap = 'round';
      let px = sx, py = sy;
      if (!RL) for (let i = 1; i <= steps; i++) {
        const f = i / steps, q = prog * f;
        x = sx + (ex - sx) * q; y = sy + (ey - sy) * q - arcShape(q, low) * liftMax * z;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y);
        ctx.strokeStyle = TRAIL_SMOKE[i];   // colours made once (29.11.2026), no new strings per missile and frame
        ctx.lineWidth = (0.8 + 2.6 * (1 - f) + (f > 0.9 ? 0.6 : 0)) * (RL ? within(z / 7, 0.7, 2.6) : 1); ctx.stroke();
        if (f > 0.8 && !RL && !(PIXV && !PIXEL)) { ctx.strokeStyle = trailGlow(col, i); ctx.lineWidth = 1.6; ctx.stroke(); }
        px = x; py = y;
      }
      ctx.lineCap = 'butt';
      // its shadow runs along the ground below, so the height of the arc can be read
      const gx = sx + (ex - sx) * prog, gy = sy + (ey - sy) * prog, hgt = arcShape(prog, low);
      ctx.beginPath(); ctx.ellipse(gx, gy, 3 + 2.5 * hgt, 1.6 + 1.2 * hgt, 0, 0, 6.2832);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.3 - 0.16 * hgt).toFixed(3) + ')'; ctx.fill();
    }
    // pixel style (doku/stil.md, 06g_pixarms.js): each weapon its own picture in 8 drawn directions
    // along the arc, with its shadow on the ground below
    if (RL) {
      const a = ty === UT.WARHEAD ? Math.atan2(ey - sy - arcSlope(prog, low) * liftMax * z, ex - sx) : Math.atan2((ey - sy) - arcSlope(prog, low) * liftMax * z, ex - sx);
      if (G.Abschuss) G.Abschuss.show(u, (x - ox) / z - 0.5, (y - oy) / z - 0.5, a, alpha);
      // the engine burns on the way up (a cruise missile's all the way), then the warhead falls
      if (g.eco && low && MODEL > 0.5) lowFly(ctx, g, u, x, y, a, sx + (ex - sx) * prog, sy + (ey - sy) * prog, z * (g.S || 1), now, away);
      const burn = low ? 0.75 : ty === UT.WARHEAD ? 0 : prog < 0.42 ? 1 : Math.max(0, 1 - (prog - 0.42) / 0.12);
      if (MODEL < 0.5 && G.UnitSign) { G.UnitSign(ctx, G.UnitSign.kind(ty), u.owner, x, y, a, this.dpr); ctx.imageSmoothingEnabled = false; return; }
      RL.weapon(ctx, ty, u.owner, x, y, a, z * (g.S || 1), 1 + 0.16 * arcShape(prog, low) * (low ? 0.4 : 1), this.dpr, now, burn, sl && away - hold < 3.4 ? 0.3 + 0.7 * G.Flug.smooth((away - hold) / 3.4) : 1);   // (27.12.2026: it does not swell any more; it stands on its tail first, so it is seen short from above, and lies over slowly)
      ctx.imageSmoothingEnabled = false;
      return;
    }
    if (PIXEL && G.PixArms && G.PixArms.has(ty)) {
      const zz = z * (g.S || 1), u0 = pixU(zz), far = zz <= 1.2;
      const a8 = PD.dir8(ty === UT.WARHEAD ? Math.atan2(y - sy, x - sx) : Math.atan2((ey - sy) - arcSlope(prog, low) * liftMax * z, ex - sx));
      const pic = G.PixArms.arm(ty, a8);
      const gx = sx + (ex - sx) * prog, gy = sy + (ey - sy) * prog;
      PD.blit(ctx, pic.shadow, null, gx, gy, u0, this.dpr, false, far);
      PD.blit(ctx, pic.pix, u.owner, x, y, u0, this.dpr, false, far);
      return;
    }
    if (PIXV && G.UnitSign) { G.UnitSign(ctx, G.UnitSign.kind(ty), u.owner, x, y, ty === UT.WARHEAD ? Math.atan2(y - sy, x - sx) : Math.atan2((ey - sy) - arcSlope(prog, low) * liftMax * z, ex - sx), this.dpr); return; }
    if (ty === UT.WARHEAD) {
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.2832);
      ctx.fillStyle = 'rgb(' + col + ')'; ctx.fill();
      return;
    }
    // the nose points along the arc it is flying
    const ang = Math.atan2((ey - sy) - arcSlope(prog, low) * liftMax * z, ex - sx);
    const flick = 0.5 + 0.5 * Math.sin(now / 38 + u.id);
    // higher up it is nearer to the eye: it grows towards the top of the arc
    const up = 1 + 0.35 * arcShape(prog, low) * (ty === UT.CRUISE ? 0.3 : 1);
    const blink = (now + u.id * 137) % 620 < 150;
    if (NEWLOOK && G.LANG_WEAPON(ty)) weaponHead(ctx, x, y, ang, within(z * 4.4, 13, 24) * up, ty, flick, now);
    else if (ty === UT.CRUISE || G.LANG_WEAPON(ty)) rocket(ctx, x, y, ang, within(z * (ty === UT.THERMO ? 4.8 : 4.2), 13, 24) * up, col, 0, flick, blink);
    else if (ty === UT.ATOM) rocket(ctx, x, y, ang, within(z * 3.6, 12, 20) * up, col, 1, flick, blink);
    else if (ty === UT.HYDRO) rocket(ctx, x, y, ang, within(z * 4.6, 15, 27) * up, col, 2, flick, blink);
    else rocket(ctx, x, y, ang, within(z * 5, 16, 30) * up, col, 2, flick, blink);      // the MIRV carrier
  };

  // ?grafik=neu: the blast of a conventional weapon, so it is never mistaken for an atom bomb (no
  // white flash, no big fireball): cruise and short-range missile a small sharp blast with sparks;
  // cluster bomb many small pops scattered over the area; bunker buster a narrow column of dust and
  // a small deep flash; thermobaric bomb an orange wave rolling out; the bomber's explosive bombs a
  // row of blasts along its way.
  View.prototype.drawWeaponBoom = function (ctx, f, x, y, z, k, e) {
    const R0 = Math.max(6, f.r * z), seed = (f.x * 73 + f.y * 151) | 0, heat = 1 - k;
    const rnd = function (i) { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    const pop = function (px, py, r, a) {
      ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fillStyle = 'rgba(255,190,90,' + (0.85 * a).toFixed(3) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, r * 0.45, 0, 6.2832); ctx.fillStyle = 'rgba(255,248,220,' + a.toFixed(3) + ')'; ctx.fill();
    };
    if (f.t === UT.CLUSTER) {
      for (let i = 0; i < 18; i++) {
        const t0 = rnd(i) * 0.5, kk = (k - t0) / 0.4;
        if (kk <= 0 || kk >= 1) continue;
        const a = rnd(i + 30) * 6.2832, d = Math.sqrt(rnd(i + 60)) * R0;
        pop(x + Math.cos(a) * d, y + Math.sin(a) * d, within(z * 1.4, 3, 9) * (0.5 + kk), 1 - kk);
      }
    } else if (f.t === UT.BUNKER) {
      const w = within(z * 2, 5, 16);
      ctx.fillStyle = 'rgba(150,130,105,' + (0.7 * heat).toFixed(3) + ')';
      ctx.fillRect(x - w / 2 * (1 + k), y - R0 * 2.2 * e, w * (1 + k), R0 * 2.2 * e);
      if (k < 0.3) pop(x, y, within(z * 2.2, 5, 14), 1 - k / 0.3);
      ctx.beginPath(); ctx.ellipse(x, y, R0 * (0.4 + e), R0 * (0.2 + 0.5 * e), 0, 0, 6.2832); ctx.strokeStyle = 'rgba(190,170,140,' + (0.8 * heat).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
    } else if (f.t === UT.THERMO) {
      const fr = R0 * (0.3 + 0.9 * e);
      const gr = ctx.createRadialGradient(x, y, fr * 0.6, x, y, fr);
      gr.addColorStop(0, 'rgba(255,140,40,0)'); gr.addColorStop(0.75, 'rgba(255,120,30,' + (0.75 * heat).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.beginPath(); ctx.arc(x, y, fr, 0, 6.2832); ctx.fillStyle = gr; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, fr * 0.55, 0, 6.2832); ctx.fillStyle = 'rgba(255,110,30,' + (0.35 * heat).toFixed(3) + ')'; ctx.fill();
    } else if (f.bombs) {
      for (let i = 0; i < 5; i++) {
        const t0 = i * 0.1, kk = (k - t0) / 0.45;
        if (kk <= 0 || kk >= 1) continue;
        pop(x + (i - 2) * R0 * 0.55, y + (rnd(i) - 0.5) * R0 * 0.4, within(z * 2, 4, 12) * (0.6 + kk), 1 - kk);
      }
    } else {
      // cruise or short-range missile
      if (k < 0.45) pop(x, y, within(z * 2.6, 6, 18) * (0.5 + e), 1 - k / 0.45);
      for (let i = 0; i < 10; i++) {
        const a = rnd(i) * 6.2832, d = R0 * 1.2 * e * (0.5 + rnd(i + 9));
        ctx.fillStyle = 'rgba(255,200,110,' + heat.toFixed(3) + ')'; ctx.fillRect(x + Math.cos(a) * d - 1, y + Math.sin(a) * d - 1, 2, 2);
      }
      ctx.beginPath(); ctx.arc(x, y, R0 * (0.3 + e), 0, 6.2832); ctx.strokeStyle = 'rgba(255,230,190,' + (0.6 * heat).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  };
  // A warship that is destroyed: white flash, fireball, shock ring, a second blast from the magazine,
  // burning debris thrown out in an arc and a column of smoke. Every part is driven by k (0..1).
  View.prototype.drawShipBoom = function (ctx, f, x, y, z, k) {
    const u = within(z * 4.5, 16, 40), seed = (f.x * 73 + f.y * 151) | 0;
    const rnd = function (i) { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
    // smoke first, so the fire is on top of it
    for (let i = 0; i < 7; i++) {
      const t0 = 0.12 + i * 0.05, kk = (k - t0) / (1 - t0);
      if (kk <= 0) continue;
      const sx = x + (rnd(i) - 0.5) * u * 1.4, sy = y - kk * u * (1.4 + rnd(i + 9)), r = u * (0.35 + 0.8 * kk);
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(52,56,62,' + (0.5 * (1 - kk)).toFixed(3) + ')'; ctx.fill();
    }
    // main blast
    if (k < 0.5) {
      const kk = k / 0.5, e = kk * (2 - kk), r = u * (0.5 + 1.5 * e);
      if (kk < 0.25) {
        ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 6.2832);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - kk / 0.25)).toFixed(3) + ')'; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,140,40,' + (0.85 * (1 - kk)).toFixed(3) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,236,160,' + (0.95 * (1 - kk)).toFixed(3) + ')'; ctx.fill();
    }
    // magazine goes up a moment later
    if (k > 0.14 && k < 0.6) {
      const kk = (k - 0.14) / 0.46, e = kk * (2 - kk), r = u * (0.4 + 1.1 * e);
      ctx.beginPath(); ctx.arc(x + u * 0.5, y - u * 0.2, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,170,60,' + (0.8 * (1 - kk)).toFixed(3) + ')'; ctx.fill();
      ctx.beginPath(); ctx.arc(x + u * 0.5, y - u * 0.2, r * 0.45, 0, 6.2832);
      ctx.fillStyle = 'rgba(255,250,220,' + (0.95 * (1 - kk)).toFixed(3) + ')'; ctx.fill();
    }
    // shock ring on the water
    ctx.beginPath(); ctx.ellipse(x, y, u * (0.6 + 3.2 * k), u * (0.35 + 1.8 * k), 0, 0, 6.2832);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 2.5 * (1 - k) + 0.5; ctx.stroke();
    // burning debris on arcs
    for (let i = 0; i < 14; i++) {
      const ang = rnd(i + 20) * 6.2832, sp = u * (1.2 + 2.6 * rnd(i + 40)), kk = Math.min(1, k * 1.25);
      const dx = Math.cos(ang) * sp * kk, dy = Math.sin(ang) * sp * 0.55 * kk - Math.sin(Math.PI * kk) * u * (0.8 + 1.4 * rnd(i + 60));
      ctx.globalAlpha = Math.max(0, 1 - kk);
      ctx.fillStyle = i % 3 ? '#ffb347' : '#3c4048';
      const sz = Math.max(1.5, u * (0.1 + 0.12 * rnd(i + 80)));
      ctx.fillRect(x + dx - sz / 2, y + dy - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  };

  // 25.12.2026 («orange flashes all over the map, in the fog too»): what an effect in the fog looks like.
  // 0: in sight, drawn; 1: just beyond the edge of sight (about a cell of the net), drawn small and faint; 2: not at all.
  // Atom bombs, coins of your own and what is aimed at your land are always seen.
  function fogFx(g, f) {
    if (f.by !== undefined && g.human && (f.by === g.human.id || f.p === g.human.id)) return 0;   // what the own fighter hits, or the own bomber: its pilot tells
    if (!g.lang || !FOG || !g.human || f.k === 'text' || f.k === 'coin' || f.mine || (f.k === 'boom' && (f.beam || f.t === UT.ATOM || f.t === UT.HYDRO || f.t === UT.WARHEAD))) return 0;
    const W = g.W, H = g.H, at = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && fogSeen(g, Math.floor(y) * W + Math.floor(x)); };
    if (at(f.x, f.y) || (f.tx !== undefined && at(f.tx, f.ty))) return 0;
    if (f.k !== 'shipboom' && f.k !== 'boom') return 2;
    const r = 1.5 * G.POST.cell;
    for (let i = 0; i < 8; i++) if (at(f.x + r * Math.cos(i * 0.7854), f.y + r * Math.sin(i * 0.7854))) return 1;
    return 2;
  }
  // The effects of src/06m_real.js; false: this one is drawn as before.
  View.prototype.drawFxReal = function (ctx, g, f, x, y, z, k, ms, now) {
    const zz = z * (g.S || 1), dim = f.fog === 1 ? 0.6 : 1, seed = (f.x * 73 + f.y * 151) | 0, m = f.k === 'boom' ? 4 * f.r * z + 60 : f.k === 'crash' ? 20 * zz + 60 : 6 * zz + 40;
    if (f.k !== 'boom' && f.k !== 'shipboom' && f.k !== 'pop' && f.k !== 'muzzle' && f.k !== 'tracer' && f.k !== 'flag' && f.k !== 'launch' && f.k !== 'crash' && f.k !== 'burst' && f.k !== 'shiphit') return false;
    if (f.k === 'burst') { const M = m + Math.max(300, 24 * (g.S || 1) * z); if (x > -M && y > -M && x < this.cw + M && y < this.ch + M) { if (f.n && f.at0 === undefined) { f.at0 = 1; const q = SEENAT.get(f.n); if (q && Math.hypot(q.x - f.tx, q.y - f.ty) < 40 * (g.S || 1)) { f.tx = q.x; f.ty = q.y; } } RL.burst(ctx, g, f, x, y, z, k, now, zz, this.dpr); } return true; }
    if (f.beam || f.sam || (f.k === 'pop' && f.air && f.pg !== undefined)) return false;
    if (x < -m || y < -m || x > this.cw + m || y > this.ch + m) return true;
    if (f.k === 'shiphit') { const w = shipAt(g, f); if (w) { x += (w.vx - f.x) * z; y += (w.vy - f.y) * z; } if (zz > 0.9) RL.strike(ctx, 1, x, y, within(zz * 1.5, 4, 46) * dim, ms / 1000, seed, Math.atan2(f.dy, f.dx)); return true; }
    if (f.k === 'boom' && G.Abschuss && !f.off) { f.off = G.Abschuss.off(g, f.x, f.y); } if (f.off) { x += f.off[0] * z; y += f.off[1] * z; }   // (on the building as it stands in the picture)
    if (f.k === 'boom') {
      if (f.w > 1) RL.strike(ctx, f.w, x, y, within(f.r * z * 0.9, 4, 80) * dim, ms / 1000, seed, 0);
      else if (f.t === UT.ATOM || f.t === UT.HYDRO || f.t === UT.WARHEAD) { const T = f.t === UT.HYDRO ? 6.5 : f.t === UT.ATOM ? 5 : 2.6; RL.nuke(ctx, x, y, f.r * z * (f.t === UT.WARHEAD ? 0.8 : 1), ms / 1000 * (f.t === UT.WARHEAD ? 1.6 : 1), T * (f.t === UT.WARHEAD ? 1.6 : 1), f.t === UT.HYDRO, this.cw, this.ch); }
      else if (f.t === UT.CLUSTER && !f.bombs && ((g.eco && !f.streu) || RL.stick(f.x, f.y, now))) return true;   // (a bomber's: its row of bombs shows it)
      else if (g.eco && (f.t === UT.CRUISE || f.t === UT.SRBM)) RL.impact(ctx, f.t, !!f.bombs, x, y, f.r * z * (f.bombs ? 1.1 : 0.75) * dim, ms / 1000, seed);
      else if (f.bombs) {   // a bomber's stick: a neat row along its flight, one after the other
        if (!f.row) f.row = RL.stick(f.x, f.y, now) || { h: 0, v: 0, L: 0, n: f.fat || (g.eco ? 4 : 7), lag: 0, fat: f.fat ? 1 : 0 };
        RL.bombs(ctx, x, y, f.row, z, ms / 1000, f.r * z, dim, seed, zz);
      } else if (f.t === UT.CLUSTER) {
        const n = 9, R0 = f.r * z;
        for (let i = 0; i < n; i++) { const t0 = i * 0.07, q = (k - t0) / (1 - n * 0.07); if (q <= 0 || q >= 1) continue; const s = Math.sin(seed + i * 12.9) * 43758.5, a = s - Math.floor(s); RL.blast(ctx, x + Math.cos(i * 2.4) * R0 * 0.75 * Math.sqrt(a), y + Math.sin(i * 2.4) * R0 * 0.75 * Math.sqrt(a), within(R0 * 0.3, 2.5, 36) * dim, q, seed + i, zz > 5 ? 6 : 0, false); }
      } else RL.blast(ctx, x, y, within(f.r * z * 0.75, 4, 90) * dim, k, seed, zz > 3 ? 12 : 0, false);
    } else if (f.k === 'shipboom') {
      // the ship itself, as it was shown last, breaks up (the effect only says where)
      if (!f.lost && ms < 400) for (let i = LOST.length - 1; i >= 0; i--) if (Math.abs(LOST[i].x - f.x) + Math.abs(LOST[i].y - f.y) < 2) { f.lost = LOST[i]; LOST.splice(i, 1); break; }
      const s = f.lost; if (s) { x = (s.vx + 0.5) * z + ox0(x, f, z); y = (s.vy + 0.5) * z + oy0(y, f, z); }
      RL.shipBoom(ctx, x, y, s ? s.va || 0 : f.a || 0, zz * dim, k, seed, this.dpr, s);
    }
    else if (f.k === 'pop') {
      if (f.hit && g.lang) {   // a hit on a ship: on its hull, and it stays there while the ship sails on
        if (f.on === undefined && f.sv) { f.on = null; for (const w of g.units) if (w.id === f.sv) { f.on = w.active && w.vx !== undefined ? w : null; break; } if (f.on) f.hull = hullOff(f.on, f.sh, zz, z); }
        if (f.on === undefined) { f.on = null; let b = 2.5 * (g.S || 1); for (const w of g.units) if (w.active && w.vx !== undefined && (w.type === UT.WARSHIP || w.type === UT.TRADE || w.type === UT.BOAT)) { const d = Math.abs(w.x - f.x) + Math.abs(w.y - f.y); if (d < b) { b = d; f.on = w; } } if (f.on) f.hull = (Math.abs(seed * 0.37) % 1 - 0.5) * R0L(f.on, zz) / z; }
        const w = f.on; if (w && w.active) { f.lx = w.vx + Math.cos(w.va || 0) * f.hull; f.ly = w.vy + Math.sin(w.va || 0) * f.hull; }
        else if (f.lx === undefined) { const q = f.sh && RL && G.Abschuss ? G.Abschuss.at(f.sh) : null; f.lx = q ? q.x : f.x; f.ly = q ? q.y : f.y; }   // (the ship is gone: where the shot was seen last)
        { const X0 = ox0(x, f, z), Y0 = oy0(y, f, z); x = (f.lx + 0.5) * z + X0; y = (f.ly + 0.5) * z + Y0; }
        if (zz > 0.9) RL.blast(ctx, x, y, f.big ? within(zz * 1.05, 3.5, 30) : within(zz * 0.5, 2, 13), k, seed, zz > 5 ? (f.big ? 11 : 5) : 0, false); return true;
      }
      if (f.hit || f.air !== undefined) { if (zz > 0.9) RL.blast(ctx, x, y, within(zz * 0.7, 2.5, 16), k, seed, zz > 6 ? 5 : 0, false); } else if (zz > 1.5) RL.splash(ctx, x, y, within(zz * 0.6, 2, 14), k); }
    else if (f.k === 'muzzle') {
      if (f.ship && f.ship.cls === 1) return true;   // (its missiles bring their own smoke, drawShipMissile)
      if (f.ship && !f.told) { f.told = true; RL.fired(f.ship, now); }
      if (zz < 2.5 || (f.ship && f.ship.cls === 2)) return true;
      let a = Math.atan2(f.ty - f.y, f.tx - f.x), mx = x, my = y;
      if (f.ship && f.ship.active) { gunTip(g, f.ship, z, ox0(x, f, z), oy0(y, f, z), f.tx, f.ty, TIP); a = TIP.a; mx = TIP.x; my = TIP.y; }
      RL.muzzle(ctx, mx, my, a, within(zz * 0.6, 2, 13), k, this.dpr, now);
    } else if (f.k === 'crash') {
      if (!f.from) f.from = SEENAT.get(f.id) || { x: f.x, y: f.y, a: Math.atan2(f.dy, f.dx), v: 10 * g.S };
      if (zz < 1.2) RL.blast(ctx, x, y, 3, Math.min(1, k * 2), seed, 0, false);
      else RL.wreck(ctx, f.t, g.players[f.p], f.from, ms / 1000, z, ox0(x, f, z), oy0(y, f, z), zz, this.dpr, f.id);
    } else if (f.aam) {   // (a fighter's missile is shown before it hits: G.Flug, `shot`)
    } else if (f.k === 'tracer') {
      // rounds of a flak or a jet: a few short bright dashes running to the target, no line across the map
      const dx = (f.tx - f.x) * z, dy = (f.ty - f.y) * z, d = Math.hypot(dx, dy) || 1, l = within(zz * 0.8, 3, 14) / d;
      if (f.slow || zz < 1.5) return true;
      ctx.lineCap = 'round'; ctx.lineWidth = within(zz * 0.1, 1, 2); ctx.strokeStyle = 'rgba(255,226,160,' + (0.9 * (1 - k * 0.6)).toFixed(3) + ')'; ctx.beginPath();
      for (let i = 0; i < 4; i++) { const q = k * 1.5 - i * 0.14; if (q > 0 && q < 1) { ctx.moveTo(x + dx * Math.max(0, q - l), y + dy * Math.max(0, q - l)); ctx.lineTo(x + dx * q, y + dy * q); } }
      ctx.stroke(); ctx.lineCap = 'butt';
    } else if (f.k === 'flag') {   // taken: a calm white ring instead of an orange one
      if (zz < 1.2) return true;
      ctx.beginPath(); ctx.arc(x, y, within(zz, 3, 16) * (0.4 + k), 0, 6.2832); ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
      if (f.amt && g.human && (f.of === g.human.id || f.by === g.human.id)) {   // what it cost, or brings (src/04w_warum.js)
        const bad = f.of === g.human.id, s = (bad ? '−' : '+') + G.fmt(f.amt); ctx.globalAlpha = Math.min(1, 2.5 * (1 - k)); ctx.font = '700 ' + within(zz * 2 + 9, 13, 20).toFixed(0) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(13,20,27,.8)'; ctx.strokeText(s, x, y - 12 - 16 * k); ctx.fillStyle = bad ? '#ff8a73' : '#ffd95a'; ctx.fillText(s, x, y - 12 - 16 * k); ctx.globalAlpha = 1;
      }
    }
    return true;
  };
  // the ship that stands where f struck, as long as it is there
  function shipAt(g, f) {
    if (f.on === undefined && f.sv) for (const w of g.units) if (w.id === f.sv && w.vx !== undefined) { f.on = w; break; }
    if (f.on === undefined) { f.on = null; let b = 3 * (g.S || 1); for (const w of g.units) if (w.active && w.vx !== undefined && (w.type === UT.WARSHIP || w.type === UT.TRADE || w.type === UT.TRANSPORT)) { const d = Math.abs(w.x - f.x) + Math.abs(w.y - f.y); if (d < b) { b = d; f.on = w; } } }
    return f.on && f.on.active ? f.on : null;
  }
  // where on the hull of ship w the shot `id` comes down: along it from its middle (fields), and that place as it is shown
  function hullOff(w, id, zz, z) { return id ? ((id * 0.37) % 1 - 0.5) * 0.9 * R0L(w, zz) / z : 0; }
  const HULL_AT = { x: 0, y: 0 };
  function hullAt(w, id, zz, z) { if (w.vx === undefined) { HULL_AT.x = w.x; HULL_AT.y = w.y; return HULL_AT; } const o = hullOff(w, id, zz, z), a = w.va || 0; HULL_AT.x = w.vx + Math.cos(a) * o; HULL_AT.y = w.vy + Math.sin(a) * o; return HULL_AT; }
  function R0L(u, zz) { return RL.len(RL.kind(u), zz) * 0.55; }
  function ox0(x, f, z) { return x - (f.x + 0.5) * z; }
  function oy0(y, f, z) { return y - (f.y + 0.5) * z; }
  const COIN_MAX = 30;
  // 25.12.2026: gold that comes in (a train, a trading ship, a cargo plane) in the pixel version: one clean
  // number, no coin. It jumps up with a flash and a few glints, stands still and solid, then goes quickly.
  // More gold at the same place while it stands is added to the same number, which jumps again and counts up,
  // so two sums never lie on each other. Always exactly what the game paid, nothing by chance.
  const PAY = { hold: 1150, out: 280, count: 260, pop: 240, join: 1150, max: 5000, rise: 20 };
  const PAY_CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  View.prototype.addPay = function (g, f, z, now) {
    for (const q of this.payList) {
      if (now - q.hit > PAY.join || now - q.t0 > PAY.max) continue;
      if (Math.abs(q.x - f.x) * z > 76 || Math.abs(q.y - f.y) * z > 26) continue;
      q.from = payNow(q, now); q.amt += f.amt; q.hit = now; q.n++;
      return;
    }
    if (this.payList.length >= COIN_MAX) this.payList.shift();
    this.payList.push({ x: f.x, y: f.y, amt: f.amt, from: f.amt, t0: now, hit: now, n: 0 });
  };
  function payNow(q, now) {
    const k = Math.min(1, (now - q.hit) / PAY.count);
    return q.from + (q.amt - q.from) * k * (2 - k);
  }
  View.prototype.drawPay = function (ctx, g, z, ox, oy, now) {
    const list = this.payList, near = z >= 1 && (!(g.lang && G.PixWorld) || G.PixWorld.artStage(G.PixWorld.K(g), z, this.dpr) <= 1);
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i], ms = now - q.hit, age = now - q.t0;
      if (ms > PAY.hold + PAY.out) { list.splice(i, 1); continue; }
      // it stands over the town, not on its houses
      const x = (q.x + 0.5) * z + ox, y0 = (q.y + 0.5) * z + oy - 10 - Math.min(96, z * 1.55);
      if (!near || x < -80 || y0 < -20 || x > this.cw + 80 || y0 > this.ch + 60) continue;
      const up = Math.min(1, age / 420), gone = Math.max(0, (ms - PAY.hold) / PAY.out);
      const y = y0 - PAY.rise * (1 - (1 - up) * (1 - up) * (1 - up)) - 8 * gone * gone, size = within(z * 0.3 + 17, 19, 27) + Math.min(4, q.n);
      const p = Math.min(1, ms / PAY.pop), amp = q.n ? 0.22 : 0.35;
      // a soft jump: grows a little too large, then settles
      const s = PAY_CALM ? 1 : (q.n ? 1 : Math.min(1, 0.4 + p * 1.8)) + amp * Math.sin(Math.PI * p) * (1 - p * 0.5);
      ctx.save();
      const al = 1 - gone; ctx.globalAlpha = al;
      if (!PAY_CALM && ms < 600) {   // small round glints that fly up and out and shrink
        const k = ms / 600, e = 1 - (1 - k) * (1 - k), n = 7 + Math.min(5, q.n);
        ctx.fillStyle = '#ffd95a';
        for (let j = 0; j < n; j++) {
          const a = -Math.PI * (0.08 + 0.84 * (j + 0.5) / n), d = size * (1.1 + (j * 5 % 4) * 0.2) * e, r = (j % 3 ? 1.7 : 2.4) * (1 - k);
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * 1.7, y - size * 0.35 + Math.sin(a) * d, r, 0, 6.2832); ctx.fill();
        }
      }
      ctx.translate(x, y - size * 0.35); ctx.scale(s, s);
      ctx.font = '700 ' + size.toFixed(1) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
      const label = '+' + G.fmt(Math.round(payNow(q, now))), b = size * 0.35;
      ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(20,14,4,.28)'; ctx.strokeText(label, 0, b + 1.5);   // a soft shadow
      ctx.lineWidth = 3; ctx.strokeStyle = '#3a2605'; ctx.strokeText(label, 0, b);
      const gr = ctx.createLinearGradient(0, b - size * 0.72, 0, b); gr.addColorStop(0, '#fff3b8'); gr.addColorStop(0.55, '#ffd23f'); gr.addColorStop(1, '#f5a623');
      ctx.fillStyle = ms < 80 ? '#ffffff' : gr; ctx.fillText(label, 0, b);
      ctx.restore();
    }
  };
  View.prototype.drawFx = function (ctx, g, z, ox, oy, now) {
    if (RL) G.Real.now = now;
    const cw = this.cw, ch = this.ch;
    while (g.fx.length) {
      const f = g.fx.shift();
      if (f.k === 'crash' && !RL) { f.k = 'pop'; f.air = 0; }   // (a bomber going down is drawn with «Rework» only)
      f.t0 = now; if (RL && G.Abschuss && g.eco) G.Abschuss.note(f, now);
      const pay = PIXEL && f.k === 'coin';   // (the pixel version shows its gold after the names: drawPay)
      if (!pay) this.fxList.push(f); else if (f.mine && f.amt) this.addPay(g, f, z, now);
      if (RL && G.Treffer && f.k === 'boom' && g.lang && fogFx(g, f) < 2) G.Treffer.boom(g, f, now);   // what it did to the buildings
      if (RL && G.Krater && f.k === 'boom' && g.lang && fogFx(g, f) < 2) G.Krater.boom(g, f);   // the crater it leaves
      if (RL && G.Kampf && f.aam && !fogFx(g, f)) G.Kampf.note(g, f, now);
      if (SPUR) SPUR.fx(f, g);   // round 14: whose coin was it (option «Blaue Spur», the trade routes)
      if (G.onFx) {
        const x = (f.x + 0.5) * z + ox, y = (f.y + 0.5) * z + oy;
        G.onFx(f, x > -40 && y > -40 && x < cw + 40 && y < ch + 40);
      }
    }
    const list = this.fxList, SAMFX = !!g.lang && (!PIXEL || !!RL);   // «Langes Spiel» without pixel style: rocket starts (drawSamLaunch)
    if (RL && G.Treffer && g.lang) { G.Treffer.see(g, now, hid); G.Treffer.draw(ctx, g, z, ox, oy, now, cw, ch, this.dpr, PW_U > 0 && MODEL > 0 ? PW_U : 0); }
    let coins = 0;
    for (let i = list.length - 1; i >= 0; i--) {
      const f = list[i]; if (f.t0 > now) continue; if (f.rec) G.Abschuss.place(f);   // (the shot is still on its way; then where it is seen)
      const dur = f.k === 'burst' ? (f.beam ? 1150 : f.w ? 3900 : 1900) : f.k === 'crash' ? RL.FALL * 1000 : f.aam ? 1 : f.k === 'shiphit' || f.amt && f.k === 'flag' ? 2600 : RL && f.k === 'shipboom' ? 3800 : RL && f.k === 'boom' && !f.beam ? (f.bombs ? 2600 : f.t === UT.HYDRO ? 6500 : f.t === UT.ATOM ? 5000 : f.t === UT.WARHEAD ? 2600 : 1700) : RL && f.k === 'pop' && f.air === undefined ? (f.big ? 1500 : 800) : RL && f.k === 'pop' ? 1100 : RL && f.sam === 1 ? 4500 : f.k === 'shipboom' ? 2000 : f.k === 'boom' ? (f.big ? 2600 : 1100) : f.k === 'text' ? 2500 : f.k === 'coin' ? 1500 : f.k === 'flag' ? 700 : f.k === 'muzzle' ? 170 : f.k === 'tracer' ? (f.slow ? 1400 : SAMFX && f.sam === 1 ? 1500 : 800) : f.air ? (SAMFX && ballistic(f.t) ? 1300 : 750) : 420, k = (now - f.t0) / dur;
      // the streak from the launcher to the bomb it hit: the smoke shows that now
      if (k >= 1 || (f.k === 'coin' && !f.mine) || (SAMFX && f.sam === 2)) { list.splice(i, 1); continue; }
      const x = (f.x + 0.5) * z + ox, y = (f.y + 0.5) * z + oy, e = k * (2 - k);
      if (RL && f.fog === undefined) f.fog = fogFx(g, f);
      if (f.fog > 1) continue;
      if (RL && this.drawFxReal(ctx, g, f, x, y, z, k, now - f.t0, now)) continue;
      if (SAMFX && f.sam === 1) { this.drawSamLaunch(ctx, f, x, y, z, k, e); continue; }
      if (SAMFX && f.k === 'pop' && f.air) { this.drawSamPop(ctx, f, x, y, z, k, e); continue; }
      if (f.k === 'boom' && NEWLOOK && g.lang && (f.bombs || f.t === UT.CRUISE || G.LANG_WEAPON(f.t))) { this.drawWeaponBoom(ctx, f, x, y, z, k, e); continue; }
      if (f.k === 'boom') {
        const r = Math.max(6, f.r * z) * (0.3 + 0.7 * e);
        if (f.big) {
          // hydrogen bomb: the whole screen flashes, then two shock rings roll outward
          if (k < 0.22 && x > -r && y > -r && x < cw + r && y < ch + r) {
            ctx.fillStyle = 'rgba(255,246,220,' + (0.75 * (1 - k / 0.22)).toFixed(3) + ')'; ctx.fillRect(0, 0, cw, ch);
          }
          ctx.beginPath(); ctx.arc(x, y, r * (1.25 + 0.6 * k), 0, 6.2832);
          ctx.strokeStyle = 'rgba(255,240,215,' + (0.6 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 4 * (1 - k) + 1; ctx.stroke();
        }
        // a fireball that glows from white through yellow to a dull red and thins out, and a
        // crisp shock ring racing ahead of it
        const R0 = Math.max(6, f.r * z), fr = R0 * (0.25 + 0.75 * e);
        const gr = ctx.createRadialGradient(x, y, 0, x, y, fr);
        const heat = 1 - k;
        gr.addColorStop(0, 'rgba(255,255,240,' + (heat * heat).toFixed(3) + ')');
        gr.addColorStop(0.35, 'rgba(255,214,110,' + (0.9 * heat).toFixed(3) + ')');
        gr.addColorStop(0.7, 'rgba(240,110,40,' + (0.6 * heat).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(90,30,20,0)');
        ctx.beginPath(); ctx.arc(x, y, fr, 0, 6.2832); ctx.fillStyle = gr; ctx.fill();
        const sr = R0 * (0.2 + 1.25 * e);
        ctx.beginPath(); ctx.arc(x, y, sr, 0, 6.2832);
        ctx.lineWidth = 1 + 3 * heat; ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * heat).toFixed(3) + ')'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y, sr * 0.82, 0, 6.2832);
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,230,190,' + (0.35 * heat).toFixed(3) + ')'; ctx.stroke();
      } else if (f.k === 'shipboom') {
        if (PIXEL) { const zz = z * (g.S || 1); if (k < 0.6) PD.blit(ctx, PD.boom(true, Math.min(5, Math.floor(k * 10))), null, x, y, pixU(zz), this.dpr, false, zz <= 1.2); }
        else this.drawShipBoom(ctx, f, x, y, z, k);
      } else if (f.k === 'text') {
        // conquest reward: plain white, in place, fading out (as in OpenFront)
        ctx.globalAlpha = 1 - k;
        ctx.font = '600 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(13,20,27,.75)'; ctx.strokeText(f.text, x, y + 8 * z);
        ctx.fillStyle = '#fff'; ctx.fillText(f.text, x, y + 8 * z);
        ctx.globalAlpha = 1;
      } else if (f.k === 'coin') {
        // income at a station or port: small text that drifts up and fades evenly
        // (at most COIN_MAX at once; the pixel version has its own: drawPay)
        if (f.amt && z >= 1 && coins++ < COIN_MAX) {
          const label = '+ ' + G.fmt(f.amt);
          ctx.globalAlpha = 1 - k;
          ctx.font = '600 ' + within(z * 2.4, 11, 14).toFixed(1) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
          ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(13,20,27,.7)'; ctx.strokeText(label, x, y - 10 - 18 * k);
          ctx.fillStyle = '#ffffff'; ctx.fillText(label, x, y - 10 - 18 * k);
          ctx.globalAlpha = 1;
        }
      } else if (f.k === 'tracer') {
        // «Langes Spiel»: a shot at a plane or missile, a bright streak from the shooter that fades
        const tx = (f.tx + 0.5) * z + ox, ty = (f.ty + 0.5) * z + oy, a1 = 1 - k;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty);
        ctx.lineWidth = within(z * 0.6, 1.2, 3); ctx.strokeStyle = 'rgba(150,235,255,' + (0.85 * a1).toFixed(3) + ')';
        if (f.slow) ctx.setLineDash([5, 4]);
        ctx.stroke();
        if (f.slow) ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(x, y, within(z * 1.2, 2.5, 6), 0, 6.2832); ctx.fillStyle = 'rgba(220,250,255,' + a1.toFixed(3) + ')'; ctx.fill();
      } else if (f.k === 'muzzle') {
        // gun flash at the muzzle, towards the target
        let a = Math.atan2(f.ty - f.y, f.tx - f.x), mx, my;
        const r = within(z * (g.S || 1) * 2.5, 4, 10) * (1 - k * 0.5);
        if (f.ship && f.ship.active) { gunTip(g, f.ship, z, ox, oy, f.tx, f.ty, TIP); a = TIP.a; mx = TIP.x + Math.cos(a) * r * 0.35; my = TIP.y + Math.sin(a) * r * 0.35; }
        else { mx = x + Math.cos(a) * r * 0.9; my = y + Math.sin(a) * r * 0.9; }
        // two squares on the pixel grid, no soft glow: cheap and of a piece with the ships
        ctx.fillStyle = 'rgba(255,170,60,' + (0.7 * (1 - k)).toFixed(3) + ')'; ctx.fillRect(mx - r * 0.5, my - r * 0.5, r, r);
        ctx.fillStyle = 'rgba(255,250,220,' + (1 - k).toFixed(3) + ')'; ctx.fillRect(mx - r * 0.22, my - r * 0.22, r * 0.44, r * 0.44);
      } else if (f.k === 'pop' && f.air) {
        // a bomb shot down: a flash up where it flew, a ring and a puff of smoke drifting off
        const ay = y - f.air * z, r = within(z * 3.4, 8, 20);
        ctx.beginPath(); ctx.arc(x, ay, r * (0.3 + 0.7 * e), 0, 6.2832);
        ctx.fillStyle = 'rgba(255,190,90,' + (0.8 * (1 - k)).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, ay, r * 0.35 * (1 - k), 0, 6.2832);
        ctx.fillStyle = 'rgba(255,252,230,' + (1 - k).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, ay, r * (0.5 + 1.3 * e), 0, 6.2832);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.beginPath(); ctx.arc(x, ay - 4 * e, r * (0.4 + 0.5 * e), 0, 6.2832);
        ctx.fillStyle = 'rgba(150,155,165,' + (0.35 * (1 - k)).toFixed(3) + ')'; ctx.fill();
      } else if (PIXEL && f.k === 'pop' && !f.air) {
        // pixel style: a shell striking home (6 frames of the small explosion), a miss into the water (3 of the splash)
        const zz = z * (g.S || 1), u0 = pixU(zz);
        if (f.hit) PD.blit(ctx, PD.boom(false, Math.min(5, Math.floor(k * 6))), null, x, y, u0, this.dpr, false, zz <= 1.2);
        else PD.blit(ctx, PD.splash(Math.min(2, Math.floor(k * 3))), null, x, y, u0, this.dpr, false, zz <= 1.2);
      } else if (f.k === 'pop' && f.hit) {
        // a shell striking home: a square of fire that grows and fades, four splinters flying off
        const r = within(z * (g.S || 1) * 3, 5, 14), q = r * (0.5 + 0.5 * e);
        ctx.fillStyle = 'rgba(255,150,50,' + (0.8 * (1 - k)).toFixed(3) + ')'; ctx.fillRect(x - q / 2, y - q / 2, q, q);
        ctx.fillStyle = 'rgba(255,250,220,' + (1 - k).toFixed(3) + ')'; ctx.fillRect(x - q / 5, y - q / 5, q / 2.5, q / 2.5);
        const o = r * (0.4 + 0.9 * e), b = Math.max(2, r / 5);
        ctx.fillStyle = 'rgba(255,235,200,' + (0.9 * (1 - k)).toFixed(3) + ')';
        ctx.fillRect(x - o - b / 2, y - b / 2, b, b); ctx.fillRect(x + o - b / 2, y - b / 2, b, b);
        ctx.fillRect(x - b / 2, y - o - b / 2, b, b); ctx.fillRect(x - b / 2, y + o - b / 2, b, b);
      } else if (f.k === 'flag') {
        ctx.beginPath(); ctx.arc(x, y, 4 + 16 * e, 0, 6.2832);
        ctx.strokeStyle = 'rgba(244,183,64,' + (1 - k).toFixed(3) + ')'; ctx.lineWidth = 3 * (1 - k) + 1; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, 3 + 13 * e, 0, 6.2832);
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  };

  // Version «Rohstoffe»: the signs are only drawn once one has zoomed into a country (or picked it
  // with a click), so the map of the world stays calm. A deposit is a light round badge at its
  // spot, ringed green when it is yours; the factory good is a small plate under the country.
  const iconPaths = new Map();
  function drawIcon(ctx, id, x, y, s) {
    let ps = iconPaths.get(id);
    if (!ps) { ps = G.RES_ICON[id].map(function (l) { return [l[0], new Path2D(l[1])]; }); iconPaths.set(id, ps); }
    ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24);
    ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(10,16,24,0.55)'; ctx.lineJoin = 'round';
    for (const l of ps) { ctx.stroke(l[1]); ctx.fillStyle = l[0]; ctx.fill(l[1]); }
    ctx.restore();
  }
  // where the sign of deposit i stands: on its spot, or above the picture of its plant (pixel version)
  View.prototype.resSpot = function (g, i, z, ox, oy) {
    const d = g.map.deposits[i], lv = g.dg ? g.dg.lv[i] : 0, s = lv && G.Anlagen && g.lang && z >= G.RES.ZOOM ? G.Anlagen.size(g, lv, z) : 0;
    return { x: (d.x + 0.5) * z + ox, y: (d.y + 0.5) * z + oy - (s > 14 ? s + 8 : 0), s: s > 14 ? s : 0 };
  };
  // the deposit under a point of the screen (its sign or the picture of its plant), or -1
  View.prototype.depAt = function (sx, sy, pad) {
    const g = this.game, z = this.cam.z; if (!g || !g.res || !g.map.deposits) return -1;
    const ox = this.cw / 2 - this.cam.x * z, oy = this.ch / 2 - this.cam.y * z, L = g.map.deposits, near = z >= G.RES.ZOOM; let best = -1, bd = 1e9;
    for (let i = 0; i < L.length; i++) {
      const d = L[i]; if (!near && d.c !== (this.resSel || 0)) continue;
      const bx = (d.x + 0.5) * z + ox - sx, by = (d.y + 0.5) * z + oy - sy; if (Math.abs(bx) > 200 || Math.abs(by) > 200) continue;
      const p = this.resSpot(g, i, z, ox, oy), a = this.resSigns ? Math.hypot(p.x - sx, p.y - sy) - 13 - pad : 1e9, b = Math.hypot(bx, by) - p.s * 0.85, q = Math.min(a, p.s ? b : 1e9);
      if (q <= 0 && Math.min(a + 13, Math.hypot(bx, by)) < bd) { best = i; bd = Math.min(a + 13, Math.hypot(bx, by)); }
    }
    return best;
  };
  View.prototype.drawRes = function (ctx, g, z, ox, oy) {
    const map = g.map, cs = map.countries, deps = map.deposits, cw = this.cw, ch = this.ch, sel = this.resSel || 0, h = g.human;
    const near = z >= G.RES.ZOOM, names = z >= 4;
    if (!near && !sel) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const from = near ? 0 : cs[sel].deps.length ? cs[sel].deps[0] : 0, to = near ? deps.length : from + cs[sel].deps.length;
    for (let i = from; i < to; i++) {
      const d = deps[i], x = (d.x + 0.5) * z + ox, y0 = (d.y + 0.5) * z + oy;
      if (x < -60 || y0 < -30 || x > cw + 60 || y0 > ch + 40 + 24 * z) continue;
      const sp = this.resSpot(g, i, z, ox, oy), y = sp.y;
      const mine = h && g.owner[d.t] === h.id, r = d.c === sel ? 13 : 11;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = '#f6f1e4'; ctx.fill();
      ctx.lineWidth = mine ? 3 : 1.6; ctx.strokeStyle = mine ? '#35c46a' : d.c === sel ? '#f4b740' : 'rgba(12,21,32,0.85)'; ctx.stroke();
      drawIcon(ctx, d.raw, x, y, r * 1.36);
      // The plant: its level in a small round badge in the colour of the holder; a dashed ring while it
      // is being built. Your own deposit without a plant gets an amber badge with a plus.
      const lv = g.dg ? g.dg.lv[i] : 0, o = g.owner[d.t];
      if (lv || mine) {
        const bx = x + r * 0.8, by = y + r * 0.8, built = lv && g.ticks >= g.dg.at[i];
        if (lv && !built) {
          ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 6.2832);
          ctx.lineWidth = 2; ctx.strokeStyle = '#f4b740'; ctx.stroke(); ctx.restore();
        }
        ctx.beginPath(); ctx.arc(bx, by, 6.5, 0, 6.2832);
        ctx.fillStyle = lv ? (o && g.players[o] ? g.players[o].css : '#888') : '#f4b740'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.font = '700 10px ' + FONT;
        ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(12,21,32,0.9)';
        const t = lv ? String(lv) : '+';
        ctx.strokeText(t, bx, by + 0.5); ctx.fillStyle = '#fff'; ctx.fillText(t, bx, by + 0.5);
      }
      if (names || d.c === sel) {
        const label = G.RAW[d.raw][0];
        ctx.font = '600 11.5px ' + FONT;
        const ly = sp.s ? y0 + sp.s + 8 : y + r + 8;   // under the picture of the plant
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(12,21,32,0.85)'; ctx.strokeText(label, x, ly);
        ctx.fillStyle = '#fff'; ctx.fillText(label, x, ly);
      }
    }
    for (let c = 1; c < cs.length; c++) {
      const k = cs[c];
      if (!k.tiles || (!near && c !== sel)) continue;
      const x = k.x * z + ox, y = k.y * z + oy + (near ? 34 : 0);
      if (x < -120 || y < -30 || x > cw + 120 || y > ch + 30) continue;
      const label = G.WARE[k.ware][0];
      ctx.font = '600 12px ' + FONT;
      const tw = ctx.measureText(label).width, w = tw + 34, hh = 22, px = x - w / 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, y - hh / 2, w, hh, 6); else ctx.rect(px, y - hh / 2, w, hh);
      ctx.fillStyle = 'rgba(12,21,32,0.86)'; ctx.fill();
      if (c === sel) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#f4b740'; ctx.stroke(); }
      drawIcon(ctx, 'fabrik', px + 13, y, 15);
      ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(label, px + 25, y + 0.5); ctx.textAlign = 'center';
    }
  };
  // Names, as calm as the map: black for people, dark grey for nations, lighter grey for bots,
  // the flag before the name only in the pixel version. A name is only drawn once it is big enough on the screen to be read (bots need to
  // be bigger than nations), the biggest come first, and a name that would lie across one
  // already drawn is left out. So zooming out thins the names instead of piling them up.
  // the pixel page: the town whose heap lies under a name (within its square), and the top middle of the
  // heap in tiles; once per name position (placeName moves it now and then), never in the game
  function pixNameLift(g, p) {
    // 25.12.2026: the towns near the name only, and looked at again once a second (before: for every name all
    // units of the world, each time their number changed; 9 % of the page's time late in a round)
    if (p.nmLiftX === p.nameX && p.nmLiftY === p.nameY && NOW < p.nmLiftAt) return p.nmLift;
    p.nmLiftX = p.nameX; p.nmLiftY = p.nameY; p.nmLiftAt = NOW + 900 + (p.id * 53) % 200; p.nmLift = null;
    const K = G.PixWorld.K(g);
    let best = Infinity;
    G.PixWorld.townsAt(g, Math.floor(p.nameX), Math.floor(p.nameY), 7, function (u) {
      if (!u.active) return;
      const dx = Math.abs(u.x + 0.5 - p.nameX), dy = Math.abs(u.y + 0.5 - p.nameY);
      if (dx > 6 || dy > 6) return;
      const P = planOf(u);
      if (!P || !P.pl) return;
      const Rt = P.pl.R / K, ox = P.off ? P.off[0] / K : 0, oy = P.off ? P.off[1] / K : 0;
      if (Math.abs(u.x + 0.5 + ox - p.nameX) > Rt || Math.abs(u.y + 0.5 + oy - p.nameY) > Rt + 1) return;
      const d = dx + dy;
      if (d >= best) return;
      best = d;
      let top = 0;   // the highest roof: a building's north edge less 3/4 of its height (the roof stands over its ground by that)
      for (const q of P.pl.b) top = Math.max(top, -q[2] + 0.75 * q[5]);   // (G.PIX_VIEW.gz: 0.75 art pixel per unit of height)
      p.nmLift = [u.x + 0.5 + ox, u.y + 0.5 + oy - (top + 2) / K];
    });
    return p.nmLift;
  }
  // 17.12.2026 (Lenno: «die Namen schwabbeln, buggen»): on the pixel page a name glides to the place placeName
  // finds (it jumps on its coarse grid as the land changes), and comes and goes faded (too small, hidden by a
  // bigger one), not in one frame. Display only (nvX, nvY, nvS, nvA on the player of the page's mirror)
  const NM_TAU = 220, NM_FADE = 160;
  View.prototype.drawNames = function (ctx, g, z, ox, oy) {
    const ps = g.players, h = g.human, cw = this.cw, ch = this.ch, T = g.ticks;
    const ease = PIXV, tn = performance.now(), dtn = this.nmT === undefined ? 0 : Math.min(100, tn - this.nmT), ke = 1 - Math.exp(-dtn / NM_TAU);
    this.nmT = tn;
    let leader = null;
    // who attacks you right now: their name in red with a sword (bots left out, as OpenFront)
    const foes = this.nmFoes || (this.nmFoes = new Set());
    foes.clear();
    if (h) for (const at of h.inc) if (at.active && at.a.type !== PT.BOT) foes.add(at.a);
    const list = this.nmList || (this.nmList = []), small = this.nmSmall || (this.nmSmall = []);
    list.length = 0; small.length = 0;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i];
      if (!p.alive) continue;
      if (!leader || p.tiles > leader.tiles) leader = p;
      if (!p.nameSize) { p.nvA = 0; continue; }
      if (ease) {
        if (p.nvX === undefined || !p.nvA) { p.nvX = p.nameX; p.nvY = p.nameY; p.nvS = p.nameSize; }
        else { p.nvX += (p.nameX - p.nvX) * ke; p.nvY += (p.nameY - p.nvY) * ke; p.nvS += (p.nameSize - p.nvS) * ke; }
      }
      const fs = (ease ? p.nvS : p.nameSize) * z, min = p === h || (h && h.allies.has(p.id)) || foes.has(p) ? 0 : p.type === PT.BOT ? 13 : p.type === PT.NATION ? 10.5 : 9;
      if (fs < min) { if (PIXV && p.type !== PT.BOT && p.tiles > 0 && Math.sqrt(p.tiles) * z < 14) small.push(p); if (ease && p.nvA > 0) { p.nmTgt = 0; list.push(p); } continue; }   // (round 14: a mark instead, below)
      const x = (ease ? p.nvX : p.nameX) * z + ox, y = (ease ? p.nvY : p.nameY) * z + oy;
      if (x < -160 || y < -40 || x > cw + 160 || y > ch + 40) { if (ease) p.nvA = 0; continue; }
      p.nmTgt = 1;
      list.push(p);
    }
    list.sort(function (a, b) { return (b === h) - (a === h) || b.nameSize - a.nameSize || a.id - b.id; });
    const boxes = this.nmBox || (this.nmBox = []);
    boxes.length = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let drawn = 0;
    for (let i = 0; i < list.length && drawn < 60; i++) {
      const p = list[i];
      let fs = (ease ? p.nvS : p.nameSize) * z;
      if (fs < 9) fs = 9;
      if (fs > 44) fs = 44;
      let x = (ease ? p.nvX : p.nameX) * z + ox, y = (ease ? p.nvY : p.nameY) * z + oy;
      // round 11, feedback on the new block 3: on the pixel page a name over a town stands above its
      // heap (as a city banner above the city in Civilization), so the core stays visible
      if (PW_U) { const up = pixNameLift(g, p); if (up) { x = up[0] * z + ox; y = up[1] * z + oy - fs * 0.95 - 3; } }
      let label = p.name;
      const E = EL(); if (E) label = label.toUpperCase();
      if (p === leader && fs >= 10 && g.phase === 'play') { if (!E) label = '♛ ' + label; }
      if (h && p !== h && h.allies.has(p.id)) {
        // allied: the tick and how long the alliance still lasts (m:ss), right at the name
        const left = Math.max(0, Math.ceil((h.allies.get(p.id).end - T) / 10));
        label += ' ✓ ' + ((left / 60) | 0) + ':' + String(left % 60).padStart(2, '0');
      }
      if (p.traitorUntil > T) label += ' !';
      if (p.white) label = '🏳️ ' + label;   // «Rework»: it has given up
      // «Langes Spiel»: everybody sees who could fire a nuclear weapon, and who is an outcast for using one
      if (g.lang && g.nuclearPower(p)) label += ' ☢';
      if (g.lang && g.outlawed(p)) label += ' ✖';
      const foe = foes.has(p), ally = !!h && p !== h && h.allies.has(p.id);
      if (foe) label = '⚔ ' + label;
      // the pixel landscape (round 2): names in the pixel font, smaller, light with a dark rim
      // (17.12.2026: from 22 to 30 the small and the big one fade into each other, no jump at 26)
      // (25.12.2026, «away from the pixel style»: the plain smooth font, its size a whole number that only changes
      // when the wanted one is a full pixel off, so it neither trembles nor is measured anew in every picture)
      const PF = PW_U && !RL, big = PF ? Math.min(1, Math.max(0, (fs - 22) / 8)) : 1;
      if (PF) fs = big >= 0.5 ? 20 : 10;
      else if (RL) { const w = within(fs * 0.62, 11.5, 24); if (!(Math.abs(w - p.nmFs) < 0.9)) p.nmFs = Math.round(w); fs = p.nmFs; }
      if (PF) { x = Math.round(x); y = Math.round(y); }   // (whole pixels: the pixel font sharp and still while the map glides)
      if (E && ctx.letterSpacing !== undefined) ctx.letterSpacing = (fs * 0.07).toFixed(1) + 'px';
      const font = PF ? fs + 'px GrenzlandPixelAll, ' + FONT : (E ? '600 ' : '700 ') + fs.toFixed(1) + 'px ' + FONT;
      ctx.font = font;
      // the width of the label, measured again only when the text or the size changes
      if (p.nmLabel !== label || p.nmFont !== font) { p.nmLabel = label; p.nmFont = font; p.nmW = ctx.measureText(label).width; }
      // 27.12.2026: the flag stands before the name, as high as its letters; name and flag together are in the middle
      const fl = RL && G.Flaggen && G.Flaggen.has(p.flag) ? Math.round(fs * 0.78) : 0, fw = fl ? fl * 1.5 + 2 * Math.max(1, fl / 11) + fs * 0.26 : 0;
      const hw = (p.nmW + fw) / 2 + 2, top = y - fs * 0.95, bot = y + fs * 0.95;
      let hit = false;
      for (let k = 0; k < boxes.length; k += 4) if (x - hw < boxes[k + 2] && x + hw > boxes[k] && top < boxes[k + 3] && bot > boxes[k + 1]) { hit = true; break; }
      if (hit && p !== h && !(h && h.allies.has(p.id)) && !foes.has(p)) { if (!ease || !(p.nvA > 0)) continue; p.nmTgt = 0; }
      if (p.nmTgt) { boxes.push(x - hw, top, x + hw, bot); drawn++; }
      let na = 1;
      if (ease) {
        p.nvA = Math.max(0, Math.min(1, (p.nvA || 0) + (p.nmTgt ? 1 : -1) * (dtn ? dtn / NM_FADE : 1)));
        if (p.nvA <= 0) continue;
        na = p.nvA * p.nvA * (3 - 2 * p.nvA);
      }
      const a0n = ctx.globalAlpha;
      const person = p.type === PT.HUMAN;
      ctx.lineWidth = PF ? fs / 5 : Math.max(2, fs / (E ? 7.5 : 5.5));
      ctx.strokeStyle = PW_U && E ? 'rgba(15,20,22,0.78)' : PW_U ? 'rgba(22,39,59,0.9)' : person ? 'rgba(255,255,255,0.82)' : p.type === PT.NATION ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.34)';
      ctx.fillStyle = PW_U ? (foe ? '#e08a7a' : ally ? '#86a85a' : E && p === leader && g.phase === 'play' ? '#ecd49a' : person ? '#f2f4fe' : p.type === PT.NATION ? '#dde5ee' : '#b1bdd0') : foe ? '#c8261c' : ally ? '#16733a' : person ? '#06090d' : p.type === PT.NATION ? '#33383e' : '#565c63';
      if (PF) ctx.lineJoin = 'miter';
      if (PF && big > 0 && big < 1) {
        // both sizes, each by its share (the troops only with the big one)
        for (const f2 of [10, 20]) {
          const sh = f2 === 20 ? big : 1 - big;
          ctx.globalAlpha = a0n * na * sh;
          ctx.font = f2 + 'px GrenzlandPixelAll, ' + FONT; ctx.lineWidth = f2 / 5;
          ctx.strokeText(label, x, y - f2 * 0.36); ctx.fillText(label, x, y - f2 * 0.36);
          if (f2 === 20) { ctx.font = '10px GrenzlandPixelAll, ' + FONT; ctx.lineWidth = 2; const tr = G.troopsSeen(g, p); ctx.strokeText(tr, x, y + f2 * 0.46); ctx.fillText(tr, x, y + f2 * 0.46); }
        }
        ctx.globalAlpha = a0n;
        continue;
      }
      ctx.globalAlpha = a0n * na;
      ctx.strokeText(label, x + fw / 2, y - fs * 0.36);
      ctx.fillText(label, x + fw / 2, y - fs * 0.36);
      if (fl) { const e = G.Flaggen.pic(p.flag, fl * this.dpr), ew = e.width / this.dpr, eh = e.height / this.dpr, sm = ctx.imageSmoothingEnabled, d = this.dpr; ctx.imageSmoothingEnabled = true; ctx.drawImage(e, Math.round((x - (p.nmW + fw) / 2) * d) / d, Math.round((y - fs * 0.4 - eh / 2) * d) / d, ew, eh); ctx.imageSmoothingEnabled = sm; }
      const fs2 = PF ? (fs >= 20 ? 10 : 0) : RL ? (fs >= 15 ? Math.max(10, fs * 0.66) : 0) : fs * 0.66;
      if (fs2 >= 8) {
        const tr = G.troopsSeen(g, p);
        ctx.font = PF ? '10px GrenzlandPixelAll, ' + FONT : '600 ' + fs2.toFixed(1) + 'px ' + FONT;
        ctx.lineWidth = PF ? 2 : Math.max(2, fs2 / 5.5);
        ctx.strokeText(tr, x, y + fs * 0.46);
        ctx.fillText(tr, x, y + fs * 0.46);
      }
      ctx.globalAlpha = a0n;
    }
    if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
    // Round 14, part A point 7 (small players stand out): on the pixel page a nation or a person too
    // small for a name and whose land is small in the picture (under about 14 pixels across) keeps a mark from afar, a dot in its colour with a dark and a light rim, where
    // its name would stand; not over a name, at most 80
    let nm = 0;
    for (let i = 0; i < small.length && nm < 80; i++) {
      const p = small[i], x = (ease && p.nvX !== undefined ? p.nvX : p.nameX) * z + ox, y = (ease && p.nvY !== undefined ? p.nvY : p.nameY) * z + oy;
      if (x < -8 || y < -8 || x > cw + 8 || y > ch + 8) continue;
      let hit = false;
      for (let k = 0; k < boxes.length; k += 4) if (x + 5 > boxes[k] && x - 5 < boxes[k + 2] && y + 5 > boxes[k + 1] && y - 5 < boxes[k + 3]) { hit = true; break; }
      if (hit) continue;
      nm++;
      // 27.12.2026 (Blackout): from afar a dot again, no flag (too many flags on the map); the flag stays before the name
      const r = p.type === PT.HUMAN ? 4.5 : 3.5;
      if (EL()) { const X = Math.round(x), Y = Math.round(y), q = r - 0.5; ctx.fillStyle = 'rgba(15,20,22,.9)'; ctx.fillRect(X - q - 1.5, Y - q - 1.5, 2 * q + 3, 2 * q + 3); ctx.fillStyle = p.css || 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.fillRect(X - q, Y - q, 2 * q, 2 * q); continue; }
      ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r + 2.5, 0, 6.2832); ctx.fillStyle = 'rgba(242,244,254,0.85)'; ctx.fill();
      ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r + 1.2, 0, 6.2832); ctx.fillStyle = '#16273b'; ctx.fill();
      ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, 6.2832); ctx.fillStyle = p.css || 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')'; ctx.fill();
    }
  };

  // Every attack on you is marked where it comes in: a red ring pulsing on the border with an
  // exclamation mark in it, so the eye finds the spot at once, even far from where you are looking.
  View.prototype.drawRaids = function (ctx, g, z, ox, oy, now) {
    const h = g.human, W = g.W;
    if (!h || !h.inc.length) return;
    const k = 0.5 + 0.5 * Math.sin(now / 130);
    const near = RL !== null;
    for (const at of h.inc) {
      if (!at.active || !at.front.size) continue;
      if (g.eco && g.guardOf(at, h) > 0) continue;   // (the home guard deals with it: no alarm, doku/welt.md)
      if (near) {
        // 26.12.2026 (Lenno: «the exclamation marks are not always where you are attacked»): on the own tile at the
        // place where the attack stands thickest; it stays there while that is still fought over, then moves on at once
        if (at.vAt === undefined || now - at.vAt > 250) {
          at.vAt = now;
          const own = g.owner, id = at.a.id;
          const hot = function (t) { return t >= 0 && own[t] === h.id && (own[t - 1] === id || own[t + 1] === id || own[t - W] === id || own[t + W] === id); };
          if (!hot(at.vt === undefined ? -1 : at.vt)) {
            const cell = new Map(); let best = null;
            for (const t of at.front) { if (!hot(t)) continue; const k = ((t / W) >> 4) * 4096 + ((t % W) >> 4); let c = cell.get(k); if (!c) cell.set(k, c = { n: 0, l: [] }); c.n++; c.l.push(t); if (!best || c.n > best.n) best = c; }
            at.vt = best ? best.l[best.l.length >> 1] : -1;
          }
        }
        if (at.vt < 0) continue;
        at.vx = at.vt % W; at.vy = (at.vt / W) | 0;
      } else if (at.vAt === undefined || now - at.vAt > 500) {
        // the middle of the contested stretch of border, pinned to a tile that really is on it
        let sx = 0, sy = 0, c = 0;
        for (const t of at.front) { sx += t % W; sy += (t / W) | 0; if (++c >= 80) break; }
        sx /= c; sy /= c;
        let bd = Infinity, bx = sx, by = sy; c = 0;
        for (const t of at.front) {
          const x = t % W, y = (t / W) | 0, d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
          if (d < bd) { bd = d; bx = x; by = y; }
          if (++c >= 80) break;
        }
        // ease towards the new spot so the mark does not jump about as the front moves
        at.vx = at.vAt === undefined ? bx : at.vx + (bx - at.vx) * 0.5; at.vy = at.vAt === undefined ? by : at.vy + (by - at.vy) * 0.5;
        at.vAt = now;
      }
      const x = (at.vx + 0.5) * z + ox, y = (at.vy + 0.5) * z + oy;
      if (x < -30 || y < -30 || x > this.cw + 30 || y > this.ch + 30) continue;
      const r = 9 + 3 * k;
      if (EL()) { G.Linien.box(ctx, x, y, 13 + 4 * k, 'foe', 1 - 0.5 * k); ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y + 6); ctx.lineTo(x - 8, y + 6); ctx.closePath(); ctx.fillStyle = '#a8372a'; ctx.fill(); ctx.lineJoin = 'miter'; G.Linien.rim(ctx, '246,214,206', 0.95, 1.2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 0.9, y - 3.2, 1.8, 4.8); ctx.fillRect(x - 0.9, y + 2.7, 1.8, 1.8); continue; }
      ctx.beginPath(); ctx.arc(x, y, r + 5 + 9 * k, 0, 6.2832);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,60,48,' + (0.55 * (1 - k)).toFixed(3) + ')'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(214,40,32,' + (0.78 + 0.2 * k).toFixed(2) + ')'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = '800 ' + (r * 1.5).toFixed(1) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff'; ctx.fillText('!', x, y + 0.5);
    }
  };

  // ---------- the fronts ----------
  // Where the player is fighting, a small plate on the border says how many troops are in the
  // fight and how many are still on the march there. Attacks on the player get a red plate.
  View.prototype.frontSpot = function (g, at, now) {
    const map = this.fronts || (this.fronts = new Map());
    let e = map.get(at.id);
    if (e && now - e.at < 500) return e;
    if (!e) { e = { x: 0, y: 0, ok: false, at: 0 }; map.set(at.id, e); }
    e.at = now; e.ok = false;
    const W = g.W;
    let tx, ty, n = 0;
    if (at.near >= 0) { tx = at.near % W; ty = (at.near / W) | 0; }
    else {
      let sx = 0, sy = 0;
      for (const t of at.front) { sx += t % W; sy += (t / W) | 0; if (++n >= 4000) break; }
      if (!n) return e;
      tx = sx / n; ty = sy / n;
    }
    let bd = 1e18; n = 0;
    for (const t of at.front) {
      const x = t % W, y = (t / W) | 0, d = (x - tx) * (x - tx) + (y - ty) * (y - ty);
      if (d < bd) { bd = d; e.x = x; e.y = y; e.ok = true; }
      if (++n >= 20000) break;
    }
    return e;
  };
  // ---------- thrusts ----------
  // A way of tiles as a smooth line on the screen: every few tiles a point, rounded off twice.
  function wayPoints(path, from, W, z, ox, oy) {
    const step = Math.max(1, Math.round(5 / Math.max(0.5, z))), pts = [];
    for (let i = from; i < path.length; i += step) pts.push([(path[i] % W + 0.5) * z + ox, (((path[i] / W) | 0) + 0.5) * z + oy]);
    const last = path[path.length - 1];
    pts.push([(last % W + 0.5) * z + ox, (((last / W) | 0) + 0.5) * z + oy]);
    let p = pts;
    for (let k = 0; k < 2 && p.length > 2; k++) {
      const q = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      q.push(p[p.length - 1]); p = q;
    }
    return p;
  }
  // An arrow along a way, drawn as one filled shape: a body that swells from a narrow tail to its
  // full width `w`, and a broad head at the goal. A dark rim holds it on any ground. For the
  // preview a soft band as wide as the lane lies under it (`band`, in pixels).
  function wayArrow(ctx, pts, col, w, band, alpha) {
    if (pts.length < 2) return;
    if (EL()) { G.Linien.arrow(ctx, pts, G.Linien.rgb(col), w, alpha === undefined ? 1 : alpha); return; }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (band > 0) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = band; ctx.strokeStyle = col.replace('rgb(', 'rgba(').replace(')', ',.16)'); ctx.stroke();
    }
    // the head takes the last stretch of the way: as long as 2.6 widths, but never more than half
    const HL = Math.max(12, w * 2.6), HW = Math.max(9, w * 1.25);
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (total < 4) return;
    const hl = Math.min(HL, total * 0.5);
    // the body: points up to where the head begins, each with its distance from the tail
    const body = [[pts[0][0], pts[0][1], 0]];
    let run = 0, bx = pts[pts.length - 1][0], by = pts[pts.length - 1][1];
    for (let i = 1; i < pts.length; i++) {
      const ax = pts[i - 1][0], ay = pts[i - 1][1], seg = Math.hypot(pts[i][0] - ax, pts[i][1] - ay);
      if (run + seg >= total - hl) { const f = (total - hl - run) / Math.max(1e-6, seg); bx = ax + (pts[i][0] - ax) * f; by = ay + (pts[i][1] - ay) * f; body.push([bx, by, total - hl]); break; }
      run += seg; body.push([pts[i][0], pts[i][1], run]);
    }
    const tip = pts[pts.length - 1], hang = Math.atan2(tip[1] - by, tip[0] - bx);
    const L = [], R = [], span = Math.max(1, total - hl);
    for (let i = 0; i < body.length; i++) {
      const p0 = body[Math.max(0, i - 1)], p1 = body[Math.min(body.length - 1, i + 1)];
      let a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      if (i === body.length - 1) a = hang;
      const k = body[i][2] / span, half = w * (0.32 + 0.18 * k);       // from a third of the width at the tail to half of it at the head
      L.push([body[i][0] - Math.sin(a) * half, body[i][1] + Math.cos(a) * half]);
      R.push([body[i][0] + Math.sin(a) * half, body[i][1] - Math.cos(a) * half]);
    }
    const trace = function () {
      ctx.beginPath();
      ctx.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]);
      ctx.lineTo(bx - Math.sin(hang) * HW, by + Math.cos(hang) * HW);
      ctx.lineTo(tip[0], tip[1]);
      ctx.lineTo(bx + Math.sin(hang) * HW, by - Math.cos(hang) * HW);
      for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
      ctx.closePath();
    };
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    trace();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(6,10,16,.85)'; ctx.stroke();
    if (G.VARIANT === 'pixel') {
      // 24.12.2026 (Lenno: «rework the look of the arrows»): the tail fades out, chevrons along the body show
      // the way it goes, a light edge along the head
      const tl = pts[0], gr = ctx.createLinearGradient(tl[0], tl[1], tip[0], tip[1]), clear = col.replace('rgb(', 'rgba(');
      if (Math.hypot(tip[0] - tl[0], tip[1] - tl[1]) > 1) { gr.addColorStop(0, clear.replace(')', ',.35)')); gr.addColorStop(0.55, col); gr.addColorStop(1, col); ctx.fillStyle = gr; } else ctx.fillStyle = col;
      ctx.fill();
      const gap = Math.max(9, w * 1.1), half = w * 0.26;
      ctx.lineWidth = Math.max(1.5, w * 0.2); ctx.strokeStyle = 'rgba(8,12,20,.5)'; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      ctx.beginPath();
      let at = gap;
      for (let i = 1; i < body.length; i++) {
        const p0 = body[i - 1], p1 = body[i], seg = p1[2] - p0[2];
        if (seg <= 0) continue;
        const ux = (p1[0] - p0[0]) / seg, uy = (p1[1] - p0[1]) / seg;
        for (; at <= p1[2]; at += gap) {
          const x = p0[0] + ux * (at - p0[2]), y = p0[1] + uy * (at - p0[2]);
          ctx.moveTo(x - ux * half - uy * half, y - uy * half + ux * half); ctx.lineTo(x + ux * half * 0.6, y + uy * half * 0.6); ctx.lineTo(x - ux * half + uy * half, y - uy * half - ux * half);
        }
      }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - Math.sin(hang) * HW * 0.8, by + Math.cos(hang) * HW * 0.8); ctx.lineTo(tip[0], tip[1]);
      ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = col; ctx.fill();
    // a light line along the middle of the body gives it some depth
    ctx.beginPath(); ctx.moveTo(body[0][0], body[0][1]);
    for (let i = 1; i < body.length; i++) ctx.lineTo(body[i][0], body[i][1]);
    ctx.lineWidth = Math.max(1, w * 0.16); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  G.wayArrow = wayArrow;
  // 23.12.2026 (Blackout: «the wedge looks completely odd»; and of the borders: «it should look worked out»): on
  // the pixel page a thrust is drawn as what the game reckons with, not as a soft sausage: the pieces of
  // land it will take (cells of G.CELL tiles with «Stücke 4×4», else 2 × 2 tiles), and an arrow of straight
  // stretches. A piece goes out of the picture when it is taken.
  const LANES = new WeakMap(), PIXP = G.VARIANT === 'pixel';   // (the page, at every zoom; PIXEL is only the near look)
  function laneOf(g, path, width, tid) {
    let l = LANES.get(path);
    if (l) return l;
    const W = g.W, H = g.H, own = g.owner, land = g.map.land, C = g.zell ? G.CELL : 2, r = g.laneR(width), CW = Math.ceil(W / C), set = new Set();
    for (const t of path) {
      const x = t % W, y = (t - x) / W;
      for (let yy = Math.max(0, y - r); yy <= Math.min(H - 1, y + r); yy++) for (let xx = Math.max(0, x - r); xx <= Math.min(W - 1, x + r); xx++) { const q = yy * W + xx; if (land[q] && own[q] === tid) set.add(((yy / C) | 0) * CW + ((xx / C) | 0)); }
    }
    l = { C: C, CW: CW, set: set };
    LANES.set(path, l);
    return l;
  }
  function drawLane(ctx, g, path, width, tid, col, z, ox, oy, alpha, dpr) {
    const l = laneOf(g, path, width, tid), C = l.C, W = g.W, H = g.H, own = g.owner, land = g.map.land, px = function (v, o) { return Math.round((v * z + o) * dpr) / dpr; };
    // still to take: a tile of the piece that is the foe's
    const open = function (c) { if (!l.set.has(c)) return false; const cx = c % l.CW, cy = (c - cx) / l.CW; for (let y = cy * C; y < Math.min(H, cy * C + C); y++) for (let x = cx * C; x < Math.min(W, cx * C + C); x++) if (land[y * W + x] && own[y * W + x] === tid) return true; return false; };
    const on = new Set();
    for (const c of l.set) if (open(c)) on.add(c);
    if (!on.size) return;
    const fill = new Path2D(), edge = new Path2D();
    for (const c of on) {
      const cx = c % l.CW, cy = (c - cx) / l.CW, x0 = px(cx * C, ox), y0 = px(cy * C, oy), x1 = px(Math.min(W, cx * C + C), ox), y1 = px(Math.min(H, cy * C + C), oy);
      fill.rect(x0, y0, x1 - x0, y1 - y0);
      if (!on.has(c - l.CW)) { edge.moveTo(x0, y0); edge.lineTo(x1, y0); }
      if (!on.has(c + l.CW)) { edge.moveTo(x0, y1); edge.lineTo(x1, y1); }
      if (cx === 0 || !on.has(c - 1)) { edge.moveTo(x0, y0); edge.lineTo(x0, y1); }
      if (cx === l.CW - 1 || !on.has(c + 1)) { edge.moveTo(x1, y0); edge.lineTo(x1, y1); }
    }
    ctx.save(); ctx.lineCap = 'square';
    ctx.globalAlpha = 0.22 * alpha; ctx.fillStyle = col; ctx.fill(fill);
    ctx.globalAlpha = 0.55 * alpha; ctx.lineWidth = 3; ctx.strokeStyle = 'rgb(10,16,24)'; ctx.stroke(edge);
    ctx.globalAlpha = 0.95 * alpha; ctx.lineWidth = 1.4; ctx.strokeStyle = col; ctx.stroke(edge);
    ctx.restore();
  }
  // the way as few straight stretches (Douglas and Peucker, `tol` tiles off at most)
  const STRAIGHT = new WeakMap();
  function straightWay(path, W, tol) {
    let s = STRAIGHT.get(path);
    if (s) return s;
    const keep = new Uint8Array(path.length), todo = [[0, path.length - 1]];
    keep[0] = keep[path.length - 1] = 1;
    while (todo.length) {
      const [a, b] = todo.pop(), ax = path[a] % W, ay = (path[a] / W) | 0, dx = path[b] % W - ax, dy = ((path[b] / W) | 0) - ay, len = Math.hypot(dx, dy) || 1;
      let far = 0, at = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((path[i] % W - ax) * dy - (((path[i] / W) | 0) - ay) * dx) / len; if (d > far) { far = d; at = i; } }
      if (at > 0 && far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); }
    }
    s = [];
    for (let i = 0; i < path.length; i++) if (keep[i]) s.push(i);
    STRAIGHT.set(path, s);
    return s;
  }
  function thrustPoints(path, from, W, z, ox, oy) {
    if (!PIXP) return wayPoints(path, from, W, z, ox, oy);
    const pts = [], add = function (i) { pts.push([(path[i] % W + 0.5) * z + ox, (((path[i] / W) | 0) + 0.5) * z + oy]); };
    add(from);
    for (const i of straightWay(path, W, 2)) if (i > from) add(i);
    return pts;
  }
  // How thick an arrow is for so many troops out of an army of `all`: three steps.
  function arrowWidth(troops, all) {
    const k = troops / Math.max(1, all);
    return k < 0.12 ? 7 : k < 0.35 ? 11 : 15;
  }
  // A direction attack, planned or previewed: the part of the own front that goes (a bar across
  // the way, as wide as the band) and a short arrow the way it goes; a number for a plan.
  function bandMark(ctx, x, y, b, z, col, alpha, label) {
    const h = Math.max(8, b.half * z), px = -b.dy, py = b.dx, L = Math.max(14, h * 0.7);
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round';
    const line = function (w, c) {
      ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath();
      ctx.moveTo(x - px * h, y - py * h); ctx.lineTo(x + px * h, y + py * h);
      ctx.moveTo(x, y); ctx.lineTo(x + b.dx * L, y + b.dy * L);
      ctx.moveTo(x + b.dx * L - b.dx * 7 + px * 6, y + b.dy * L - b.dy * 7 + py * 6); ctx.lineTo(x + b.dx * L, y + b.dy * L);
      ctx.lineTo(x + b.dx * L - b.dx * 7 - px * 6, y + b.dy * L - b.dy * 7 - py * 6);
      ctx.stroke();
    };
    line(EL() ? 4 : 6, 'rgba(10,16,24,.8)'); line(EL() ? 1.8 : 3, col);
    if (label && EL()) G.Linien.num(ctx, label, x - b.dx * 16, y - b.dy * 16, 'plain');
    else if (label) {
      const lx = x - b.dx * 16, ly = y - b.dy * 16;
      ctx.beginPath(); ctx.arc(lx, ly, 10, 0, 6.2832);
      ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.fillText(label, lx, ly + 0.5);
    }
    ctx.restore();
  }
  // A way of a single tile (28.12.2026: the goal lies right at the border): drawn from the own tile beside it, or nothing
  // was to be seen while the button said that a wedge is planned
  function wayOf(g, p) {
    if (p.length !== 1) return p;
    const t = p[0], W = g.W, x = t % W, me = g.human.id; for (const n of [x > 0 ? t - 1 : -1, x < W - 1 ? t + 1 : -1, t - W, t + W]) if (n >= 0 && n < g.N && g.owner[n] === me) return [n, t];
    return [t, t];
  }
  // A planned attack outside the picture: its number at the edge, with a pointer that way
  function planEdge(ctx, x, y, n, cw, ch) {
    const lo = G.Kampf && G.Kampf.low, X = within(x, 26, cw - 26), Y = within(y, 84, ch - 172); let px = X, py = Y;
    if (lo && px < lo[0] + 20 && py > lo[1] - 20) { if (y > ch - 172) px = lo[0] + 26; else py = lo[1] - 26; }
    const a = Math.atan2(y - py, x - px);
    ctx.beginPath(); ctx.arc(px, py, 11, 0, 6.2832); ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 21, py + Math.sin(a) * 21); ctx.lineTo(px + Math.cos(a + 0.5) * 14, py + Math.sin(a + 0.5) * 14); ctx.lineTo(px + Math.cos(a - 0.5) * 14, py + Math.sin(a - 0.5) * 14); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), px, py + 0.5);
  }
  // Own thrusts on their way to the goal, and the preview of the one being drawn with the right
  // mouse button (`view.plan`, set by the interface: way, lane width, colour of the verdict,
  // troops, label). Every drawn arrow is remembered for clicks (`arrowHits`).
  View.prototype.drawThrusts = function (ctx, g, z, ox, oy, now) {
    const h = g.human, W = g.W, hits = this.arrowHits || (this.arrowHits = []);
    hits.length = 0;
    if (!h || !h.alive || g.phase !== 'play') return;
    let all = h.troops;
    for (const at of h.out) if (at.active) all += at.troops + (at.want || 0);
    for (const at of h.out) {
      if (!at.active || at.goal < 0 || at.reached || !at.path) continue;
      // start where the thrust has got to: the furthest tile of the way it holds
      let from = 0;
      for (let i = at.path.length - 1; i >= 0; i--) if (g.owner[at.path[i]] === h.id) { from = i; break; }
      const pts = thrustPoints(wayOf(g, at.path), from, W, z, ox, oy);
      if (PIXP) drawLane(ctx, g, at.path, at.width, at.tid, h.cssL || 'rgb(240,240,240)', z, ox, oy, 0.8, this.dpr);
      wayArrow(ctx, pts, h.cssL || 'rgb(240,240,240)', arrowWidth(at.troops + (at.want || 0), all), 0, 0.95);
      hits.push({ id: at.id, pts: pts });
    }
    // version «Pfeile»: arrows planned but not launched yet, pale and numbered (`view.plans`)
    const ph = this.planHits || (this.planHits = []);
    ph.length = 0;
    const plans = this.plans || [];
    for (let i = 0; i < plans.length; i++) {
      const q = plans[i], qx = (q.tile % W + 0.5) * z + ox, qy = (((q.tile / W) | 0) + 0.5) * z + oy;
      if (g.eco && (qx < 0 || qy < 0 || qx > this.cw || qy > this.ch)) planEdge(ctx, qx, qy, i + 1, this.cw, this.ch);
      if (q.piece) {
        const ripe = g.prepOf(h, q.tile), c = drawPiece(ctx, g, q.piece, z, ox, oy, q.col || 'rgb(255,255,255)', h.cssL || 'rgb(240,240,240)', 0.9);
        pill(ctx, (q.piece.whole ? 'Exklave' : 'Stück Front') + ' · ' + G.fmtTroops(q.troops) + (q.text ? ' · ' + q.text : '') + (ripe > 0 && ripe < 1 ? ' · ' + Math.round(ripe * 100) + ' % vorbereitet' : ripe >= 1 ? ' · bereit' : ''), c[0], c[1], q.col || '#fff', this.cw);
        ph.push({ id: i, lane: q.piece.lane, W: W, z: z, ox: ox, oy: oy, pts: [] });
        continue;
      }
      if (q.band) {
        const x = (q.band.o % W + 0.5) * z + ox, y = (((q.band.o / W) | 0) + 0.5) * z + oy;
        bandMark(ctx, x, y, q.band, z, 'rgb(255,255,255)', 0.6, String(i + 1));
        ph.push({ id: i, c: [x, y, q.band.half * z] });
        continue;
      }
      const way = q.path ? wayOf(g, q.path) : [q.tile, q.tile], pts = thrustPoints(way, 0, W, z, ox, oy);
      if (PIXP && q.path) drawLane(ctx, g, q.path, q.width, q.tid, 'rgb(255,255,255)', z, ox, oy, 0.7, this.dpr);
      const ripe = g.lang ? g.prepOf(h, q.tile) : 0;   // «Langes Spiel»: how well prepared, 0 to 1
      wayArrow(ctx, pts, ripe >= 1 ? 'rgb(255,214,102)' : 'rgb(255,255,255)', arrowWidth(q.troops, all), PIXP ? 0 : q.width * z, PIXP ? 0.8 : 0.5);
      ph.push({ id: i, pts: pts });
      const tip = pts[pts.length - 1];
      if (EL()) { G.Linien.tag(ctx, String(i + 1), tip[0], tip[1] - 20, ripe >= 1 ? 'gold' : 'plain', { mid: true, sub: g.lang ? ripe >= 1 ? 'bereit' : Math.round(ripe * 100) + ' %' : '' }); continue; }
      ctx.beginPath(); ctx.arc(tip[0], tip[1] - 18, 10, 0, 6.2832);
      ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.fillText(String(i + 1), tip[0], tip[1] - 17.5);
      if (g.lang) {
        // a ring that closes while the arrow is prepared, and the percent beside it
        ctx.beginPath(); ctx.arc(tip[0], tip[1] - 18, 13, -1.5708, -1.5708 + 6.2832 * ripe); ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffd666'; ctx.stroke();
        const s = ripe >= 1 ? 'bereit' : Math.round(ripe * 100) + ' %';
        ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,16,24,.92)'; ctx.strokeText(s, tip[0] + 18, tip[1] - 17.5); ctx.fillStyle = '#ffd666'; ctx.fillText(s, tip[0] + 18, tip[1] - 17.5);
      }
    }
    // «Rework», plan mode: the whole front or a boat on the plan (src/07n_schlag.js)
    if (this.marches) for (const q of this.marches) {
      const x = (q.t % W + 0.5) * z + ox, y = (((q.t / W) | 0) + 0.5) * z + oy; if (x < -60 || y < -30 || x > this.cw + 60 || y > this.ch + 30) continue;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.2832); ctx.fillStyle = '#ffd666'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(10,16,24,.92)'; ctx.stroke();
      pill(ctx, (q.sea ? 'Boot' : 'Ganze Front') + ' · ' + G.fmtTroops(q.troops || 0), x, y - 20, '#ffd666', this.cw);
    }
    // «Langes Spiel»: an attack under way whose arrows wait for the missiles to land (game.offQ): goal and countdown
    if (g.offQ) for (const o of g.offQ) if (o.p === h.id) for (let i = 0; i < o.list.length; i++) {
      const t = o.list[i].t, x = (t % W + 0.5) * z + ox, y = (((t / W) | 0) + 0.5) * z + oy, s = Math.max(1, Math.ceil((o.at - g.ticks) / 10)) + ' s';
      ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 9, y); ctx.closePath();
      ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd666'; ctx.stroke();
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,16,24,.92)'; ctx.strokeText(s, x + 13, y); ctx.fillStyle = '#ffd666'; ctx.fillText(s, x + 13, y);
    }
    const pl = this.plan;
    if (pl && pl.piece) {
      const c = drawPiece(ctx, g, pl.piece, z, ox, oy, pl.col, h.cssL || 'rgb(240,240,240)', 1); pill(ctx, pl.label, c[0], c[1], pl.col, this.cw);
    } else if (pl && pl.band) {
      const x = (pl.band.o % W + 0.5) * z + ox, y = (((pl.band.o / W) | 0) + 0.5) * z + oy;
      bandMark(ctx, x, y, pl.band, z, pl.col, 0.9, '');
      if (pl.label && EL()) pill(ctx, pl.label, x, y - pl.band.half * z - 18, pl.col, this.cw);
      else if (pl.label) {
        ctx.font = '700 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(pl.label).width + 16, lx = Math.min(x + 14, this.cw - tw - 6), ly = Math.max(16, y - pl.band.half * z - 16);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(lx, ly - 11, tw, 22, 11); else ctx.rect(lx, ly - 11, tw, 22);
        ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = pl.col; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(pl.label, lx + 8, ly + 0.5);
      }
    } else if (pl && pl.path && pl.path.length) {
      const pts = thrustPoints(wayOf(g, pl.path), 0, W, z, ox, oy);
      if (PIXP) drawLane(ctx, g, pl.path, pl.width, pl.tid, pl.col, z, ox, oy, 1, this.dpr);
      wayArrow(ctx, pts, pl.col, arrowWidth(pl.troops, all), PIXP ? 0 : pl.width * z, PIXP ? 1 : 0.85);
      if (pl.label && EL()) pill(ctx, pl.label, pts[pts.length - 1][0] + 14, pts[pts.length - 1][1] - 24, pl.col, this.cw);
      else if (pl.label) {
        const tip = pts[pts.length - 1];
        ctx.font = '700 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const tw = ctx.measureText(pl.label).width + 16, x = Math.min(tip[0] + 14, this.cw - tw - 6), y = Math.max(16, tip[1] - 22);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y - 11, tw, 22, 11); else ctx.rect(x, y - 11, tw, 22);
        ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = pl.col; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillText(pl.label, x + 8, y + 0.5);
      }
    }
  };
  // A piece of the front (src/04l_angriff.js): the land it will take, its rim, and the stretch of the border it starts from,
  // glowing in the own colour. Its shape is worked out once per piece (Path2D in tiles) and only moved with the map
  const PIECES = new WeakMap();
  function pieceShape(g, p) {
    let s = PIECES.get(p); if (s) return s;
    const W = g.W, C = g.zell ? G.CELL : 2, fill = new Path2D(), rim = new Path2D(), L = p.lane;
    // runs of tiles along the rows, and the rim along rows and columns
    let sx = 0, sy = 0, n = 0; const rows = new Map(); for (const t of L) { const x = t % W, y = (t - x) / W; sx += x; sy += y; n++; let r = rows.get(y); if (!r) rows.set(y, r = []); r.push(x); }
    for (const [y, r] of rows) { r.sort(function (a, b) { return a - b; }); for (let i = 0; i < r.length;) { let j = i; while (j + 1 < r.length && r[j + 1] === r[j] + 1) j++; fill.rect(r[i], y, r[j] - r[i] + 1, 1); i = j + 1; } }
    for (const t of L) { const x = t % W, y = (t - x) / W; if (!L.has(t - W)) { rim.moveTo(x, y); rim.lineTo(x + 1, y); } if (!L.has(t + W)) { rim.moveTo(x, y + 1); rim.lineTo(x + 1, y + 1); } if (x === 0 || !L.has(t - 1)) { rim.moveTo(x, y); rim.lineTo(x, y + 1); } if (x === W - 1 || !L.has(t + 1)) { rim.moveTo(x + 1, y); rim.lineTo(x + 1, y + 1); } }
    const line = [], P = p.line; for (let i = 0; i < P.length; i++) { let x = 0, y = 0, m = 0; const w = Math.min(C, i, P.length - 1 - i); for (let k = i - w; k <= i + w; k++) { x += P[k] % W + 0.5; y += Math.floor(P[k] / W) + 0.5; m++; } if (i % 2 === 0 || i === P.length - 1) line.push([x / m, y / m]); }
    s = { fill: fill, rim: rim, line: line, cx: sx / n + 0.5, cy: sy / n + 0.5 }; PIECES.set(p, s); return s;
  }
  function drawPiece(ctx, g, p, z, ox, oy, col, own, alpha) {
    const s = pieceShape(g, p); ctx.save(); ctx.translate(ox, oy); ctx.scale(z, z);
    ctx.globalAlpha = 0.2 * alpha; ctx.fillStyle = col; ctx.fill(s.fill);
    ctx.lineCap = 'square'; ctx.globalAlpha = 0.5 * alpha; ctx.lineWidth = 3 / z; ctx.strokeStyle = 'rgb(10,16,24)'; ctx.stroke(s.rim); ctx.globalAlpha = 0.9 * alpha; ctx.lineWidth = 1.3 / z; ctx.strokeStyle = col; ctx.stroke(s.rim);
    ctx.beginPath(); s.line.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); if (s.line.length === 1) ctx.lineTo(s.line[0][0] + 0.01, s.line[0][1]);
    ctx.lineCap = ctx.lineJoin = 'round'; for (const w of EL() ? [[8, 0.2, own], [4.4, 0.75, 'rgb(10,16,24)'], [2.4, 1, own]] : [[16, 0.18, own], [10, 0.3, own], [6.5, 0.85, 'rgb(10,16,24)'], [4, 1, own]]) { ctx.globalAlpha = w[1] * alpha; ctx.lineWidth = w[0] / z; ctx.strokeStyle = w[2]; ctx.stroke(); }
    ctx.restore(); return [s.cx * z + ox, s.cy * z + oy];
  }
  function pill(ctx, s, x, y, col, cw) {
    if (EL()) { G.Linien.tag(ctx, s, x, Math.max(16, y), G.Linien.rgb(col), { mid: true, big: true, cw: cw }); return; }
    ctx.font = '700 13px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(s).width + 16, lx = Math.max(6, Math.min(x - tw / 2, cw - tw - 6)), ly = Math.max(16, y);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx, ly - 11, tw, 22, 11); else ctx.rect(lx, ly - 11, tw, 22);
    ctx.fillStyle = 'rgba(10,16,24,.92)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = col; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(s, lx + 8, ly + 0.5);
  }
  // Which own thrust arrow lies under a point of the screen (within a few pixels), or null.
  View.prototype.planAt = function (sx, sy) { return this.arrowAt(sx, sy, this.planHits); };
  View.prototype.arrowAt = function (sx, sy, list) {
    const hits = list || this.arrowHits || [];
    let best = null, bd = 16;   // (px; 12 until 25.12.2026: a wedge was hard to hit)
    for (const e of hits) {
      if (e.lane) { if (e.lane.has(Math.floor((sy - e.oy) / e.z) * e.W + Math.floor((sx - e.ox) / e.z)) && bd > 1) { bd = 1; best = e.id; } continue; }
      if (e.c) { const d = Math.hypot(sx - e.c[0], sy - e.c[1]); if (d <= Math.max(14, e.c[2]) && d - Math.max(14, e.c[2]) < bd) { bd = 0; best = e.id; } continue; }
      const p = e.pts;
      for (let i = 1; i < p.length; i++) {
        const ax = p[i - 1][0], ay = p[i - 1][1], dx = p[i][0] - ax, dy = p[i][1] - ay, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((sx - ax) * dx + (sy - ay) * dy) / l2)), d = Math.hypot(sx - ax - dx * t, sy - ay - dy * t);
        if (d < bd) { bd = d; best = e.id; }
      }
    }
    return best;
  };

  View.prototype.drawFronts = function (ctx, g, z, ox, oy, now) {
    const h = g.human;
    if (!h || !h.alive || g.phase !== 'play') return;
    const cw = this.cw, ch = this.ch, fmtT = G.fmtTroops;
    if (this.fronts && this.fronts.size > 64) this.fronts.clear();
    const plate = function (x, y, a, b, bad) {
      if (EL()) { G.Linien.tag(ctx, a, x, y - 18, bad ? 'foe' : 'plain', { mid: true, big: true, cw: cw, sub: b, bad: bad }); return; }
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const wa = ctx.measureText(a).width, wb = b ? ctx.measureText(b).width + 8 : 0, w = wa + wb + 16, hh = 20;
      const px = within(x - w / 2, 4, cw - w - 4), py = y - hh - 9;
      ctx.beginPath(); ctx.moveTo(x - 5, py + hh - 0.5); ctx.lineTo(x, py + hh + 6); ctx.lineTo(x + 5, py + hh - 0.5); ctx.closePath();
      ctx.fillStyle = bad ? 'rgba(120,22,16,.94)' : 'rgba(13,20,27,.92)'; ctx.fill();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, w, hh, 6); else ctx.rect(px, py, w, hh);
      ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = bad ? 'rgba(255,150,140,.8)' : 'rgba(255,255,255,.35)'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(a, px + 8, py + hh / 2 + 0.5);
      if (b) { ctx.fillStyle = '#ffd27a'; ctx.fillText(b, px + 8 + wa + 8, py + hh / 2 + 0.5); }
    };
    for (const at of h.out) {
      if (!at.active) continue;
      const e = this.frontSpot(g, at, now);
      if (!e.ok) continue;
      const x = (e.x + 0.5) * z + ox, y = (e.y + 0.5) * z + oy;
      if (x < -40 || y < -10 || x > cw + 40 || y > ch + 40) continue;
      plate(x, y, fmtT(at.troops), at.want >= 1 ? '+' + fmtT(at.want) + ' unterwegs' : '', false);
    }
    let shown = 0;
    for (const at of h.inc) {
      if (!at.active || at.troops < 1 || shown >= 4) continue;
      const e = this.frontSpot(g, at, now);
      if (!e.ok) continue;
      const x = (e.x + 0.5) * z + ox, y = (e.y + 0.5) * z + oy;
      if (x < -40 || y < -10 || x > cw + 40 || y > ch + 40) continue;
      plate(x, y, fmtT(at.troops), '', true); shown++;
    }
  };

  // A group of warships (16.12.2026, src/07_ui.js, shipGroupSend): the frame of a right drag over the
  // water, while a group is picked a line from each ship to the mouse, and after an order a dashed line
  // from each ship to its goal, fading away within SHIP_FADE ms. (Where they sail, they lift the fog of
  // «Langes Spiel», fogScan.)
  const SHIP_FADE = 6000;
  View.prototype.drawShipOrders = function (ctx, g, z, ox, oy, now) {
    const h = g.human;
    if (!h) return;
    const b = this.shipBox;
    if (b) {
      const x = Math.min(b.x0, b.x), y = Math.min(b.y0, b.y), w = Math.abs(b.x - b.x0), hh = Math.abs(b.y - b.y0);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x, y, w, hh);
      if (EL()) { ctx.beginPath(); ctx.rect(x, y, w, hh); G.Linien.rim(ctx, 'plain', 0.9, 1.2); } else {
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,22,.55)'; ctx.strokeRect(x, y, w, hh);
      ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.strokeRect(x, y, w, hh); ctx.setLineDash([]); }
    }
    const pick = this.shipPick, orders = this.shipOrders;
    // «Langes Spiel»: who goes with whom: a dotted line from each follower to its leader, for a picked ship and
    // for a moment after the order
    const fs = this.shipFol, fk = fs ? 1 - (now - fs.at) / 5000 : 0, sel = this.shipSel;
    if (g.lang && (fk > 0 || sel >= 0 || pick.size)) {
      for (const u of h.units) {
        if (!u.fol || !u.active) continue; const all = sel === u.id || sel === u.fol || pick.has(u.id) || pick.has(u.fol); if (!all && !(fk > 0 && fs.id === u.fol)) continue;
        let L = null; for (const v of h.units) if (v.id === u.fol) { L = v; break; } if (!L) continue;
        ctx.globalAlpha = all ? 0.9 : Math.min(0.9, fk * 2);
        if (EL()) { const P = function (q) { return [((q.vx !== undefined ? q.vx : q.x) + 0.5) * z + ox, ((q.vy !== undefined ? q.vy : q.y) + 0.5) * z + oy]; }, b = P(L), zz = z * (g.S || 1); G.Linien.way(ctx, [P(u), b], 'own', 0.9, { cut: Math.max(12, warSize(zz, L.cls) * 0.9), now: now }); G.Linien.box(ctx, b[0], b[1], Math.max(10, warSize(zz, L.cls) * 1.15), 'own', 0.8); continue; }
        ctx.beginPath(); ctx.moveTo(((u.vx !== undefined ? u.vx : u.x) + 0.5) * z + ox, ((u.vy !== undefined ? u.vy : u.y) + 0.5) * z + oy); ctx.lineTo(((L.vx !== undefined ? L.vx : L.x) + 0.5) * z + ox, ((L.vy !== undefined ? L.vy : L.y) + 0.5) * z + oy);
        ctx.setLineDash([2, 5]); ctx.lineCap = 'round'; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(8,14,22,.45)'; ctx.stroke(); ctx.lineWidth = 1.8; ctx.strokeStyle = '#9fe6ff'; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
      }
      ctx.globalAlpha = 1;
    }
    if (g.eco) this.drawTasks(ctx, g, h, sel, pick, z, ox, oy);
    if (!(pick.size && this.shipAim) && !orders.length) return;
    const byId = new Map();
    for (const u of h.units) if (u.type === UT.WARSHIP && u.active) byId.set(u.id, u);
    const at = function (u) { return { x: ((u.vx !== undefined ? u.vx : u.x) + 0.5) * z + ox, y: ((u.vy !== undefined ? u.vy : u.y) + 0.5) * z + oy }; };
    // the preview: where the picked ships would go
    if (pick.size && this.shipAim) {
      const a = this.shipAim;
      if (EL()) { for (const id of pick) { const u = byId.get(id); if (!u) continue; const p = at(u); G.Linien.way(ctx, [[p.x, p.y], [a.x, a.y]], 'plain', 0.7, { cut: 12 }); } G.Linien.aim(ctx, a.x, a.y, 9, 'plain'); } else {
      ctx.setLineDash([4, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath();
      for (const id of pick) { const u = byId.get(id); if (!u) continue; const p = at(u); ctx.moveTo(p.x, p.y); ctx.lineTo(a.x, a.y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(a.x, a.y, 9, 0, 6.2832);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,22,.5)'; ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    }
    // the orders: a dashed line from each ship to its goal, fading; gone when the ship is there
    const W = g.W;
    for (let i = orders.length - 1; i >= 0; i--) {
      const o = orders[i], u = byId.get(o.id), k = 1 - (now - o.at) / SHIP_FADE;
      const tx = (o.t % W + 0.5) * z + ox, ty = (((o.t / W) | 0) + 0.5) * z + oy;
      if (!u || k <= 0) { orders.splice(i, 1); continue; }
      const p = at(u);
      if (Math.hypot(p.x - tx, p.y - ty) < Math.max(4, z * 1.2)) { orders.splice(i, 1); continue; }
      ctx.globalAlpha = k;
      if (EL()) { G.Linien.way(ctx, [[p.x, p.y], [tx, ty]], 'plain', 0.9, { now: now, cut: 9 }); G.Linien.point(ctx, tx, ty, 'plain', 1); continue; }
      ctx.lineDashOffset = -now / 60;
      ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,14,22,.45)'; ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#e8f4ff'; ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(tx, ty, 2.5, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  View.prototype.drawMarks = function (ctx, g, z, ox, oy, now) {
    const h = g.human, W = g.W;
    if (h && h.spawned && g.phase === 'spawn' && h.spawnTile >= 0) {
      const x = (h.spawnTile % W + 0.5) * z + ox, y = (((h.spawnTile / W) | 0) + 0.5) * z + oy;
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      const r = Math.max(16, (g.R.spawn + 2) * z) + pulse * (EL() ? 3 : 8);
      if (EL()) { G.Linien.ring(ctx, x, y, r, 'plain'); G.Linien.box(ctx, x, y, r + 7, 'gold'); } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(16,22,29,0.55)'; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    }
    // the target of a campaign level (src/03d_level.js): a slowly breathing golden ring
    if (g.lv && g.lv.goal >= 0 && !g.lv.over) {
      const x = (g.lv.goal % W + 0.5) * z + ox, y = (((g.lv.goal / W) | 0) + 0.5) * z + oy;
      const r = Math.max(14, 6 * z) + (0.5 + 0.5 * Math.sin(now / 320)) * 6;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,22,29,0.5)'; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#f4b740'; ctx.stroke();
    }
    // the pins of a level tip (src/07b_level.js): «tap here»
    // (off screen: a gold arrow at the edge shows the way)
    if (this.pins && this.pins.length) for (const t of this.pins) {
      if (t < 0) continue;
      const x = (t % W + 0.5) * z + ox, y = (((t / W) | 0) + 0.5) * z + oy, m = 28;
      if (x > 12 && y > 36 && x < this.cw - 12 && y < this.ch - 4) drawPin(ctx, x, y, now, t);
      else drawEdge(ctx, G.within(x, m, this.cw - m), G.within(y, m, this.ch - m), Math.atan2(y - this.ch / 2, x - this.cw / 2), now);
    }
    if (this.mark >= 0) {
      const x = (this.mark % W + 0.5) * z + ox, y = (((this.mark / W) | 0) + 0.5) * z + oy;
      if (EL()) { G.Linien.box(ctx, x, y, 8, 'plain'); return; }
      ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.2832);
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(16,22,29,0.6)'; ctx.stroke();
      ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
  };

  // ---------- level marks as pixel sprites, to match the pixel map ----------
  const PIN = [            '...kkkkk...',
    '..kghhggk..',
    '.kghhggggk.',
    'kghgkkkggdk',
    'kghkwwwkgdk',
    'kggkwwwkgdk',
    'kggkwwwkgdk',
    'kgggkkkggdk',
    '.kggggggdk.',
    '.kdggggddk.',
    '..kdgggdk..',
    '..kddgddk..',
    '...kdgdk...',
    '....kdk....',
    '.....k.....'
  ];
  const ARROW = [          // pointing right
    'kk......',
    'khk.....',
    'kghk....',
    'kgghk...',
    'kggghk..',
    'kgggggk.',
    'kggggdk.',
    'kgggdk..',
    'kggdk...',
    'kgdk....',
    'kdk.....',
    'kk......'
  ];
  const ARROW_D = [          // pointing down right
    '........k',
    '.......kk',
    '......khk',
    '.....khdk',
    '....khgdk',
    '...khggdk',
    '..khgggdk',
    '.khdddddk',
    'kkkkkkkkk'
  ];
  const PAL = { k: '#10161d', h: '#ffe39a', g: '#f4b740', d: '#c4831a', w: '#fff7e6' };
  // draw a sprite, `rot` quarter turns clockwise, centred on x, y (or with its bottom at y)
  function sprite(ctx, rows, x, y, px, rot, bottom) {
    const h = rows.length, w = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    const sw = rot % 2 ? h : w, sh = rot % 2 ? w : h;
    const x0 = Math.round(x - sw * px / 2), y0 = Math.round(bottom ? y - sh * px : y - sh * px / 2);
    for (let r = 0; r < h; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      let cx = c, cy = r;
      if (rot === 1) { cx = h - 1 - r; cy = c; } else if (rot === 2) { cx = w - 1 - c; cy = h - 1 - r; } else if (rot === 3) { cx = r; cy = w - 1 - c; }
      ctx.fillStyle = PAL[ch]; ctx.fillRect(x0 + cx * px, y0 + cy * px, px, px);
    }
  }
  function drawEdge(ctx, x, y, ang, now) {
    // eight directions: a straight or a diagonal sprite, turned by quarter turns (stays pixel-sharp)
    const o = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8, step = Math.round(Math.sin(now / 220) * 1.5) * 2;
    const ux = Math.round(Math.cos(o * Math.PI / 4)), uy = Math.round(Math.sin(o * Math.PI / 4));
    ctx.save(); ctx.globalAlpha = 0.95;
    if (o % 2 === 0) sprite(ctx, ARROW, x + ux * step, y + uy * step, 2, o / 2);
    else sprite(ctx, ARROW_D, x + ux * step, y + uy * step, 2, (o - 1) / 2);
    ctx.restore();
  }
  // A map pin: a gold drop that hops above its spot, and a pixel ring that spreads on the ground.
  function drawPin(ctx, x, y, now, seed) {
    const px = 2, ph = (now + (seed % 997) * 3) / 1000, ring = (ph % 1.6) / 1.6;
    x = Math.round(x / px) * px; y = Math.round(y / px) * px;
    ctx.save();
    // the ring: square dots on an ellipse, fading as it grows
    const rx = 4 + ring * 18, ry = rx * 0.45, n = Math.max(10, Math.round(rx * 1.4));
    ctx.fillStyle = 'rgba(244,183,64,' + (0.9 * (1 - ring)).toFixed(3) + ')';
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832;
      ctx.fillRect(Math.round((x + Math.cos(a) * rx) / px) * px - 1, Math.round((y + Math.sin(a) * ry) / px) * px - 1, px, px);
    }
    ctx.fillStyle = 'rgba(8,12,18,0.45)';
    ctx.fillRect(x - 3 * px, y - px, 6 * px, 2 * px); ctx.fillRect(x - 2 * px, y - 2 * px, 4 * px, 4 * px);
    // hops in whole pixels
    const lift = Math.round(Math.abs(Math.sin(ph * 2.6)) * 3) * px;
    sprite(ctx, PIN, x, y - lift + px, px, 0, true);
    ctx.restore();
  }

  // Float a line of text up from a place on the map (gold won, for example).
  View.prototype.floatText = function (x, y, text) {
    this.fxList.push({ k: 'text', x: x, y: y, text: text, t0: performance.now() });
  };

  // Preview while a bomb is being aimed: reach of every air defence, the flight path from the silo,
  // the point of impact and how far the blast goes.
  // The look of everything around bombs follows OpenFront: thin dashed rings that slowly turn,
  // in three colours by whose it is (green yours, yellow an ally's, red an enemy's), a white
  // dashed flight path that turns red where air defence can reach it, and no heavy fills.
  const REL = { self: '70,230,120', ally: '255,225,70', enemy: '255,72,60', aim: '255,255,255' };
  const TONED = { '70,230,120': 'ok', '255,225,70': 'ally', '255,72,60': 'foe', '255,255,255': 'plain' };   // REL in the tones of the lines
  function dashRing(ctx, x, y, r, rgb, alpha, now, speed, width) {
    if (EL()) { G.Linien.ring(ctx, x, y, r, TONED[rgb] || rgb, { a: alpha }); return; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    ctx.setLineDash([12, 6]); ctx.lineDashOffset = -now / 1000 * (speed || 14);
    ctx.lineWidth = (width || 1.5) + 2; ctx.strokeStyle = 'rgba(8,12,18,' + (alpha * 0.45).toFixed(3) + ')'; ctx.stroke();
    ctx.lineWidth = width || 1.5; ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha.toFixed(3) + ')'; ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  }
  // The two circles of a blast: the turning dashed outer ring (half the land inside is lost) and
  // the solid inner one (nothing survives), both breathing slightly.
  function telegraph(ctx, x, y, rin, rout, rgb, now) {
    if (EL()) { G.Linien.blast(ctx, x, y, rin, rout, TONED[rgb] || rgb, now); return; }
    const al = 0.85 + 0.1 * Math.sin(now / 1000 * 3);
    ctx.beginPath(); ctx.arc(x, y, rout, 0, 6.2832);
    ctx.fillStyle = 'rgba(' + rgb + ',0.07)'; ctx.fill();
    dashRing(ctx, x, y, rout, rgb, al, now, 20, 1.5);
    ctx.beginPath(); ctx.arc(x, y, rin, 0, 6.2832);
    ctx.fillStyle = 'rgba(' + rgb + ',' + (al - 0.6).toFixed(3) + ')'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,18,' + (al * 0.4).toFixed(3) + ')'; ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(' + rgb + ',' + al.toFixed(3) + ')'; ctx.stroke();
  }
  // Reach of every air defence in sight. `only` limits it to the player's own.
  View.prototype.drawSamRings = function (ctx, g, z, ox, oy, now, only, by) {
    const h = g.human, hostile = [], own = RL ? { self: [], ally: [], enemy: [] } : null;
    for (const u of g.structAt.values()) {
      if (u.type !== UT.SAM || u.cls === 2 || !u.built || hid(g, u)) continue;
      const rel = h && u.owner === h ? 'self' : h && h.allies.has(u.owner.id) ? 'ally' : 'enemy';
      if (rel === 'enemy') hostile.push(u);
      if (only && rel !== only) continue;
      const x = (u.x + 0.5) * z + ox, y = (u.y + 0.5) * z + oy; let r = g.samRange(u) * z;
      if (x < -r || y < -r || x > this.cw + r || y > this.ch + r) continue;
      if (RL) {   // only against what flies now (by: a list per attacker, his research counts) or is being aimed (a weapon)
        if (by instanceof Map) { r = 0; for (const e of by) r = Math.max(r, samRing(g, u, e[0], e[1]) * z); if (!r) continue; }
        else if (by === undefined || rel !== 'enemy' || !(r = g.samReach(u, by, h) * z)) continue;
        own[rel].push({ x: x, y: y, r: r, p: by instanceof Map || !h ? 0 : g.isDry(u) ? -1 : g.hitOdds(u, by, h) }); continue;
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
      ctx.fillStyle = 'rgba(' + REL[rel] + ',0.05)'; ctx.fill();
      dashRing(ctx, x, y, r, REL[rel], 0.8, now, 14, 1.5);
      ctx.fillStyle = 'rgba(' + REL[rel] + ',0.95)'; glyph(ctx, 'sam', x, y - within(5 + z * 3, 9, 22) * 0.95, 12);
    }
    // «Rework» (30.12.2026): what covers the same land is one area with one outline, however many there are
    if (own) for (const rel in own) {
      const cs = own[rel]; if (!cs.length) continue;
      ctx.beginPath(); for (const c of cs) { ctx.moveTo(c.x + c.r, c.y); ctx.arc(c.x, c.y, c.r, 0, 6.2832); }
      ctx.fillStyle = 'rgba(' + REL[rel] + ',0.06)'; ctx.fill();
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i], near = [];
        for (let j = 0; j < cs.length; j++) { const o = cs[j], d = Math.hypot(o.x - c.x, o.y - c.y); if (j !== i && d < o.r + c.r && (d > 1e-6 || j < i)) near.push(o); }
        if (!restArcs(ctx, c, near)) continue;
        if (EL()) { G.Linien.rim(ctx, TONED[REL[rel]], 0.85, 1.3); continue; }
        ctx.setLineDash([12, 6]); ctx.lineDashOffset = -now / 1000 * 14;
        ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,18,.36)'; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(' + REL[rel] + ',.8)'; ctx.stroke();
        ctx.setLineDash([]); ctx.lineDashOffset = 0;
      }
      if (cs.length < 30) { ctx.fillStyle = 'rgba(' + REL[rel] + ',0.95)'; for (const c of cs) {
        const y = c.y - within(5 + z * 3, 9, 22) * 0.95; glyph(ctx, 'sam', c.x, y, 12); if (!c.p) continue;
        // its chance to hit what is aimed, the very die it rolls (src/04m_luft.js, hitOdds)
        const s = c.p < 0 ? 'leer' : Math.round(100 * c.p) + ' %'; if (EL()) { G.Linien.tag(ctx, s, c.x, y - 16, TONED[REL[rel]], { mid: true }); ctx.fillStyle = 'rgba(' + REL[rel] + ',0.95)'; continue; } ctx.font = '700 13px Barlow Condensed, Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(8,12,18,.85)'; ctx.strokeText(s, c.x, y - 7); ctx.fillText(s, c.x, y - 7);
      } }
    }
    return hostile;
  };

  View.prototype.drawAim = function (ctx, g, z, ox, oy, now) {
    const a = this.aim, W = g.W, h = g.human, R = g.R;
    const tx = (a.tile % W + 0.5) * z + ox, ty = (((a.tile / W) | 0) + 0.5) * z + oy;
    const hostile = this.drawSamRings(ctx, g, z, ox, oy, now, null, a.type === UT.MIRV ? UT.WARHEAD : a.type);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    if (a.silo) {
      const sx = (a.silo.x + 0.5) * z + ox, sy = (a.silo.y + 0.5) * z + oy;
      const ax = a.tile % W, ay = (a.tile / W) | 0;
      const dist = Math.max(1, Math.hypot(ax - a.silo.x, ay - a.silo.y));
      const lift = Math.min(dist * 0.28, 70) * z * (a.type === UT.CRUISE ? 0.12 : 1), n = 64;
      // split the flight into stretches that air defence can and cannot reach
      const pts = [], hot = [];
      for (let i = 0; i <= n; i++) {
        const q = i / n, gx = a.silo.x + (ax - a.silo.x) * q, gy = a.silo.y + (ay - a.silo.y) * q;
        let danger = false;
        if (a.type !== UT.MIRV) for (const u of hostile) {
          const sr = RL ? g.samReach(u, a.type, h) : g.samRange(u) * (a.type === UT.CRUISE ? 0.5 : 1);
          if ((gx - u.x) * (gx - u.x) + (gy - u.y) * (gy - u.y) <= sr * sr) { danger = true; break; }
        }
        pts.push([sx + (tx - sx) * q, sy + (ty - sy) * q - Math.sin(Math.PI * q) * lift]);
        hot.push(danger);
      }
      const stroke = function (red) {
        ctx.beginPath();
        let open = false;
        for (let i = 1; i <= n; i++) {
          if (hot[i] !== red) { open = false; continue; }
          if (!open) { ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); open = true; }
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.setLineDash(red ? [] : [8, 4]);
        ctx.lineWidth = 5.5; ctx.strokeStyle = red ? 'rgba(150,90,90,.75)' : 'rgba(140,140,140,.6)'; ctx.stroke();
        ctx.lineWidth = 2.5; ctx.strokeStyle = red ? 'rgb(255,80,80)' : (a.ok ? '#fff' : 'rgb(190,200,210)'); ctx.stroke();
        ctx.setLineDash([]);
      };
      const E = EL() ? G.Linien : null;
      if (E) { for (const red of [false, true]) { ctx.beginPath(); for (let i = 1, open = false; i <= n; i++) { if (hot[i] !== red) { open = false; continue; } if (!open) ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); open = true; ctx.lineTo(pts[i][0], pts[i][1]); } ctx.lineCap = 'butt'; E.rim(ctx, red ? 'foe' : a.ok ? 'plain' : 'dim', 0.95, red ? 1.8 : 1.4); } E.way(ctx, pts, a.ok ? 'plain' : 'dim', 0.9, { gap: 70, now: now, bare: true }); }
      else { stroke(false); stroke(true); }
      // small circles where the bomb enters and leaves reach, a cross where it would first be met
      let first = -1;
      for (let i = 1; i <= n; i++) if (hot[i] !== hot[i - 1]) {
        if (first < 0 && hot[i]) first = i;
        if (E) { E.point(ctx, pts[i][0], pts[i][1], hot[i] ? 'foe' : 'plain', 0.95); continue; }
        ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], 4.5, 0, 6.2832);
        ctx.fillStyle = 'rgba(8,12,18,.8)'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = hot[i] ? 'rgb(255,80,80)' : '#fff'; ctx.stroke();
      }
      if (first >= 0) {
        const m = pts[Math.min(n, first + 2)], c = 6;
        if (E) E.tag(ctx, 'Abwehr', m[0] + 6, m[1] - 14, 'foe'); else {
        ctx.beginPath(); ctx.moveTo(m[0] - c, m[1] - c); ctx.lineTo(m[0] + c, m[1] + c); ctx.moveTo(m[0] + c, m[1] - c); ctx.lineTo(m[0] - c, m[1] + c);
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,12,18,.7)'; ctx.stroke();
        ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgb(255,80,80)'; ctx.stroke(); }
      }
      if (E) E.box(ctx, sx, sy, 12, 'ok'); else dashRing(ctx, sx, sy, 13, REL.self, 0.9, now, 14, 1.5);
    }
    // the blast: white while you aim, yellow when it would hit an ally and break the alliance
    const b = g.eco && (a.type === UT.SRBM || a.type === UT.CAS) ? [(a.type === UT.CAS ? g.cluR() : g.frontR(h)) * 0.6, a.type === UT.CAS ? g.cluR() : g.frontR(h)] : blast(R, a.type) || [R.headIn, R.headOut];
    let rgb = REL.aim;
    if (h) { const o = g.owner[a.tile]; if (o && o !== h.id && h.allies.has(o)) rgb = REL.ally; }
    if (!a.ok) rgb = '200,208,216';
    telegraph(ctx, tx, ty, b[0] * z, b[1] * z, rgb, now);
    if (EL()) { G.Linien.aim(ctx, tx, ty, 10, a.ok ? TONED[rgb] || rgb : 'dim'); return; }
    ctx.beginPath();
    ctx.moveTo(tx - 9, ty); ctx.lineTo(tx - 3, ty); ctx.moveTo(tx + 3, ty); ctx.lineTo(tx + 9, ty);
    ctx.moveTo(tx, ty - 9); ctx.lineTo(tx, ty - 3); ctx.moveTo(tx, ty + 3); ctx.lineTo(tx, ty + 9);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,12,18,.7)'; ctx.stroke();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff'; ctx.stroke();
  };

  G.View = View;
})(globalThis.G = globalThis.G || {});
