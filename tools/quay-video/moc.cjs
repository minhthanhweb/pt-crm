/* gộp out/*.json thành <thư mục>/moc.json và chép mp4 */
const fs=require('fs'),d=process.argv[2],m={};for(const f of fs.readdirSync((process.env.DIR||'out')).filter(f=>/json$/.test(f)).sort()){m[f.slice(0,-5)]=JSON.parse(fs.readFileSync((process.env.DIR||'out')+'/'+f));fs.copyFileSync((process.env.DIR||'out')+'/'+f.replace('json','mp4'),d+'/'+f.replace('json','mp4'))}
fs.writeFileSync(d+'/moc.json',JSON.stringify(m));console.log(Object.keys(m).length,(fs.readdirSync(d).reduce((a,f)=>a+fs.statSync(d+'/'+f).size,0)/1048576).toFixed(1)+'MB')
