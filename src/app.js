'use strict';
const $=id=>document.getElementById(id), key='roco.pass.single.v3', fmt=x=>'¥'+(x/100).toFixed(2);
const escapeHTML=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const member=(high,name='')=>({high,name,pick:"*"});
const example=()=>({rows:Array.from('甲乙丙丁戊己',(x,i)=>member(i===0||i===5,x)),items:{A:'橡皮擦',B:'铅笔'},head:0,auto:false,friends:[]});
let state=example();
try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.rows?.length&&saved.rows.every(m=>typeof m.high==='boolean'&&typeof m.name==='string')){state={...example(),...saved};for(const m of state.rows)if(!['A','B','*'].includes(m.pick))m.pick='*';$('status').textContent='已恢复本地名单'}}catch{$('status').textContent='无法读取本地存储'}
function save(){try{localStorage.setItem(key,JSON.stringify(state));$('status').textContent='已保存 '+new Date().toLocaleTimeString()}catch{$('status').textContent='保存失败，请检查浏览器存储权限'}}
function changed(){if(state.auto)save();else $('status').textContent='尚未保存'}
function label(i){return (i+1)+'号 '+(state.rows[i].name.trim()||'团员')}
const item=x=>x==='*'?'包分配':x+' · '+(state.items[x].trim()||'物品 '+x);
function choices(m){return ['A','B','*'].map(x=>'<option value="'+x+'" '+(x===m.pick?'selected':'')+'>'+escapeHTML(item(x))+'</option>').join('')}
// Relations are undirected. The two indices refer to the saved roster, not route positions.
const pairKey=(a,b)=>a<b?a+':'+b:b+':'+a;
function updateFriendOptions(){
 const a=$('friendA'),b=$('friendB');
 const html=state.rows.map((_,i)=>'<option value="'+i+'">'+escapeHTML(label(i))+'</option>').join('');
 for(const field of [a,b]){
  const selected=field.value;
  field.innerHTML=html;
  if(selected!==''&&state.rows[selected])field.value=selected;
 }
 if(a.value===b.value&&state.rows.length>1)b.selectedIndex=a.selectedIndex===0?1:0;
 $('friendCount').textContent='已确认 '+state.friends.length+' 对';
 $('pairs').innerHTML=state.friends.map(([i,j],idx)=>'<button data-remove="'+idx+'" title="取消好友确认">'+escapeHTML(label(i)+' ↔ '+label(j))+'　×</button>').join('');
 checkPair();
}
function checkPair(){
 const i=+$('friendA').value,j=+$('friendB').value;
 const known=state.friends.some(([a,b])=>pairKey(i,j)===pairKey(a,b));
 $('link').disabled=i===j||known;
 $('link').textContent=i===j?'请选择两人':known?'已确认':'确认好友';
}
function addPair(i,j){
 if(i===j||!state.rows[i]||!state.rows[j]||state.friends.some(([a,b])=>pairKey(i,j)===pairKey(a,b)))return;
 state.friends.push([i,j]);draw();changed();
}
$('friendA').onchange=$('friendB').onchange=checkPair;
$('link').onclick=()=>addPair(+$('friendA').value,+$('friendB').value);
$('pairs').onclick=e=>{if(e.target.dataset.remove!==undefined){state.friends.splice(+e.target.dataset.remove,1);draw();changed()}};
$('pending').onclick=e=>{const {from,to}=e.target.dataset;if(from!==undefined)addPair(+from,+to)};

