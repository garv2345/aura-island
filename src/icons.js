(function(root){
  'use strict';
  // Local vectors: no icon font, network request, image decoder or animation loop.
  const shapes={phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',plus:'<rect x="3" y="3" width="18" height="18" rx="6"/><path d="M12 8v8M8 12h8"/>',
    home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-5 2 2-5v-5.5A8.5 8.5 0 0 1 12.5 3 8.5 8.5 0 0 1 21 11.5Z"/><path d="M8 9h9M8 13h6"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    settings:'<path d="m9.3 3-.5 2.2-2 .9-2-.7-2 3.4 1.5 1.6v2.3L2.8 15l2 3.4 2-.7 2 .9.5 2.4h4.4l.5-2.4 2-.9 2 .7 2-3.4-1.5-1.3v-2.3L20.2 9l-2-3.4-2 .7-2-.9-.5-2.4Z"/><circle cx="11.5" cy="12" r="3"/>',
    collapse:'<path d="m6 14 6-6 6 6"/>',
    focus:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3M18 6l2-2"/>',
    music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
    spotify:'<circle cx="12" cy="12" r="10.7" fill="currentColor" stroke="none"/><g fill="none" stroke="#0c2114" stroke-width="1.65" stroke-linecap="round"><path d="M5.5 8.7c4.15-1.2 8.7-.8 12.45 1.25M6.3 12.1c3.5-.95 7.25-.6 10.55 1.05M7.05 15.35c2.9-.7 5.95-.4 8.7.9"/></g>',
    play:'<path d="m8 4 13 8L8 20Z" fill="currentColor" stroke="none"/>',
    pause:'<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    previous:'<path d="M5 5v14M19 5l-11 7 11 7Z"/>',
    next:'<path d="M19 5v14M5 5l11 7-11 7Z"/>',
    volume:'<path d="M11 4 6 8H3v8h3l5 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
    muted:'<path d="M11 4 6 8H3v8h3l5 4ZM16 9l6 6M22 9l-6 6"/>',
    files:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    clipboard:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/><path d="M9 12h6M9 16h6"/>',
    note:'<path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9M8 16l1-4L19 2l3 3-10 10Z"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 11h18M7 15h2M13 15h2"/>',
    weather:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    robot:'<rect x="3" y="7" width="18" height="14" rx="4"/><path d="M12 3v4M1 12v4M23 12v4M8 12v3M16 12v3"/><circle cx="12" cy="2" r="1"/>',
    connection:'<path d="M8 2v6M16 2v6M6 8h12v3a6 6 0 0 1-12 0ZM12 17v5"/>',
    wardrobe:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4a4 4 0 0 1-8 0Z"/>',
    account:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6"/>',
    island:'<rect x="2" y="5" width="20" height="10" rx="5"/><path d="M7 19h10M10 10h.01M14 10h.01"/>',
    guard:'<path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6ZM8 12l3 3 5-6"/>',
    project:'<path d="m8 5-6 7 6 7M16 5l6 7-6 7M14 3l-4 18"/>',
    activity:'<path d="M2 12h4l3-8 6 16 3-8h4"/>',
    video:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3Z"/>',
  };
  const names={tools:'grid',apps:'grid',ai:'chat',connect:'connection',robo:'robot',notifications:'bell',about:'info',eventSetup:'connection'};
  function icon(name){return '<svg class="aura-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(shapes[names[name]||name]||shapes.grid)+'</svg>';}
  function player(media={}){const id=String(media.sourceApp||'').toLowerCase();return id.includes('spotify')?{icon:'spotify',name:'Spotify'}:id.includes('youtube')?{icon:'video',name:'YouTube'}:{icon:'music',name:'Music'};}
  root.AuraIcons={icon,player};
})(globalThis);
