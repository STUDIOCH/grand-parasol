'use strict'
;(() => {
  const $ = (q,scope=document)=>scope.querySelector(q)
  const all = (q,scope=document)=>Array.from(scope.querySelectorAll(q))
  const en = document.documentElement.lang==='en'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const header = $('header')
  const sections = all('main>section')
  const navigation = all('header nav a, .download-link')
  const languages = all('.language a')
  let current
  function scrollState(){
    header.classList.toggle('solid',scrollY>20)
    let id = sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.35).at(-1)?.id||'oben'
    if (scrollY+innerHeight>=document.documentElement.scrollHeight-3) id='laden'
    if(current===id) return
    current=id
    for(const a of navigation) {
      if(a.hash==='#'+id) a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    }
    for(const a of languages) a.hash=id==='oben'?'':id
  }
  window.addEventListener('scroll',scrollState,{passive:true})
  window.addEventListener('resize',scrollState)
  window.addEventListener('pageshow',scrollState)
  scrollState()

  function group(buttons,select){
    const choose = i=>{
      buttons.forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)))
      select(i,buttons[i])
    }
    buttons.forEach((btn,i)=>{
      btn.addEventListener('click',()=>choose(i))
      btn.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowLeft'].includes(e.key))return
        e.preventDefault()
        const k=(i+buttons.length+(e.key==='ArrowLeft'?-1:1))%buttons.length
        buttons[k].focus()
        choose(k)
      })
    })
    return choose
  }
  const frame = $('.vista'), sceneButtons = all('[data-scene]')
  let scene=0
  const chooseScene = group(sceneButtons,async (i,btn)=>{
    scene=i
    $('.counter span').textContent=String(i+1).padStart(2,'0')
    if(frame.dataset.current===btn.dataset.scene)return
    const image = new Image()
    image.alt=btn.dataset.alt
    image.src=innerWidth<=760?$('img',btn).src:btn.dataset.src
    try {await image.decode()} catch {image.src=$('img',btn).src}
    if(scene!==i)return
    frame.dataset.current=btn.dataset.scene
    frame.replaceChildren(image)
    if(!reduced.matches)image.animate([{opacity:.35},{opacity:1}],{duration:460,easing:'ease-out'})
  })
  function swipe(el,change){
    let start
    el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
    el.addEventListener('touchmove',e=>{if(e.touches.length!==1)start=null},{passive:true})
    el.addEventListener('touchend',e=>{
      if(!start)return
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
      if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.6)change(dx<0?1:-1)
      start=null
    },{passive:true})
  }
  swipe($('#oben'),dir=>chooseScene((scene+dir+sceneButtons.length)%sceneButtons.length))

  const sound = $('#sound'), waves = $('audio')
  waves.volume=.55
  let requested=false
  function ambience(){
    sound.setAttribute('aria-pressed',String(requested))
    $('span:last-child',sound).textContent=requested?sound.dataset.on:sound.dataset.off
    if(!requested||document.hidden||$('dialog[open]')){waves.pause();return}
    waves.play().catch(err=>{
      if(err.name==='AbortError')return
      requested=false
      ambience()
    })
  }
  sound.addEventListener('click',()=>{requested=!requested;ambience()})
  document.addEventListener('visibilitychange',ambience)

  const player=$('#trailer video')
  player.addEventListener('loadedmetadata',()=>{
    if(!window.VTTCue)return
    const track=player.addTextTrack('captions',en?'English':'Deutsch',en?'en':'de')
    track.mode='hidden'
    for(const [a,b,de,eng] of [
      [0,3.75,'Wind, Wellen und Möwen','Wind, waves and gulls'],
      [3.75,7,'Die Bugwelle rauscht lauter.','The bow wave grows louder.'],
      [7,9,'Leises Maschinensummen','Low engine hum'],
      [9,12,'Kielwasser und ein Möwenruf','Churning water and a gull calling'],
      [12,15,'Tiefes Schiffshorn','A deep ship’s horn'],
      [15,21.75,'Wind und Wellen','Wind and waves'],
      [21.75,24.5,'Grillenzirpen','Crickets chirping'],
      [24.5,27.75,'Das Wasserrauschen klingt aus.','The sound of the water fades.']
    ])track.addCue(new VTTCue(a,b,'['+(en?eng:de)+']'))
    track.mode='disabled'
  },{once:true})
  function open(d){
    d.showModal()
    d.scrollTop=0
    ambience()
    if(d.id==='menu')$('.menu').setAttribute('aria-expanded','true')
    if(d.id==='trailer'){
      if(!player.hasAttribute('src'))player.src=player.dataset.src
      player.currentTime=0
      player.play().catch(()=>{})
    }
  }
  all('[data-open]').forEach(btn=>btn.addEventListener('click',e=>{
    e.preventDefault()
    open(document.getElementById(btn.dataset.open))
  }))
  all('dialog').forEach(d=>{
    d.addEventListener('click',e=>{
      if(e.target===d||e.target.closest('[data-close]')||d.id==='menu'&&e.target.closest('a'))d.close()
    })
    d.addEventListener('close',()=>{
      if(d.id==='trailer')player.pause()
      if(d.id==='menu')$('.menu').setAttribute('aria-expanded','false')
      ambience()
    })
  })
  function show(items,i) {items.forEach((item,k)=>item.hidden=k!==i)}
  const setTime = group(all('[data-time]'),i=>show(all('.day article'),i))
  group(all('[data-vessel]'),i=>show(all('.vessel'),i))
  all('.ship-image').forEach(el=>group(all('button',el),i=>show(all('div:not(.views)',el),i)))
  const reel=$('.reel'), tiles=all('.tile'), viewer=$('#viewer'), full=$('img',viewer)
  function updateArrows(){
    $('[data-shift="-1"]').disabled=reel.scrollLeft<3
    $('[data-shift="1"]').disabled=reel.scrollLeft+reel.clientWidth>=reel.scrollWidth-3
  }
  new ResizeObserver(updateArrows).observe(reel)
  reel.addEventListener('scroll',updateArrows,{passive:true})
  all('[data-shift]').forEach(btn=>btn.addEventListener('click',()=>{
    reel.scrollBy({left:(tiles[1].offsetLeft-tiles[0].offsetLeft)*Number(btn.dataset.shift),behavior:reduced.matches?'instant':'smooth'})
  }))
  let pos=0
  function display(index){
    pos=(index+tiles.length)%tiles.length
    full.src=$('a',viewer).href=tiles[pos].href
    full.alt=$('img',tiles[pos]).alt
    $('.controls span').textContent=(pos+1)+' / '+tiles.length+'   ·   '+$('span',tiles[pos]).textContent
  }
  tiles.forEach((tile,i)=>tile.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey)return
    e.preventDefault()
    display(i)
    open(viewer)
  }))
  all('[data-step]').forEach(btn=>btn.addEventListener('click',()=>display(pos+Number(btn.dataset.step))))
  viewer.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      display(pos+(e.key==='ArrowLeft'?-1:1))
    }
  })
  swipe(full,dir=>display(pos+dir))

  const setup=$('#knopf')
  setup.addEventListener('click',()=>{$('#danach').hidden=false})
  if(!/Windows NT/.test(navigator.userAgent)){
    setup.hidden=true
    $('#handy').hidden=false
    const share=$('#kopieren'), text=$('span',share)
    const url='https://studioch.github.io/grand-parasol/'+(en?'en.html':'')+'#laden'
    if(!navigator.share)text.textContent=share.dataset.copy
    share.addEventListener('click',async()=>{
      if(navigator.share){
        try{await navigator.share({title:'Grand Parasol',url});return}
        catch(e){if(e.name==='AbortError')return}
      }
      try{
        await navigator.clipboard.writeText(url)
        text.textContent=share.dataset.ready
      }catch{
        window.prompt(share.dataset.copy,url)
      }
    })
  }
  function anchor(){
    const hash=location.hash
    const dayIndex=all('[data-time]').findIndex(btn=>hash==='#s-'+btn.dataset.time)
    if(dayIndex>=0){setTime(dayIndex);$('#tag').scrollIntoView()}
    if(hash==='#browser'||hash==='#blau')$(hash).open=true
  }
  anchor()
  window.addEventListener('hashchange',anchor)
})()