// Keep the original feasible order on ties. Slot zero always receives B from the A leader.
function friendOrder(line,head,rows,links){
 const n=line.length;
 if(!links.size||n<2)return line;
 const edge=(a,b)=>Number(links.has(pairKey(a,b)));
 const fits=(i,pos)=>rows[i].pick==='*'||rows[i].pick===(pos%2?'A':'B');
 if(n<=13){
  // Maximize confirmed edges for each (unused set, last member), then prefer fewer moves.
  const size=1<<n,score=new Int16Array(size*(n+1)),next=new Int8Array(score.length);
  score.fill(-1);
  function search(mask,last,pos){
   if(!mask)return 0;
   const index=mask*(n+1)+last;
   if(score[index]!==-1)return score[index];
   const prev=last===n?head:line[last];
   let best=-10000;
   for(let j=0;j<n;j++){
    if(!(mask&(1<<j))||!fits(line[j],pos))continue;
    const value=edge(prev,line[j])*(n+1)+Number(j===pos)+search(mask^(1<<j),j,pos+1);
    if(value>best){best=value;next[index]=j}
   }
   return score[index]=best;
  }
  const result=[];let mask=size-1,last=n;
  search(mask,last,0);
  while(mask){last=next[mask*(n+1)+last];result.push(line[last]);mask^=1<<last}
  return result;
 }
 // For large rosters, limit work to feasible swaps and score only affected edges.
 const order=line.slice();
 for(let pass=0;pass<3;pass++){
  let improved=false;
  for(let i=0;i<n-1;i++)for(let j=i+1;j<n;j++){
   if(!fits(order[j],i)||!fits(order[i],j))continue;
   const local=pos=>edge(pos?order[pos-1]:head,order[pos]);
   const count=()=>local(i)+(i+1===j?0:local(i+1))+local(j)+(j+1<n?local(j+1):0);
   const before=count();
   [order[i],order[j]]=[order[j],order[i]];
   if(count()>before)improved=true;
   else [order[i],order[j]]=[order[j],order[i]];
  }
  if(!improved)break;
 }
 return order;
}
function slotTip(j,a,b){
 const name=j?'高级线':'基础线';
 if(!a&&!b)return '';
 const both=Math.min(a,b);
 const title=both?name+'：还有 '+both+' 名「包分配」成员可以自由二选一。':name+'：剩余 '+(a+b)+' 名「包分配」成员只能选 '+item(a?'A':'B')+'。';
 const info=both?'剩余名额：'+item('A')+' × '+a+'，'+item('B')+' × '+b+'。选定后会重新排队。':'另一种物品的名额已满。';
 return '<div class="slot">'+escapeHTML(title)+'<small>'+escapeHTML(info)+'</small></div>';
}
function plan(r,k,links=new Set()){
 const lanes=[[],[]],assigned=[],errors=[],tips=[];assigned[k]='A';
 if(k<0)return {errors:['没有能拿 A 的车头，请将一位符合档位的成员改为 A 或包分配。']};
 for(const j of [0,1]){
  const q={A:[],B:[],'*':[]};let count=0;
  r.forEach((m,i)=>{if(i!==k&&+m.high===j){q[m.pick].push(i);count++}});
  for(const x of ['A','B']){
   const excess=q[x].length-(x==='A'?Math.floor(count/2):Math.ceil(count/2));
   if(excess>0)errors.push((j?'高级':'基础')+'线：'+item(x)+' 多 '+excess+' 人，请改为 '+item(x==='A'?'B':'A')+' 或包分配。');
  }
  if(errors.length)continue;
  tips.push(slotTip(j,Math.floor(count/2)-q.A.length,Math.ceil(count/2)-q.B.length));
  for(let pos=0;pos<count;pos++){
   const x=pos%2?'A':'B',i=(q[x].length?q[x]:q['*']).shift();
   lanes[j].push(i);
  }
  lanes[j]=friendOrder(lanes[j],k,r,links);
  lanes[j].forEach((i,pos)=>assigned[i]=pos%2?'A':'B');
 }
 return {lanes,assigned,errors,tips};
}
function draw(){
 const r=state.rows,n=r.length,h=r.filter(m=>m.high).length,b=n-h,k=state.head;
 updateFriendOptions();
 const links=new Set(state.friends.map(([i,j])=>pairKey(i,j)));
 const {lanes,assigned,errors,tips}=plan(r,k,links);
 $('slots').innerHTML=errors.length?'':tips.join('');
 $('pending').textContent='';
 $('copy').disabled=!!errors.length;
 if(errors.length){for(const id of ['stats','rules','payments','summary'])$(id).textContent='';$('stats').textContent='暂时无法传火 · 请调整报名选择';$('text').value='';$('chain').textContent=errors.join(' ');return}
 const who=i=>label(i)+'〔'+item(assigned[i])+(r[i].pick==='*'?' · 自动':'')+'〕';
 const A=h?12800:6800,base=4000,premium=8000,headB=r[k]?.high?premium:base;
 const cost=r.map(m=>m.high?premium:base),weight=cost.reduce((a,x)=>a+x,0),delta=A-headB;
 const share=cost.map(x=>weight?Math.round(delta*x/weight):0);
 const tails=new Set(),game=r.map(()=>0);game[k]=A;let total=A,refund=0;
 for(const line of lanes){
  if(!line.length)continue;
  tails.add(line[line.length-1]);
  line.forEach((i,pos)=>{game[pos?line[pos-1]:k]+=cost[i];refund+=share[i];total+=cost[i]});
 }
 const principal=game[k]-A,received=principal+refund;
 $('stats').innerHTML=[['团员 · 含车头',n+' 人'],['基础 / 高级',b+' / '+h],['游戏总支出',fmt(total)],['车头收回差价分摊',fmt(refund)]].map(([title,value])=>'<div><small>'+title+'</small><b>'+value+'</b></div>').join('');
 $('rules').textContent='按接力券价格占比分摊车头差价：车头原价券 '+fmt(A)+' − 对应接力券 '+fmt(headB)+' = '+fmt(delta)+'。每人分摊 = '+fmt(delta)+' × 个人接力券价 ÷ 全团接力券价合计。';
 const routes=lanes.map((line,j)=>line.length?(j?'高级':'基础')+'　'+[k,...line].map(who).join(' → '):'');
 $('chain').innerHTML='<b>唯一车头 · '+escapeHTML(who(k))+'　'+(r[k].high?'高级':'基础')+'</b>'+routes.map((t,i)=>t?'<div class="'+(i?'purple':'green')+'">'+escapeHTML(t)+'</div>':'').join('');
 const missing=[];
 lanes.forEach(line=>line.forEach((i,pos)=>{
  const prev=pos?line[pos-1]:k;
  if(!links.has(pairKey(prev,i)))missing.push([prev,i]);
 }));
 const pairName=([a,b])=>label(a)+' ↔ '+label(b);
 const reminder=missing.length?'传火前请确认好友关系（不是好友再添加）：'+missing.map(pairName).join('；'):'';
 if(n>1)$('pending').innerHTML='<b>传火好友已确认 '+(n-1-missing.length)+' / '+(n-1)+' 对</b>'+(missing.length?
  '<details open><summary>还有 '+missing.length+' 对待确认，未加好友请先互加</summary>'+missing.map(([a,b])=>'<div class="edge"><span>'+escapeHTML(pairName([a,b]))+'</span><button data-from="'+a+'" data-to="'+b+'">已是好友</button></div>').join('')+'</details>':' · 可以传火');
 const sum='车头共收 '+fmt(received)+'（车尾归还垫款 '+fmt(principal)+' ＋ 其他成员分摊 '+fmt(refund)+'）。';$('summary').textContent=sum;
 const lines=['【通行证拼团】基础 '+b+' 人，高级 '+h+' 人（含车头）','每人只转给车头，不向上一位转账。',...routes.filter(Boolean),...(reminder?[reminder]:[]),sum];let check=0;
 $('payments').innerHTML=[k,...lanes[0],...lanes[1]].map(i=>{
  const isHead=i===k,tail=tails.has(i),out=isHead?0:share[i]+(tail?cost[i]:0),net=game[i]+out-(isHead?received:0);check+=net;
  const title=who(i)+' · '+(r[i].high?'高级':'基础')+(isHead?' 车头':'')+'　最终 '+fmt(net);
  const instruction=isHead?'车头：付游戏 '+fmt(game[i])+'，收回 '+fmt(received):(tail?'车尾：不用付游戏，':'中间人：付游戏 '+fmt(game[i])+'，')+'转给车头 '+label(k)+' '+fmt(out);
  const detail=isHead?'自购 '+fmt(A)+' ＋ 首张券垫款 '+fmt(principal)+' − 收回 '+fmt(received)+' ＝ '+fmt(net):tail?'转账已含券款 '+fmt(cost[i])+' ＋ 分摊 '+fmt(share[i]):'已为下一位买券，转账只需付分摊款。';
  lines.push('',title,instruction,detail);return '<div class="pay"><b>'+escapeHTML(title)+'</b><br><strong>'+escapeHTML(instruction)+'</strong><p>'+detail+'</p></div>'
 }).join('');
 if(check!==total)throw Error('总额异常：'+check+' != '+total);lines.push('','全团实付 '+fmt(total));$('text').value=lines.join('\n');
}
function options(){const r=state.rows,has=r.some(m=>m.high);const eligible=m=>m?.high===has&&m.pick!=='B';
 if(!eligible(r[state.head])){state.head=r.findIndex(m=>eligible(m)&&m.pick==='A');if(state.head<0)state.head=r.findIndex(eligible)}
 if(state.head<0){$('leader').innerHTML='<option>暂无可选车头</option>';return}
 $('leader').innerHTML=r.map((m,i)=>eligible(m)?'<option value="'+i+'">'+escapeHTML(label(i))+'</option>':'').join('');$('leader').value=state.head}
