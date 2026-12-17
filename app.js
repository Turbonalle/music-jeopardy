const categories = [
  { name: 'Årtionde', songs: 5 },
  { name: 'Språk', songs: 5 },
  { name: 'Sångnamn', songs: 5 },
  { name: 'Julfilm', songs: 5 },
  { name: 'Artist', songs: 5 },
];
const questions = [
 'Vilket årtionde är denna sång publicerad?',
 'Vilket språk sjungs denna version av Bjällerklang på?',
 'Vad heter sången?',
 'Vilken julfilm är låten från?',
 'Vad heter artisten/bandet?',
];
const answers = [
 ['1990', '2010', '1980', '1950', '1940'],
 ['norska', 'franska', 'estniska', 'spanska', 'japanska'],
 ['Let it snow', 'Silent night', 'O holy night', 'White christmas', 'The little drummer boy'],
 ['Home alone', 'The nightmare before christmas', 'The polar express', 'The snowman', 'A charlie brown christmas'],
 ['Justin Bieber', 'Ed Sheeran', 'Michael Bublé', 'Elvis Presley', 'Coldplay'],
];
const storageKey = 'musicJeopardyChristmas.v1';
let state = loadState();
let activeCard = null;
let toastTimer;

function initialState(){return {teams:[],current:0,started:false,cards:{}}}
function loadState(){try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');return {teams:Array.isArray(saved.teams)?saved.teams:[],current:Number.isInteger(saved.current)?saved.current:0,started:!!saved.started,cards:saved.cards&&typeof saved.cards==='object'?saved.cards:{}}}catch{return initialState()}}
function save(){localStorage.setItem(storageKey,JSON.stringify(state))}
function cardId(c,r){return `${c}-${r}`}
function amount(r){return (r+1)*100}
function teamName(i){return state.teams[i]?.name||`Lag ${i+1}`}
function renderBoard(){
 const board=document.querySelector('#board');board.innerHTML='';
 categories.forEach((cat,c)=>{const col=document.createElement('div');col.className='category-column';const h=document.createElement('div');h.className='category-heading';h.textContent=cat.name;col.append(h);
  for(let r=0;r<5;r++){const id=cardId(c,r),done=!!state.cards[id]?.done;const b=document.createElement('button');b.type='button';b.className=`card${done?' done':''}`;b.textContent=done?'✓':`${amount(r)} poäng`;b.disabled=done||!state.started;b.setAttribute('aria-label',`${cat.name}, ${amount(r)} poäng${done?', avklarad':''}`);b.addEventListener('click',()=>openQuestion(c,r));col.append(b)}board.append(col)});
 renderStatus();
}
function renderStatus(){
 const turn=document.querySelector('#turnName'),hint=document.querySelector('#turnHint'),scores=document.querySelector('#scoreboard');
 if(!state.started||!state.teams.length){turn.textContent='Ställ in lagen för att börja';hint.textContent='Välj ett kort för att höra sången';scores.innerHTML='';return}
 turn.textContent=teamName(state.current);hint.textContent='Korten väljs i tur och ordning';scores.innerHTML='';
 state.teams.forEach((team,i)=>{const pill=document.createElement('div');pill.className=`score-pill${i===state.current?' active':''}`;pill.innerHTML=`<span>${escapeHtml(team.name)}</span><strong>${team.score} poäng</strong>`;scores.append(pill)});
}
function renderTeacherAnswers(){const list=document.querySelector('#answersList');list.innerHTML='';categories.forEach((category,c)=>{const section=document.createElement('section');section.className='answer-category';const heading=document.createElement('h3');heading.textContent=category.name;section.append(heading);const ol=document.createElement('ol');answers[c].forEach((answer,r)=>{const li=document.createElement('li');li.innerHTML=`<span>${amount(r)} poäng</span><strong>${escapeHtml(answer)}</strong>`;ol.append(li)});section.append(ol);list.append(section)})}
function escapeHtml(text){return String(text).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function openSetup(){document.querySelector('#teamCount').value=String(Math.max(2,state.teams.length||4));renderTeamFields();document.querySelector('#setupModal').hidden=false}
function renderTeamFields(){const count=+document.querySelector('#teamCount').value;const wrap=document.querySelector('#teamNameFields');wrap.innerHTML='';for(let i=0;i<count;i++){const old=state.teams[i]?.name||`Lag ${i+1}`;const row=document.createElement('div');row.className='team-name-field';row.innerHTML=`<label class="field-label" for="teamName${i}">Lag ${i+1}</label><input id="teamName${i}" class="text-field" maxlength="24" value="${escapeHtml(old)}" placeholder="Lag ${i+1}" />`;wrap.append(row)}}
function beginGame(){const names=[...document.querySelectorAll('.team-name-field input')].map((x,i)=>x.value.trim()||`Lag ${i+1}`);const prev=new Map(state.teams.map(t=>[t.name,t.score]));const order=names.map(name=>({name,score:prev.get(name)||0}));const starter=Math.floor(Math.random()*order.length);state.teams=[...order.slice(starter),...order.slice(0,starter)];state.current=0;state.started=true;save();renderBoard();closeModal('setupModal');document.querySelector('#startBtn').innerHTML='Lag och poäng  <span>↗</span>';toast(`${teamName(state.current)} börjar!`)}
function openQuestion(c,r){if(!state.started)return;activeCard={c,r,id:cardId(c,r)};const info=state.cards[activeCard.id]||(state.cards[activeCard.id]={tries:[],done:false});if(!Array.isArray(info.tries))info.tries=[];if(!Number.isInteger(info.picker))info.picker=info.tries.length?info.tries[0]:state.current;activeCard.guesser=nextEligible(info.picker,info.tries);document.querySelector('#questionCategory').textContent=categories[c].name.toUpperCase();document.querySelector('#questionValue').textContent=`${amount(r)} POÄNG`;document.querySelector('#questionHeading').textContent=questions[c];document.querySelector('#answerReveal').hidden=true;document.querySelector('#attemptNote').textContent=`${teamName(activeCard.guesser)} gissar`;
 const exhausted=info.tries?.length>=state.teams.length;document.querySelector('#wrongBtn').disabled=exhausted;document.querySelector('#correctBtn').disabled=exhausted;document.querySelector('#modalFootnote').textContent=exhausted?'Alla lag har fått gissa på den här låten.':'Vid fel går samma låt vidare till nästa lag.';
 renderPlayer(activeCard.id);document.querySelector('#questionModal').hidden=false}
function audioPath(c,r){return `audio/category${c+1}-song${r+1}.mp3`}
function renderPlayer(id){const area=document.querySelector('#playerArea');area.className='player-area audio-player-area';const [c,r]=id.split('-').map(Number);area.innerHTML=`<div class="audio-box"><span class="music-note" aria-hidden="true">♫</span><audio controls autoplay preload="auto" aria-label="Sångklipp"><source src="${audioPath(c,r)}" type="audio/mpeg">Din webbläsare kan inte spela MP3-ljud.</audio><p class="audio-status">Sångklipp</p></div>`;const audio=area.querySelector('audio');audio.addEventListener('error',()=>{area.querySelector('.audio-status').textContent=`Lägg till ${audioPath(c,r)} i mappen audio.`})}
function judge(correct){if(!activeCard)return;const {id}=activeCard;const data=state.cards[id]||(state.cards[id]={tries:[],done:false,picker:state.current});if(data.done||data.tries.includes(activeCard.guesser))return;
 if(correct){const winner=activeCard.guesser;state.teams[winner].score+=amount(activeCard.r);data.done=true;data.winner=winner;state.current=(data.picker+1)%state.teams.length;document.querySelector('#answerReveal').textContent=`Rätt! ${teamName(winner)} får ${amount(activeCard.r)} poäng.`;document.querySelector('#answerReveal').hidden=false;document.querySelector('#modalFootnote').textContent=`Nästa lag att välja: ${teamName(state.current)}. Välj ett nytt kort.`;save();renderBoard();toast(`${teamName(winner)} får +${amount(activeCard.r)} poäng!`);closeModal('questionModal');return}
 data.tries.push(activeCard.guesser);const next=nextEligible(data.picker,data.tries);if(next===-1){data.done=true;state.current=(data.picker+1)%state.teams.length;document.querySelector('#answerReveal').textContent='Alla lag missade den här låten.';document.querySelector('#answerReveal').hidden=false;document.querySelector('#modalFootnote').textContent=`Nästa lag att välja: ${teamName(state.current)}. Välj ett nytt kort.`;document.querySelector('#wrongBtn').disabled=true;document.querySelector('#correctBtn').disabled=true;renderBoard();toast('Alla lag har gissat. Inga poäng delas ut.')}else{activeCard.guesser=next;document.querySelector('#attemptNote').textContent=`${teamName(next)} gissar`;toast(`Nästa lag får gissa: ${teamName(next)}.`)}
 save()}
function nextEligible(picker,tries){for(let offset=0;offset<state.teams.length;offset++){const i=(picker+offset)%state.teams.length;if(!tries.includes(i))return i}return -1}
function closeModal(id){if(id==='questionModal'){const audio=document.querySelector('#playerArea audio');if(audio){audio.pause();audio.currentTime=0}activeCard=null}document.querySelector(`#${id}`).hidden=true}
function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
document.querySelector('#teamCount').addEventListener('change',renderTeamFields);
document.querySelector('#beginBtn').addEventListener('click',beginGame);
document.querySelector('#resetSaveBtn').addEventListener('click',()=>{if(!window.confirm('Vill du nollställa det sparade spelet, inklusive lagnamn, poäng och avklarade kort?'))return;localStorage.removeItem(storageKey);state=initialState();renderBoard();document.querySelector('#teamCount').value='4';renderTeamFields();document.querySelector('#startBtn').textContent='Ställ in lagen';toast('Det sparade spelet har nollställts.')});
document.querySelector('#startBtn').addEventListener('click',openSetup);
document.querySelector('#settingsBtn').addEventListener('click',openSetup);
document.querySelector('#teacherAnswersBtn').addEventListener('click',()=>{document.querySelector('#answersModal').hidden=false});
document.querySelector('#wrongBtn').addEventListener('click',()=>judge(false));
document.querySelector('#correctBtn').addEventListener('click',()=>judge(true));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
document.querySelectorAll('.modal-backdrop').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)closeModal(m.id)}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal('questionModal');closeModal('setupModal');closeModal('answersModal')}});
renderBoard();renderTeacherAnswers();document.querySelector('#teamCount').value=String(Math.max(2,state.teams.length||4));renderTeamFields();if(!state.started)openSetup();else document.querySelector('#startBtn').innerHTML='Lag och poäng  <span>↗</span>';
