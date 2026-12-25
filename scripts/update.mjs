import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const company = 'YuntuTech';
const authors = new Map([['yuntu2026','云途'],['appleboluo','菠萝同学']]);
// Metadata is keyed by immutable repository ID so links survive a rename.
const catalog = new Map([
  [1505623748, ['desktop','角色光标工坊','选一张喜欢的照片，从 16 种画风里挑一种，做出包含指向、忙碌、拖动等状态的整套光标。']],
  [1508814799, ['desktop','键鼠桌宠工坊','你打字，它也跟着敲。停下来，它就把一只手放回鼠标，眼睛跟着光标走。']],
  [1505667800, ['video','AI 选题工作台','视频下面几百条评论，大家反复问的是什么？把这些问题挑出来，整理成下一条视频的拍摄稿。']],
  [1497260033, ['video','抖音入库工具','把收藏的视频转成逐字稿，连同原链接存进飞书。下次哪怕只记得一句台词，也能搜到原视频。']],
  [1510370285, ['video','像素街机科普','血小板怎么堵住伤口？把它做成一关像素游戏，看看血小板赶来填补缺口、纤维蛋白织网加固的过程。']],
  [1485525582, ['research','OKX 网格回测','用不同时间段的历史数据对比网格参数。仅供学习研究。']]
]);
const doc = 'https://github.com/YuntuTech/.github';
const safe = text => String(text || '').replace(/[\r\n]+/g,' ').replace(/[&<>|\[\]\\*_!`~@]/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt = count => count.toLocaleString('en-US');
const link = login => '['+authors.get(login)+'](https://github.com/'+login+')';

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
const navigation=[
  ['learn','免费学 AI','/learning'],
  ['tools','找更多工具','/software/skills'],
  ['contact','聊聊合作','/enterprise']
];

function gallery(url, pictures, width) {
  return '<p align="center">'+pictures.map(([src,alt])=>
    '<a href="'+url+'"><img src="'+src+'" width="'+width+'%" alt="'+alt+'"></a>'
  ).join(' ')+'</p>';
}

function project(r) {
  const owner=r.owner.login;
  const url='https://github.com/'+r.full_name;
  const base=raw+r.full_name+'/main/';
  const [group,title,summary]=catalog.get(r.id) || ['other',r.name,r.description || '查看项目说明'];
  const flags=(r.archived?' · 已归档':'')+(r.fork?' · Fork':'');
  const author=authors.has(owner)?link(owner):company;
  const stars=r.stargazers_count?'　⭐ '+fmt(r.stargazers_count):'';
  const parts=['**['+safe(title)+']('+url+')**　·　'+author+stars+flags+'\n\n'+safe(summary)];
  if (group==='desktop') {
    const pet=r.id===1508814799;
    const alt=pet?'键鼠桌宠的待机、打字与表情演示':'自定义光标在不同操作下的动画效果';
    const slug=pet?'yt-keyboard-pet':'yt-cursor-skin';
    parts.push('[!['+alt+']('+base+'docs/images/motion.gif)]('+url+')',
      '[试用与安装]('+url+'#readme)　·　[查看 Skill 用法]('+site+'/software/skills/'+slug+')');
  }
  if(r.id===1510370285) {
    const scenes=[['01-clot','血管止血'],['02-neutrophil','白细胞追击'],['03-oxygen','红细胞送氧'],['04-cilia','气道清灰'],['05-pupil','瞳孔调光']];
    parts.push(gallery(url,scenes.map(([name,label])=>[base+'screenshots/'+name+'.png',label]),19));
  }
  return {group,body:parts.join('\n\n')};
}

export function render(repos) {
  const profiles=[], groups=new Map();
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
    const {group,body}=project(r);
    if(!groups.has(group)) groups.set(group,[]);
    groups.get(group).push(body);
    count++;
  }
  const result=[
    '[![云途科技 · Yuntu Tech · 南京长江大桥与紫峰大厦剪影]('+art+'yuntu-tech.png)]('+site+'/)',
    '### 你好，我们是来自南京的云途科技团队 👋',
    '**想学 AI？先拿一张猫咪照片试试。** 跟着教程把它做成一套鼠标光标，或者让小猫坐到桌面上，陪你一起敲键盘。想先看看效果？下面就有现成的作品可以试。',
    '<p align="center">'+navigation.map(([name,alt,path])=>'<a href="'+site+path+'"><img src="'+art+name+'.svg?v=1" alt="'+alt+'" width="32%"></a>').join(' ')+'</p>',
    '<p align="center"><strong>'+count+' 个公开项目</strong>　 ·　 <strong>'+fmt(total)+' 个 Star</strong></p>'
  ];
  if(groups.has('desktop')) result.push('## 用一张照片，换个桌面',...groups.get('desktop'),
    '<sub>胡桃、神里绫华示例仅供免费试用，角色版权归米哈游所有。输入密码前请暂停桌宠的键鼠联动。</sub>');
  if(groups.has('video')) result.push('## 从一个选题到一条短片',...groups.get('video'));
  if(groups.has('research')) result.push('### 研究项目',...groups.get('research'));
  if(groups.has('other')) result.push('### 更多项目',...groups.get('other'));
  result.push('## 有个想做的工具？来找我们聊聊',
    '你可以直接告诉我们，平时哪件事最费时间、现在怎么做、希望 AI 帮到哪一步。想自己动手，可以跟着[免费教程]('+site+'/learning)练习。想和我们一起做，欢迎[聊聊项目合作]('+site+'/enterprise)，或发邮件到 [yuntu961@gmail.com](mailto:yuntu961@gmail.com)。',
    '<p align="center">'+[...authors].map(([user,name])=>'<a href="https://github.com/'+user+'"><img src="https://github.com/'+user+'.png?size=120" height="48" width="48" align="middle" alt="'+name+'的头像"> &nbsp;<strong>'+name+'</strong></a>').join('　　　 ')+'</p>',
    '<p align="center"><a href="'+site+'/community">了解云途 AI 实践社群</a>　 ·　 <a href="'+site+'/software">浏览全部软件</a>　 ·　 <a href="'+site+'/">云途官网</a></p>',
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
