'use strict';
const anchors=['top-left','top-center','top-right','middle-left','middle-center','middle-right','bottom-left','bottom-center','bottom-right'];
function bounds(display,width,height,settings={}){
 const a=display.workArea||display.bounds,w=Math.max(1,Math.min(Math.round(width),Math.floor(a.width))),h=Math.max(1,Math.min(Math.round(height),Math.floor(a.height)));
 const [vertical,horizontal]=(anchors.includes(settings.positionAnchor)?settings.positionAnchor:'top-center').split('-');
 const dx=Number.isFinite(settings.positionX)?settings.positionX:0,dy=Number.isFinite(settings.positionY)?settings.positionY:0,gap=settings.float?12:0;
 let x=a.x+(horizontal==='center'?(a.width-w)/2:horizontal==='right'?a.width-w:0)+dx;
 let y=a.y+(vertical==='middle'?(a.height-h)/2:vertical==='bottom'?a.height-h-gap:gap)+dy;
 x=Math.max(Math.ceil(a.x),Math.min(Math.floor(a.x+a.width-w),Math.round(x)));
 y=Math.max(Math.ceil(a.y),Math.min(Math.floor(a.y+a.height-h),Math.round(y)));
 return {x,y,width:w,height:h};
}
module.exports={bounds,anchors};
