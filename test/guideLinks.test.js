import test from 'node:test';
import assert from 'node:assert/strict';
import {choices} from '../src/guide/destinations.js';

test('link search excludes drafts, self and invalid blog slugs',()=>{
  const posts=[{id:1,published:true,slug:'self'},{id:2,published:false,slug:'draft'},
    {id:3,published:true,slug:'../bad'},{id:4,published:true,slug:'guide',tags:['Baner'],title:'Pune'}];
  assert.deepEqual(choices('Blogs',posts,1).map(p=>p.path),['/blog/guide/']);
  assert.equal(choices('Blogs',posts,1,'BANER').length,1);
  assert.equal(choices('Blogs',posts,1,'Wakad').length,0);
});
test('property and project links require a valid public target',()=>{
  const properties=['DRAFT','AVAILABLE'].map((status,id)=>({status,id,title:'A'}));
  assert.deepEqual(choices('Properties',properties).map(p=>p.path),['/property/?id=1']);
  assert.deepEqual(choices('Projects',[{name:'Draft'},{name:'Project',slug:'my-project'}]).map(p=>p.path),['/projects/my-project/']);
});
test('local destinations include aliases and individual calculator URLs',()=>{
  assert.equal(choices('Neighbourhoods',[],null,'hinjawadi')[0].path,'/locations/hinjewadi/');
  assert.equal(choices('Tools',[],null,'carpet')[0].path,'/buyer-tools/?calculator=CARPET#calculate');
});
