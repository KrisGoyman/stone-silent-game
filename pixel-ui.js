const icons={
 stone:['000111110000','001000001000','010001000100','010001000100','100001000010','100111110010','101001001010','010001000100','010001000100','001000001000','000111110000','000000000000'],
 mute:['000010000000','000110000000','001110000000','111110000000','111110010010','111110001100','111110001100','111110010010','001110000000','000110000000','000010000000','000000000000'],
 sound:['000010000000','000110001000','001110000100','111110010010','111110001010','111110001010','111110001010','111110010010','001110000100','000110001000','000010000000','000000000000'],
 help:['111111111111','100000000001','100011110001','100100001001','100000001001','100000110001','100001000001','100001000001','100000000001','100001000001','100000000001','111111111111'],
 fullscreen:['111100001111','100000000001','100000000001','100000000001','000000000000','000000000000','000000000000','000000000000','100000000001','100000000001','100000000001','111100001111'],
 up:['000000000000','000001100000','000011110000','000110011000','001100001100','011000000110','000001100000','000001100000','000001100000','000001100000','000000000000','000000000000']
};
function svg(name){const rows=icons[name];let blocks='';for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)if(rows[y][x]==='1')blocks+=`<rect x="${x}" y="${y}" width="1" height="1" stroke="none"/>`;return `<svg viewBox="0 0 12 12" fill="currentColor" stroke="none" shape-rendering="crispEdges" aria-hidden="true">${blocks}</svg>`;}
export function setSoundIcon(enabled){document.getElementById('sound').innerHTML=svg(enabled?'sound':'mute');}
export function setupPixelIcons(){setSoundIcon(true);document.getElementById('help').innerHTML=svg('help');document.getElementById('fullscreen').innerHTML=svg('fullscreen');document.querySelector('.brand>svg').outerHTML=svg('stone');document.querySelector('.orbit').innerHTML=svg('up');document.querySelector('#primary>svg').outerHTML=svg('stone');}
