const giftNotes=[
{emoji:"🎁",title:"Reasons I love you",text:"I love the way you can make an ordinary day feel special. I love having someone to tell the little things to, someone whose happiness matters to me, and someone I want to keep choosing. I love that you're you. I could make a list that goes on forever, but I hope you never doubt that you mean so much to me."},
{emoji:"🕯️",title:"The little things",text:"I notice the little things, even when I don't always say it out loud. The way your messages can change my mood, the small details you share about your day, the moments when you make me laugh, and the way I catch myself thinking about you when we're doing completely different things. Those little things stay with me."},
{emoji:"❄️",title:"Since August 2",text:"August 2, 2026. That's the day our story together began. It might look like an ordinary date on a calendar, but it means something to me. Every day since has been another page, and I hope we get a whole lot more pages to write together."},
{emoji:"💌",title:"A promise",text:"I promise to keep trying, not just with words but with the way I treat you. To listen when you need to be heard, to be honest with you, to make room for your feelings, and to never take the little moments for granted. I won't pretend to be perfect. I just want to keep becoming someone who loves you better."}
];
const modal=document.getElementById('modal');
document.querySelectorAll('[data-gift]').forEach(button=>button.addEventListener('click',()=>{const note=giftNotes[Number(button.dataset.gift)];document.getElementById('modalEmoji').textContent=note.emoji;document.getElementById('modalTitle').textContent=note.title;document.getElementById('modalText').textContent=note.text;modal.classList.add('open');document.getElementById('closeModal').focus()}));
function closeModal(){modal.classList.remove('open')}
document.getElementById('closeModal').addEventListener('click',closeModal);
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
const start=new Date(2026,7,2);const days=Math.max(0,Math.floor((new Date()-start)/86400000));document.getElementById('daysTogether').textContent=days.toLocaleString();
const snow=document.getElementById('snow');let snowOn=true;
function makeSnow(){snow.innerHTML='';if(!snowOn)return;for(let i=0;i<55;i++){const f=document.createElement('span');f.className='flake';f.textContent=Math.random()>.5?'•':'❄';f.style.left=Math.random()*100+'%';f.style.fontSize=(5+Math.random()*10)+'px';f.style.animationDuration=(9+Math.random()*16)+'s';f.style.animationDelay=(-Math.random()*22)+'s';snow.appendChild(f)}}
makeSnow();document.getElementById('snowToggle').addEventListener('click',()=>{snowOn=!snowOn;makeSnow();document.querySelector('#snowToggle span').textContent=snowOn?'Snow':'Snow off'});
document.querySelectorAll('.wish-star').forEach(star=>star.addEventListener('click',()=>{document.getElementById('skyMessage').textContent=star.dataset.wish;star.animate([{transform:'scale(1)'},{transform:'scale(1.8)'},{transform:'scale(1)'}],{duration:500})}));
const globe=document.getElementById('globeButton'),caption=document.getElementById('globeCaption');
const lines=['No matter how cold the world gets, I hope you always find warmth.','If I could put one thing inside this globe, it would be every happy moment still waiting for us.','A little world, a little snow, and one person I am very glad to have in mine.','Here is to more memories, more laughter, and more Christmases together.'];let line=0;
globe.addEventListener('click',()=>{globe.animate([{transform:'rotate(0) scale(1)'},{transform:'rotate(-8deg) scale(1.04)'},{transform:'rotate(8deg) scale(1.04)'},{transform:'rotate(0) scale(1)'}],{duration:550,easing:'ease-in-out'});line=(line+1)%lines.length;caption.textContent=lines[line]});
