import test from 'node:test';
import assert from 'node:assert/strict';
import {collect,render} from './update.mjs';
import {existsSync} from 'node:fs';
const sample=(id,name,login,stars=1)=>({id,name,owner:{login},full_name:login+'/'+name,visibility:'public',private:false,stargazers_count:stars});
test('keep the official company link, artwork and contact when regenerating',()=>{
  const markdown=render([]);
  assert.ok(markdown.includes('来自南京的云途科技团队'));
  assert.ok(markdown.includes('profile/yuntu-tech.png)](https://www.yuntuagi.cn/)'));
  assert.ok(markdown.includes('[yuntu961@gmail.com](mailto:yuntu961@gmail.com)'));
});
test('showcase keeps real demos, learning, tool and collaboration destinations',()=>{
  const preview=render([sample(1505623748,'cursor','yuntu2026'),sample(1508814799,'pet','yuntu2026'),sample(1510370285,'science','appleboluo')]);
  for(const [file,slug] of [['learn','learning'],['tools','software/skills'],['contact','enterprise']]){
    assert.ok(existsSync(new URL('../profile/'+file+'.svg',import.meta.url)));
    assert.ok(preview.includes('href="https://www.yuntuagi.cn/'+slug+'"'));
    assert.ok(preview.includes('/profile/'+file+'.svg'));
  }
  assert.equal(preview.match(/motion\.gif/g)?.length,2);
  assert.equal(preview.match(/science\/main\/screenshots\//g)?.length,5);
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
  assert.doesNotMatch(output,/<img>\||\[test\]\(url\)/);
});
test('use current URL after rename, stop on API errors',()=>{
  assert.match(render([sample(1505623748,'new-name','yuntu2026')]),/角色光标工坊\]\(https:\/\/github.com\/yuntu2026\/new-name\)/);
  assert.throws(()=>collect(()=>({message:'Error'})));
});
