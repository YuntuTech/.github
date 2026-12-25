import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const company = 'YuntuTech';
const authors = new Map([['yuntu2026','云途'],['appleboluo','菠萝同学']]);
// Metadata is keyed by immutable repository ID so links survive a rename.
const catalog = new Map([
  [1505623748, ['products','角色光标工坊','用人物或宠物照片制作一套动态鼠标光标。','yt-cursor-skin']],
  [1508814799, ['products','键鼠桌宠工坊','把喜欢的角色或猫咪做成会跟着你打字的桌宠。','yt-keyboard-pet']],
  [1505667800, ['products','AI 选题工作台','从热门视频和评论中提炼选题，整理拍摄稿。']],
  [1497260033, ['products','抖音入库工具','批量转写视频口播，把逐字稿和原链接存进飞书。']],
  [1510370285, ['skills','像素街机科普','用像素游戏演示科学原理，生成竖屏科普短片。']],
  [1485525582, ['research','OKX 网格回测','用历史数据对比网格策略参数，仅供学习研究。']]
]);
const doc = 'https://github.com/YuntuTech/.github';
const safe = text => String(text || '').replace(/[\r\n]+/g,' ').replace(/[&<>|\[\]\\*_!`~@]/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt = count => count.toLocaleString('en-US');

export function collect(query){
  const repos = new Map();
  for (const account of [...authors.keys(),company]) {
    const base = (account===company ? 'orgs/' : 'users/')+account+'/repos?type=public&per_page=100&page=';
    for(let page=1; ; page++) {
      const items = query(base+page);
      if(!Array.isArray(items)) throw Error('Unexpected GitHub response');
      for (const r of items) {
        if(r.owner?.login!==account || r.private!==false || r.visibility!=='public') continue;
        if(!Number.isSafeInteger(r.id) || !Number.isSafeInteger(r.stargazers_count) ||
           !/^[a-zA-Z0-9._-]+$/.test(r.name) || r.full_name!==account+'/'+r.name) throw Error('Invalid repository metadata');
        repos.set(r.id,r);
      }
      if(items.length<100) break;
    }
  }
  return [...repos.values()];
}

const site='https://www.yuntuagi.cn';
const raw='https://raw.githubusercontent.com/';
const art=raw+'YuntuTech/.github/main/profile/';
const banner=art+'yuntu-seven.png';
const designs=new Map([
  [1505623748,['cursor','云途']], [1508814799,['pet','云途']],
  [1505667800,['topics','菠萝同学']], [1497260033,['archive','云途']],
  [1510370285,['arcade','菠萝同学']], [1485525582,['grid','菠萝同学']]
]);

function galleryCard(id,url,title,summary) {
  const [key,credit]=designs.get(id);
  const file=art+'projects/'+key;
  return `<a href="${url}"><picture><source media="(max-width: 740px)" srcset="${file}-small.png"><img src="${file}.png" width="49%" alt="${safe(title)} · ${credit} · ${safe(summary)}"></picture></a>`;
}

function gallery(url, pictures, width) {
  return '<p align="center">'+pictures.map(([src,alt])=>
    '<a href="'+url+'"><img src="'+src+'" width="'+width+'%" alt="'+alt+'"></a>'
  ).join(' ')+'</p>';
}

function project(r) {
  const url='https://github.com/'+r.full_name;
  const base=raw+r.full_name+'/main/';
  const description=Array.from((r.description || '查看项目说明').replace(/\s+/g,' ').trim());
  const short=description.length>38 ? description.slice(0,37).join('')+'…' : description.join('');
  const [group,title,summary,slug]=catalog.get(r.id) || ['more',r.name,short];
  const flags=(r.archived?' · 已归档':'')+(r.fork?' · Fork':'');
  const name='['+safe(title)+']('+url+')';
  const body=designs.has(r.id) && !flags ? galleryCard(r.id,url,title,summary) : '- **'+name+'** — '+safe(summary)+flags;
  const parts=[];
  if (slug) {
    const pet=r.id===1508814799;
    const alt=pet?'键鼠桌宠的待机、打字与表情演示':'自定义光标在不同操作下的动画效果';
    parts.push('**'+safe(title)+'**　·　[试用与安装]('+url+'#readme)　·　[查看 Skill 用法]('+site+'/software/skills/'+slug+')',
      '[!['+alt+']('+base+'docs/images/motion.gif)]('+url+')');
  }
  if(r.id===1510370285) {
    const scenes=[['01-clot','血管止血'],['02-neutrophil','白细胞追击'],['03-oxygen','红细胞送氧'],['04-cilia','气道清灰'],['05-pupil','瞳孔调光']];
    parts.push('**'+safe(title)+'**　·　[查看制作步骤]('+url+'#readme)',gallery(url,scenes.map(([name,label])=>[base+'screenshots/'+name+'.png',label]),19));
  }
  return {group,body,preview:parts.join('\n\n')};
}

const navigation=[
  ['learn','学习中心',site+'/learning',24],
  ['software','Skill 与软件',site+'/software/skills',24],
  ['community','实践社群',site+'/community',24],
  ['collab','项目合作',site+'/enterprise',24]
];
const contact=[
  ['mail','一起做个工具，写信到 yuntu961@gmail.com','mailto:yuntu961@gmail.com',49],
  ['business','企业服务',site+'/enterprise',24],
  ['web','云途官网',site+'/',24]
];
function linkRow(items) {
  return '<p align="center">'+items.map(([key,label,href,width])=>{
    const file=art+'links/'+key;
    return `<a href="${href}"><picture><source media="(max-width: 740px)" srcset="${file}-small.png"><img src="${file}.png" width="${width}%" alt="${label}"></picture></a>`;
  }).join(' ')+'</p>';
}
function authorLinks() {
  return '<p align="center">'+[...authors].map(([user,name])=>{
    const key=user==='yuntu2026'?'yuntu':'boluo';
    return `<a href="https://github.com/${user}"><img src="${art}links/${key}.png" height="37" alt="项目作者 · ${name}"></a>`;
  }).join('　')+'</p>';
}

export function render(repos) {
  const profiles=[], previews=[], cards=[],other=[];
  let total=0,count=0;
  const order=[...catalog.keys()];
  const rank=id=>catalog.has(id)?order.indexOf(id):order.length;
  for(const r of [...repos].sort((a,b)=>rank(a.id)-rank(b.id)||a.full_name.localeCompare(b.full_name))) {
    const owner=r.owner.login;
    total+=r.stargazers_count;
    if(r.full_name===company+'/.github' || r.name.toLowerCase()===owner.toLowerCase()){
      profiles.push('['+(authors.get(owner) || '组织主页')+'](https://github.com/'+r.full_name+')');
      continue;
    }
    const {group,body,preview}=project(r);
    if(preview) previews.push(preview);
    (body.startsWith('<a ') ? cards : other).push(body);
    count++;
  }
  const result=[
    `<a href="${site}/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="${banner}"><img src="${art}yuntu-seven.webp" alt="云途科技 · Yuntu Tech · 角鸮与六款工具轮播，涵盖角色光标、键鼠桌宠、抖音入库、选题分析、字幕提取和作品下载" width="100%"></picture></a>`,
    '我们是来自南京的云途科技团队。第一次用 AI 做项目？试试[用一张照片做出会打字的桌宠]('+site+'/software/skills/yt-keyboard-pet)。',
    linkRow(navigation),
    '### 作品集　<sub>'+count+' 个公开项目　·　'+fmt(total)+' 个 Star</sub>'
  ];
  for(let i=0;i<cards.length;i+=2) result.push('<p>'+cards.slice(i,i+2).join(' ')+'</p>');
  if(other.length) result.push(other.join('\n'));
  if(previews.length) result.push('<details>\n<summary>查看作品演示、试用与教程</summary>\n\n'+
    previews.join('\n\n---\n\n')+'\n\n<sub>胡桃、神里绫华示例仅供免费试用，角色版权归米哈游所有。输入密码前请暂停桌宠的键鼠联动。</sub>\n\n</details>');
  result.push('---',
    '每天都在重复哪一步？把你现在的做法和想省下的时间写给我们，一起看看 AI 能帮上什么忙。',
    linkRow(contact),
    authorLinks(),
    '<details>\n<summary>使用许可与统计说明</summary>\n\n各项目的使用条件以原仓库为准。本页原创内容适用[云途非商业源码许可 1.1]('+doc+'/blob/main/LICENSE.txt)。商业使用须事先取得书面授权。\n\nStar 按公开仓库去重汇总，含主页仓库。项目数不含主页仓库。'+(profiles.length?'主页源码 · '+profiles.join(' / '):'')+'\n\n</details>');
  return result.join('\n\n')+'\n';
}
if (resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const query=endpoint=>JSON.parse(execFileSync('gh',['api',endpoint],{encoding:'utf8',maxBuffer:8000000}));
  const repos=collect(query);
  if(!repos.some(r=>r.full_name==='YuntuTech/.github')) throw Error('Organization profile missing');
  const out=new URL('../profile/README.md',import.meta.url);
  const result=render(repos);
  if (process.argv.includes('--check')) {
    if (readFileSync(out,'utf8').replaceAll('\r\n','\n')!==result) throw Error('Profile has changed');
  } else writeFileSync(out,result);
  console.log(repos.length+' public repositories, '+repos.reduce((n,r)=>n+r.stargazers_count,0)+' stars');
}