function render(dirty=true){const r=state.rows;for(const x of ['A','B'])$('item'+x).value=state.items[x];options();$('hint').textContent='';$('h').value=r.filter(m=>m.high).length;$('b').value=r.length-Number($('h').value);$('auto').checked=state.auto;
 $('list').innerHTML=r.map((m,i)=>'<div class="row" data-i="'+i+'"><b>'+(i+1)+(state.head===i?'★':'')+'</b><input aria-label="姓名" maxlength="24" placeholder="姓名" value="'+escapeHTML(m.name)+'"><select aria-label="档位"><option>基础</option><option '+(m.high?'selected':'')+'>高级</option></select><select class="note" aria-label="物品意向">'+choices(m)+'</select><button title="移除" '+(r.length===1?'disabled':'')+'>×</button></div>').join('');draw();if(dirty)changed()}
function replaceRows(rows){
 const old=state.rows,head=old[state.head];
 const index=new Map(rows.map((m,i)=>[m,i]));
 state.friends=state.friends.filter(pair=>pair.every(i=>index.has(old[i])))
  .map(pair=>pair.map(i=>index.get(old[i])));
 state.rows=rows;state.head=rows.indexOf(head);render();
}
$('apply').onclick=()=>{const counts=[$('b').valueAsNumber,$('h').valueAsNumber];if(!counts.every(v=>Number.isInteger(v)&&v>=0&&v<=200)||!counts.some(Boolean)){$('hint').textContent='每档填 0 至 200 的整数，至少一人。';return}
 const rows=state.rows.filter(m=>counts[+m.high]-->0);if(rows.length<state.rows.length&&!confirm('将移除各档超出人数的末尾成员及选择，继续吗？'))return;
 counts.forEach((v,j)=>{for(let i=0;i<v;i++)rows.push(member(!!j))});replaceRows(rows)};
