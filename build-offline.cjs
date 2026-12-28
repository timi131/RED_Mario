const fs=require("node:fs"),path=require("node:path");
const root=__dirname;
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
let html=read("index.html");
html=html.replace('<link rel="stylesheet" href="style.css">',()=>"<style>\n"+read("style.css")+"\n</style>");
html=html.replace(/<script src="(levels|progress|achievements|game|picker|mobile)\.js"><\/script>/g,(_,name)=>
  "<script>\n"+read(name+".js").replace(/<\/script/gi,"<\\/script")+"\n</script>"
);
fs.writeFileSync(path.join(root,"play-offline.html"),html);
console.log("Created play-offline.html");
