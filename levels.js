"use strict";
// Each route is a sequence of islands. Letters select the platform arrangement.
const districts = [
  {name:"Город сообщений",sky:["#f9e1e3","#fff4f0","#f1c7cc"],far:"#e7b7bd",hill:"#d897a0",soil:"#f4d5d8",dark:"#8e4755",grass:"#f24953",edge:"#c42637"},
  {name:"Магистраль данных",sky:["#e9e2f1","#f9edf2","#efccd8"],far:"#cfc0d7",hill:"#b49ebf",soil:"#e3d1e0",dark:"#78536b",grass:"#e83a50",edge:"#ac2542"},
  {name:"Центр доставки",sky:["#d2d9eb","#eaeaf4","#f5d2d8"],far:"#b9c2d9",hill:"#98a4c5",soil:"#d7d4e5",dark:"#655c7b",grass:"#ed3548",edge:"#aa253d"},
  {name:"Радиоквартал",sky:["#d2e7e8","#eef8f5","#e4d5dc"],far:"#b0cfd0",hill:"#89b5b8",soil:"#d4e5e4",dark:"#52787e",grass:"#f24953",edge:"#b92e41"},
  {name:"Узел роуминга",sky:["#f4dfc9","#fff1dc","#f2cbd0"],far:"#e5c5ac",hill:"#cfa386",soil:"#efdbca",dark:"#93675e",grass:"#e93b49",edge:"#b52b37"},
  {name:"Орбитальная сеть",sky:["#c9c6e4","#e6dff2","#eecbdc"],far:"#aaa6cf",hill:"#8987b6",soil:"#d6cce7",dark:"#62567e",grass:"#f04559",edge:"#aa2445"}
];
// Platform arrangements use fractions of the island width and heights above the road.
const arrangements = {
  A:[[.32,80],[.67,80]],
  B:[[.22,70],[.49,120],[.74,75]],
  C:[[.18,85],[.44,135],[.70,85]],
  D:[[.26,110],[.59,110]],
  E:[[.22,75],[.48,75],[.74,75]],
  F:[[.25,125],[.57,75],[.78,125]],
  G:[[.21,70],[.46,120],[.71,165]],
  H:[[.20,160],[.45,115],[.70,70]],
  I:[[.30,95],[.68,140]]
};
// Routes are ordered by difficulty. Each has its own island sequence and name.
const routes = [
  ["Первый пакет","AABA"], ["Почтовый проспект","ABEA"], ["Башни сигнала","ADBAA"],
  ["Смена частот","AECAA"], ["Красный канал","ABDEA"],
  ["Поток данных","ADBEA"], ["Пакетный мост","AECEA"], ["Точки доступа","ACDABA"],
  ["Между узлами","ABEFBA"], ["Маршрут SMPP","ADCGAA"],
  ["Окно доставки","ABDECA"], ["Сеть подтверждений","AECFBA"], ["Пульс города","ACGDEA"],
  ["Последний шлюз","ADFEBA"], ["Быстрый ответ","ABHCCA"],
  ["Антенны на крыше","ACDGBA"], ["Радиолиния","AEGCFBA"], ["Сектор покрытия","ABHFDEA"],
  ["Дальний сигнал","ADGCHBA"], 
  ["Переход в роуминг","AEHCGBA"], ["Транзитный узел","ADGFECA"], ["Каскад каналов","ACGHDBA"],
  ["Без задержки","ABHFGCA"], ["Граница сети","AEGCHFA"],
  ["Поток сообщений","ADHFGECA"],
  ["Последняя миля","AEGHFCBA"], ["Финальная доставка","ACGHIFDBA"]
];
function createExtraLevels() {
  return routes.map(([title,route],index)=>{
    const district=districts[Math.min(5,Math.floor((index+3)/5))];
    const difficulty=index/26;
    const ground=[],platforms=[],enemies=[];
    let x=0;
    [...route].forEach((letter,i)=>{
      const first=i===0,last=i===route.length-1;
      const variation=((index*17+i*13)%37)-18;
      const width=first?520+variation:last?440+variation:
        Math.round(470-135*difficulty+variation);
      const end=x+width;
      ground.push([x,end]);
      const pattern=arrangements[letter];
      for(const [fraction,height] of pattern){
        const w=height>130?72:90;
        const px=Math.round(x+fraction*(width-w));
        platforms.push([px,402-height,w]);
      }
      if(!first && (!last || index>9)){
        const min=x+Math.round(width*.31),max=x+Math.round(width*.75)-25;
        enemies.push([Math.round((min+max)/2),402,min,max]);
      }
      if(first && index>13){
        enemies.push([x+360,402,x+310,x+width-35]);
      }
      const gap=first?90+Math.round(difficulty*22):
        90+Math.round(difficulty*48)+((index+i*3)%9);
      x=end+gap;
    });
    return {...district,name:title,chapter:district.name,ground,platforms,enemies,length:ground.at(-1)[1]};
  });
}
