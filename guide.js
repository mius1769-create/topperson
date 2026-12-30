const button=document.getElementById('guide-theme');
const root=document.documentElement;
function sync(dark){
  root.classList.toggle('night',dark);
  button.textContent=dark?'☀':'☾';
  button.setAttribute('aria-label',dark?'Светлая тема':'Тёмная тема');
  button.title=button.getAttribute('aria-label');
  document.querySelector('meta[name=theme-color]').content=dark?'#161819':'#f5f4ef';
}
sync(root.classList.contains('night'));
button.addEventListener('click',()=>{
  const dark=!root.classList.contains('night');
  sync(dark);
  try{localStorage.linesMode=dark?'dark':'light'}catch{}
});
