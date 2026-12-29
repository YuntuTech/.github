import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,render} from './update.mjs';
import {existsSync} from 'node:fs';
const sample=(id,name,login,stars=1)=>({id,name,owner:{login},full_name:login+'/'+name,visibility:'public',private:false,stargazers_count:stars});
test('keep the official company link, artwork and contact when regenerating',()=>{
  const markdown=render([]);
  assert.ok(markdown.includes('来自南京的云途科技团队'));
  assert.ok(markdown.includes('<a href="https://www.yuntuagi.cn/"><picture>'));
  assert.ok(markdown.includes('prefers-reduced-motion: reduce'));
  assert.ok(markdown.includes('profile/yuntu-seven.q90.webp'));
  assert.ok(markdown.includes('profile/yuntu-seven.webp'));
  assert.ok(existsSync(new URL('../profile/yuntu-seven.webp',import.meta.url)));
  assert.ok(existsSync(new URL('../profile/yuntu-seven.q90.webp',import.meta.url)));
  assert.equal(markdown.match(/TQwendao/g)?.length,1);
  assert.ok(markdown.includes('`TQwendao`（云途本人）'));
  assert.doesNotMatch(markdown,/wechat[.]md|AI免费学习|profile\/links\/collab/);
  assert.deepEqual(Array.from(markdown.matchAll(/width="24%" alt="([^"]+)"/g),m=>m[1]),
    ['免费AI学习','开源项目下载','企业服务','加入云途']);
  assert.match(markdown,/### 社群现有共创者[^]*?社群共创者 · 云途[^]*?社群共创者 · 菠萝同学/);
});
test('navigation, contact and author cards use the right links and local artwork',()=>{
  const page=render([]);
  const site='https://www.yuntuagi.cn';
  for(const [key,dest] of Object.entries({
    study:site+'/learning',download:site+'/software/skills',services:site+'/enterprise?tab=services',join:site+'/community',
    yuntu:'https://github.com/yuntu2026',boluo:'https://github.com/appleboluo'
  })){
    const author=['yuntu','boluo'].includes(key);
    const start=page.indexOf('profile/links/'+key+'.q90.webp');
    assert.ok(start>0);
    assert.ok(page.slice(page.lastIndexOf('<a ',start),start).startsWith('<a href="'+dest+'">'));
    for(const suffix of author?['.q90.webp']:['.q90.webp','-small.q90.webp']){
      const path='profile/links/'+key+suffix;
      assert.ok(page.includes(path));
      assert.ok(existsSync(new URL('../'+path,import.meta.url)));
    }
  }
});
test('keep learning, tool and collaboration links without the demo section',()=>{
  const preview=render([sample(1505623748,'cursor','yuntu2026'),sample(1508814799,'pet','yuntu2026'),sample(1510370285,'science','appleboluo')]);
  for(const route of ['learning','software/skills','enterprise?tab=services','community']){
    assert.ok(preview.includes('href="https://www.yuntuagi.cn/'+route+'"'));
  }
  assert.equal(preview.match(/width="24%"/g)?.length,4);
  assert.match(preview,/想学 AI[^]*?links\/study.q90.webp[^]*?社群现有共创者[^]*?开源作品集[^]*?projects\/cursor.q90.webp/);
  assert.doesNotMatch(preview,/width="32%"/);
  assert.doesNotMatch(preview,/查看作品演示|motion\.gif|screenshots\//);
  assert.ok(!preview.includes('| :---'));
  assert.ok(!render([]).includes('motion.gif'));
});
test('only public repositories owned by listed accounts, once per ID',()=>{
  const visited=[];
  const list=collect(path=>{
    visited.push(path);
    if (!path.startsWith('users/yuntu2026/')) return [];
    const one=sample(1,'tool','yuntu2026',17);
    return [one,one,{...sample(2,'hidden','yuntu2026'),private:true},
      {...sample(3,'internal','yuntu2026'),visibility:'internal'},sample(4,'another','outside')];
  });
  assert.deepEqual(visited.map(x=>x.split('/')[1]),['yuntu2026','appleboluo','YuntuTech']);
  assert.ok(visited.every(x=>x.includes('type=public')));
  assert.deepEqual(list.map(r=>r.id),[1]);
  assert.match(render(list),/17 个 Star/);
});
test('multiple pages, safe descriptions and homepage counts',()=>{
  const list=collect(path=>{
    if(path.startsWith('orgs/'))return [sample(500,'.github','YuntuTech',3)];
    if(!path.startsWith('users/appleboluo/')) return [];
    if(path.endsWith('page=1')) return Array.from({length:100},(_,i)=>sample(i+1,'p'+i,'appleboluo'));
    return [sample(220,'appleboluo','appleboluo',4),{...sample(234,'tool','appleboluo'),description:'<img>|[test](url)'}];
  });
  const output=render(list);
  assert.match(output,/101 个公开项目/);
  assert.match(output,/108 个 Star/);
  assert.doesNotMatch(output,/主页源码|appleboluo\/appleboluo/);
  assert.doesNotMatch(output,/<img>\||\[test\]\(url\)/);
});
test('use current URL after rename, stop on API errors',()=>{
  assert.ok(render([sample(1505623748,'new-name','yuntu2026')]).includes('href="https://github.com/yuntu2026/new-name"'));
  assert.throws(()=>collect(()=>({message:'Error'})));
});
test('compact directory keeps every project visible once and statistics aligned',()=>{
  const repos=[1505623748,1508814799,1505667800,1497260033,1510370285,1485525582,1511795296,1516461819]
    .map((id,i)=>sample(id,'tool-'+i,'yuntu2026'));
  const result=render(repos);
  const intro=result.split('### 开源作品集')[1];
  assert.equal(intro.match(/width="49%"/g)?.length,8);
  assert.equal(intro.match(/<p><a href=/g)?.length,4);
  for(const key of ['cursor','pet','topics','archive','arcade','grid','emoji','ime']){
    for(const suffix of ['.q90.webp','-small.q90.webp']){
      const file='profile/projects/'+key+suffix;
      assert.ok(intro.includes(file));
      assert.ok(existsSync(new URL('../'+file,import.meta.url)));
    }
  }
  assert.match(intro,/AI 选题工作台 · 菠萝同学/);
  assert.match(intro,/微信表情工坊 · 云途/);
  assert.match(intro,/输入法皮肤工坊 · 云途/);
  assert.match(intro,/键鼠桌宠工坊 · 云途/);
  assert.equal(intro.match(/github\.com\/yuntu2026\/tool-/g)?.length,8);
  assert.doesNotMatch(intro,/motion\.gif|screenshots\/|试用与安装|<details open/);
  assert.match(result,/^### 开源作品集　·　8 个公开项目　·　8 个 Star$/m);
  assert.doesNotMatch(result,/<details>|<summary>|主页源码|Star 按公开仓库/);
  assert.ok(result.trimEnd().endsWith('各项目的使用条件以原仓库为准。本页原创内容适用[MIT 协议](https://github.com/YuntuTech/.github/blob/main/LICENSE.txt)。'));
  const future=render([{...sample(55,'extra','YuntuTech'),description:'内容'.repeat(50)}]);
  assert.match(future,/- \*\*\[extra\].*…/);
  assert.doesNotMatch(future,/## products|## skills|## research/);
});
