import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const company = 'YuntuTech';
const authors = new Map([['yuntu2026','云途'],['appleboluo','菠萝同学']]);
const sections = ['桌面应用','内容创作','研究项目','其他项目'];
// Numeric IDs survive repository renames.
const catalog = new Map([
  [1505623748, [0,'角色光标工坊','用参考图制作一套 Windows 光标，支持预览、安装和还原。']],
  [1508814799, [0,'键鼠桌宠工坊','把人物或猫咪做成桌宠，让它跟着鼠标移动、敲键盘。']],
  [1505667800, [1,'AI 选题工作台','汇总抖音、B 站和 X 的热门作品，从评论中整理选题和拍摄稿。']],
  [1497260033, [1,'抖音入库工具','提取视频音频，在本机转写口播内容并归档到飞书多维表格。']],
  [1510370285, [1,'像素街机科普','用代码制作像素风科普短片，提供可运行的示例。']],
  [1485525582, [2,'OKX 网格回测','用历史数据比较网格参数，仅供学习研究。']]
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

export function render(repos) {
  const rows = sections.map(()=>[]);
  const profiles = [];
  let total=0;
  const order = [...catalog.keys()];
  const rank = id=>catalog.has(id)?order.indexOf(id):order.length;
  for (const r of [...repos].sort((a,b)=>rank(a.id)-rank(b.id)||a.full_name.localeCompare(b.full_name))) {
    const owner=r.owner.login;
    const stars=r.stargazers_count;
    total+=stars;
    if (r.full_name===company+'/.github' || r.name.toLowerCase()===owner.toLowerCase()) {
      profiles.push('['+(authors.get(owner) || '组织主页')+'](https://github.com/'+r.full_name+')');
      continue;
    }
    const [group,title,summary] = catalog.get(r.id) || [3,r.name,r.description || '查看项目文档'];
    const flags = (r.archived?' · 已归档':'')+(r.fork?' · Fork':'');
    rows[group].push('| '+sections[group]+' | **['+safe(title)+'](https://github.com/'+r.full_name+')**'+flags+' | '+safe(summary)+' | '+(authors.has(owner)?link(owner):company)+' | '+fmt(stars)+' |');
  }
  const result=[
    '[![云途科技 · Yuntu Tech · 南京长江大桥与紫峰大厦剪影](https://raw.githubusercontent.com/YuntuTech/.github/main/profile/yuntu-tech.png)](https://www.yuntuagi.cn/)',
    '我们是来自南京的云途科技团队。我们做 AI 创作工具和 Windows 桌面应用，也把开发过程写成教程。点击下方项目名称，查看使用说明和下载方式。',
    '**'+rows.flat().length+' 个公开项目**　·　**'+fmt(total)+' 个 Star**　·　[云途官网](https://www.yuntuagi.cn/)　·　[yuntu961@gmail.com](mailto:yuntu961@gmail.com)'
  ];
  result.push(['| 分类 | 项目 | 用途 | 作者 | Star |','| :--- | :--- | :--- | :--- | ---: |',...rows.flat()].join('\n'));
  result.push('### 作者主页',
    [...authors.keys()].map(user=>'[<img src="https://github.com/'+user+'.png?size=96" width="44" height="44" alt="'+authors.get(user)+'" />](https://github.com/'+user+') '+link(user)).join('　　 '),
    '<sub>Star 按公开仓库去重汇总，含主页仓库。项目数不含主页仓库。'+(profiles.length?'主页源码 · '+profiles.join(' / '):'')+'</sub>',
    '各项目的使用和授权条件以原仓库说明为准。本页原创内容适用[云途非商业源码许可 1.1]('+doc+'/blob/main/LICENSE.txt)。');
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