$('list').oninput=({target:t})=>{if(t.tagName!=='INPUT')return;state.rows[t.parentNode.dataset.i].name=t.value;options();draw();changed()};
$('list').onchange=({target:t})=>{if(t.tagName==='SELECT'){const m=state.rows[t.parentNode.dataset.i];if(t.className==='note')m.pick=t.value;else m.high=!!t.selectedIndex;render()}};
$('list').onclick=({target:t})=>{if(t.tagName==='BUTTON'&&state.rows.length>1&&confirm('移除该成员及选择？'))replaceRows(state.rows.filter((_,i)=>i!==+t.parentNode.dataset.i))};
for(const id of ['basic','high'])$(id).onclick=()=>{state.rows.push(member(id==='high'));render();$('list').lastElementChild.querySelector('input').focus()};
$('leader').onchange=()=>{state.head=+$('leader').value;render()};
$('save').onclick=save;$('auto').onchange=()=>{state.auto=$('auto').checked;save()};$('reset').onclick=()=>{if(confirm('用示例替换当前名单？')){state=example();render()}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('text').value);$('copy').textContent='已复制';setTimeout(()=>$('copy').textContent='复制群公告',1600)}catch{$('preview').open=true;$('text').select()}};
for(const x of ['A','B'])$('item'+x).oninput=e=>{state.items[x]=e.target.value;document.querySelectorAll('.note').forEach((el,i)=>el.innerHTML=choices(state.rows[i]));draw();changed()};
render(false);
