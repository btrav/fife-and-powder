const fs=require('fs');
const src=fs.readFileSync(__dirname+'/sheet-src.html','utf8');
const a=fs.readFileSync(__dirname+'/assets.js','utf8');
fs.writeFileSync(__dirname+'/asset-sheet.html',src.replace('/*ASSETS*/',()=>a));
