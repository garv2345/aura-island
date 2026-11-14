// One-time source migration; the application's views live in src/panels.js.
const fs=require('node:fs'),path=require('node:path');const file=path.join(__dirname,'../src/renderer.js');let s=fs.readFileSync(file,'utf8');
const replacements=[
 ['function homeView()','function activityView()',"function homeView(){return AuraPanels.home({state,stats,esc,button});}\n"],
 ['function chatView()','const utilities =',"function chatView(){return AuraPanels.chat({state,messages,busy,attachedImage,esc,button,empty});}\n"],
 ['function settingsView()','function toggle(',"function settingsView(){return AuraPanels.settings({state,esc,button,toggle});}\nfunction aiView(){return AuraPanels.ai({state,connection:codexConnection,esc,button});}\n"]
];
for(const [start,end,value]of replacements){const a=s.indexOf(start),b=s.indexOf(end,a);if(a<0||b<0)throw new Error('Source already migrated or missing: '+start);s=s.slice(0,a)+value+s.slice(b);}fs.writeFileSync(file,s);
