chrome.runtime.onMessage.addListener((msg,sender,sendResponse)=>{
  if(!msg) return
  if(msg.type!=="fetchCalc") return
  fetch(msg.url).then(r=>r.text()).then(async html=>{
    let sample=html.slice(0,3000)
    let scriptSrcs=[]
    let reScript=/<script[^>]+src="([^"]+)"[^>]*>/gi
    let m
    while((m=reScript.exec(html))!==null){
      scriptSrcs.push(m[1])
    }
    let base = msg.base || 'https://steam-revenue-calculator.com'
    let fetched=[]
    for(let src of scriptSrcs){
      try{
        let url = src.startsWith('http')? src : new URL(src, base).href
        let rjs = await fetch(url)
        if(rjs.ok){
          let txt = await rjs.text()
          fetched.push({url,txtSample:txt.slice(0,3000),full:txt})
        }
      }catch(e){}
    }
    let allText = fetched.map(x=>x.full).join("\n")
    let nums=[]
    let reNum=/([0-9]+(?:\.[0-9]+)?(?:e[+-]?\d+)?)/gi
    let nm
    while((nm=reNum.exec(allText))!==null){
      nums.push(nm[1])
      if(nums.length>20000) break
    }
    let parsed=[]
    for(let s of nums){
      let v = Number(s)
      if(!isNaN(v)) parsed.push(v)
    }
    let ints = parsed.filter(x=>Number.isFinite(x) && x>=2 && x<=2000 && Math.abs(x-Math.round(x))<1e-9)
    let floats = parsed.filter(x=>Number.isFinite(x) && x>0 && x<1)
    let intCounts={}
    for(let v of ints){ intCounts[v]=(intCounts[v]||0)+1 }
    let intCandidates = Object.keys(intCounts).map(k=>({val:Number(k),count:intCounts[k]})).sort((a,b)=>b.count-a.count)
    let floatCounts={}
    for(let v of floats){ let key = v.toFixed(6); floatCounts[key]=(floatCounts[key]||0)+1 }
    let floatCandidates = Object.keys(floatCounts).map(k=>({val:Number(k),count:floatCounts[k]})).sort((a,b)=>b.count-a.count)
    let pickBox = null
    if(intCandidates.length){
      let best = intCandidates.reduce((a,b)=>{
        return (Math.abs(b.val-36) < Math.abs(a.val-36))? b : a
      }, intCandidates[0])
      pickBox = best.val
    }
    if(!pickBox) pickBox = 36
    let pickPercents = floatCandidates.slice(0,8).map(x=>x.val)
    if(pickPercents.length < 5){
      let defaults=[0.09,0.2,0.12,0.177,0.118]
      for(let d of defaults) if(!pickPercents.includes(d)) pickPercents.push(d)
      pickPercents = pickPercents.slice(0,5)
    } else {
      pickPercents = pickPercents.slice(0,5)
    }
    sendResponse({ok:true,sample,scriptCount:fetched.length,scriptList:fetched.map(x=>x.url),intCandidates:intCandidates.slice(0,10),floatCandidates:floatCandidates.slice(0,10),pickBox,pickPercents})
  }).catch(e=>{
    sendResponse({ok:false,error:String(e)})
  })
  return true
})
